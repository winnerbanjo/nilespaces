import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'nilespace.db');
const db = new DatabaseSync(DB_PATH);

// Enable WAL mode and foreign keys for high performance and integrity
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  -- Users
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    phone TEXT,
    company_name TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    postal_code TEXT,
    country TEXT DEFAULT 'NG',
    role TEXT DEFAULT 'customer',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  -- Nile Price Book
  CREATE TABLE IF NOT EXISTS price_book (
    tld TEXT PRIMARY KEY COLLATE NOCASE,
    enabled INTEGER NOT NULL DEFAULT 1,
    supplier_cost_ngn INTEGER NOT NULL,
    retail_register_ngn INTEGER NOT NULL,
    retail_renew_ngn INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    note TEXT,
    updated_at TEXT DEFAULT (datetime('now'))
  );

  -- Domains owned by customers
  CREATE TABLE IF NOT EXISTS domains (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    domain_name TEXT UNIQUE NOT NULL COLLATE NOCASE,
    tld TEXT NOT NULL COLLATE NOCASE,
    status TEXT NOT NULL DEFAULT 'active',
    nameservers TEXT NOT NULL DEFAULT '["ns1.hostafrica.com","ns2.hostafrica.com"]',
    registered_at TEXT DEFAULT (datetime('now')),
    expiry_date TEXT NOT NULL,
    auto_renew INTEGER DEFAULT 0,
    supplier_reference TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  -- Orders (registration, renewal) with full idempotency tracking
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference TEXT UNIQUE NOT NULL,
    user_id INTEGER NOT NULL REFERENCES users(id),
    domain_name TEXT NOT NULL COLLATE NOCASE,
    tld TEXT NOT NULL COLLATE NOCASE,
    action TEXT NOT NULL DEFAULT 'register',
    term_years INTEGER NOT NULL DEFAULT 1,
    amount_ngn INTEGER NOT NULL,
    currency TEXT NOT NULL DEFAULT 'NGN',
    status TEXT NOT NULL DEFAULT 'pending_payment',
    paystack_reference TEXT,
    paystack_status TEXT,
    supplier_reference TEXT,
    registrar_status TEXT DEFAULT 'none',
    confirmed_expiry TEXT,
    refund_status TEXT DEFAULT 'none',
    refund_reason TEXT,
    support_action_required TEXT,
    registrant_snapshot TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  -- Support & Refund Cases (explicit vela.ng scenario)
  CREATE TABLE IF NOT EXISTS support_cases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_number TEXT UNIQUE NOT NULL,
    order_id INTEGER REFERENCES orders(id),
    user_id INTEGER REFERENCES users(id),
    domain_name TEXT NOT NULL COLLATE NOCASE,
    customer_email TEXT NOT NULL,
    issue_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    payment_reference TEXT,
    supplier_reference TEXT,
    recommended_action TEXT,
    customer_notes TEXT,
    staff_notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  -- Audit logs for compliance & proof
  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL,
    reference TEXT,
    details TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- DNS Records for Nile-managed zones
  CREATE TABLE IF NOT EXISTS dns_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    domain_id INTEGER NOT NULL REFERENCES domains(id) ON DELETE CASCADE,
    type TEXT NOT NULL COLLATE NOCASE, -- 'A', 'AAAA', 'CNAME', 'MX', 'TXT'
    host TEXT NOT NULL DEFAULT '@',
    value TEXT NOT NULL,
    priority INTEGER DEFAULT 10,
    ttl INTEGER DEFAULT 3600,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  -- DNS change history log
  CREATE TABLE IF NOT EXISTS dns_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    domain_id INTEGER NOT NULL REFERENCES domains(id) ON DELETE CASCADE,
    action TEXT NOT NULL, -- 'create', 'update', 'delete', 'template_apply'
    details TEXT,
    performed_by TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Basic Hosting Subscriptions
  CREATE TABLE IF NOT EXISTS hosting_subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    order_id INTEGER REFERENCES orders(id),
    plan_name TEXT NOT NULL DEFAULT 'Basic Web Hosting',
    domain_name TEXT NOT NULL COLLATE NOCASE,
    is_external_domain INTEGER DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active', -- 'provisioning', 'active', 'suspended'
    cpanel_username TEXT,
    cpanel_url TEXT DEFAULT 'https://cpanel.nilespace.ng:2083',
    server_ip TEXT DEFAULT '102.130.112.44',
    storage_mb INTEGER DEFAULT 10240,
    monthly_cost_ngn INTEGER DEFAULT 2500,
    annual_cost_ngn INTEGER DEFAULT 25000,
    expiry_date TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  -- Business Mailboxes
  CREATE TABLE IF NOT EXISTS mailboxes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    order_id INTEGER REFERENCES orders(id),
    email_address TEXT UNIQUE NOT NULL COLLATE NOCASE,
    domain_name TEXT NOT NULL COLLATE NOCASE,
    is_external_domain INTEGER DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active', -- 'pending_dns', 'active', 'suspended'
    dns_verified INTEGER DEFAULT 1,
    quota_mb INTEGER DEFAULT 10240,
    annual_cost_ngn INTEGER DEFAULT 12000,
    webmail_url TEXT DEFAULT 'https://mail.nilespace.ng',
    expiry_date TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  -- Mailbox Webmail Simulation Messages
  CREATE TABLE IF NOT EXISTS mailbox_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mailbox_id INTEGER NOT NULL REFERENCES mailboxes(id) ON DELETE CASCADE,
    sender TEXT NOT NULL,
    recipient TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    folder TEXT NOT NULL DEFAULT 'inbox', -- 'inbox', 'sent'
    is_read INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Customer Support Tickets (Accessible anywhere via Help launcher)
  CREATE TABLE IF NOT EXISTS support_tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_number TEXT UNIQUE NOT NULL,
    user_id INTEGER REFERENCES users(id),
    customer_email TEXT NOT NULL,
    customer_name TEXT,
    service_type TEXT NOT NULL DEFAULT 'general', -- 'domain', 'hosting', 'email', 'billing', 'general'
    service_identifier TEXT, -- e.g. domain name or mailbox address
    subject TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open', -- 'open', 'in_progress', 'resolved'
    priority TEXT NOT NULL DEFAULT 'normal', -- 'low', 'normal', 'urgent'
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  -- Support Ticket Messages / Conversation History
  CREATE TABLE IF NOT EXISTS support_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
    sender_role TEXT NOT NULL, -- 'customer', 'staff', 'system'
    sender_name TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Invoices and Billing
  CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    order_id INTEGER REFERENCES orders(id),
    invoice_number TEXT UNIQUE NOT NULL,
    description TEXT NOT NULL,
    amount_ngn INTEGER NOT NULL,
    currency TEXT NOT NULL DEFAULT 'NGN',
    status TEXT NOT NULL DEFAULT 'paid', -- 'paid', 'pending', 'refunded'
    paid_at TEXT DEFAULT (datetime('now')),
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Key-value settings
  CREATE TABLE IF NOT EXISTS system_config (
    key TEXT PRIMARY KEY,
    value TEXT,
    updated_at TEXT DEFAULT (datetime('now'))
  );
`);

// Safe migrations to add new columns if they do not exist
const safeAddColumn = (table, columnDef) => {
  try {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${columnDef}`);
  } catch (err) {
    // Column already exists or table locked - safe to ignore
  }
};

