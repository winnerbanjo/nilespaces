import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Globe, Server, Mail, AlertTriangle, ArrowRight, Clock, CheckCircle2, Loader2, Plus } from 'lucide-react';
import { apiRequest } from '../../api';

export default function OverviewTab() {
  const [loading, setLoading] = useState(true);
  const [domains, setDomains] = useState([]);
  const [hosting, setHosting] = useState([]);
  const [mailboxes, setMailboxes] = useState([]);
  const [invoices, setInvoices] = useState([]);

  useEffect(() => {
    Promise.all([
      apiRequest('/domains/my').catch(() => ({ domains: [] })),
      apiRequest('/hosting/my').catch(() => ({ subscriptions: [] })),
      apiRequest('/email/my').catch(() => ({ mailboxes: [] })),
      apiRequest('/billing/summary').catch(() => ({ invoices: [] })),
    ]).then(([d, h, m, b]) => {
      setDomains(d.domains || []);
      setHosting(h.subscriptions || []);
      setMailboxes(m.mailboxes || []);
      setInvoices(b.invoices || []);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="py-20 text-center text-ink-500">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-cobalt mb-2" />
        <p className="text-sm">Loading your account portfolio…</p>
      </div>
    );
  }

  // Items needing attention (e.g. pending DNS for external mailbox)
  const pendingMailboxes = mailboxes.filter(m => m.status === 'pending_dns');
  const expiringDomains = domains.filter(d => d.is_expiring_soon);

  return (
    <div className="space-y-8">
      {/* Items Needing Attention Banner */}
      {(pendingMailboxes.length > 0 || expiringDomains.length > 0) && (
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>Items Needing Attention</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {pendingMailboxes.map(m => (
              <div key={m.id} className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-ink block">{m.email_address}</span>
                  <span className="text-amber-800">DNS verification pending for external domain.</span>
                </div>
                <Link
                  to="/account/email"
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl transition-colors shrink-0"
                >
                  Verify DNS →
                </Link>
              </div>
            ))}

            {expiringDomains.map(d => (
              <div key={d.id} className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-ink block">{d.domain_name}</span>
                  <span className="text-amber-800">Expires in {d.days_to_expiry} days (₦{d.renewal_price_ngn?.toLocaleString()}/yr)</span>
                </div>
                <Link
                  to={`/account/domains/${d.id}`}
                  className="px-3 py-1.5 bg-cobalt text-white font-bold rounded-xl transition-colors shrink-0"
                >
                  Renew Domain →
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Services Portfolio Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Domains Card */}
        <div className="bg-white rounded-3xl p-6 border border-[#FFEED9] shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="p-2.5 rounded-xl bg-cobalt-50 text-cobalt">
              <Globe className="w-5 h-5" />
            </div>
            <span className="text-2xl font-extrabold text-ink">{domains.length}</span>
          </div>
          <div>
            <h3 className="font-bold text-sm text-ink">Active Domains</h3>
            <p className="text-xs text-ink-500 mt-0.5">Manage DNS records & nameservers.</p>
          </div>
          <Link
            to="/account/domains"
            className="inline-flex items-center gap-1 text-xs font-bold text-cobalt hover:underline pt-2 border-t border-[#FFEED9]"
          >
            <span>View domains</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Hosting Card */}
        <div className="bg-white rounded-3xl p-6 border border-[#FFEED9] shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="p-2.5 rounded-xl bg-cobalt-50 text-cobalt">
              <Server className="w-5 h-5" />
            </div>
            <span className="text-2xl font-extrabold text-ink">{hosting.length}</span>
          </div>
          <div>
            <h3 className="font-bold text-sm text-ink">Web Hosting</h3>
            <p className="text-xs text-ink-500 mt-0.5">cPanel single sign-on & NVMe SSD storage.</p>
          </div>
          <Link
            to="/account/hosting"
            className="inline-flex items-center gap-1 text-xs font-bold text-cobalt hover:underline pt-2 border-t border-[#FFEED9]"
          >
            <span>Manage hosting</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Email Card */}
        <div className="bg-white rounded-3xl p-6 border border-[#FFEED9] shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="p-2.5 rounded-xl bg-peach-50 text-peach-dark">
              <Mail className="w-5 h-5" />
            </div>
            <span className="text-2xl font-extrabold text-ink">{mailboxes.length}</span>
          </div>
          <div>
            <h3 className="font-bold text-sm text-ink">Business Mailboxes</h3>
            <p className="text-xs text-ink-500 mt-0.5">Webmail client & mobile sync.</p>
          </div>
          <Link
            to="/account/email"
            className="inline-flex items-center gap-1 text-xs font-bold text-cobalt hover:underline pt-2 border-t border-[#FFEED9]"
          >
            <span>Open webmail</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Recent Domains Table */}
      <div className="bg-white rounded-3xl p-6 border border-[#FFEED9] shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#FFEED9]">
          <h3 className="font-bold text-sm text-ink">My Registered Domains</h3>
          <Link to="/" className="text-xs font-bold text-cobalt hover:underline flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" />
            <span>Search & Register New</span>
          </Link>
        </div>

        {domains.length === 0 ? (
          <div className="py-8 text-center text-ink-400 text-xs">
            No domains in this account yet.{' '}
            <Link to="/" className="text-cobalt font-bold underline">Search a .com.ng name</Link>
          </div>
        ) : (
          <div className="divide-y divide-[#FFEED9]/60">
            {domains.slice(0, 5).map(d => (
              <div key={d.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-ink text-sm block">{d.domain_name}</span>
                  <span className="text-ink-500">
                    Expires: {new Date(d.expiry_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · Renewal: ₦{d.renewal_price_ngn?.toLocaleString()}/yr
                  </span>
                </div>
                <Link
                  to={`/account/domains/${d.id}`}
                  className="px-3.5 py-1.5 bg-cream-200 hover:bg-cream-300 text-ink font-semibold rounded-xl transition-colors"
                >
                  Manage
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
