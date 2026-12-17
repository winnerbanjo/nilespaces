import express from 'express';
import db from '../db.js';
import { requireStaff } from '../auth.js';
import { getNamecheapProviderStatus } from '../providers/namecheap.js';
import { getRegistrarCredentialsStatus } from '../registrar.js';
import { getPaystackConfig } from '../payments.js';

const router = express.Router();

// Require staff privileges for all routes here
router.use(requireStaff);

/**
 * GET /api/staff/orders?q=...
 * Searchable by domain or payment reference.
 * Returns amount paid, payment status, registrar status, supplier reference,
 * confirmed expiry, refund status, last update.
 */
router.get('/orders', (req, res) => {
  try {
    const q = (req.query.q || '').trim().toLowerCase();

    let query = `
      SELECT o.*, u.email as customer_email, u.full_name as customer_name
      FROM orders o
      JOIN users u ON u.id = o.user_id
    `;
    const params = [];

    if (q) {
      query += `
        WHERE o.domain_name LIKE ?
           OR o.paystack_reference LIKE ?
           OR o.reference LIKE ?
           OR u.email LIKE ?
      `;
      const searchParam = `%${q}%`;
      params.push(searchParam, searchParam, searchParam, searchParam);
    }

    query += ' ORDER BY o.updated_at DESC LIMIT 100';

    const orders = db.prepare(query).all(...params);
    res.json({ orders });
  } catch (err) {
    console.error('[STAFF_ORDERS_ERROR]:', err);
    res.status(500).json({ error: 'Failed to retrieve orders.' });
  }
});

/**
 * GET /api/staff/queue
 * Queue of paid orders still awaiting confirmation
 */
router.get('/queue', (req, res) => {
  try {
    const queue = db.prepare(`
      SELECT o.*, u.email as customer_email, u.full_name as customer_name
      FROM orders o
      JOIN users u ON u.id = o.user_id
      WHERE o.status = 'paid_confirming'
         OR o.registrar_status = 'timeout'
      ORDER BY o.created_at ASC
    `).all();

    res.json({ queue });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch confirmation queue.' });
  }
});

/**
 * GET /api/staff/cases
 * List support & refund cases
 */
router.get('/cases', (req, res) => {
  try {
    const cases = db.prepare(`
      SELECT sc.*, o.reference as order_reference, o.amount_ngn
      FROM support_cases sc
      LEFT JOIN orders o ON o.id = sc.order_id
      ORDER BY sc.updated_at DESC
    `).all();

    res.json({ cases });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch cases.' });
  }
});

/**
 * POST /api/staff/cases/:id/action
 * Update case or process refund note
 */
router.post('/cases/:id/action', (req, res) => {
  try {
    const caseId = req.params.id;
    const { status, staff_notes, refund_processed } = req.body;

    const existingCase = db.prepare('SELECT * FROM support_cases WHERE id = ?').get(caseId);
    if (!existingCase) {
      return res.status(404).json({ error: 'Case not found.' });
    }

    db.prepare(`
      UPDATE support_cases
      SET status = COALESCE(?, status),
          staff_notes = COALESCE(?, staff_notes),
          updated_at = datetime('now')
      WHERE id = ?
    `).run(status, staff_notes, caseId);

    // If refund was executed
    if (refund_processed && existingCase.order_id) {
      db.prepare(`
        UPDATE orders
        SET refund_status = 'processed',
            status = 'refunded',
            updated_at = datetime('now')
        WHERE id = ?
      `).run(existingCase.order_id);
    }

    // Audit log
    db.prepare(`
      INSERT INTO audit_logs (event_type, reference, details)
      VALUES (?, ?, ?)
    `).run('STAFF_CASE_ACTION', existingCase.case_number, JSON.stringify({
      staffId: req.user.id,
      status,
      staff_notes,
      refund_processed: !!refund_processed,
    }));

    const updated = db.prepare('SELECT * FROM support_cases WHERE id = ?').get(caseId);
    res.json({ success: true, case: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update case.' });
  }
});

/**
 * GET /api/staff/pricing
 * Nile Price Book
 */
router.get('/pricing', (req, res) => {
  try {
    const pricing = db.prepare('SELECT * FROM price_book ORDER BY tld ASC').all();
    res.json({ pricing });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch price book.' });
  }
});

/**
 * PUT /api/staff/pricing/:tld
 * Allows staff to pause purchases for an extension or update costs/retail prices
 */
router.put('/pricing/:tld', (req, res) => {
  try {
    const tld = req.params.tld.toLowerCase();
    const { enabled, supplier_cost_ngn, retail_register_ngn, retail_renew_ngn, status, note } = req.body;

    const existing = db.prepare('SELECT * FROM price_book WHERE tld = ? COLLATE NOCASE').get(tld);
    if (!existing) {
      return res.status(404).json({ error: `TLD ${tld} not found in price book.` });
    }

    db.prepare(`
      UPDATE price_book
      SET enabled = COALESCE(?, enabled),
          supplier_cost_ngn = COALESCE(?, supplier_cost_ngn),
          retail_register_ngn = COALESCE(?, retail_register_ngn),
          retail_renew_ngn = COALESCE(?, retail_renew_ngn),
          status = COALESCE(?, status),
          note = COALESCE(?, note),
          updated_at = datetime('now')
      WHERE tld = ? COLLATE NOCASE
    `).run(
      enabled !== undefined ? (enabled ? 1 : 0) : null,
      supplier_cost_ngn,
      retail_register_ngn,
      retail_renew_ngn,
      status,
      note,
      tld
    );

    // Audit log
    db.prepare(`
      INSERT INTO audit_logs (event_type, reference, details)
      VALUES (?, ?, ?)
    `).run('PRICE_BOOK_UPDATED', tld, JSON.stringify({
      staffEmail: req.user.email,
      enabled,
      status,
      retail_register_ngn,
      supplier_cost_ngn
    }));

    const updated = db.prepare('SELECT * FROM price_book WHERE tld = ? COLLATE NOCASE').get(tld);
    res.json({ success: true, pricing: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update pricing.' });
  }
});

/**
 * GET /api/staff/credentials
 * Server-side credentials status report
 */
router.get('/credentials', (req, res) => {
  const namecheapStatus = getNamecheapProviderStatus();
  const paystackConfig = getPaystackConfig();

  res.json({
    namecheap: namecheapStatus,
    registrar: {
      provider: 'Namecheap',
      isLiveConfigured: namecheapStatus.domainsApi.isLiveConfigured,
      activeMode: namecheapStatus.activeMode,
      apiUrl: namecheapStatus.domainsApi.endpoint,
      username: namecheapStatus.domainsApi.apiUser,
      clientIp: namecheapStatus.domainsApi.clientIp,
      supportedTlds: namecheapStatus.domainsApi.supportedTlds,
      unsupportedTlds: namecheapStatus.domainsApi.unsupportedTlds,
      commercialCoverage: namecheapStatus.domainsApi.commercialAudit,
      whmReseller: namecheapStatus.resellerHosting,
      decommissioned: namecheapStatus.decommissionedProviders,
    },
    paystack: {
      isConfigured: paystackConfig.isConfigured,
      isLive: paystackConfig.isLive,
      mode: paystackConfig.mode,
      publicKeyConfigured: !!paystackConfig.publicKey,
    },
    systemEnvironment: process.env.NODE_ENV || 'development',
    serverTimestamp: new Date().toISOString(),
  });
});

export default router;
