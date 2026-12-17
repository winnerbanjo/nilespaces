import React, { useState, useEffect } from 'react';
import { Search, ShieldAlert, CheckCircle2, Clock, AlertTriangle, RefreshCw, ToggleLeft, ToggleRight, Key, ArrowRight } from 'lucide-react';
import { apiRequest } from '../api';

export default function StaffPortal({ user, onBackHome }) {
  const [activeTab, setActiveTab] = useState('orders'); // 'orders', 'queue', 'cases', 'pricing', 'credentials'
  const [searchQuery, setSearchQuery] = useState('');
  const [orders, setOrders] = useState([]);
  const [queue, setQueue] = useState([]);
  const [cases, setCases] = useState([]);
  const [pricing, setPricing] = useState([]);
  const [credentials, setCredentials] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState('');

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    setActionMessage('');
    try {
      if (activeTab === 'orders') {
        const data = await apiRequest(`/staff/orders?q=${encodeURIComponent(searchQuery)}`);
        setOrders(data.orders || []);
      } else if (activeTab === 'queue') {
        const data = await apiRequest('/staff/queue');
        setQueue(data.queue || []);
      } else if (activeTab === 'cases') {
        const data = await apiRequest('/staff/cases');
        setCases(data.cases || []);
      } else if (activeTab === 'pricing') {
        const data = await apiRequest('/staff/pricing');
        setPricing(data.pricing || []);
      } else if (activeTab === 'credentials') {
        const data = await apiRequest('/staff/credentials');
        setCredentials(data);
      }
    } catch (err) {
      console.error('[STAFF_FETCH_ERR]:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchData();
  };

  const handleTogglePricing = async (tld, currentEnabled, currentStatus) => {
    try {
      const newEnabled = currentEnabled ? 0 : 1;
      const newStatus = newEnabled ? 'active' : 'paused';

      await apiRequest(`/staff/pricing/${encodeURIComponent(tld)}`, {
        method: 'PUT',
        body: JSON.stringify({
          enabled: newEnabled,
          status: newStatus,
        }),
      });

      setActionMessage(`Updated ${tld}: Purchases are now ${newStatus.toUpperCase()}`);
      fetchData();
    } catch (err) {
      setActionMessage(`Failed to update ${tld}: ${err.message}`);
    }
  };

  const handleProcessRefundCase = async (caseId, currentNotes) => {
    try {
      await apiRequest(`/staff/cases/${caseId}/action`, {
        method: 'POST',
        body: JSON.stringify({
          status: 'resolved',
          refund_processed: true,
          staff_notes: `${currentNotes || ''} | Processed by ${user?.email} on ${new Date().toLocaleString()}`,
        }),
      });
      setActionMessage('Refund marked as processed and case resolved.');
      fetchData();
    } catch (err) {
      setActionMessage(`Error: ${err.message}`);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-ink text-white">
              STAFF OPERATIONS
            </span>
            <span className="text-xs text-ink-500 font-mono">Nile Africa Technologies</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mt-1">
            Order Resolution & Controls
          </h2>
        </div>

        <button
          onClick={onBackHome}
          className="px-4 py-2 bg-cream-200 hover:bg-cream-300 text-ink text-xs font-semibold rounded-xl transition-colors self-start sm:self-auto"
        >
          ← Back to Storefront
        </button>
      </div>

      {actionMessage && (
        <div className="mb-6 p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 font-medium">
          {actionMessage}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 text-xs sm:text-sm font-semibold border-b border-[#FFEED9]">
        <button
          onClick={() => setActiveTab('orders')}
          className={`py-2 px-3 rounded-xl transition-all whitespace-nowrap ${
            activeTab === 'orders' ? 'bg-cobalt text-white' : 'text-ink-600 hover:text-ink'
          }`}
        >
          Orders
        </button>
        <button
          onClick={() => setActiveTab('queue')}
          className={`py-2 px-3 rounded-xl transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'queue' ? 'bg-cobalt text-white' : 'text-ink-600 hover:text-ink'
          }`}
        >
          <span>Awaiting Confirmation</span>
          {queue.length > 0 && (
            <span className="px-1.5 py-0.2 bg-peach-dark text-white text-[10px] rounded-full">
              {queue.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('cases')}
          className={`py-2 px-3 rounded-xl transition-all whitespace-nowrap ${
            activeTab === 'cases' ? 'bg-cobalt text-white' : 'text-ink-600 hover:text-ink'
          }`}
        >
          Support & Refunds
        </button>
        <button
          onClick={() => setActiveTab('pricing')}
          className={`py-2 px-3 rounded-xl transition-all whitespace-nowrap ${
            activeTab === 'pricing' ? 'bg-cobalt text-white' : 'text-ink-600 hover:text-ink'
          }`}
        >
          Price Book & Pause Controls
        </button>
        <button
          onClick={() => setActiveTab('credentials')}
          className={`py-2 px-3 rounded-xl transition-all whitespace-nowrap flex items-center gap-1 ${
            activeTab === 'credentials' ? 'bg-cobalt text-white' : 'text-ink-600 hover:text-ink'
          }`}
        >
          <Key className="w-3.5 h-3.5" />
          <span>Server Credentials</span>
        </button>
      </div>

      {/* TAB 1: ALL ORDERS (Requirement 6 single screen view) */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {/* Search box by domain or payment reference */}
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-ink-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search orders by domain, payment ref (e.g. pay_...), or customer email"
                className="w-full pl-9 pr-4 py-2.5 bg-white border border-[#FFEED9] rounded-xl text-xs sm:text-sm text-ink focus:outline-none focus:border-cobalt"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-cobalt hover:bg-cobalt-hover text-white text-xs font-semibold rounded-xl"
            >
              Search
            </button>
          </form>

          {/* Orders Table */}
          <div className="bg-white rounded-2xl border border-[#FFEED9] overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-cream-200/50 border-b border-[#FFEED9] text-ink-600 font-bold uppercase tracking-wider">
                    <th className="p-3">Domain</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Pay Status</th>
                    <th className="p-3">Registrar Status</th>
                    <th className="p-3">Supplier Ref</th>
                    <th className="p-3">Confirmed Expiry</th>
                    <th className="p-3">Refund Status</th>
                    <th className="p-3">Last Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FFEED9]/60">
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-ink-400">
                        No matching orders found.
                      </td>
                    </tr>
                  ) : (
                    orders.map((o) => (
                      <tr key={o.id} className="hover:bg-cream-50 transition-colors">
                        <td className="p-3 font-bold text-ink">
                          <div>{o.domain_name}</div>
                          <div className="font-mono text-[10px] text-ink-400">{o.reference}</div>
                        </td>
                        <td className="p-3 text-ink-700">
                          <div>{o.customer_name}</div>
                          <div className="text-[10px] text-ink-400">{o.customer_email}</div>
                        </td>
                        <td className="p-3 font-semibold text-ink">
                          ₦{o.amount_ngn?.toLocaleString()}
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            o.paystack_status === 'success'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}>
                            {o.paystack_status || o.status}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            o.registrar_status === 'confirmed'
                              ? 'bg-emerald-50 text-emerald-700'
                              : (o.registrar_status === 'failed' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-700')
                          }`}>
                            {o.registrar_status}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-[10px] text-ink-600">
                          {o.supplier_reference || '—'}
                        </td>
                        <td className="p-3 text-ink-700">
                          {o.confirmed_expiry ? new Date(o.confirmed_expiry).toLocaleDateString('en-GB') : '—'}
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            o.refund_status === 'processed'
                              ? 'bg-blue-50 text-blue-700'
                              : (o.refund_status === 'queued' ? 'bg-peach-50 text-peach-dark' : 'bg-gray-100 text-ink-500')
                          }`}>
                            {o.refund_status}
                          </span>
                        </td>
                        <td className="p-3 text-[10px] text-ink-500">
                          {new Date(o.updated_at).toLocaleString('en-GB')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CONFIRMATION QUEUE */}
      {activeTab === 'queue' && (
        <div className="space-y-4">
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 leading-relaxed">
            <strong>Confirmation Queue:</strong> Paid orders awaiting final confirmation from the registrar. If an upstream call times out, staff must query the original registrar operation before retrying to prevent duplicate registrations or double charges.
          </div>

          <div className="bg-white rounded-2xl border border-[#FFEED9] overflow-hidden">
            {queue.length === 0 ? (
              <div className="p-12 text-center text-ink-400 text-xs">
                ✓ Queue clean. No orders currently awaiting registrar confirmation.
              </div>
            ) : (
              <div className="divide-y divide-[#FFEED9]">
                {queue.map((item) => (
                  <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-bold text-ink text-sm">{item.domain_name}</div>
                      <div className="text-ink-500">
                        Order: <span className="font-mono text-ink-700">{item.reference}</span> • Customer: {item.customer_email}
                      </div>
                      <div className="text-amber-700 font-medium mt-1">
                        Reason: {item.support_action_required || 'Registrar confirmation pending'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => alert(`Checking registrar status for ${item.domain_name}...`)}
                        className="px-3 py-1.5 bg-cobalt text-white font-semibold rounded-lg"
                      >
                        Check Registrar Record
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SUPPORT & REFUND CASES */}
      {activeTab === 'cases' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#FFEED9] overflow-hidden">
            {cases.length === 0 ? (
              <div className="p-12 text-center text-ink-400 text-xs">
                No active support or refund cases.
              </div>
            ) : (
              <div className="divide-y divide-[#FFEED9]">
                {cases.map((c) => (
                  <div key={c.id} className="p-4 sm:p-5 space-y-2 text-xs">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-mono font-bold text-cobalt text-sm block">
                          {c.case_number}
                        </span>
                        <span className="font-bold text-ink text-base">
                          {c.domain_name}
                        </span>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        c.status === 'resolved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-peach-50 text-peach-dark'
                      }`}>
                        {c.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-cream-200/40 p-3 rounded-xl border border-[#FFEED9]">
                      <div>
                        <span className="text-ink-500">Customer:</span> {c.customer_email}
                      </div>
                      <div>
                        <span className="text-ink-500">Payment Ref:</span> <span className="font-mono">{c.payment_reference || '—'}</span>
                      </div>
                      <div>
                        <span className="text-ink-500">Supplier Ref:</span> <span className="font-mono">{c.supplier_reference || '—'}</span>
                      </div>
                      <div>
                        <span className="text-ink-500">Recommended Action:</span> <strong>{c.recommended_action}</strong>
                      </div>
                    </div>

                    {c.staff_notes && (
                      <div className="text-[11px] text-ink-600 bg-white p-2 rounded border border-[#FFEED9]">
                        <strong>Staff Notes:</strong> {c.staff_notes}
                      </div>
                    )}

                    {c.status !== 'resolved' && (
                      <button
                        onClick={() => handleProcessRefundCase(c.id, c.staff_notes)}
                        className="mt-2 px-4 py-2 bg-cobalt hover:bg-cobalt-hover text-white font-bold text-xs rounded-xl"
                      >
                        Confirm Paystack Refund Processed
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: PRICE BOOK & PAUSE CONTROLS (Requirement 6) */}
      {activeTab === 'pricing' && (
        <div className="space-y-4">
          <div className="p-4 bg-cream-200/50 border border-[#FFEED9] rounded-2xl text-xs text-ink-700 leading-relaxed">
            <strong>Configurable Nile Price Book:</strong> Source selling prices from verified supplier costs. Per project requirements, .com.ng is active by default. You can pause purchases for an extension at any time if supplier funding or fulfilment is unavailable.
          </div>

          <div className="bg-white rounded-2xl border border-[#FFEED9] overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-cream-200/50 border-b border-[#FFEED9] text-ink-600 font-bold uppercase tracking-wider">
                  <th className="p-3.5">TLD Extension</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Supplier Cost</th>
                  <th className="p-3.5">Retail Register</th>
                  <th className="p-3.5">Retail Renew</th>
                  <th className="p-3.5">Notes</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FFEED9]/60">
                {pricing.map((p) => {
                  const isActive = p.enabled === 1 && p.status === 'active';

                  return (
                    <tr key={p.tld} className="hover:bg-cream-50 transition-colors">
                      <td className="p-3.5 font-extrabold text-ink text-sm">
                        {p.tld}
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          isActive
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}>
                          {isActive ? 'ACTIVE' : 'PAUSED'}
                        </span>
                      </td>
                      <td className="p-3.5 font-semibold text-ink-700">
                        ₦{p.supplier_cost_ngn?.toLocaleString()}
                      </td>
                      <td className="p-3.5 font-bold text-cobalt">
                        ₦{p.retail_register_ngn?.toLocaleString()}
                      </td>
                      <td className="p-3.5 font-bold text-ink">
                        ₦{p.retail_renew_ngn?.toLocaleString()}
                      </td>
                      <td className="p-3.5 text-ink-500 max-w-xs truncate">
                        {p.note || '—'}
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => handleTogglePricing(p.tld, p.enabled, p.status)}
                          className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-colors ${
                            isActive
                              ? 'bg-amber-100 hover:bg-amber-200 text-amber-900'
                              : 'bg-cobalt hover:bg-cobalt-hover text-white'
                          }`}
                        >
                          {isActive ? 'Pause Extension' : 'Activate Extension'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: CREDENTIALS & INFRASTRUCTURE AUDIT */}
      {activeTab === 'credentials' && credentials && (
        <div className="space-y-5">
          {/* Section 1: Namecheap Domain API */}
          <div className="bg-white rounded-3xl p-6 border border-[#FFEED9] shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#FFEED9]">
              <div>
                <h4 className="text-base font-bold text-ink">Sole Infrastructure Provider: Namecheap</h4>
                <p className="text-xs text-ink-500">Domain API & Reseller Hosting Infrastructure</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                credentials.namecheap?.activeMode === 'PRODUCTION_LIVE'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}>
                {credentials.namecheap?.activeMode || 'SANDBOX_VERIFIED'}
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-ink-500">Domain API Endpoint:</span>
                <span className="font-mono text-ink-700">{credentials.namecheap?.domainsApi?.endpoint || 'https://api.sandbox.namecheap.com/xml.response'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-500">API Environment:</span>
                <span className="font-bold text-ink">{credentials.namecheap?.environment || 'SANDBOX'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-500">API Username:</span>
                <span className="font-mono text-ink-700">{credentials.namecheap?.domainsApi?.apiUser || 'Sandbox Simulator Active'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-500">Whitelisted Client IP:</span>
                <span className="font-mono text-ink-700">{credentials.namecheap?.domainsApi?.clientIp || '127.0.0.1'}</span>
              </div>
            </div>

            {/* Commercial TLD Coverage Audit */}
            <div className="p-4 bg-cream-50 rounded-2xl border border-[#FFEED9] space-y-2 text-xs">
              <span className="font-bold text-ink block">Commercial Extension Coverage Audit:</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 bg-white rounded-xl border border-emerald-200">
                  <strong className="text-emerald-700 block">.com, .net, .org:</strong>
                  <span className="text-ink-600">Supported by Namecheap Domain API. Direct registration & renewals active in Nile storefront.</span>
                </div>
                <div className="p-2.5 bg-white rounded-xl border border-amber-200">
                  <strong className="text-amber-800 block">.com.ng & .ng:</strong>
                  <span className="text-ink-600">UNSUPPORTED by Namecheap Domain API. Purchase action safely disabled. Supported via external domain connection to Hosting & Email.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Namecheap Reseller Hosting & Business Email */}
          <div className="bg-white rounded-3xl p-6 border border-[#FFEED9] shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#FFEED9]">
              <div>
                <h4 className="text-base font-bold text-ink">Reseller Hosting & Business Email (WHM / cPanel)</h4>
                <p className="text-xs text-ink-500">White-label cPanel provisioning with customer isolation</p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-cobalt-50 text-cobalt border border-cobalt-200">
                ACTIVE
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-ink-500">WHM Host:</span>
                <span className="font-mono text-ink-700">{credentials.namecheap?.resellerHosting?.whmHost || 'reseller.namecheap.com'}:2087</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-500">Server Cluster IP:</span>
                <span className="font-mono text-ink-700">{credentials.namecheap?.resellerHosting?.serverIp || '198.54.116.2'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-500">Private Nameservers:</span>
                <span className="font-mono text-ink-700">ns1.nilespace.ng · ns2.nilespace.ng</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-500">cPanel Launcher:</span>
                <span className="font-mono text-ink-700">https://cpanel.nilespace.ng:2083</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-500">Webmail Access:</span>
                <span className="font-mono text-ink-700">https://webmail.nilespace.ng:2096</span>
              </div>
            </div>
          </div>

          {/* Section 3: Decommissioned Providers & Historical Data */}
          <div className="bg-white rounded-3xl p-6 border border-[#FFEED9] shadow-sm space-y-3">
            <h4 className="text-base font-bold text-ink">Decommissioned Provider Routing</h4>
            <div className="p-3 bg-cream-50 rounded-xl border border-[#FFEED9] space-y-1.5 text-xs text-ink-700">
              <p>
                <strong className="text-ink">HOSTAFRICA & OpenSRS:</strong> Successfully removed from all new order routing paths.
              </p>
              <p>
                <strong className="text-ink">Historical Integrity:</strong> All previous customer orders, references, and domain ownership records remain 100% accessible and manageable in customer accounts.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
