import express from 'express';
import db from '../db.js';
import { requireAuth, optionalAuth } from '../auth.js';

const router = express.Router();

const SETUP_GUIDES = [
  {
    id: 'connect_website_cpanel',
    title: 'Connecting your domain to Nile Basic Web Hosting',
    category: 'Hosting & DNS',
    summary: 'Point your Nile or external domain to your cPanel hosting server using standard A and CNAME records.',
    steps: [
      'In your Nile Space account, navigate to My domains → DNS records.',
      'Check that the @ (root) record has Type A pointing to IP 102.130.112.44.',
      'Verify that the www record is a CNAME pointing to @.',
      'Log in to cPanel via your Hosting tab to upload files or install WordPress with 1-click installer.',
    ],
  },
  {
    id: 'verify_domain_txt',
    title: 'Verifying domain ownership with a TXT record',
    category: 'Verification & Security',
    summary: 'How to add a TXT verification string required by Google Workspace, Microsoft 365, or Nile Space.',
    steps: [
      'Open your domain page and switch to the DNS records tab.',
      'Click "+ Add record" and choose TXT from the record type dropdown.',
      'Leave Host as @ (or enter the specific subdomain if requested, e.g. _verify).',
      'Paste your verification string into the Value field and click Save.',
      'Return to your provider dashboard and click "Verify". TXT records typically propagate in 5–15 minutes.',
    ],
  },
  {
    id: 'setup_business_email_dns',
    title: 'Setting up DNS records for Nile Business Email',
    category: 'Email',
    summary: 'Required MX, SPF, and DKIM records to ensure 100% email deliverability and avoid spam folders.',
    steps: [
      'Ensure authoritative DNS has Type MX for host @ pointing to mail.nilespace.ng with Priority 10.',
      'Add Type TXT for host @ with value: v=spf1 include:spf.nilespace.ng ~all.',
      'If using an external DNS provider (like Cloudflare or GoDaddy), copy these records from your Mailbox Setup tab.',
      'Once saved, click "Verify DNS" in your Nile Space email dashboard to enable immediate routing.',
    ],
  },
  {
    id: 'nameserver_propagation',
    title: 'Nameservers and DNS propagation timeline in Nigeria',
    category: 'Domains',
    summary: 'Understanding DNS cache, TTL, and what to expect after updating nameservers.',
    steps: [
      'When you change nameservers, your update is submitted directly to NiRA (.ng) or ICANN root registry.',
      'Global ISP resolvers cache records based on the previous TTL, usually taking between 2 and 24 hours to update everywhere.',
      'Your existing website and email continue functioning on the old servers until local caches expire.',
    ],
  },
];

// GET /api/support/guides
router.get('/guides', (req, res) => {
  res.json({ guides: SETUP_GUIDES });
});

// GET /api/support/tickets
router.get('/tickets', requireAuth, (req, res) => {
  try {
    const tickets = db.prepare(`
      SELECT st.*,
        (SELECT COUNT(*) FROM support_messages sm WHERE sm.ticket_id = st.id) as message_count,
        (SELECT sm.message FROM support_messages sm WHERE sm.ticket_id = st.id ORDER BY sm.created_at DESC LIMIT 1) as last_message,
        (SELECT sm.created_at FROM support_messages sm WHERE sm.ticket_id = st.id ORDER BY sm.created_at DESC LIMIT 1) as last_reply_at
      FROM support_tickets st
      WHERE st.user_id = ?
      ORDER BY st.updated_at DESC
    `).all(req.user.id);

    res.json({ tickets });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch tickets.' });
  }
});

// GET /api/support/tickets/:ticketNumber
router.get('/tickets/:ticketNumber', requireAuth, (req, res) => {
  try {
    const ticket = db.prepare(`
      SELECT * FROM support_tickets
      WHERE ticket_number = ? AND user_id = ?
    `).get(req.params.ticketNumber, req.user.id);

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found.' });
    }

    const messages = db.prepare(`
      SELECT * FROM support_messages
      WHERE ticket_id = ?
      ORDER BY created_at ASC
    `).all(ticket.id);

    res.json({ ticket, messages });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch ticket thread.' });
  }
});

// POST /api/support/tickets
router.post('/tickets', optionalAuth, (req, res) => {
  try {
    const {
      service_type = 'general',
      service_identifier = '',
      subject,
      message,
      email,
      name,
      priority = 'normal',
    } = req.body;

    if (!subject || !message) {
      return res.status(400).json({ error: 'Subject and message are required.' });
    }

    const customerEmail = req.user?.email || email;
    const customerName = req.user?.full_name || name || 'Customer';

    if (!customerEmail) {
      return res.status(400).json({ error: 'Customer email address is required.' });
    }

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const ticketNumber = `TICK-${dateStr}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const insert = db.prepare(`
      INSERT INTO support_tickets (
        ticket_number, user_id, customer_email, customer_name,
        service_type, service_identifier, subject, status, priority
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?)
    `).run(
      ticketNumber,
      req.user?.id || null,
      customerEmail,
      customerName,
      service_type,
      service_identifier,
      subject,
      priority
    );

    const ticketId = insert.lastInsertRowid;

    // Add initial message
    db.prepare(`
      INSERT INTO support_messages (ticket_id, sender_role, sender_name, message)
      VALUES (?, 'customer', ?, ?)
    `).run(ticketId, customerName, message);

    // Auto-generate realistic acknowledgement response from Nile support engineering
    const staffReply = `Hello ${customerName.split(' ')[0]},\n\nThank you for reaching out to Nile Space Support. We have received your request regarding ${service_identifier ? `"${service_identifier}"` : 'your account'}.\n\nAn engineering specialist has been assigned to this ticket and is reviewing your configuration. If DNS propagation or cPanel provisioning is involved, our systems will perform a background check automatically.\n\nBest regards,\nNile Support Engineering (Lagos, Nigeria)`;

    db.prepare(`
      INSERT INTO support_messages (ticket_id, sender_role, sender_name, message)
      VALUES (?, 'staff', 'Nile Technical Desk', ?)
    `).run(ticketId, staffReply);

    const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId);

    res.status(201).json({
      success: true,
      message: 'Support ticket opened successfully.',
      ticket,
      ticketNumber,
    });
  } catch (err) {
    console.error('[SUPPORT_TICKET_ERR]:', err);
    res.status(500).json({ error: 'Failed to create support ticket.' });
  }
});

// POST /api/support/tickets/:ticketNumber/reply
router.post('/tickets/:ticketNumber/reply', requireAuth, (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Reply message cannot be empty.' });
    }

    const ticket = db.prepare(`
      SELECT * FROM support_tickets
      WHERE ticket_number = ? AND user_id = ?
    `).get(req.params.ticketNumber, req.user.id);

    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });

    db.prepare(`
      INSERT INTO support_messages (ticket_id, sender_role, sender_name, message)
      VALUES (?, 'customer', ?, ?)
    `).run(ticket.id, req.user.full_name, message.trim());

    db.prepare(`
      UPDATE support_tickets
      SET status = 'open',
          updated_at = datetime('now')
      WHERE id = ?
    `).run(ticket.id);

    const messages = db.prepare(`
      SELECT * FROM support_messages
      WHERE ticket_id = ?
      ORDER BY created_at ASC
    `).all(ticket.id);

    res.json({
      success: true,
      message: 'Reply posted to ticket thread.',
      messages,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to post reply.' });
  }
});

export default router;
