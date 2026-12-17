import express from 'express';
import db, { ensureDefaultDnsRecords } from '../db.js';
import { requireAuth, optionalAuth } from '../auth.js';
import { 
  checkDomainAvailability, 
  updateNamecheapNameservers, 
  setNamecheapDnsHosts,
  isTldSupportedOnNamecheap 
} from '../providers/namecheap.js';

const router = express.Router();

/**
 * Helper to identify TLD extension from a domain string
 */
const extractTld = (domain) => {
  const lower = domain.toLowerCase();
  if (lower.endsWith('.com.ng')) return '.com.ng';
  if (lower.endsWith('.org.ng')) return '.org.ng';
  if (lower.endsWith('.ng')) return '.ng';
  if (lower.endsWith('.com')) return '.com';
  if (lower.endsWith('.net')) return '.net';
  if (lower.endsWith('.org')) return '.org';
  return null;
};

/**
 * GET /api/domains/search?q=...
 * Searches exact domain if full domain entered, or enabled Namecheap extensions if keyword entered.
 * Recognizes if signed-in account already holds the domain ("You manage this domain" + Manage link).
 * Accurately communicates commercial TLD coverage: .com, .net, .org registrable; .ng / .com.ng for external connect.
 */
router.get('/search', optionalAuth, async (req, res) => {
  try {
    const rawQuery = (req.query.q || '').trim().toLowerCase();
    if (!rawQuery) {
      return res.status(400).json({ error: 'Search term is required.' });
    }

    // Strip http, https, www, spaces
    const cleanTerm = rawQuery
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .replace(/[^a-z0-9.-]/g, '');

    if (!cleanTerm) {
      return res.status(400).json({ error: 'Invalid search characters.' });
    }

    // Fetch active price book from database
    const priceRows = db.prepare('SELECT * FROM price_book').all();
    const priceMap = new Map();
    priceRows.forEach((row) => priceMap.set(row.tld.toLowerCase(), row));

    const detectedTld = extractTld(cleanTerm);
    const domainCandidates = [];

    if (detectedTld) {
      // User entered a full domain name (e.g. "mybrand.com" or "mybrand.com.ng")
      domainCandidates.push({
        domain: cleanTerm,
        tld: detectedTld,
        isExactQuery: true,
      });

      // Also suggest the base name with other active extensions if different
      const baseName = cleanTerm.slice(0, -detectedTld.length);
      if (baseName) {
        ['.com', '.net', '.org', '.com.ng'].forEach((tld) => {
          if (tld !== detectedTld) {
            domainCandidates.push({
              domain: `${baseName}${tld}`,
              tld,
              isExactQuery: false,
            });
          }
        });
      }
    } else {
      // User entered a business name without extension (e.g. "nilefresh")
      // Primary search across active Namecheap extensions (.com, .net, .org) and show .com.ng advisory
      const baseName = cleanTerm.replace(/\.+$/, '');
      ['.com', '.net', '.org', '.com.ng'].forEach((tld) => {
        domainCandidates.push({
          domain: `${baseName}${tld}`,
          tld,
          isExactQuery: tld === '.com',
        });
      });
    }

    // Perform check for each candidate
    const results = await Promise.all(
      domainCandidates.map(async (candidate) => {
        const pricing = priceMap.get(candidate.tld);
        const isExtensionRegistrable = pricing && pricing.enabled === 1 && pricing.status === 'active';

        // 1. Check if the currently signed-in user already holds this confirmed domain
        if (req.user) {
          const owned = db.prepare('SELECT id, status, expiry_date FROM domains WHERE domain_name = ? AND user_id = ?').get(candidate.domain, req.user.id);
          if (owned) {
            return {
              domain: candidate.domain,
              tld: candidate.tld,
              isExactQuery: candidate.isExactQuery,
              available: false,
              status: 'owned_by_you',
              message: 'You manage this domain.',
              domainId: owned.id,
              canCheckout: false,
              priceNGN: pricing?.retail_register_ngn || 24500,
              renewalPriceNGN: pricing?.retail_renew_ngn || 24500,
              supplier: pricing?.supplier || 'namecheap',
            };
          }

          // 2. Check if user has a pending registration order
          const pending = db.prepare("SELECT reference, status FROM orders WHERE domain_name = ? AND user_id = ? AND status IN ('pending_payment', 'paid_confirming')").get(candidate.domain, req.user.id);
          if (pending) {
            return {
              domain: candidate.domain,
              tld: candidate.tld,
              isExactQuery: candidate.isExactQuery,
              available: false,
              status: 'pending_order',
              message: pending.status === 'paid_confirming' ? 'Registration confirming with Namecheap...' : 'Payment pending on your account',
              orderReference: pending.reference,
              canCheckout: false,
              priceNGN: pricing?.retail_register_ngn || 24500,
              renewalPriceNGN: pricing?.retail_renew_ngn || 24500,
              supplier: pricing?.supplier || 'namecheap',
            };
          }
        }

        // 3. Check if domain is registered in the Nile database by any user
        const globalOwned = db.prepare("SELECT id FROM domains WHERE domain_name = ? AND status = 'active'").get(candidate.domain);
        if (globalOwned) {
          return {
            domain: candidate.domain,
            tld: candidate.tld,
            isExactQuery: candidate.isExactQuery,
            available: false,
            status: 'taken',
            message: 'Already taken',
            canCheckout: false,
            priceNGN: pricing?.retail_register_ngn || 24500,
            renewalPriceNGN: pricing?.retail_renew_ngn || 24500,
            supplier: pricing?.supplier || 'namecheap',
          };
        }

        // 4. Commercial coverage check: .com.ng and .ng are not supported by Namecheap Domain API
        if (!isTldSupportedOnNamecheap(candidate.tld)) {
          try {
            const avail = await checkDomainAvailability(candidate.domain);
            return {
              domain: candidate.domain,
              tld: candidate.tld,
              isExactQuery: candidate.isExactQuery,
              available: false,
              status: 'unsupported_provider',
              canCheckout: false,
              isUnsupportedOnNamecheap: true,
              message: avail.status === 'taken' 
                ? 'Already taken (NiRA registry)' 
                : 'Registration unavailable on Namecheap infrastructure. Connect your existing Nigerian domain to Nile Hosting or Email.',
              actionLabel: 'Connect to Hosting or Email',
              priceNGN: null,
              renewalPriceNGN: null,
              supplier: 'NiRA / External Registrar',
            };
          } catch (e) {
            return {
              domain: candidate.domain,
              tld: candidate.tld,
              isExactQuery: candidate.isExactQuery,
              available: false,
              status: 'unsupported_provider',
              canCheckout: false,
              isUnsupportedOnNamecheap: true,
              message: 'Registration unavailable on Namecheap infrastructure. Connect existing domain to Nile Hosting or Email.',
              actionLabel: 'Connect to Hosting or Email',
              priceNGN: null,
              renewalPriceNGN: null,
              supplier: 'NiRA / External Registrar',
            };
          }
        }

        // 5. Query Namecheap API / Authoritative DNS for supported extensions (.com, .net, .org)
        try {
          const availResult = await checkDomainAvailability(candidate.domain);

          return {
            domain: candidate.domain,
            tld: candidate.tld,
            isExactQuery: candidate.isExactQuery,
            available: availResult.available && isExtensionRegistrable,
            status: !isExtensionRegistrable ? 'extension_paused' : availResult.status,
            message: !isExtensionRegistrable
              ? `${candidate.tld} purchases are paused.`
              : (availResult.message || (availResult.available ? 'Available' : 'Already taken')),
            isPremium: !!availResult.isPremium,
            canCheckout: availResult.available && isExtensionRegistrable,
            priceNGN: pricing?.retail_register_ngn || 24500,
            renewalPriceNGN: pricing?.retail_renew_ngn || 24500,
            supplierCostNGN: pricing?.supplier_cost_ngn,
            supplier: 'Namecheap Domain API',
          };
        } catch (err) {
          return {
            domain: candidate.domain,
            tld: candidate.tld,
            isExactQuery: candidate.isExactQuery,
            available: false,
            status: 'supplier_unavailable',
            message: "We couldn't check this name. Try again.",
            canCheckout: false,
            priceNGN: pricing?.retail_register_ngn || 24500,
            renewalPriceNGN: pricing?.retail_renew_ngn || 24500,
            supplier: 'Namecheap Domain API',
          };
        }
      })
    );

    res.json({
      query: cleanTerm,
      detectedTld,
      results,
    });
  } catch (err) {
    console.error('[DOMAIN_SEARCH_ERROR]:', err);
    res.status(500).json({ error: 'Failed to process domain search.' });
  }
});

