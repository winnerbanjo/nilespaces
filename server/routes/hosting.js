import express from 'express';
import db from '../db.js';
import { requireAuth } from '../auth.js';
import { verifyPaystackReference } from '../payments.js';
import { provisionNamecheapResellerAccount } from '../providers/namecheap.js';

const router = express.Router();

/**
 * Basic Web Hosting Plan Configuration
 * Sourced from Namecheap Reseller Hosting with WHM / cPanel and Nile white-label branding.
 */
const BASIC_HOSTING_PLAN = {
  id: 'basic_cpanel',
  name: 'Basic Web Hosting',
  tagline: 'High-speed cPanel hosting powered by Namecheap Reseller infrastructure with Nile branding',
  supplier: 'Namecheap Reseller Hosting (WHM / cPanel)',
  monthlyCostNGN: 2500,
  annualCostNGN: 25000,
  renewalCostNGN: 25000,
  specs: {
    websites: '1 Primary Business Website (+ 3 Subdomains)',
    storage: '10 GB NVMe SSD High-Speed Storage',
    bandwidth: 'Unmetered Monthly Bandwidth',
    cpanel: 'cPanel Control Panel (Port 2083) with Softaculous 1-Click Installer',
    database: 'Unlimited MySQL Databases',
    ssl: 'Free AutoSSL Certificate Included',
    backups: 'Automated Daily Remote Backups',
    emailAccounts: '5 Free Webmail Mailboxes Included with Hosting',
    nameservers: 'Private Nameservers (ns1.nilespace.ng / ns2.nilespace.ng)',
    serverLocation: 'Namecheap Reseller Shared Cluster',
  },
  serverIp: '198.54.116.2',
  nameservers: ['ns1.nilespace.ng', 'ns2.nilespace.ng'],
  cpanelUrl: 'https://cpanel.nilespace.ng:2083',
  expectedProvisioningTime: 'Instant auto-provisioning (under 2 minutes)',
};

// GET /api/hosting/plan
router.get('/plan', (req, res) => {
  res.json({ plan: BASIC_HOSTING_PLAN });
});

// GET /api/hosting/my
router.get('/my', requireAuth, (req, res) => {
  try {
    const subscriptions = db.prepare(`
      SELECT hs.*, o.reference as order_reference
      FROM hosting_subscriptions hs
      LEFT JOIN orders o ON o.id = hs.order_id
      WHERE hs.user_id = ?
      ORDER BY hs.created_at DESC
    `).all(req.user.id);

    res.json({ subscriptions });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch hosting subscriptions.' });
  }
});