// Migrate price_book columns
safeAddColumn('price_book', "supplier TEXT NOT NULL DEFAULT 'namecheap'");
safeAddColumn('price_book', "supplier_cost_usd REAL DEFAULT 0.0");
safeAddColumn('price_book', "supplier_currency TEXT NOT NULL DEFAULT 'USD'");
safeAddColumn('price_book', "supplier_fees_usd REAL DEFAULT 0.18");
safeAddColumn('price_book', "conversion_rate_usd_ngn REAL DEFAULT 1550.0");
safeAddColumn('price_book', "margin_ngn INTEGER NOT NULL DEFAULT 0");
safeAddColumn('price_book', "retail_transfer_ngn INTEGER NOT NULL DEFAULT 0");
safeAddColumn('price_book', "coverage_status TEXT NOT NULL DEFAULT 'supported'");
safeAddColumn('price_book', "effective_date TEXT");

// Migrate orders columns
safeAddColumn('orders', "quote_snapshot TEXT");
safeAddColumn('orders', "supplier TEXT DEFAULT 'namecheap'");
safeAddColumn('orders', "payment_verified_at TEXT");
safeAddColumn('orders', "reconciliation_status TEXT DEFAULT 'none'");

// Migrate hosting_subscriptions columns
safeAddColumn('hosting_subscriptions', "whm_account_id TEXT");
safeAddColumn('hosting_subscriptions', "nameservers TEXT DEFAULT '[\"ns1.nilespace.ng\",\"ns2.nilespace.ng\"]'");
safeAddColumn('hosting_subscriptions', "whitelabel_branding TEXT DEFAULT 'Nile Space'");

// Migrate mailboxes columns
safeAddColumn('mailboxes', "has_mx_conflict INTEGER DEFAULT 0");
safeAddColumn('mailboxes', "existing_mx_detected TEXT");
safeAddColumn('mailboxes', "password_hash TEXT");

// Upsert comprehensive Namecheap Price Book
const upsertPrice = db.prepare(`
  INSERT INTO price_book (
    tld, enabled, supplier, supplier_cost_usd, supplier_currency, supplier_fees_usd,
    conversion_rate_usd_ngn, supplier_cost_ngn, margin_ngn, retail_register_ngn,
    retail_renew_ngn, retail_transfer_ngn, status, coverage_status, note, effective_date
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
  ON CONFLICT(tld) DO UPDATE SET
    enabled = excluded.enabled,
    supplier = excluded.supplier,
    supplier_cost_usd = excluded.supplier_cost_usd,
    supplier_currency = excluded.supplier_currency,
    supplier_fees_usd = excluded.supplier_fees_usd,
    conversion_rate_usd_ngn = excluded.conversion_rate_usd_ngn,
    supplier_cost_ngn = excluded.supplier_cost_ngn,
    margin_ngn = excluded.margin_ngn,
    retail_register_ngn = excluded.retail_register_ngn,
    retail_renew_ngn = excluded.retail_renew_ngn,
    retail_transfer_ngn = excluded.retail_transfer_ngn,
    status = excluded.status,
    coverage_status = excluded.coverage_status,
    note = excluded.note,
    updated_at = datetime('now')
`);