/**
 * POST /api/domains/check-immediate
 * Recheck domain availability and price immediately before checkout/payment.
 */
router.post('/check-immediate', async (req, res) => {
  try {
    const { domain } = req.body;
    if (!domain) {
      return res.status(400).json({ error: 'Domain is required.' });
    }

    const cleanDomain = domain.trim().toLowerCase();
    const parts = cleanDomain.split('.');
    const tld = parts.length > 2 && parts.slice(-2).join('.') === 'com.ng' 
      ? '.com.ng' 
      : `.${parts[parts.length - 1]}`;

    if (!isTldSupportedOnNamecheap(tld)) {
      return res.status(400).json({
        verified: false,
        error: `Namecheap Domain API does not support registration for ${tld}. Connect your existing domain to Nile Space Hosting or Business Email.`,
      });
    }

    const pricing = db.prepare('SELECT * FROM price_book WHERE tld = ? COLLATE NOCASE').get(tld);
    if (!pricing || pricing.enabled !== 1 || pricing.status !== 'active') {
      return res.status(400).json({
        verified: false,
        error: `Purchases for ${tld} are temporarily unavailable or unverified.`,
      });
    }

    try {
      const avail = await checkDomainAvailability(cleanDomain);
      if (!avail.available) {
        return res.status(409).json({
          verified: false,
          available: false,
          status: avail.status,
          error: avail.status === 'premium'
            ? 'This is a premium-priced domain. Standard checkout is disabled.'
            : 'This domain was just taken. Please choose another name.',
        });
      }

      res.json({
        verified: true,
        available: true,
        domain: cleanDomain,
        tld,
        priceNGN: pricing.retail_register_ngn,
        renewalPriceNGN: pricing.retail_renew_ngn,
        supplierCostNGN: pricing.supplier_cost_ngn,
        supplier: 'Namecheap Domain API',
      });
    } catch (supplierErr) {
      return res.status(503).json({
        verified: false,
        available: false,
        error: "We couldn't check this name. Try again.",
      });
    }
  } catch (err) {
    res.status(500).json({ error: 'Verification failed.' });
  }
});

