import express from 'express';
import crypto from 'crypto';
import db from '../db.js';
import { requireAuth } from '../auth.js';
import { processOrderPayment, getPaystackConfig } from '../payments.js';

const router = express.Router();

// Helper to generate unique order reference
const generateOrderReference = () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `NS-${dateStr}-${randomPart}`;
};

/**
 * GET /api/payments/config
 * Returns Paystack client config (public key, mode)
 */
router.get('/config', (req, res) => {
  res.json(getPaystackConfig());
});

/**
 * POST /api/payments/create-order
 * Initiates an order for registration or renewal.
 * Validates price in price book and creates pending order in database.
 */
router.post('/create-order', requireAuth, (req, res) => {
  try {
    const { domain, action = 'register', termYears = 1, registrant } = req.body;

    if (!domain) {
      return res.status(400).json({ error: 'Domain name is required.' });
    }

    const cleanDomain = domain.trim().toLowerCase();
    const parts = cleanDomain.split('.');
    const tld = parts.length > 2 && parts.slice(-2).join('.') === 'com.ng' 
      ? '.com.ng' 
      : `.${parts[parts.length - 1]}`;

    if (!tld) {
      return res.status(400).json({ error: 'Invalid domain format.' });
    }

    // Verify price in price book
    const pricing = db.prepare('SELECT * FROM price_book WHERE tld = ? COLLATE NOCASE').get(tld);
    if (!pricing || pricing.enabled !== 1 || pricing.status !== 'active') {
      return res.status(400).json({ 
        unsupportedProvider: true,
        error: `Direct registration for ${tld} is not available on Namecheap infrastructure. You can connect your existing Nigerian domain to Nile Space Basic Hosting or Business Email.` 
      });
    }

    const amountNgn = action === 'renew' ? pricing.retail_renew_ngn : pricing.retail_register_ngn;
    const reference = generateOrderReference();

    // Create immutable quote snapshot so future exchange rate or supplier price changes never alter this order
    const quoteSnapshot = JSON.stringify({
      supplier: pricing.supplier || 'namecheap',
      supplierCostUSD: pricing.supplier_cost_usd,
      supplierFeesUSD: pricing.supplier_fees_usd,
      conversionRateUSDNGN: pricing.conversion_rate_usd_ngn,
      supplierCostNGN: pricing.supplier_cost_ngn,
      marginNGN: pricing.margin_ngn,
      retailRegisterNGN: pricing.retail_register_ngn,
      retailRenewNGN: pricing.retail_renew_ngn,
      amountNGN: amountNgn,
      currency: 'NGN',
      termYears,
      effectiveDate: pricing.effective_date || new Date().toISOString(),
    });

    // Snapshot registrant info
    const registrantSnapshot = JSON.stringify({
      full_name: registrant?.full_name || req.user.full_name,
      email: registrant?.email || req.user.email,
      phone: registrant?.phone || req.user.phone || '+2348030001122',
      address: registrant?.address || req.user.address || 'Victoria Island',
      city: registrant?.city || req.user.city || 'Lagos',
      state: registrant?.state || req.user.state || 'Lagos',
      postal_code: registrant?.postal_code || req.user.postal_code || '100001',
      country: registrant?.country || 'NG',
      nameservers: registrant?.nameservers || ['dns1.registrar-servers.com', 'dns2.registrar-servers.com'],
    });

    db.prepare(`
      INSERT INTO orders (
        reference, user_id, domain_name, tld, action, term_years, amount_ngn, currency,
        status, registrant_snapshot, quote_snapshot, supplier
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'NGN', 'pending_payment', ?, ?, 'namecheap')
    `).run(reference, req.user.id, cleanDomain, tld, action, termYears, amountNgn, registrantSnapshot, quoteSnapshot);

    const order = db.prepare('SELECT * FROM orders WHERE reference = ?').get(reference);

    res.status(201).json({
      success: true,
      order: {
        reference: order.reference,
        domain_name: order.domain_name,
        tld: order.tld,
        action: order.action,
        term_years: order.term_years,
        amount_ngn: order.amount_ngn,
        currency: order.currency,
        status: order.status,
      },
      registrant: JSON.parse(registrantSnapshot),
    });
  } catch (err) {
    console.error('[CREATE_ORDER_ERROR]:', err);
    res.status(500).json({ error: 'Failed to create domain order.' });
  }
});

/**
 * POST /api/payments/verify
 * Server-side payment verification and idempotent fulfillment
 */
router.post('/verify', requireAuth, async (req, res) => {
  try {
    const { orderReference, paystackReference, simulateScenario } = req.body;

    if (!orderReference || !paystackReference) {
      return res.status(400).json({ error: 'Order reference and Paystack reference are required.' });
    }

    const order = db.prepare('SELECT * FROM orders WHERE reference = ?').get(orderReference);
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    if (order.user_id !== req.user.id && req.user.role !== 'staff' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized to verify this order.' });
    }

    const result = await processOrderPayment({
      orderReference,
      paystackReference,
      simulatedScenario: simulateScenario || null,
    });

    res.json(result);
  } catch (err) {
    console.error('[PAYMENT_VERIFY_ROUTE_ERROR]:', err);
    res.status(400).json({ error: err.message });
  }
});

/**
 * GET /api/payments/order/:reference
 * Fetch live order and payment status
 */
router.get('/order/:reference', requireAuth, (req, res) => {
  try {
    const order = db.prepare('SELECT * FROM orders WHERE reference = ?').get(req.params.reference);
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    if (order.user_id !== req.user.id && req.user.role !== 'staff' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied.' });
    }

    // If support case exists
    const supportCase = db.prepare('SELECT * FROM support_cases WHERE order_id = ?').get(order.id);

    res.json({ order, supportCase });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve order status.' });
  }
});

/**
 * POST /api/payments/webhook
 * Paystack Webhook Handler with HMAC signature validation and idempotent processing
 */
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
    const signature = req.headers['x-paystack-signature'];

    let event;
    if (paystackSecret && signature) {
      const hash = crypto
        .createHmac('sha512', paystackSecret)
        .update(req.body)
        .digest('hex');

      if (hash !== signature) {
        console.warn('[WEBHOOK_INVALID_SIGNATURE] Rejecting untrusted webhook.');
        return res.status(400).send('Invalid signature');
      }
      event = JSON.parse(req.body.toString());
    } else {
      // In development / test mode
      event = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    }

    if (event && event.event === 'charge.success') {
      const tx = event.data;
      const paystackRef = tx.reference;
      // Look up order by reference stored in metadata or by paystack_reference
      const orderRef = tx.metadata?.order_reference || tx.reference;

      console.log(`[WEBHOOK_CHARGE_SUCCESS] Processing Paystack reference ${paystackRef} for order ${orderRef}`);

      const order = db.prepare('SELECT * FROM orders WHERE reference = ? OR paystack_reference = ?').get(orderRef, paystackRef);
      if (order) {
        await processOrderPayment({
          orderReference: order.reference,
          paystackReference: paystackRef,
        });
      }
    }

    res.status(200).send('Webhook received and handled');
  } catch (err) {
    console.error('[WEBHOOK_ERROR]:', err.message);
    res.status(500).send('Internal webhook handler error');
  }
});

export default router;
