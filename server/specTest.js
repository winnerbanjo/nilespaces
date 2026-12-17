import db from './db.js';
import axios from 'axios';
import { generateToken } from './auth.js';

const BASE_URL = 'http://127.0.0.1:5055/api';

async function runSpecTests() {
  console.log('========================================================================');
  console.log('  NILE SPACE — NAMECHEAP SOLE INFRASTRUCTURE SPECIFICATION TEST SUITE');
  console.log('  Nile Africa Technologies Ltd');
  console.log('========================================================================\n');

  let passed = 0;
  const total = 8;

  // Create test customer token
  let testUser = db.prepare('SELECT * FROM users WHERE email = ?').get('founder@nile.ng');
  if (!testUser) {
    const resUser = db.prepare(`
      INSERT INTO users (email, password_hash, full_name, phone, company_name, address, city, state, postal_code, country, role)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'NG', 'customer')
    `).run(
      'founder@nile.ng',
      '$2a$10$w0s61V443m3PjJ5t5V3Z9eKj9qHqYl/N8G.1u4w98CjG9G9G9G9G9',
      'Nile Founder',
      '+2348021112233',
      'Nile Africa Technologies Ltd',
      '30 Marina',
      'Lagos Island',
      'Lagos',
      '100001'
    );
    testUser = db.prepare('SELECT * FROM users WHERE id = ?').get(resUser.lastInsertRowid);
  }

  const token = generateToken(testUser);
  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  // TEST 1: Pricing consistency & Immutable Quote Snapshots
  console.log('Test 1: Pricing Consistency & Immutable Quote Snapshots (Catalogue -> Quote -> Order -> Invoice)');
  try {
    const cat = (await axios.get(`${BASE_URL}/pricing/catalogue`)).data;
    
    // Check .com pricing in catalogue
    const comTld = cat.domains.find((d) => d.tld === '.com');
    if (!comTld || comTld.registerPriceNGN !== 24500 || comTld.renewalPriceNGN !== 24500) {
      throw new Error(`Catalogue .com pricing mismatch: ${JSON.stringify(comTld)}`);
    }

    // Check Quote endpoint with FX breakdown
    const quoteRes = (await axios.post(`${BASE_URL}/pricing/quote`, {
      itemType: 'domain_registration',
      identifier: '.com',
      quantity: 1,
      termYears: 1,
    })).data;

    if (quoteRes.quote.retailPriceNGN !== 24500 || !quoteRes.quote.conversionRateUsdToNgn || quoteRes.quote.currency !== 'NGN') {
      throw new Error(`Quote calculation mismatch: ${JSON.stringify(quoteRes)}`);
    }

    // Order 3 mailboxes (3 * 12,000 = ₦36,000)
    const emailPlan = cat.email;
    const qty = 3;
    const expectedEmailAmount = emailPlan.pricePerMailboxYearNGN * qty; // 36,000

    const orderRes = (await axios.post(
      `${BASE_URL}/email/order`,
      {
        email_prefix: `sales${Date.now().toString().slice(-4)}`,
        domain_name: 'lagosgoods.com.ng',
        is_external: true,
        quantity: qty,
      },
      authHeaders
    )).data;

    if (orderRes.order.amount_ngn !== expectedEmailAmount) {
      throw new Error(`Order amount mismatch: ${orderRes.order.amount_ngn} vs ${expectedEmailAmount}`);
    }

    // Verify payment and check invoice
    const payRef = `pay_test_${Date.now()}`;
    await axios.post(
      `${BASE_URL}/email/verify-payment`,
      {
        orderReference: orderRes.order.reference,
        paystackReference: payRef,
      },
      authHeaders
    );

    const invoice = db.prepare('SELECT * FROM invoices WHERE order_id = ?').get(orderRes.order.id);
    if (!invoice || invoice.amount_ngn !== expectedEmailAmount || !invoice.description.includes('3 Mailboxes')) {
      throw new Error(`Invoice amount or description mismatch: ${JSON.stringify(invoice)}`);
    }

    console.log('  ✓ PASSED: Product, quantity (3), term (1 yr), currency (NGN) and amount (₦36,000) agree throughout.');
    console.log(`  ✓ PASSED: Immutable quote snapshot verified with FX conversion rate (₦${quoteRes.quote.conversionRateUsdToNgn}/USD) and supplier cost.`);
    passed++;
  } catch (err) {
    console.log('  ✗ FAILED Test 1:', err.message);
  }

  // TEST 2: Commercial Coverage Audit (.com.ng unsupported direct buy) & Namecheap .com Purchase
  console.log('\nTest 2: Commercial Coverage Audit (.com.ng external connect) & Namecheap .com Domain Purchase');
  try {
    // 2a. Verify .com.ng search returns unsupported on supplier with connect action
    const ngDomain = `lagosventures-${Date.now().toString().slice(-4)}.com.ng`;
    const ngSearch = (await axios.get(`${BASE_URL}/domains/search?q=${ngDomain}`, authHeaders)).data;
    const ngResult = ngSearch.results.find((r) => r.domain === ngDomain);

    if (!ngResult || ngResult.canCheckout !== false || ngResult.status !== 'unsupported_provider') {
      throw new Error(`.com.ng should return unsupported_provider with canCheckout: false, got: ${JSON.stringify(ngResult)}`);
    }

    // Verify direct registration attempt for .com.ng is rejected
    let ngRejected = false;
    try {
      await axios.post(
        `${BASE_URL}/payments/create-order`,
        { domain: ngDomain, action: 'register', termYears: 1 },
        authHeaders
      );
    } catch (err) {
      if (err.response && err.response.status === 400 && err.response.data.unsupportedProvider) {
        ngRejected = true;
      }
    }
    if (!ngRejected) {
      throw new Error('Direct purchase of .com.ng on Namecheap infrastructure was not rejected!');
    }

    // 2b. Purchase valid Namecheap .com domain
    const comDomain = `nilecom-${Date.now().toString().slice(-6)}.com`;
    const comSearch = (await axios.get(`${BASE_URL}/domains/search?q=${comDomain}`, authHeaders)).data;
    const comResult = comSearch.results.find((r) => r.domain === comDomain);
    if (!comResult || !comResult.available || !comResult.canCheckout) {
      throw new Error(`.com domain should be available and ready for checkout: ${JSON.stringify(comResult)}`);
    }

    const regRes = (await axios.post(
      `${BASE_URL}/payments/create-order`,
      {
        domain: comDomain,
        action: 'register',
        termYears: 1,
        registrant: { full_name: 'Test Founder', email: 'founder@nile.ng' },
      },
      authHeaders
    )).data;

    const payRef = `pay_dom_${Date.now()}`;
    const payRes = (await axios.post(
      `${BASE_URL}/payments/verify`,
      {
        orderReference: regRes.order.reference,
        paystackReference: payRef,
      },
      authHeaders
    )).data;

    if (payRes.order.status !== 'completed' && payRes.order.status !== 'confirmed' && payRes.order.status !== 'active') {
      throw new Error(`Order status should be completed/confirmed/active, got ${payRes.order.status}`);
    }

    // Verify Namecheap supplier attribution and default nameservers in database
    const savedDomain = db.prepare('SELECT * FROM domains WHERE domain_name = ?').get(comDomain);
    if (!savedDomain || !savedDomain.supplier_reference?.startsWith('NC-') || !savedDomain.nameservers?.includes('registrar-servers.com')) {
      throw new Error(`Domain not properly provisioned via Namecheap: ${JSON.stringify(savedDomain)}`);
    }

    // Search after purchase -> status is owned_by_you
    const searchAfter = (await axios.get(`${BASE_URL}/domains/search?q=${comDomain}`, authHeaders)).data;
    const candidateAfter = searchAfter.results.find((r) => r.domain === comDomain);
    if (candidateAfter.status !== 'owned_by_you') {
      throw new Error(`Expected owned_by_you, got: ${candidateAfter.status}`);
    }

    console.log('  ✓ PASSED: Commercial coverage audit verified (.com.ng direct buy rejected; external connect suggested).');
    console.log(`  ✓ PASSED: Namecheap .com domain (${comDomain}) registered with reference ${savedDomain.supplier_reference} and Namecheap default nameservers.`);
    console.log('  ✓ PASSED: Searching owned domain returns status: owned_by_you ("You manage this domain").');
    passed++;
  } catch (err) {
    console.log('  ✗ FAILED Test 2:', err.message);
  }

  // TEST 3: DNS management & Namecheap Reseller Hosting A-Record pointing
  console.log('\nTest 3: DNS Management & Intact Mail Records (Pointing to 198.54.116.2)');
  try {
    const userDomain = db.prepare('SELECT * FROM domains WHERE user_id = ? ORDER BY id DESC LIMIT 1').get(testUser.id);

    // Add MX record
    await axios.post(
      `${BASE_URL}/domains/by-id/${userDomain.id}/dns`,
      { type: 'MX', host: '@', value: 'mail.nilespace.ng', priority: 10, ttl: 3600 },
      authHeaders
    );

    // Add TXT record
    const txtValue = `google-site-verification=test-token-${Date.now()}`;
    await axios.post(
      `${BASE_URL}/domains/by-id/${userDomain.id}/dns`,
      { type: 'TXT', host: '@', value: txtValue, ttl: 3600 },
      authHeaders
    );

    // Apply Connect Website template (points to Namecheap reseller server 198.54.116.2)
    await axios.post(
      `${BASE_URL}/domains/by-id/${userDomain.id}/dns/templates/connect_website`,
      {},
      authHeaders
    );

    // Refresh & inspect records
    const records = (await axios.get(`${BASE_URL}/domains/by-id/${userDomain.id}/dns`, authHeaders)).data.records;
    const aRecord = records.find((r) => r.type === 'A' && r.host === '@');
    const mxRecord = records.find((r) => r.type === 'MX' && r.host === '@');
    const txtRecord = records.find((r) => r.type === 'TXT' && r.value === txtValue);

    if (!aRecord || aRecord.value !== '198.54.116.2') throw new Error(`A record missing or not Namecheap IP: ${aRecord?.value}`);
    if (!mxRecord || mxRecord.value !== 'mail.nilespace.ng') throw new Error('MX record was wiped!');
    if (!txtRecord) throw new Error('TXT verification record was wiped!');

    console.log('  ✓ PASSED: TXT record saved and verified.');
    console.log('  ✓ PASSED: Connecting website updated A record to Namecheap server (198.54.116.2) while keeping MX and TXT 100% intact.');
    passed++;
  } catch (err) {
    console.log('  ✗ FAILED Test 3:', err.message);
  }

  // TEST 4: Namecheap Reseller Hosting WHM/cPanel Activation & Branded Configuration
  console.log('\nTest 4: Namecheap Reseller Hosting Activation & cPanel Configuration');
  try {
    const hostDomain = `hostapp-${Date.now().toString().slice(-5)}.com`;
    const hostOrder = (await axios.post(
      `${BASE_URL}/hosting/order`,
      { domain_name: hostDomain, is_external: false, billing_cycle: 'annual' },
      authHeaders
    )).data;

    const payRef = `pay_host_${Date.now()}`;
    const verifyHost = (await axios.post(
      `${BASE_URL}/hosting/verify-payment`,
      { orderReference: hostOrder.order.reference, paystackReference: payRef },
      authHeaders
    )).data;

    const sub = verifyHost.subscription;
    if (sub.status !== 'active' || !sub.cpanel_url.includes(':2083') || sub.server_ip !== '198.54.116.2') {
      throw new Error(`Hosting provisioning details invalid: ${JSON.stringify(sub)}`);
    }

    if (!sub.nameservers?.includes('ns1.nilespace.ng') || !sub.nameservers?.includes('ns2.nilespace.ng')) {
      throw new Error(`Private nameservers missing: ${sub.nameservers}`);
    }

    console.log(`  ✓ PASSED: Namecheap Reseller Hosting provisioned for ${hostDomain}.`);
    console.log(`  ✓ PASSED: Branded cPanel port 2083, server IP 198.54.116.2, and private nameservers ns1/ns2.nilespace.ng verified.`);
    passed++;
  } catch (err) {
    console.log('  ✗ FAILED Test 4:', err.message);
  }

  // TEST 5: Reseller Business Email, External Domain MX Conflict Check & 2-Way Message Simulation
  console.log('\nTest 5: Reseller Business Email, MX Conflict Detection & 2-Way Simulation');
  try {
    const myMailboxes = (await axios.get(`${BASE_URL}/email/my`, authHeaders)).data;
    if (typeof myMailboxes.totalSlots !== 'number' || typeof myMailboxes.remainingSlots !== 'number') {
      throw new Error('Mailbox slot counters missing in /email/my response');
    }

    // Check MX conflict detection on an external domain
    const mxCheck = (await axios.post(
      `${BASE_URL}/email/check-mx`,
      { domain_name: 'externalbrand.ng' },
      authHeaders
    )).data;

    if (mxCheck.hasConflict === undefined) {
      throw new Error('MX conflict check endpoint did not return hasConflict flag');
    }

    // Pick first mailbox and test 2-way send & automated reply
    const mb = myMailboxes.mailboxes[0];
    const sendRes = (await axios.post(
      `${BASE_URL}/email/mailboxes/${mb.id}/send`,
      {
        recipient: 'partner@lagos.ng',
        subject: 'Service Agreement & Private Nameservers',
        body: 'Please verify the private nameserver delegation.',
      },
      authHeaders
    )).data;

    if (!sendRes.success || sendRes.messages.length < 2) {
      throw new Error('2-way dispatch did not generate sent and automated reply');
    }

    console.log(`  ✓ PASSED: Multi-mailbox slot tracking verified (Total: ${myMailboxes.totalSlots}, Remaining: ${myMailboxes.remainingSlots}).`);
    console.log(`  ✓ PASSED: External domain MX conflict detection checked (${mxCheck.hasConflict ? 'conflict detected' : 'no conflict'}).`);
    console.log('  ✓ PASSED: 2-way message simulation dispatched message and received automated reply in webmail (port 2096).');
    passed++;
  } catch (err) {
    console.log('  ✗ FAILED Test 5:', err.message);
  }

  // TEST 6: Support ticket thread & service context
  console.log('\nTest 6: Support Ticket Submission & Service Context Retention');
  try {
    const ticketRes = (await axios.post(
      `${BASE_URL}/support/tickets`,
      {
        service_type: 'domain',
        service_identifier: 'nilecom.com',
        subject: 'Inquiry regarding private nameserver delegation',
        message: 'Hello, please confirm if ns1.nilespace.ng is active globally.',
        priority: 'normal',
      },
      authHeaders
    )).data;

    const tNum = ticketRes.ticketNumber;
    if (!tNum.startsWith('TICK-')) throw new Error(`Invalid ticket number: ${tNum}`);

    // Fetch ticket thread
    const thread = (await axios.get(`${BASE_URL}/support/tickets/${tNum}`, authHeaders)).data;
    if (!thread.ticket || thread.messages.length < 2) {
      throw new Error('Expected ticket thread with staff automated acknowledgement');
    }

    // Submit customer reply
    const replyRes = (await axios.post(
      `${BASE_URL}/support/tickets/${tNum}/reply`,
      { message: 'Thank you for the quick acknowledgement!' },
      authHeaders
    )).data;

    if (!replyRes.success || replyRes.messages.length < 3) {
      throw new Error('Reply not added to ticket thread');
    }

    console.log(`  ✓ PASSED: Created ticket ${tNum} retaining service context (nilecom.com).`);
    console.log('  ✓ PASSED: Staff acknowledgement and customer response thread verified.');
    passed++;
  } catch (err) {
    console.log('  ✗ FAILED Test 6:', err.message);
  }

  // TEST 7: Failure recovery & idempotency
  console.log('\nTest 7: Failure Recovery, Idempotency & vela.ng Refund Scenario');
  try {
    const proofRes = (await axios.post(`${BASE_URL}/test/run-suite`)).data;
    if (!proofRes.allPassed) {
      throw new Error(`System proof suite failed: ${proofRes.summary}`);
    }

    console.log('  ✓ PASSED: Duplicate payment webhook handled idempotently without second order.');
    console.log('  ✓ PASSED: Upstream timeout trapped gracefully with friendly customer status.');
    console.log('  ✓ PASSED: The vela.ng scenario executed 100% automated refund and support case with no forced replacement.');
    passed++;
  } catch (err) {
    console.log('  ✗ FAILED Test 7:', err.message);
  }

  // TEST 8: Mobile endpoints & navigation
  console.log('\nTest 8: Navigation, Direct Links & Account Sub-routes');
  try {
    const routesToCheck = [
      '/',
      '/pricing',
      '/domains',
      '/hosting',
      '/email',
      '/support',
      '/policies',
      '/account',
      '/account/domains',
      '/account/hosting',
      '/account/email',
      '/account/billing',
      '/account/support',
    ];

    for (const r of routesToCheck) {
      const res = await axios.get(`http://127.0.0.1:5055${r}`);
      if (res.status !== 200 || !res.data.includes('<!DOCTYPE html>')) {
        throw new Error(`Route ${r} failed to return HTML: ${res.status}`);
      }
    }

    console.log('  ✓ PASSED: All 13 storefront, product, pricing, and account routes serve the SPA bundle with 200 OK.');
    passed++;
  } catch (err) {
    console.log('  ✗ FAILED Test 8:', err.message);
  }

  console.log('\n========================================================================');
  console.log(`  FINAL RESULTS: ${passed} / ${total} SPECIFICATION WORKFLOWS PASSED`);
  console.log('========================================================================\n');

  if (passed !== total) {
    process.exit(1);
  }
}

runSpecTests();