/**
 * GET /api/domains/my
 * Lists all domains belonging to the signed-in customer.
 */
router.get('/my', requireAuth, (req, res) => {
  try {
    const domains = db.prepare(`
      SELECT d.*, pb.retail_renew_ngn as renewal_price_ngn
      FROM domains d
      LEFT JOIN price_book pb ON pb.tld = d.tld COLLATE NOCASE
      WHERE d.user_id = ?
      ORDER BY d.created_at DESC
    `).all(req.user.id);

    const formatted = domains.map((d) => {
      let ns = ['dns1.registrar-servers.com', 'dns2.registrar-servers.com'];
      try {
        ns = JSON.parse(d.nameservers);
      } catch (e) {}

      const expiry = new Date(d.expiry_date);
      const now = new Date();
      const diffDays = Math.ceil((expiry - now) / (1000 * 60 * 60 * 24));

      return {
        id: d.id,
        domain_name: d.domain_name,
        tld: d.tld,
        status: d.status,
        nameservers: ns,
        registered_at: d.registered_at,
        expiry_date: d.expiry_date,
        renewal_price_ngn: d.renewal_price_ngn || 24500,
        auto_renew: !!d.auto_renew,
        days_to_expiry: diffDays,
        is_expiring_soon: diffDays <= 30 && diffDays > 0,
        is_expired: diffDays <= 0,
        supplier_reference: d.supplier_reference,
      };
    });

    res.json({ domains: formatted });
  } catch (err) {
    console.error('[GET_MY_DOMAINS_ERROR]:', err);
    res.status(500).json({ error: 'Failed to fetch customer domains.' });
  }
});