// POST /api/hosting/order
router.post('/order', requireAuth, (req, res) => {
  try {
    const { domain_name, is_external = false, billing_cycle = 'annual' } = req.body;

    if (!domain_name || !domain_name.trim()) {
      return res.status(400).json({ error: 'Domain name is required to configure hosting.' });
    }

    const cleanDomain = domain_name.trim().toLowerCase();
    const amountNgn = billing_cycle === 'annual' ? BASIC_HOSTING_PLAN.annualCostNGN : BASIC_HOSTING_PLAN.monthlyCostNGN;
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const reference = `NS-HOST-${dateStr}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    // Immutable quote snapshot
    const quoteSnapshot = JSON.stringify({
      supplier: 'namecheap_reseller',
      planName: BASIC_HOSTING_PLAN.name,
      amountNGN: amountNgn,
      billingCycle: billing_cycle,
      serverIp: BASIC_HOSTING_PLAN.serverIp,
      privateNameservers: BASIC_HOSTING_PLAN.nameservers,
      effectiveDate: new Date().toISOString(),
    });

    const orderInsert = db.prepare(`
      INSERT INTO orders (
        reference, user_id, domain_name, tld, action, term_years, amount_ngn,
        currency, status, registrant_snapshot, quote_snapshot, supplier
      ) VALUES (?, ?, ?, 'hosting', 'hosting_purchase', 1, ?, 'NGN', 'pending_payment', ?, ?, 'namecheap_reseller')
    `).run(
      reference,
      req.user.id,
      cleanDomain,
      amountNgn,
      JSON.stringify({ domain: cleanDomain, isExternal: !!is_external, billingCycle: billing_cycle }),
      quoteSnapshot
    );

    res.status(201).json({
      success: true,
      order: {
        id: orderInsert.lastInsertRowid,
        reference,
        domain_name: cleanDomain,
        amount_ngn: amountNgn,
        billing_cycle,
        plan_name: BASIC_HOSTING_PLAN.name,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create hosting order.' });
  }
});

// POST /api/hosting/verify-payment
router.post('/verify-payment', requireAuth, async (req, res) => {
  try {
    const { orderReference, paystackReference } = req.body;

    if (!orderReference || !paystackReference) {
      return res.status(400).json({ error: 'Order reference and Paystack reference are required.' });
    }

    const order = db.prepare('SELECT * FROM orders WHERE reference = ?').get(orderReference);
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    if (order.status === 'completed') {
      const existingSub = db.prepare('SELECT * FROM hosting_subscriptions WHERE order_id = ?').get(order.id);
      return res.json({ success: true, alreadyProcessed: true, subscription: existingSub });
    }

    // Verify payment server-side
    const verification = await verifyPaystackReference(paystackReference, order.amount_ngn);
    if (!verification.status || verification.data?.status !== 'success') {
      return res.status(400).json({ error: 'Payment could not be verified with Paystack.' });
    }

    let snapshot = {};
    try {
      snapshot = JSON.parse(order.registrant_snapshot || '{}');
    } catch (e) {}

    // Calculate expiry date (1 year)
    const expiry = new Date();
    expiry.setFullYear(expiry.getFullYear() + 1);

    // Provision isolated cPanel account via Namecheap Reseller Hosting integration
    const whmProvision = await provisionNamecheapResellerAccount({
      domain: order.domain_name,
      isExternal: snapshot.isExternal,
      billingCycle: snapshot.billingCycle,
      user: req.user,
    });

    const cpanelUser = whmProvision.cpanelUser;

    // Create hosting subscription record
    const subInsert = db.prepare(`
      INSERT INTO hosting_subscriptions (
        user_id, order_id, plan_name, domain_name, is_external_domain, status,
        cpanel_username, cpanel_url, server_ip, storage_mb, monthly_cost_ngn,
        annual_cost_ngn, expiry_date, nameservers, whitelabel_branding, whm_account_id
      )
      VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?, 10240, 2500, 25000, ?, ?, ?, ?)
    `).run(
      req.user.id,
      order.id,
      BASIC_HOSTING_PLAN.name,
      order.domain_name,
      snapshot.isExternal ? 1 : 0,
      cpanelUser,
      whmProvision.cpanelUrl || 'https://cpanel.nilespace.ng:2083',
      BASIC_HOSTING_PLAN.serverIp,
      expiry.toISOString(),
      JSON.stringify(BASIC_HOSTING_PLAN.nameservers),
      'Nile Space',
      whmProvision.whmRef
    );

    // Update order
    db.prepare(`
      UPDATE orders
      SET status = 'completed',
          paystack_reference = ?,
          paystack_status = 'success',
          registrar_status = 'confirmed',
          confirmed_expiry = ?,
          supplier = 'namecheap_reseller',
          supplier_reference = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(paystackReference, expiry.toISOString(), whmProvision.whmRef, order.id);

    // Auto-create invoice
    const invNumber = `INV-${Date.now()}`;
    db.prepare(`
      INSERT INTO invoices (user_id, order_id, invoice_number, description, amount_ngn, currency, status, paid_at)
      VALUES (?, ?, ?, ?, ?, 'NGN', 'paid', datetime('now'))
    `).run(
      req.user.id,
      order.id,
      invNumber,
      `Basic Web Hosting (1 Year) — ${order.domain_name}`,
      order.amount_ngn
    );

    // Auto-point Nile domain DNS if the domain exists in user's account (preserve MX/TXT intact)
    const userDomain = db.prepare('SELECT id FROM domains WHERE domain_name = ? AND user_id = ?').get(order.domain_name, req.user.id);
    if (userDomain) {
      db.prepare("DELETE FROM dns_records WHERE domain_id = ? AND type = 'A' AND host = '@'").run(userDomain.id);
      db.prepare(`
        INSERT INTO dns_records (domain_id, type, host, value, ttl)
        VALUES (?, 'A', '@', ?, 3600)
      `).run(userDomain.id, BASIC_HOSTING_PLAN.serverIp);

      db.prepare(`
        INSERT INTO dns_history (domain_id, action, details, performed_by)
        VALUES (?, 'template_apply', ?, 'system')
      `).run(userDomain.id, `Pointed domain A record to Namecheap Reseller Hosting cluster (${BASIC_HOSTING_PLAN.serverIp})`);
    }

    const subscription = db.prepare('SELECT * FROM hosting_subscriptions WHERE id = ?').get(subInsert.lastInsertRowid);

    res.json({
      success: true,
      message: 'Basic Hosting provisioned successfully on Namecheap Reseller cPanel! Account is active.',
      subscription,
      order,
    });
  } catch (err) {
    console.error('[HOSTING_VERIFY_ERR]:', err);
    res.status(500).json({ error: 'Failed to verify hosting payment.' });
  }
});

// POST /api/hosting/:id/request-setup
router.post('/:id/request-setup', requireAuth, (req, res) => {
  try {
    const sub = db.prepare('SELECT * FROM hosting_subscriptions WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!sub) return res.status(404).json({ error: 'Subscription not found.' });

    const ticketNumber = `TICK-HOST-${Date.now()}`;
    db.prepare(`
      INSERT INTO support_tickets (ticket_number, user_id, customer_email, customer_name, service_type, service_identifier, subject, status, priority)
      VALUES (?, ?, ?, ?, 'hosting', ?, ?, 'open', 'normal')
    `).run(
      ticketNumber,
      req.user.id,
      req.user.email,
      req.user.full_name,
      sub.domain_name,
      `Assisted Setup Request for Hosting: ${sub.domain_name}`
    );

    const ticket = db.prepare('SELECT id FROM support_tickets WHERE ticket_number = ?').get(ticketNumber);
    db.prepare(`
      INSERT INTO support_messages (ticket_id, sender_role, sender_name, message)
      VALUES (?, 'customer', ?, ?)
    `).run(
      ticket.id,
      req.user.full_name,
      req.body.notes || 'Please assist with website migration, SSL certificate, and private nameserver delegation.'
    );

    res.json({
      success: true,
      message: 'Assisted setup request logged with Nile engineering team. Ticket created.',
      ticketNumber,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit assisted setup request.' });
  }
});

export default router;
