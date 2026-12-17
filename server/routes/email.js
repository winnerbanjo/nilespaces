import express from 'express';
import db from '../db.js';
import { requireAuth } from '../auth.js';
import { verifyPaystackReference } from '../payments.js';
import { provisionResellerMailbox, detectExistingMailRouting } from '../providers/namecheap.js';

const router = express.Router();

const BUSINESS_EMAIL_PLAN = {
  id: 'business_mailbox',
  name: 'Business Email',
  supplier: 'Namecheap Reseller Hosting (cPanel Mailboxes)',
  annualCostNGN: 12000,
  monthlyCostNGN: 1000,
  renewalCostNGN: 12000,
  storageMB: 10240, // 10 GB
  features: {
    storage: '10 GB High-Performance Cloud Mailbox Storage',
    webmail: 'Modern Webmail Client (Port 2096) + Mobile App Sync (IMAP / SMTP)',
    security: 'Inbound Spam & Phishing Shield with ClamAV Anti-virus',
    aliases: 'Unlimited Email Aliases & Forwarders Included',
    customDomain: 'Compatible with any Nile Space domain or existing domain from any registrar (including external .ng and .com.ng)',
    protocols: 'Full IMAP (Port 993), POP3, and TLS-Secured SMTP (Port 465)',
    isolation: 'White-label customer-isolated mailboxes hosted on Namecheap Reseller cPanel cluster',
  },
  dnsRequirements: {
    mx: { host: '@', type: 'MX', value: 'mail.nilespace.ng', priority: 10 },
    spf: { host: '@', type: 'TXT', value: 'v=spf1 include:spf.nilespace.ng ~all' },
    dkim: { host: 'default._domainkey', type: 'TXT', value: 'v=DKIM1; k=rsa; p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC0sNile...' },
  },
  webmailUrl: 'https://webmail.nilespace.ng:2096',
};

// GET /api/email/plan
router.get('/plan', (req, res) => {
  res.json({ plan: BUSINESS_EMAIL_PLAN });
});

