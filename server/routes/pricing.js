import express from 'express';
import db from '../db.js';
import { getNamecheapProviderStatus } from '../providers/namecheap.js';

const router = express.Router();

/**
 * Shared Nile Space Unified Price Catalogue
 * Sourced directly from SQLite price_book and Namecheap Reseller plan capacity.
 * Powers /pricing, domain search, product pages, checkout quotes, and invoices.
 */
router.get('/catalogue', (req, res) => {
  try {
    const priceRows = db.prepare('SELECT * FROM price_book').all();
    const priceMap = new Map();
    priceRows.forEach((r) => priceMap.set(r.tld.toLowerCase(), r));

    const com = priceMap.get('.com') || {
      retail_register_ngn: 24500,
      retail_renew_ngn: 24500,
      retail_transfer_ngn: 24500,
      supplier_cost_usd: 10.48,
      supplier_fees_usd: 0.18,
      conversion_rate_usd_ngn: 1550,
      margin_ngn: 7977,
      status: 'active',
      enabled: 1,
    };

    const net = priceMap.get('.net') || {
      retail_register_ngn: 28500,
      retail_renew_ngn: 28500,
      retail_transfer_ngn: 28500,
      supplier_cost_usd: 12.98,
      supplier_fees_usd: 0.18,
      conversion_rate_usd_ngn: 1550,
      margin_ngn: 8102,
      status: 'active',
      enabled: 1,
    };

    const org = priceMap.get('.org') || {
      retail_register_ngn: 29500,
      retail_renew_ngn: 29500,
      retail_transfer_ngn: 29500,
      supplier_cost_usd: 13.98,
      supplier_fees_usd: 0.18,
      conversion_rate_usd_ngn: 1550,
      margin_ngn: 7552,
      status: 'active',
      enabled: 1,
    };

    const comNg = priceMap.get('.com.ng') || {
      status: 'unsupported_on_namecheap',
      enabled: 0,
      note: 'Namecheap domain API does not support Nigerian ccTLDs (.com.ng). Purchase action disabled on Namecheap. Customers can connect existing domains to Nile Basic Hosting & Business Email.',
    };

    const ng = priceMap.get('.ng') || {
      status: 'unsupported_on_namecheap',
      enabled: 0,
      note: 'National ccTLD (.ng) is not available through Namecheap API. Register via NiRA registrar and connect to Nile Space.',
    };

    const domains = [
      {
        tld: '.com',
        name: 'Global Commercial',
        supplier: 'Namecheap Domain API',
        supplierCostUSD: com.supplier_cost_usd,
        supplierFeesUSD: com.supplier_fees_usd,
        conversionRateUSDNGN: com.conversion_rate_usd_ngn,
        supplierCostNGN: Math.round((com.supplier_cost_usd + com.supplier_fees_usd) * com.conversion_rate_usd_ngn),
        nileMarginNGN: com.margin_ngn,
        registerPriceNGN: com.retail_register_ngn,
        renewalPriceNGN: com.retail_renew_ngn,
        transferPriceNGN: com.retail_transfer_ngn,
        transferSupported: true,
        transferNote: 'Available via EPP code with 1-year extension included',
        status: com.status === 'active' && com.enabled ? 'active' : 'paused',
        canRegister: com.status === 'active' && com.enabled,
        badge: 'Recommended',
        description: 'Worldwide commercial standard top-level domain registered and fulfilled directly via Namecheap Domain API.',
        premiumPolicy: 'Standard pricing applies to regular names. Premium registry domains require individual quotation.',
      },
      {
        tld: '.net',
        name: 'Global Network',
        supplier: 'Namecheap Domain API',
        supplierCostUSD: net.supplier_cost_usd,
        supplierFeesUSD: net.supplier_fees_usd,
        conversionRateUSDNGN: net.conversion_rate_usd_ngn,
        supplierCostNGN: Math.round((net.supplier_cost_usd + net.supplier_fees_usd) * net.conversion_rate_usd_ngn),
        nileMarginNGN: net.margin_ngn,
        registerPriceNGN: net.retail_register_ngn,
        renewalPriceNGN: net.retail_renew_ngn,
        transferPriceNGN: net.retail_transfer_ngn,
        transferSupported: true,
        transferNote: 'Available with 1-year extension',
        status: net.status === 'active' && net.enabled ? 'active' : 'paused',
        canRegister: net.status === 'active' && net.enabled,
        badge: 'Network Infrastructure',
        description: 'Global infrastructure and tech domain extension fulfilled via Namecheap API.',
        premiumPolicy: 'Standard pricing applies to regular registrations.',
      },
      {
        tld: '.org',
        name: 'Public Interest / Organization',
        supplier: 'Namecheap Domain API',
        supplierCostUSD: org.supplier_cost_usd,
        supplierFeesUSD: org.supplier_fees_usd,
        conversionRateUSDNGN: org.conversion_rate_usd_ngn,
        supplierCostNGN: Math.round((org.supplier_cost_usd + org.supplier_fees_usd) * org.conversion_rate_usd_ngn),
        nileMarginNGN: org.margin_ngn,
        registerPriceNGN: org.retail_register_ngn,
        renewalPriceNGN: org.retail_renew_ngn,
        transferPriceNGN: org.retail_transfer_ngn,
        transferSupported: true,
        transferNote: 'Available with 1-year extension',
        status: org.status === 'active' && org.enabled ? 'active' : 'paused',
        canRegister: org.status === 'active' && org.enabled,
        badge: 'Organization',
        description: 'Globally recognized extension for communities, NGOs, and businesses.',
        premiumPolicy: 'Standard pricing applies.',
      },
      {
        tld: '.com.ng',
        name: 'Nigeria Commercial (External / Connect Only)',
        supplier: 'NiRA / External Registrars',
        registerPriceNGN: null,
        renewalPriceNGN: null,
        transferPriceNGN: null,
        transferSupported: false,
        status: 'unsupported_on_namecheap',
        canRegister: false,
        badge: 'Connect External Domain',
        description: 'Namecheap Domain API does not support Nigerian ccTLDs (.com.ng). Purchase action is disabled. You can register your .com.ng at any NiRA registrar and connect it to Nile Basic Hosting or Business Email.',
        actionLabel: 'Connect to Hosting or Email',
      },
      {
        tld: '.ng',
        name: 'Nigeria National TLD (External / Connect Only)',
        supplier: 'NiRA / External Registrars',
        registerPriceNGN: null,
        renewalPriceNGN: null,
        transferPriceNGN: null,
        transferSupported: false,
        status: 'unsupported_on_namecheap',
        canRegister: false,
        badge: 'Connect External Domain',
        description: 'National ccTLD (.ng) is not available through Namecheap API. Register with a NiRA-accredited registrar and point to Nile Space Hosting or Business Email.',
        actionLabel: 'Connect to Hosting or Email',
      },
    ];

    const hosting = {
      id: 'basic_cpanel',
      name: 'Basic Web Hosting',
      tagline: 'High-speed cPanel hosting powered by Namecheap Reseller Hosting with Nile branding',
      annualCostNGN: 25000,
      monthlyCostNGN: 2500,
      renewalCostNGN: 25000,
      billingPeriod: '1 Year (Annual)',
      supplier: 'Namecheap Reseller Hosting (WHM / cPanel)',
      specs: {
        websites: '1 Primary Business Website (+ 3 subdomains)',
        storage: '10 GB NVMe SSD High-Speed Storage',
        bandwidth: 'Unmetered Monthly Bandwidth',
        ssl: 'Free AutoSSL Certificate Included',
        backups: 'Automated Daily Remote Backups',
        controlPanel: 'cPanel Control Panel (Port 2083) with Softaculous 1-Click App Installer',
        databases: 'Unlimited MySQL Databases',
        nameservers: 'Private Nameservers (ns1.nilespace.ng / ns2.nilespace.ng)',
        emailInclusion: 'Includes 5 standard cPanel webmail mailboxes. Standalone Business Email is sold separately for customers without hosting or needing isolated mail subscriptions.',
      },
      serverIp: '198.54.116.2',
      serverLocation: 'Namecheap Reseller Shared Cluster',
      whitelabelBranding: 'Nile Space Branded cPanel',
    };

    const email = {
      id: 'business_mailbox',
      name: 'Business Email',
      tagline: 'Professional ad-free email with your custom business domain',
      pricePerMailboxYearNGN: 12000,
      monthlyEquivalentNGN: 1000,
      renewalCostNGN: 12000,
      billingPeriod: '1 Year (Annual)',
      storagePerMailbox: '10 GB Cloud Mailbox Storage',
      webmailAccess: 'Modern Webmail Client (Port 2096) with Mobile Sync (IMAP / SMTP)',
      protocols: 'Full IMAP (Port 993), POP3, and TLS-Secured SMTP (Port 465)',
      security: 'Inbound Spam & Phishing Shield with ClamAV Anti-virus',
      provisioningMethod: 'White-label mailboxes provisioned on Namecheap Reseller Hosting plan with customer isolation',
      compatibility: 'Compatible with any Nile Space domain or existing domain from any registrar (including external .com.ng and .ng domains)',
      avoidPayingTwiceNote: 'If you already have Nile Basic Hosting, you receive 5 cPanel mailboxes included at no extra charge. Standalone Business Email is for domains without website hosting or requiring isolated email subscriptions.',
    };

    res.json({
      currency: 'NGN',
      currencySymbol: '₦',
      domains,
      hosting,
      email,
      provider: getNamecheapProviderStatus(),
      lastUpdated: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[PRICING_CATALOGUE_ERR]:', err);
    res.status(500).json({ error: 'Failed to fetch price catalogue.' });
  }
});

/**
 * POST /api/pricing/quote
 * Generates an immutable quote snapshot for an order that binds supplier cost, FX rate,
 * margin, and retail price against the order record.
 */
router.post('/quote', (req, res) => {
  try {
    const { itemType, identifier, quantity = 1, termYears = 1 } = req.body;

    if (itemType === 'domain' || itemType === 'domain_registration') {
      const cleanDomain = identifier.toLowerCase().trim();
      let tld = cleanDomain.startsWith('.') ? cleanDomain : `.${cleanDomain}`;
      if (cleanDomain.includes('.')) {
        const parts = cleanDomain.split('.');
        tld = parts.length > 2 && parts.slice(-2).join('.') === 'com.ng' 
          ? '.com.ng' 
          : `.${parts[parts.length - 1]}`;
      }

      const pricing = db.prepare('SELECT * FROM price_book WHERE tld = ? COLLATE NOCASE').get(tld);
      if (!pricing || pricing.enabled !== 1 || pricing.status !== 'active') {
        return res.status(400).json({
          error: `Registrations for ${tld} are not available on Namecheap infrastructure.`,
        });
      }

      const quote = {
        itemType: 'domain',
        identifier: cleanDomain,
        tld,
        termYears,
        supplier: pricing.supplier,
        supplierCostUSD: pricing.supplier_cost_usd,
        supplierFeesUSD: pricing.supplier_fees_usd,
        conversionRateUSDNGN: pricing.conversion_rate_usd_ngn,
        conversionRateUsdToNgn: pricing.conversion_rate_usd_ngn,
        supplierCostNGN: pricing.supplier_cost_ngn,
        marginNGN: pricing.margin_ngn,
        retailRegisterNGN: pricing.retail_register_ngn,
        retailPriceNGN: pricing.retail_register_ngn,
        retailRenewNGN: pricing.retail_renew_ngn,
        amountNGN: pricing.retail_register_ngn * termYears,
        renewalTotalNGN: pricing.retail_renew_ngn * termYears,
        currency: 'NGN',
        effectiveDate: pricing.effective_date || new Date().toISOString(),
      };

      return res.json({ quote });
    }

    if (itemType === 'hosting') {
      const quote = {
        itemType: 'hosting',
        identifier: identifier.toLowerCase().trim(),
        termYears,
        supplier: 'namecheap_reseller',
        amountNGN: 25000 * termYears,
        renewalTotalNGN: 25000 * termYears,
        serverIp: '198.54.116.2',
        effectiveDate: new Date().toISOString(),
      };
      return res.json({ quote });
    }

    if (itemType === 'email') {
      const qty = Math.max(1, parseInt(quantity, 10) || 1);
      const quote = {
        itemType: 'email',
        identifier: identifier.toLowerCase().trim(),
        quantity: qty,
        termYears,
        supplier: 'namecheap_reseller_cpanel',
        pricePerMailboxNGN: 12000,
        amountNGN: 12000 * qty * termYears,
        renewalTotalNGN: 12000 * qty * termYears,
        effectiveDate: new Date().toISOString(),
      };
      return res.json({ quote });
    }

    res.status(400).json({ error: 'Invalid itemType. Must be domain, hosting, or email.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate quote.' });
  }
});

export default router;
