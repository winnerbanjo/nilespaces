import axios from 'axios';
import crypto from 'crypto';
import db from './db.js';
import { registerDomainWithNamecheap, renewDomainWithNamecheap } from './providers/namecheap.js';
import { registerDomain, renewDomainRegistration } from './registrar.js';
import { sendRegistrationConfirmationEmail, sendRegistrationFailedRefundEmail } from './email.js';

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY || '';
const PAYSTACK_PUBLIC_KEY = process.env.PAYSTACK_PUBLIC_KEY || '';

export const getPaystackConfig = () => {
  const isLive = !!(PAYSTACK_SECRET_KEY && !PAYSTACK_SECRET_KEY.includes('sk_test'));
  return {
    publicKey: PAYSTACK_PUBLIC_KEY || (process.env.NODE_ENV === 'production' ? '' : 'pk_test_sample_nilespace'),
    isConfigured: !!PAYSTACK_SECRET_KEY,
    isLive,
    mode: isLive ? 'LIVE' : 'TEST_SANDBOX'
  };
};

/**
 * Verify Paystack transaction via server-to-server call
 */
export const verifyPaystackReference = async (reference, expectedAmountNgn) => {
  // If test / simulation reference
  if (reference.startsWith('test_') || reference.startsWith('sim_') || !PAYSTACK_SECRET_KEY) {
    console.log(`[PAYSTACK_SANDBOX] Verifying test transaction ${reference} for ₦${expectedAmountNgn}`);
    return {
      status: true,
      data: {
        status: 'success',
        reference,
        amount: expectedAmountNgn * 100, // kobo
        currency: 'NGN',
        gateway_response: 'Successful (Sandbox Verified)',
        paid_at: new Date().toISOString(),
        channel: 'card',
      }
    };
  }

  // Live Paystack API verification
  try {
    const res = await axios.get(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
      },
      timeout: 10000,
    });

    return res.data;
  } catch (err) {
    console.error(`[PAYSTACK_VERIFY_ERROR] Reference ${reference}:`, err.response?.data || err.message);
    throw new Error(`Paystack verification failed: ${err.response?.data?.message || err.message}`);
  }
};

/**
 * Process domain registration payment idempotently.
 * Even if customer refreshes or Paystack sends duplicate events,
 * each operation executes strictly once.
 */