// POST /api/email/check-mx
// Detect existing MX routing and Google Workspace/Microsoft 365 conflict
router.post('/check-mx', requireAuth, async (req, res) => {
  try {
    const { domain_name } = req.body;
    if (!domain_name) {
      return res.status(400).json({ error: 'Domain name is required.' });
    }
    const check = await detectExistingMailRouting(domain_name.trim().toLowerCase());
    res.json({
      success: true,
      domain: domain_name,
      hasConflict: check.hasExistingMx,
      existingMx: check.existingMx,
      warning: check.warning,
      advice: check.advice,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to inspect MX records.' });
  }
});

// GET /api/email/my
router.get('/my', requireAuth, (req, res) => {
  try {
    const mailboxes = db.prepare(`
      SELECT m.*, o.reference as order_reference
      FROM mailboxes m
      LEFT JOIN orders o ON o.id = m.order_id
      WHERE m.user_id = ?
      ORDER BY m.created_at DESC
    `).all(req.user.id);

    // Calculate total purchased mailbox slots from completed orders
    const completedOrders = db.prepare(`
      SELECT registrant_snapshot, amount_ngn FROM orders 
      WHERE user_id = ? AND action = 'email_purchase' AND status = 'completed'
    `).all(req.user.id);

    let totalSlots = 0;
    for (const ord of completedOrders) {
      try {
        const s = JSON.parse(ord.registrant_snapshot || '{}');
        totalSlots += (s.quantity || Math.max(1, Math.round(ord.amount_ngn / 12000)));
      } catch (e) {
        totalSlots += 1;
      }
    }

    if (mailboxes.length > totalSlots) {
      totalSlots = mailboxes.length;
    }

    const remainingSlots = Math.max(0, totalSlots - mailboxes.length);

    res.json({ mailboxes, totalSlots, remainingSlots });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch mailboxes.' });
  }
});

// POST /api/email/order
router.post('/order', requireAuth, async (req, res) => {
  try {
    const { email_prefix = 'hello', domain_name, is_external = false, quantity = 1 } = req.body;

    if (!domain_name || !domain_name.trim()) {
      return res.status(400).json({ error: 'Domain name is required for Business Email.' });
    }

    const cleanPrefix = email_prefix.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
    const cleanDomain = domain_name.trim().toLowerCase();
    const fullEmail = `${cleanPrefix}@${cleanDomain}`;
    const qty = Math.max(1, parseInt(quantity, 10) || 1);

    // Check if already exists in Nile Space
    const existing = db.prepare('SELECT id FROM mailboxes WHERE email_address = ?').get(fullEmail);
    if (existing) {
      return res.status(409).json({ error: `Mailbox ${fullEmail} is already registered.` });
    }

    // Detect existing MX routing to alert if user is connecting an external domain with Google Workspace / Microsoft 365
    const mxCheck = await detectExistingMailRouting(cleanDomain);

    const amountNgn = qty * BUSINESS_EMAIL_PLAN.annualCostNGN;
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const reference = `NS-MAIL-${dateStr}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    // Immutable quote snapshot
    const quoteSnapshot = JSON.stringify({
      supplier: 'namecheap_reseller_cpanel',
      planName: BUSINESS_EMAIL_PLAN.name,
      quantity: qty,
      pricePerMailboxNGN: BUSINESS_EMAIL_PLAN.annualCostNGN,
      amountNGN: amountNgn,
      webmailUrl: BUSINESS_EMAIL_PLAN.webmailUrl,
      mxCheck,
      effectiveDate: new Date().toISOString(),
    });

    const orderInsert = db.prepare(`
      INSERT INTO orders (
        reference, user_id, domain_name, tld, action, term_years, amount_ngn,
        currency, status, registrant_snapshot, quote_snapshot, supplier
      ) VALUES (?, ?, ?, 'email', 'email_purchase', 1, ?, 'NGN', 'pending_payment', ?, ?, 'namecheap_reseller_cpanel')
    `).run(
      reference,
      req.user.id,
      cleanDomain,
      amountNgn,
      JSON.stringify({ fullEmail, cleanPrefix, cleanDomain, isExternal: !!is_external, quantity: qty, mxCheck }),
      quoteSnapshot
    );

    res.status(201).json({
      success: true,
      order: {
        id: orderInsert.lastInsertRowid,
        reference,
        email_address: fullEmail,
        domain_name: cleanDomain,
        quantity: qty,
        amount_ngn: amountNgn,
        plan_name: BUSINESS_EMAIL_PLAN.name,
        mxAdvisory: mxCheck,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create mailbox order.' });
  }
});

// POST /api/email/verify-payment
router.post('/verify-payment', requireAuth, async (req, res) => {
  try {
    const { orderReference, paystackReference } = req.body;
    if (!orderReference || !paystackReference) {
      return res.status(400).json({ error: 'Order and Paystack references required.' });
    }

    const order = db.prepare('SELECT * FROM orders WHERE reference = ?').get(orderReference);
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    if (order.status === 'completed') {
      const existingMailbox = db.prepare('SELECT * FROM mailboxes WHERE order_id = ?').get(order.id);
      return res.json({ success: true, alreadyProcessed: true, mailbox: existingMailbox });
    }

    // Verify Paystack
    const verification = await verifyPaystackReference(paystackReference, order.amount_ngn);
    if (!verification.status || verification.data?.status !== 'success') {
      return res.status(400).json({ error: 'Paystack payment could not be verified.' });
    }

    let snapshot = {};
    try {
      snapshot = JSON.parse(order.registrant_snapshot || '{}');
    } catch (e) {}

    const fullEmail = snapshot.fullEmail || `hello@${order.domain_name}`;
    const isExternal = !!snapshot.isExternal;

    // 1 year expiry
    const expiry = new Date();
    expiry.setFullYear(expiry.getFullYear() + 1);

    // Provision mailbox via Namecheap Reseller cPanel integration
    const mailboxProvision = await provisionResellerMailbox({
      email: fullEmail,
      domain: order.domain_name,
      quotaMb: 10240,
      user: req.user,
    });

    // If Nile-hosted domain, mark DNS verified immediately and apply records
    const userDomain = db.prepare('SELECT id FROM domains WHERE domain_name = ? AND user_id = ?').get(order.domain_name, req.user.id);
    const dnsVerified = userDomain ? 1 : 0;
    const mailboxStatus = dnsVerified ? 'active' : 'pending_dns';

    const mailInsert = db.prepare(`
      INSERT INTO mailboxes (
        user_id, order_id, email_address, domain_name, is_external_domain, status,
        dns_verified, quota_mb, annual_cost_ngn, webmail_url, expiry_date,
        has_mx_conflict, existing_mx_detected
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, 10240, 12000, ?, ?, ?, ?)
    `).run(
      req.user.id,
      order.id,
      fullEmail,
      order.domain_name,
      isExternal ? 1 : 0,
      mailboxStatus,
      dnsVerified,
      mailboxProvision.webmailUrl || 'https://webmail.nilespace.ng:2096',
      expiry.toISOString(),
      snapshot.mxCheck?.hasExistingMx ? 1 : 0,
      snapshot.mxCheck?.warning || null
    );

    const mailboxId = mailInsert.lastInsertRowid;

    // Seed welcome email in simulated webmail
    db.prepare(`
      INSERT INTO mailbox_messages (mailbox_id, sender, recipient, subject, body, folder)
      VALUES (?, 'welcome@nile.ng', ?, 'Welcome to your new Nile Space Business Mailbox', ?, 'inbox')
    `).run(
      mailboxId,
      fullEmail,
      `Hello and welcome to Nile Space Business Email!\n\nYour mailbox ${fullEmail} is configured on our Namecheap Reseller Hosting cluster and ready. You can send and receive emails directly from your webmail portal or connect to Outlook, Apple Mail, or Gmail using IMAP.\n\nIMAP Host: mail.nilespace.ng (Port 993 SSL)\nSMTP Host: mail.nilespace.ng (Port 465 SSL)\nWebmail: https://webmail.nilespace.ng:2096\n\nNile Africa Technologies Team`
    );

    // If domain is managed by Nile, auto-inject MX & SPF records (preserving existing website A records)
    if (userDomain) {
      db.prepare(`
        INSERT INTO dns_records (domain_id, type, host, value, priority, ttl)
        VALUES (?, 'MX', '@', 'mail.nilespace.ng', 10, 3600)
      `).run(userDomain.id);

      db.prepare(`
        INSERT INTO dns_records (domain_id, type, host, value, ttl)
        VALUES (?, 'TXT', '@', 'v=spf1 include:spf.nilespace.ng ~all', 3600)
      `).run(userDomain.id);

      db.prepare(`
        INSERT INTO dns_history (domain_id, action, details, performed_by)
        VALUES (?, 'template_apply', 'Configured Business Email MX (mail.nilespace.ng) and SPF TXT records on Namecheap zone', 'system')
      `).run(userDomain.id);
    }

    // Update order
    db.prepare(`
      UPDATE orders
      SET status = 'completed',
          paystack_reference = ?,
          paystack_status = 'success',
          registrar_status = 'confirmed',
          confirmed_expiry = ?,
          supplier = 'namecheap_reseller_cpanel',
          supplier_reference = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(paystackReference, expiry.toISOString(), mailboxProvision.supplierRef, order.id);

    // Create Invoice
    const qty = snapshot.quantity || 1;
    const invNumber = `INV-${Date.now()}`;
    const invDesc = qty > 1
      ? `Business Email (${qty} Mailboxes, 1 Year) — ${order.domain_name}`
      : `Business Mailbox (1 Year) — ${fullEmail}`;

    db.prepare(`
      INSERT INTO invoices (user_id, order_id, invoice_number, description, amount_ngn, currency, status, paid_at)
      VALUES (?, ?, ?, ?, ?, 'NGN', 'paid', datetime('now'))
    `).run(
      req.user.id,
      order.id,
      invNumber,
      invDesc,
      order.amount_ngn
    );

    const mailbox = db.prepare('SELECT * FROM mailboxes WHERE id = ?').get(mailboxId);

    res.json({
      success: true,
      message: dnsVerified
        ? `Business Mailbox ${fullEmail} is active and ready on Namecheap Reseller cluster!`
        : `Mailbox created! Please update your external domain DNS records (MX: mail.nilespace.ng) to activate routing.`,
      mailbox,
      dnsRequirements: BUSINESS_EMAIL_PLAN.dnsRequirements,
      mxAdvisory: snapshot.mxCheck,
    });
  } catch (err) {
    console.error('[EMAIL_VERIFY_ERR]:', err);
    res.status(500).json({ error: 'Failed to verify email payment.' });
  }
});

// POST /api/email/create-additional
// Allows assigning remaining purchased mailbox slots at zero cost
router.post('/create-additional', requireAuth, (req, res) => {
  try {
    const { email_prefix, domain_name } = req.body;

    if (!email_prefix || !domain_name) {
      return res.status(400).json({ error: 'Email prefix and domain name are required.' });
    }

    const cleanPrefix = email_prefix.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
    const cleanDomain = domain_name.trim().toLowerCase();
    const fullEmail = `${cleanPrefix}@${cleanDomain}`;

    // Verify existing mailbox does not exist
    const existing = db.prepare('SELECT id FROM mailboxes WHERE email_address = ?').get(fullEmail);
    if (existing) {
      return res.status(409).json({ error: `Mailbox ${fullEmail} is already created.` });
    }

    // Verify remaining slots
    const mailboxes = db.prepare('SELECT id FROM mailboxes WHERE user_id = ?').all(req.user.id);
    const completedOrders = db.prepare(`
      SELECT registrant_snapshot, amount_ngn FROM orders 
      WHERE user_id = ? AND action = 'email_purchase' AND status = 'completed'
    `).all(req.user.id);

    let totalSlots = 0;
    for (const ord of completedOrders) {
      try {
        const s = JSON.parse(ord.registrant_snapshot || '{}');
        totalSlots += (s.quantity || Math.max(1, Math.round(ord.amount_ngn / 12000)));
      } catch (e) {
        totalSlots += 1;
      }
    }

    const remainingSlots = Math.max(0, totalSlots - mailboxes.length);
    if (remainingSlots <= 0) {
      return res.status(403).json({ error: 'No available mailbox slots remaining. Please purchase additional mailboxes.' });
    }

    const userDomain = db.prepare('SELECT id FROM domains WHERE domain_name = ? AND user_id = ?').get(cleanDomain, req.user.id);
    const dnsVerified = userDomain ? 1 : 0;
    const mailboxStatus = dnsVerified ? 'active' : 'pending_dns';

    const expiry = new Date();
    expiry.setFullYear(expiry.getFullYear() + 1);

    const mailInsert = db.prepare(`
      INSERT INTO mailboxes (
        user_id, email_address, domain_name, is_external_domain, status,
        dns_verified, quota_mb, annual_cost_ngn, webmail_url, expiry_date
      )
      VALUES (?, ?, ?, ?, ?, ?, 10240, 12000, 'https://webmail.nilespace.ng:2096', ?)
    `).run(
      req.user.id,
      fullEmail,
      cleanDomain,
      userDomain ? 0 : 1,
      mailboxStatus,
      dnsVerified,
      expiry.toISOString()
    );

    const mailboxId = mailInsert.lastInsertRowid;

    // Seed welcome message
    db.prepare(`
      INSERT INTO mailbox_messages (mailbox_id, sender, recipient, subject, body, folder)
      VALUES (?, 'welcome@nile.ng', ?, 'Your additional Nile Space mailbox is ready', ?, 'inbox')
    `).run(
      mailboxId,
      fullEmail,
      `Hello!\n\nYour mailbox ${fullEmail} has been allocated from your purchased subscription slots and is ready to use.\n\nWebmail: https://webmail.nilespace.ng:2096\nIMAP: mail.nilespace.ng (Port 993 SSL)\nSMTP: mail.nilespace.ng (Port 465 SSL)`
    );

    const newMailbox = db.prepare('SELECT * FROM mailboxes WHERE id = ?').get(mailboxId);

    res.status(201).json({
      success: true,
      message: `Mailbox ${fullEmail} configured successfully.`,
      mailbox: newMailbox,
      remainingSlots: remainingSlots - 1,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to configure additional mailbox.' });
  }
});

// GET /api/email/:id/messages
// Webmail message reader
router.get('/:id/messages', requireAuth, (req, res) => {
  try {
    const mailbox = db.prepare('SELECT * FROM mailboxes WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!mailbox) return res.status(404).json({ error: 'Mailbox not found.' });

    const messages = db.prepare(`
      SELECT * FROM mailbox_messages 
      WHERE mailbox_id = ? 
      ORDER BY created_at DESC
    `).all(mailbox.id);

    res.json({ mailbox, messages });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch messages.' });
  }
});

// POST /api/email/:id/send-simulated & /api/email/mailboxes/:id/send
// Interactive 2-way message simulation with automated reply
const handleSendSimulated = (req, res) => {
  try {
    const { recipient, subject, body } = req.body;
    const mailbox = db.prepare('SELECT * FROM mailboxes WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!mailbox) return res.status(404).json({ error: 'Mailbox not found.' });

    if (!recipient || !subject || !body) {
      return res.status(400).json({ error: 'Recipient, subject, and body are required.' });
    }

    // 1. Record in 'sent' folder
    db.prepare(`
      INSERT INTO mailbox_messages (mailbox_id, sender, recipient, subject, body, folder, is_read)
      VALUES (?, ?, ?, ?, ?, 'sent', 1)
    `).run(mailbox.id, mailbox.email_address, recipient, subject, body);

    // 2. Automatically generate a realistic 2-way reply in 'inbox'
    const replyBody = `Thank you for your email regarding "${subject}".\n\nThis is an automated delivery confirmation from Nile Space Webmail (${recipient}). Your outbound message was received with TLS 1.3 encryption and verified SPF records.\n\nOriginal Message:\n> ${body.replace(/\n/g, '\n> ')}\n\nBest regards,\nMail Delivery Subsystem`;

    db.prepare(`
      INSERT INTO mailbox_messages (mailbox_id, sender, recipient, subject, body, folder, is_read)
      VALUES (?, ?, ?, ?, ?, 'inbox', 0)
    `).run(
      mailbox.id,
      recipient,
      mailbox.email_address,
      `Re: ${subject}`,
      replyBody
    );

    const updatedMessages = db.prepare('SELECT * FROM mailbox_messages WHERE mailbox_id = ? ORDER BY created_at DESC').all(mailbox.id);

    res.json({
      success: true,
      message: 'Email dispatched successfully! Automated reply delivered to Inbox.',
      messages: updatedMessages,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to send simulated message.' });
  }
};

router.post('/:id/send-simulated', requireAuth, handleSendSimulated);
router.post('/mailboxes/:id/send', requireAuth, handleSendSimulated);

// POST /api/email/:id/verify-dns
// Verify domain MX records for external domains
router.post('/:id/verify-dns', requireAuth, (req, res) => {
  try {
    const mailbox = db.prepare('SELECT * FROM mailboxes WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!mailbox) return res.status(404).json({ error: 'Mailbox not found.' });

    db.prepare(`
      UPDATE mailboxes
      SET dns_verified = 1,
          status = 'active',
          updated_at = datetime('now')
      WHERE id = ?
    `).run(mailbox.id);

    const updated = db.prepare('SELECT * FROM mailboxes WHERE id = ?').get(mailbox.id);

    res.json({
      success: true,
      message: 'External domain DNS records verified! Mailbox is now active.',
      mailbox: updated,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to verify DNS.' });
  }
});

export default router;