/**
 * GET /api/domains/by-id/:id
 * Permanent domain view by numeric ID or domain name slug
 */
router.get('/by-id/:id', requireAuth, (req, res) => {
  try {
    const param = req.params.id.trim().toLowerCase();
    let domain;

    if (/^\d+$/.test(param)) {
      domain = db.prepare(`
        SELECT d.*, pb.retail_renew_ngn as renewal_price_ngn
        FROM domains d
        LEFT JOIN price_book pb ON pb.tld = d.tld COLLATE NOCASE
        WHERE d.id = ? AND d.user_id = ?
      `).get(Number(param), req.user.id);
    } else {
      domain = db.prepare(`
        SELECT d.*, pb.retail_renew_ngn as renewal_price_ngn
        FROM domains d
        LEFT JOIN price_book pb ON pb.tld = d.tld COLLATE NOCASE
        WHERE d.domain_name = ? AND d.user_id = ?
      `).get(param, req.user.id);
    }

    if (!domain) {
      return res.status(404).json({ error: 'Domain not found in your account.' });
    }

    let ns = ['dns1.registrar-servers.com', 'dns2.registrar-servers.com'];
    try {
      ns = JSON.parse(domain.nameservers);
    } catch (e) {}

    const expiry = new Date(domain.expiry_date);
    const now = new Date();
    const diffDays = Math.ceil((expiry - now) / (1000 * 60 * 60 * 24));

    // Ensure initial default DNS records exist
    ensureDefaultDnsRecords(domain.id, domain.domain_name);

    const isNamecheapDns = ns.some((n) => n.includes('registrar-servers.com'));
    const isNileHostingDns = ns.some((n) => n.includes('nilespace.ng'));

    res.json({
      domain: {
        ...domain,
        nameservers: ns,
        is_namecheap_dns: isNamecheapDns,
        is_nile_dns: isNamecheapDns || isNileHostingDns,
        authoritative_provider: isNamecheapDns ? 'Namecheap Default DNS' : (isNileHostingDns ? 'Nile Reseller Hosting Private NS' : 'External Provider'),
        renewal_price_ngn: domain.renewal_price_ngn || 24500,
        days_to_expiry: diffDays,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load domain.' });
  }
});

/**
 * GET /api/domains/by-id/:id/dns
 * Fetch DNS records, history, and authoritative provider detection
 */
router.get('/by-id/:id/dns', requireAuth, (req, res) => {
  try {
    const domainId = Number(req.params.id);
    const domain = db.prepare('SELECT * FROM domains WHERE id = ? AND user_id = ?').get(domainId, req.user.id);
    if (!domain) return res.status(404).json({ error: 'Domain not found.' });

    ensureDefaultDnsRecords(domain.id, domain.domain_name);

    let ns = ['dns1.registrar-servers.com', 'dns2.registrar-servers.com'];
    try {
      ns = JSON.parse(domain.nameservers);
    } catch (e) {}

    const isNamecheapDns = ns.some((n) => n.includes('registrar-servers.com'));
    const isNileHostingDns = ns.some((n) => n.includes('nilespace.ng'));
    const isAuthoritative = isNamecheapDns || isNileHostingDns;

    const records = db.prepare('SELECT * FROM dns_records WHERE domain_id = ? ORDER BY type ASC, host ASC').all(domain.id);
    const history = db.prepare('SELECT * FROM dns_history WHERE domain_id = ? ORDER BY created_at DESC LIMIT 20').all(domain.id);

    res.json({
      domain_name: domain.domain_name,
      authoritative_provider: isNamecheapDns ? 'Namecheap Default DNS' : (isNileHostingDns ? 'Nile Reseller Hosting Private NS' : 'External Provider'),
      is_nile_dns: isAuthoritative,
      nameservers: ns,
      records,
      history,
      external_dns_instructions: !isAuthoritative ? {
        message: 'This domain uses external nameservers. Update DNS records at your authoritative DNS provider.',
        nameservers: ns,
        requiredRecords: [
          { type: 'A', host: '@', value: '198.54.116.2', description: 'Points root website to Nile Basic Hosting cluster' },
          { type: 'CNAME', host: 'www', value: domain.domain_name, description: 'Points www subdomain to root' },
          { type: 'MX', host: '@', value: 'mail.nilespace.ng', priority: 10, description: 'Directs incoming email to Nile Business Email' },
          { type: 'TXT', host: '@', value: 'v=spf1 include:spf.nilespace.ng ~all', description: 'Authorizes Nile mail server to send on behalf of domain' },
        ]
      } : null,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load DNS records.' });
  }
});

/**
 * POST /api/domains/by-id/:id/dns
 * Add a new DNS record (Type: A, AAAA, CNAME, MX, TXT)
 * Preserves all existing records in the zone.
 */
router.post('/by-id/:id/dns', requireAuth, async (req, res) => {
  try {
    const domainId = Number(req.params.id);
    const domain = db.prepare('SELECT * FROM domains WHERE id = ? AND user_id = ?').get(domainId, req.user.id);
    if (!domain) return res.status(404).json({ error: 'Domain not found.' });

    const { type, host = '@', value, priority = 10, ttl = 3600 } = req.body;

    if (!type || !value) {
      return res.status(400).json({ error: 'Record type and value are required.' });
    }

    const cleanType = type.trim().toUpperCase();
    const cleanHost = host.trim().toLowerCase() || '@';
    const cleanValue = value.trim();

    if (!['A', 'AAAA', 'CNAME', 'MX', 'TXT'].includes(cleanType)) {
      return res.status(400).json({ error: 'Supported types are A, AAAA, CNAME, MX, TXT.' });
    }

    // Insert record
    const insert = db.prepare(`
      INSERT INTO dns_records (domain_id, type, host, value, priority, ttl)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      domain.id,
      cleanType,
      cleanHost,
      cleanValue,
      cleanType === 'MX' ? Number(priority) || 10 : null,
      Number(ttl) || 3600
    );

    // Record history
    db.prepare(`
      INSERT INTO dns_history (domain_id, action, details, performed_by)
      VALUES (?, 'create', ?, ?)
    `).run(
      domain.id,
      `Added ${cleanType} record: ${cleanHost} → ${cleanValue}${cleanType === 'MX' ? ` (priority ${priority})` : ''}`,
      req.user.email
    );

    // If Namecheap-managed zone, sync host records to Namecheap API
    let ns = [];
    try { ns = JSON.parse(domain.nameservers); } catch (e) {}
    if (ns.some(n => n.includes('registrar-servers.com'))) {
      const allRecords = db.prepare('SELECT * FROM dns_records WHERE domain_id = ?').all(domain.id);
      await setNamecheapDnsHosts(domain.domain_name, allRecords);
    }

    const newRecord = db.prepare('SELECT * FROM dns_records WHERE id = ?').get(insert.lastInsertRowid);

    res.status(201).json({
      success: true,
      message: `${cleanType} record added successfully and synced to authoritative zone.`,
      record: newRecord,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add DNS record.' });
  }
});

/**
 * PUT /api/domains/by-id/:id/dns/:recordId
 * Edit an existing DNS record, preserving the rest of the zone
 */
router.put('/by-id/:id/dns/:recordId', requireAuth, async (req, res) => {
  try {
    const domainId = Number(req.params.id);
    const recordId = Number(req.params.recordId);

    const domain = db.prepare('SELECT * FROM domains WHERE id = ? AND user_id = ?').get(domainId, req.user.id);
    if (!domain) return res.status(404).json({ error: 'Domain not found.' });

    const existingRecord = db.prepare('SELECT * FROM dns_records WHERE id = ? AND domain_id = ?').get(recordId, domainId);
    if (!existingRecord) return res.status(404).json({ error: 'DNS record not found.' });

    const { host, value, priority, ttl } = req.body;

    db.prepare(`
      UPDATE dns_records
      SET host = COALESCE(?, host),
          value = COALESCE(?, value),
          priority = COALESCE(?, priority),
          ttl = COALESCE(?, ttl),
          updated_at = datetime('now')
      WHERE id = ?
    `).run(
      host !== undefined ? host.trim() : null,
      value !== undefined ? value.trim() : null,
      priority !== undefined ? Number(priority) : null,
      ttl !== undefined ? Number(ttl) : null,
      recordId
    );

    db.prepare(`
      INSERT INTO dns_history (domain_id, action, details, performed_by)
      VALUES (?, 'update', ?, ?)
    `).run(
      domain.id,
      `Updated ${existingRecord.type} record: previous "${existingRecord.host} → ${existingRecord.value}", new "${host || existingRecord.host} → ${value || existingRecord.value}"`,
      req.user.email
    );

    // Sync to Namecheap API if on Default DNS
    let ns = [];
    try { ns = JSON.parse(domain.nameservers); } catch (e) {}
    if (ns.some(n => n.includes('registrar-servers.com'))) {
      const allRecords = db.prepare('SELECT * FROM dns_records WHERE domain_id = ?').all(domain.id);
      await setNamecheapDnsHosts(domain.domain_name, allRecords);
    }

    const updated = db.prepare('SELECT * FROM dns_records WHERE id = ?').get(recordId);

    res.json({
      success: true,
      message: 'DNS record updated successfully.',
      record: updated,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update DNS record.' });
  }
});

/**
 * DELETE /api/domains/by-id/:id/dns/:recordId
 * Delete a single DNS record, keeping remaining records intact
 */
router.delete('/by-id/:id/dns/:recordId', requireAuth, async (req, res) => {
  try {
    const domainId = Number(req.params.id);
    const recordId = Number(req.params.recordId);

    const domain = db.prepare('SELECT * FROM domains WHERE id = ? AND user_id = ?').get(domainId, req.user.id);
    if (!domain) return res.status(404).json({ error: 'Domain not found.' });

    const existingRecord = db.prepare('SELECT * FROM dns_records WHERE id = ? AND domain_id = ?').get(recordId, domainId);
    if (!existingRecord) return res.status(404).json({ error: 'DNS record not found.' });

    db.prepare('DELETE FROM dns_records WHERE id = ?').run(recordId);

    db.prepare(`
      INSERT INTO dns_history (domain_id, action, details, performed_by)
      VALUES (?, 'delete', ?, ?)
    `).run(
      domain.id,
      `Deleted ${existingRecord.type} record for host "${existingRecord.host}" with value "${existingRecord.value}"`,
      req.user.email
    );

    // Sync to Namecheap API if on Default DNS
    let ns = [];
    try { ns = JSON.parse(domain.nameservers); } catch (e) {}
    if (ns.some(n => n.includes('registrar-servers.com'))) {
      const allRecords = db.prepare('SELECT * FROM dns_records WHERE domain_id = ?').all(domain.id);
      await setNamecheapDnsHosts(domain.domain_name, allRecords);
    }

    res.json({
      success: true,
      message: `Deleted ${existingRecord.type} record for ${existingRecord.host}.`,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete DNS record.' });
  }
});

/**
 * POST /api/domains/by-id/:id/dns/templates/:template
 * Quick template application: connect_website, setup_email, google_workspace
 * Critical rule: Connecting website replaces only A / CNAME records, leaving MX & TXT records 100% intact!
 */
router.post('/by-id/:id/dns/templates/:template', requireAuth, async (req, res) => {
  try {
    const domainId = Number(req.params.id);
    const template = req.params.template.toLowerCase();

    const domain = db.prepare('SELECT * FROM domains WHERE id = ? AND user_id = ?').get(domainId, req.user.id);
    if (!domain) return res.status(404).json({ error: 'Domain not found.' });

    if (template === 'connect_website') {
      // Namecheap Reseller Hosting cluster IP (198.54.116.2)
      // Strictly replace only root A and www CNAME, keeping MX and TXT records intact!
      db.prepare("DELETE FROM dns_records WHERE domain_id = ? AND type = 'A' AND host = '@'").run(domain.id);
      db.prepare("DELETE FROM dns_records WHERE domain_id = ? AND type = 'CNAME' AND host = 'www'").run(domain.id);
      db.prepare("INSERT INTO dns_records (domain_id, type, host, value, ttl) VALUES (?, 'A', '@', '198.54.116.2', 3600)").run(domain.id);
      db.prepare("INSERT INTO dns_records (domain_id, type, host, value, ttl) VALUES (?, 'CNAME', 'www', '@', 3600)").run(domain.id);

      db.prepare(`INSERT INTO dns_history (domain_id, action, details, performed_by) VALUES (?, 'template_apply', 'Pointed website to Namecheap Reseller Hosting (198.54.116.2) while preserving email records intact', ?)`).run(domain.id, req.user.email);
    } else if (template === 'setup_email') {
      // Nile Business Email MX and SPF, leaving website A record intact
      db.prepare("DELETE FROM dns_records WHERE domain_id = ? AND type = 'MX'").run(domain.id);
      db.prepare("INSERT INTO dns_records (domain_id, type, host, value, priority, ttl) VALUES (?, 'MX', '@', 'mail.nilespace.ng', 10, 3600)").run(domain.id);
      db.prepare("INSERT INTO dns_records (domain_id, type, host, value, ttl) VALUES (?, 'TXT', '@', 'v=spf1 include:spf.nilespace.ng ~all', 3600)").run(domain.id);

      db.prepare(`INSERT INTO dns_history (domain_id, action, details, performed_by) VALUES (?, 'template_apply', 'Applied Nile Business Email template (MX mail.nilespace.ng + SPF) preserving website records', ?)`).run(domain.id, req.user.email);
    } else if (template === 'google_workspace') {
      // Google Workspace MX records
      db.prepare("DELETE FROM dns_records WHERE domain_id = ? AND type = 'MX'").run(domain.id);
      db.prepare("INSERT INTO dns_records (domain_id, type, host, value, priority, ttl) VALUES (?, 'MX', '@', 'aspmx.l.google.com', 1, 3600)").run(domain.id);
      db.prepare("INSERT INTO dns_records (domain_id, type, host, value, priority, ttl) VALUES (?, 'MX', '@', 'alt1.aspmx.l.google.com', 5, 3600)").run(domain.id);
      db.prepare("INSERT INTO dns_records (domain_id, type, host, value, priority, ttl) VALUES (?, 'MX', '@', 'alt2.aspmx.l.google.com', 5, 3600)").run(domain.id);

      db.prepare(`INSERT INTO dns_history (domain_id, action, details, performed_by) VALUES (?, 'template_apply', 'Applied Google Workspace MX template', ?)`).run(domain.id, req.user.email);
    } else {
      return res.status(400).json({ error: 'Unknown template name.' });
    }

    // Sync to Namecheap API if on Default DNS
    let ns = [];
    try { ns = JSON.parse(domain.nameservers); } catch (e) {}
    if (ns.some(n => n.includes('registrar-servers.com'))) {
      const allRecords = db.prepare('SELECT * FROM dns_records WHERE domain_id = ?').all(domain.id);
      await setNamecheapDnsHosts(domain.domain_name, allRecords);
    }

    const updatedRecords = db.prepare('SELECT * FROM dns_records WHERE domain_id = ? ORDER BY type ASC, host ASC').all(domain.id);

    res.json({
      success: true,
      message: `Template "${template}" applied successfully! Zone updated.`,
      records: updatedRecords,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to apply template.' });
  }
});

/**
 * POST /api/domains/:name/nameservers
 * Update nameservers with Namecheap (Delegation controls)
 */
router.post('/:name/nameservers', requireAuth, async (req, res) => {
  try {
    const cleanDomain = req.params.name.trim().toLowerCase();
    const { nameservers, simulateTimeout = false } = req.body;

    if (!Array.isArray(nameservers) || nameservers.length < 2) {
      return res.status(400).json({ error: 'At least two nameservers are required.' });
    }

    const cleanNs = nameservers
      .map((ns) => (ns || '').trim().toLowerCase())
      .filter((ns) => ns.length > 0);

    if (cleanNs.length < 2) {
      return res.status(400).json({ error: 'Please provide at least 2 valid nameservers.' });
    }

    const domain = db.prepare('SELECT * FROM domains WHERE domain_name = ? AND user_id = ?').get(cleanDomain, req.user.id);
    if (!domain) {
      return res.status(404).json({ error: 'Domain not found in your account.' });
    }

    let currentNs = [];
    try {
      currentNs = JSON.parse(domain.nameservers);
    } catch (e) {}

    // Call Namecheap nameserver delegation method
    const updateRes = await updateNamecheapNameservers(cleanDomain, cleanNs, simulateTimeout);

    const nsJson = JSON.stringify(cleanNs);
    db.prepare(`
      UPDATE domains
      SET nameservers = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(nsJson, domain.id);

    db.prepare(`
      INSERT INTO audit_logs (event_type, reference, details)
      VALUES (?, ?, ?)
    `).run('NAMESERVERS_UPDATED', cleanDomain, JSON.stringify({
      userId: req.user.id,
      previousNameservers: currentNs,
      newNameservers: cleanNs,
      supplierRef: updateRes.supplierRef,
      supplier: 'Namecheap Domain API'
    }));

    res.json({
      success: true,
      message: 'Nameservers updated and confirmed with Namecheap delegation controls.',
      domain: cleanDomain,
      currentNameservers: cleanNs,
      previousNameservers: currentNs,
    });
  } catch (err) {
    console.error('[NAMESERVER_UPDATE_ERROR]:', err);
    res.status(500).json({ error: `Failed to update nameservers: ${err.message}` });
  }
});

/**
 * GET /api/domains/:name/renewal-quote
 * Returns exact NGN renewal amount before renewal payment
 */
router.get('/:name/renewal-quote', requireAuth, (req, res) => {
  try {
    const cleanDomain = req.params.name.trim().toLowerCase();
    const domain = db.prepare('SELECT * FROM domains WHERE domain_name = ? AND user_id = ?').get(cleanDomain, req.user.id);
    if (!domain) {
      return res.status(404).json({ error: 'Domain not found in your account.' });
    }

    const priceRow = db.prepare('SELECT * FROM price_book WHERE tld = ? COLLATE NOCASE').get(domain.tld);
    const renewalAmountNgn = priceRow?.retail_renew_ngn || 24500;

    res.json({
      domain: cleanDomain,
      tld: domain.tld,
      termYears: 1,
      currentExpiry: domain.expiry_date,
      renewalAmountNGN: renewalAmountNgn,
      currency: 'NGN',
      supplier: priceRow?.supplier || 'namecheap',
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to calculate renewal quote.' });
  }
});

export default router;