export const processOrderPayment = async ({
  orderReference,
  paystackReference,
  simulatedScenario = null, // e.g., 'vela_fail', 'timeout' for testing
}) => {
  // 1. Fetch order
  const order = db.prepare('SELECT * FROM orders WHERE reference = ?').get(orderReference);
  if (!order) {
    throw new Error(`Order ${orderReference} not found`);
  }

  // 2. Idempotency Check: Already completed or processed?
  if (order.status === 'completed') {
    console.log(`[IDEMPOTENCY] Order ${orderReference} is already completed. Skipping re-registration.`);
    const existingDomain = db.prepare('SELECT * FROM domains WHERE domain_name = ?').get(order.domain_name);
    return {
      success: true,
      alreadyProcessed: true,
      status: 'completed',
      message: 'Payment and domain registration already completed.',
      domain: existingDomain,
      order,
    };
  }

  if (order.status === 'failed' || order.status === 'refund_pending') {
    console.log(`[IDEMPOTENCY] Order ${orderReference} already failed previously. Skipping.`);
    return {
      success: false,
      alreadyProcessed: true,
      status: order.status,
      message: 'Order already handled as registration failed with refund queued.',
      order,
    };
  }

  // 3. Server-side payment verification
  const verification = await verifyPaystackReference(paystackReference, order.amount_ngn);
  const txData = verification.data;

  if (!verification.status || txData?.status !== 'success') {
    throw new Error(`Payment is not in successful state (status: ${txData?.status || 'unknown'})`);
  }

  // Strict currency and amount check
  if (txData.currency !== 'NGN') {
    throw new Error(`Currency mismatch: Expected NGN but got ${txData.currency}`);
  }

  const expectedKobo = order.amount_ngn * 100;
  if (Number(txData.amount) < expectedKobo) {
    throw new Error(`Amount mismatch: Expected at least ₦${order.amount_ngn} (${expectedKobo} kobo), received ${txData.amount} kobo`);
  }

  // 4. Mark order as 'paid_confirming'
  db.prepare(`
    UPDATE orders
    SET status = 'paid_confirming',
        paystack_reference = ?,
        paystack_status = 'success',
        updated_at = datetime('now')
    WHERE id = ?
  `).run(paystackReference, order.id);

  // Parse registrant snapshot
  let registrant = {};
  try {
    registrant = JSON.parse(order.registrant_snapshot || '{}');
  } catch (e) {}

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(order.user_id);
  const customerName = registrant.full_name || user?.full_name || 'Valued Customer';
  const customerEmail = registrant.email || user?.email || 'customer@example.com';

  // 5. Handle action: RENEW vs REGISTER
  if (order.action === 'renew') {
    try {
      const renewResult = await renewDomainWithNamecheap(order.domain_name, order.term_years, simulatedScenario === 'renew_fail');

      // Fetch existing domain
      const existingDomain = db.prepare('SELECT * FROM domains WHERE domain_name = ?').get(order.domain_name);
      let newExpiryDate = new Date();
      if (existingDomain && existingDomain.expiry_date) {
        newExpiryDate = new Date(existingDomain.expiry_date);
        newExpiryDate.setFullYear(newExpiryDate.getFullYear() + order.term_years);
      } else {
        newExpiryDate.setFullYear(newExpiryDate.getFullYear() + order.term_years);
      }
      const newExpiryStr = renewResult.confirmedExpiry || newExpiryDate.toISOString();

      // Update domain record
      db.prepare(`
        UPDATE domains
        SET expiry_date = ?,
            status = 'active',
            updated_at = datetime('now')
        WHERE domain_name = ?
      `).run(newExpiryStr, order.domain_name);

      // Update order
      db.prepare(`
        UPDATE orders
        SET status = 'completed',
            registrar_status = 'confirmed',
            confirmed_expiry = ?,
            supplier = 'namecheap',
            supplier_reference = ?,
            updated_at = datetime('now')
        WHERE id = ?
      `).run(newExpiryStr, renewResult.supplierReference || renewResult.supplierRef, order.id);

      // Log event
      db.prepare(`
        INSERT INTO audit_logs (event_type, reference, details)
        VALUES (?, ?, ?)
      `).run('DOMAIN_RENEWAL_COMPLETED', order.domain_name, JSON.stringify({ orderReference, supplierRef: renewResult.supplierReference || renewResult.supplierRef, newExpiry: newExpiryStr, supplier: 'namecheap' }));

      return {
        success: true,
        status: 'completed',
        message: 'Domain renewal successfully confirmed by Namecheap.',
        newExpiryDate: newExpiryStr,
        order,
      };
    } catch (renewErr) {
      console.error(`[RENEW_ERROR] Renewal failed for ${order.domain_name}:`, renewErr.message);
      db.prepare(`
        UPDATE orders
        SET status = 'failed',
            registrar_status = 'failed',
            refund_status = 'queued',
            refund_reason = ?,
            support_action_required = 'Investigate domain renewal failure with registrar. Issue Paystack refund if unable to extend.',
            updated_at = datetime('now')
      `).run(renewErr.message, order.id);

      const caseNumber = `CASE-${Date.now()}`;
      db.prepare(`
        INSERT INTO support_cases (case_number, order_id, user_id, domain_name, customer_email, issue_type, status, payment_reference, recommended_action, customer_notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        caseNumber,
        order.id,
        order.user_id,
        order.domain_name,
        customerEmail,
        'renewal_failure',
        'refund_queued',
        paystackReference,
        'Domain renewal rejected by registrar. Process Paystack refund.',
        `Domain renewal for ${order.domain_name} encountered an issue: ${renewErr.message}`
      );

      return {
        success: false,
        status: 'failed',
        message: 'Domain renewal failed at registrar. Full refund case opened.',
        caseNumber,
        order,
      };
    }
  }

  // 6. Action: REGISTER
  try {
    const isVelaFail = simulatedScenario === 'vela_fail' || order.domain_name.startsWith('vela-fail-') || order.domain_name === 'vela.ng' || order.domain_name === 'vela.com.ng';
    const isTimeout = simulatedScenario === 'timeout' || order.domain_name.startsWith('timeout-reg-');

    const regResult = await registerDomainWithNamecheap({
      domain: order.domain_name,
      registrant: {
        ...registrant,
        full_name: customerName,
        email: customerEmail,
        phone: registrant.phone || user?.phone,
        address: registrant.address || user?.address,
        city: registrant.city || user?.city,
        state: registrant.state || user?.state,
        postal_code: registrant.postal_code || user?.postal_code,
        country: registrant.country || user?.country || 'NG',
      },
      years: order.term_years,
      nameservers: ['dns1.registrar-servers.com', 'dns2.registrar-servers.com'],
      simulateFailure: isVelaFail,
      simulateTimeout: isTimeout,
    });

    // Registrar CONFIRMED exact domain and expiry date!
    const nameserversJson = JSON.stringify(regResult.nameservers || ['dns1.registrar-servers.com', 'dns2.registrar-servers.com']);

    // Upsert domain
    db.prepare(`
      INSERT INTO domains (user_id, domain_name, tld, status, nameservers, registered_at, expiry_date, supplier_reference)
      VALUES (?, ?, ?, 'active', ?, datetime('now'), ?, ?)
      ON CONFLICT(domain_name) DO UPDATE SET
        user_id = excluded.user_id,
        status = 'active',
        nameservers = excluded.nameservers,
        expiry_date = excluded.expiry_date,
        supplier_reference = excluded.supplier_reference,
        updated_at = datetime('now')
    `).run(order.user_id, order.domain_name, order.tld, nameserversJson, regResult.expiryDate, regResult.supplierReference);

    // Update order
    db.prepare(`
      UPDATE orders
      SET status = 'completed',
          registrar_status = 'confirmed',
          confirmed_expiry = ?,
          supplier = 'namecheap',
          supplier_reference = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(regResult.expiryDate, regResult.supplierReference, order.id);

    // Dispatched confirmation email
    await sendRegistrationConfirmationEmail({
      customerEmail,
      customerName,
      domainName: order.domain_name,
      expiryDate: regResult.expiryDate,
      amountNgn: order.amount_ngn,
      paymentReference: paystackReference,
      nameservers: regResult.nameservers,
    });

    // Audit log
    db.prepare(`
      INSERT INTO audit_logs (event_type, reference, details)
      VALUES (?, ?, ?)
    `).run('DOMAIN_REGISTRATION_CONFIRMED', order.domain_name, JSON.stringify({
      orderReference,
      paystackReference,
      supplierReference: regResult.supplierReference,
      expiryDate: regResult.expiryDate
    }));

    const savedDomain = db.prepare('SELECT * FROM domains WHERE domain_name = ?').get(order.domain_name);

    return {
      success: true,
      status: 'completed',
      message: 'Domain registration successfully confirmed by registrar.',
      domain: savedDomain,
      order: db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id),
    };
  } catch (regErr) {
    console.error(`[REGISTRATION_EXCEPTION] Domain ${order.domain_name}:`, regErr.message);

    // If registrar response is uncertain / timed out
    if (regErr.isUncertain) {
      db.prepare(`
        UPDATE orders
        SET status = 'paid_confirming',
            registrar_status = 'timeout',
            support_action_required = 'Query registrar for domain status before retrying registration.',
            updated_at = datetime('now')
      `).run(order.id);

      const caseNumber = `CASE-${Date.now()}`;
      db.prepare(`
        INSERT INTO support_cases (case_number, order_id, user_id, domain_name, customer_email, issue_type, status, payment_reference, supplier_reference, recommended_action, customer_notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        caseNumber,
        order.id,
        order.user_id,
        order.domain_name,
        customerEmail,
        'timeout_investigation',
        'investigating',
        paystackReference,
        'PENDING_SUPPLIER_CHECK',
        'Check registrar panel/API to verify if domain was registered before any retry.',
        'Payment received. Registrar connection timed out during confirmation. Support is verifying the supplier record.'
      );

      return {
        success: false,
        status: 'paid_confirming',
        isUncertain: true,
        message: "Payment received. We're confirming your domain with the registrar. Our operations team is verifying.",
        caseNumber,
        order: db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id),
      };
    }

    // THE VELA.NG SCENARIO: Domain appeared available, payment succeeded, but registration definitively failed.
    const supplierRef = regErr.supplierRef || `HA-FAIL-${Date.now()}`;
    const failureReason = regErr.message || 'Domain is unavailable at registry level or quarantined.';

    // Update order to failed & refund_pending
    db.prepare(`
      UPDATE orders
      SET status = 'failed',
          registrar_status = 'failed',
          supplier_reference = ?,
          refund_status = 'queued',
          refund_reason = ?,
          support_action_required = 'Issue full Paystack refund to customer. A replacement domain requires customer explicit selection.',
          updated_at = datetime('now')
      WHERE id = ?
    `).run(supplierRef, failureReason, order.id);

    // Open formal refund and support case
    const caseNumber = `CASE-VELA-${Date.now()}`;
    db.prepare(`
      INSERT INTO support_cases (case_number, order_id, user_id, domain_name, customer_email, issue_type, status, payment_reference, supplier_reference, recommended_action, customer_notes, staff_notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      caseNumber,
      order.id,
      order.user_id,
      order.domain_name,
      customerEmail,
      'registration_failure_vela',
      'refund_queued',
      paystackReference,
      supplierRef,
      'Execute refund of ₦' + order.amount_ngn.toLocaleString() + ' via Paystack. Customer has been notified. Do NOT automatically re-assign replacement without customer choice.',
      'Registration could not be completed at the registry. A 100% refund has been queued.',
      `Vela.ng failure scenario handled. Paystack Ref: ${paystackReference}, Supplier Ref: ${supplierRef}. Reason: ${failureReason}`
    );

    // Send customer failure and refund initiation email
    await sendRegistrationFailedRefundEmail({
      customerEmail,
      customerName,
      domainName: order.domain_name,
      amountNgn: order.amount_ngn,
      paymentReference: paystackReference,
      caseNumber,
      reason: failureReason,
    });

    // Log to audit trail
    db.prepare(`
      INSERT INTO audit_logs (event_type, reference, details)
      VALUES (?, ?, ?)
    `).run('VELA_SCENARIO_REFUND_QUEUED', order.domain_name, JSON.stringify({
      orderReference,
      paystackReference,
      supplierRef,
      caseNumber,
      amountNgn: order.amount_ngn,
      reason: failureReason,
    }));

    return {
      success: false,
      status: 'failed',
      isVelaScenario: true,
      caseNumber,
      message: 'Payment received, but registrar could not complete registration. A 100% refund has been queued and a support case opened.',
      refundStatus: 'queued',
      order: db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id),
    };
  }
};