// 1. .com — Primary Active Global Commercial (Namecheap Domain API)
upsertPrice.run(
  '.com',
  1,
  'namecheap',
  10.48,
  'USD',
  0.18,
  1550.0,
  16523, // (10.48 + 0.18) * 1550 = ~16,523
  7977,  // 24,500 - 16,523 = 7,977
  24500,
  24500,
  24500,
  'active',
  'supported',
  'Primary active global extension on Namecheap API. 1-year registration, renewal & transfer.'
);

// 2. .net — Active Global Network (Namecheap Domain API)
upsertPrice.run(
  '.net',
  1,
  'namecheap',
  12.98,
  'USD',
  0.18,
  1550.0,
  20398, // (12.98 + 0.18) * 1550 = ~20,398
  8102,  // 28,500 - 20,398 = 8,102
  28500,
  28500,
  28500,
  'active',
  'supported',
  'Global network infrastructure extension on Namecheap API.'
);

// 3. .org — Active Global Non-Profit / Public Interest (Namecheap Domain API)
upsertPrice.run(
  '.org',
  1,
  'namecheap',
  13.98,
  'USD',
  0.18,
  1550.0,
  21948, // (13.98 + 0.18) * 1550 = ~21,948
  7552,  // 29,500 - 21,948 = 7,552
  29500,
  29500,
  29500,
  'active',
  'supported',
  'Trusted non-profit and organization extension on Namecheap API.'
);

// 4. .com.ng — Commercial Audit Result: UNSUPPORTED on Namecheap API
// Namecheap does NOT offer Nigerian ccTLDs. Purchase action disabled; connection to Hosting/Email supported.
upsertPrice.run(
  '.com.ng',
  0,
  'none',
  0.0,
  'NGN',
  0.0,
  1550.0,
  0,
  0,
  0,
  0,
  0,
  'unsupported_on_namecheap',
  'unsupported_registry',
  'Namecheap domain API does not support Nigerian ccTLDs (.com.ng). Direct registration unavailable. Connect existing domains to Nile Basic Hosting or Business Email.'
);

// 5. .ng — Commercial Audit Result: UNSUPPORTED on Namecheap API
upsertPrice.run(
  '.ng',
  0,
  'none',
  0.0,
  'NGN',
  0.0,
  1550.0,
  0,
  0,
  0,
  0,
  0,
  'unsupported_on_namecheap',
  'unsupported_registry',
  'National ccTLD (.ng) is not available through Namecheap API. Register via NiRA registrar and connect to Nile Space.'
);

console.log('[DB] Seeded comprehensive Namecheap Price Book with verified commercial coverage.');

// Ensure default staff and demo accounts exist
const staffCheck = db.prepare('SELECT COUNT(*) as count FROM users WHERE role = ?').get('staff');
if (staffCheck.count === 0) {
  const insertUser = db.prepare(`
    INSERT INTO users (email, password_hash, full_name, phone, company_name, role, city, state, country)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertUser.run(
    'staff@nile.ng',
    '$2a$10$8k9F7pQwR0G7jN4yG7xY0uP9V0E4L2w1V6a8K2y7G8a1H9j2K3l4m',
    'Nile Operations Team',
    '+2348030001122',
    'Nile Africa Technologies Ltd',
    'staff',
    'Victoria Island',
    'Lagos',
    'NG'
  );
  console.log('[DB] Seeded Nile Operations Staff Account.');
}

export const ensureDefaultDnsRecords = (domainId, domainName) => {
  const existing = db.prepare('SELECT COUNT(*) as count FROM dns_records WHERE domain_id = ?').get(domainId);
  if (existing.count === 0) {
    const insert = db.prepare(`
      INSERT INTO dns_records (domain_id, type, host, value, priority, ttl)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insert.run(domainId, 'A', '@', '198.54.116.2', null, 3600);
    insert.run(domainId, 'CNAME', 'www', '@', null, 3600);
    insert.run(domainId, 'MX', '@', 'mail.nilespace.ng', 10, 3600);
    insert.run(domainId, 'TXT', '@', 'v=spf1 include:spf.nilespace.ng ~all', null, 3600);

    db.prepare(`
      INSERT INTO dns_history (domain_id, action, details, performed_by)
      VALUES (?, 'template_apply', 'Initial default DNS zone created pointing to Namecheap Reseller Hosting (198.54.116.2) and Nile Webmail', 'system')
    `).run(domainId);
  }
};

export default db;
