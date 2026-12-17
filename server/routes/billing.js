import express from 'express';
import db from '../db.js';
import { requireAuth } from '../auth.js';

const router = express.Router();

// GET /api/billing/summary
router.get('/summary', requireAuth, (req, res) => {
  try {
    const invoices = db.prepare(`
      SELECT i.*, o.reference as order_reference, o.status as order_status, o.paystack_reference, o.refund_status
      FROM invoices i
      LEFT JOIN orders o ON o.id = i.order_id
      WHERE i.user_id = ?
      ORDER BY i.created_at DESC
    `).all(req.user.id);

    const pendingOrders = db.prepare(`
      SELECT o.*
      FROM orders o
      WHERE o.user_id = ? AND o.status IN ('pending_payment', 'paid_confirming')
      ORDER BY o.created_at DESC
    `).all(req.user.id);

    const refundCases = db.prepare(`
      SELECT sc.*, o.amount_ngn
      FROM support_cases sc
      JOIN orders o ON o.id = sc.order_id
      WHERE sc.user_id = ?
      ORDER BY sc.created_at DESC
    `).all(req.user.id);

    res.json({
      invoices,
      pendingOrders,
      refundCases,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch billing records.' });
  }
});

export default router;
