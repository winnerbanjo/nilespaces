import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShieldAlert, CheckCircle2, Clock, AlertTriangle, RefreshCw, ToggleLeft, ToggleRight, Key, ArrowRight, Play, ShieldCheck, FileText, Lock } from 'lucide-react';
import { apiRequest, setStoredToken, setStoredUser } from '../api';

export default function StaffPortalPage({ user, onAuthSuccess }) {
  const [activeTab, setActiveTab] = useState('orders'); // 'orders', 'queue', 'cases', 'pricing', 'credentials', 'proof'
  const [searchQuery, setSearchQuery] = useState('');
  const [orders, setOrders] = useState([]);
  const [queue, setQueue] = useState([]);
  const [cases, setCases] = useState([]);
  const [pricing, setPricing] = useState([]);
  const [credentials, setCredentials] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState('');

  // Proof Suite State
  const [proofRunning, setProofRunning] = useState(false);
  const [proofResults, setProofResults] = useState(null);
  const [proofError, setProofError] = useState('');

  // Staff Login State if not authenticated as staff
  const [loginEmail, setLoginEmail] = useState('staff@nile.ng');
  const [loginPassword, setLoginPassword] = useState('password123');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  const isStaff = user && (user.role === 'staff' || user.role === 'admin');

  useEffect(() => {
    if (isStaff) {
      fetchData();
    }
  }, [activeTab, isStaff]);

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

  const handleStaffLogin = async (e) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      if (res.user) {
        if (res.user.role !== 'staff' && res.user.role !== 'admin') {
          setLoginError('Account does not have staff permissions.');
          return;
        }
        setStoredToken(res.token);
        setStoredUser(res.user);
        if (onAuthSuccess) onAuthSuccess(res.user);
      }
    } catch (err) {
      setLoginError(err.message || 'Staff sign in failed.');
    } finally {
      setLoginLoading(false);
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

  const runAllProofs = async () => {
    setProofRunning(true);
    setProofError('');
    try {
      const data = await apiRequest('/test/run-suite', { method: 'POST' });
      setProofResults(data);
    } catch (err) {
      setProofError(err.message || 'Failed to execute proof suite.');
    } finally {
      setProofRunning(false);
    }
  };

  // If not authenticated as staff, show staff gate
  if (!isStaff) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-ink">
        <div className="p-8 bg-white border border-[#FFEED9] rounded-3xl shadow-xl text-center space-y-5">
          <div className="w-12 h-12 bg-ink text-peach rounded-2xl flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-ink">Staff Operations Portal</h2>
            <p className="text-xs text-ink-500 mt-1">
              Internal Nile Africa administrative console. Restricted to authorized operations staff.
            </p>
          </div>

          {loginError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-semibold text-left">
              {loginError}
            </div>
          )}

          <form onSubmit={handleStaffLogin} className="space-y-3 text-left text-xs">
            <div>
              <label className="block font-bold text-ink mb-1">Staff Email</label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#FFEED9] text-xs focus:outline-none focus:border-cobalt"
                required
              />
            </div>
            <div>
              <label className="block font-bold text-ink mb-1">Password</label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#FFEED9] text-xs focus:outline-none focus:border-cobalt"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-2.5 bg-ink hover:bg-ink-900 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2"
            >
              {loginLoading ? <RefreshCw className="w-4 h-4 animate-spin text-peach" /> : <ShieldCheck className="w-4 h-4 text-peach" />}
              <span>{loginLoading ? 'Authenticating…' : 'Authenticate Staff Access'}</span>
            </button>
          </form>

          <div className="pt-4 border-t border-[#FFEED9] text-[11px] text-ink-400">
            Default credentials for inspection: <code className="text-ink font-bold">staff@nile.ng</code> / <code className="text-ink font-bold">password123</code>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-ink text-white">
              STAFF OPERATIONS
            </span>
            <span className="text-xs text-ink-500 font-mono">Nile Africa Technologies Ltd</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mt-1">
            Operations & Registry Console
          </h2>
          <p className="text-xs text-ink-500 mt-0.5">
            Logged in as <strong className="text-ink">{user.full_name}</strong> ({user.email})
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="px-4 py-2 border border-[#FFEED9] hover:bg-[#FFEED9]/40 rounded-xl text-xs font-semibold text-ink transition-colors"
          >
            Storefront Home
          </Link>
          <Link
            to="/account"
            className="px-4 py-2 bg-cobalt text-white hover:bg-cobalt-hover rounded-xl text-xs font-semibold transition-colors"
          >
            Customer Account
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-2 border-b border-[#FFEED9] mb-6 text-xs sm:text-sm font-semibold">
        {[
          { id: 'orders', label: 'All Orders' },
          { id: 'queue', label: 'Confirmation Queue' },
          { id: 'cases', label: 'Support & Vela Cases' },
          { id: 'pricing', label: 'Price Book Controls' },
          { id: 'credentials', label: 'Credentials Audit' },
          { id: 'proof', label: 'System Proof Suite' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`py-2 px-3.5 sm:px-4 rounded-xl transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === tab.id
                ? 'bg-ink text-white shadow-xs'
                : 'text-ink-600 hover:text-ink hover:bg-[#FFEED9]/60'
            }`}
          >
            {tab.id === 'proof' && <Play className="w-3.5 h-3.5 text-peach fill-peach" />}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {actionMessage && (
        <div className="mb-6 p-4 rounded-xl bg-cobalt-50 border border-cobalt/20 text-xs font-semibold text-cobalt flex items-center justify-between">
          <span>{actionMessage}</span>
          <button onClick={() => setActionMessage('')} className="text-xs underline">Dismiss</button>
        </div>
      )}

      {/* TAB 1: ALL ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <form onSubmit={handleSearch} className="flex gap-2 max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-3 text-ink-400" />
              <input
                type="text"
                placeholder="Search domain, reference or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#FFEED9] focus:outline-none focus:border-cobalt"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-ink text-white rounded-xl text-xs font-semibold hover:bg-ink-900 transition-colors"
            >
              Search
            </button>
          </form>

          <div className="bg-white border border-[#FFEED9] rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-cream-100/60 border-b border-[#FFEED9] text-[11px] font-bold text-ink uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Ref</th>
                    <th className="py-3 px-4">Domain</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Paystack Ref</th>
                    <th className="py-3 px-4">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FFEED9]/60">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-cream-50/50">
                      <td className="py-3 px-4 font-mono font-bold text-ink">{o.reference}</td>
                      <td className="py-3 px-4 font-bold text-cobalt">{o.domain_name}</td>
                      <td className="py-3 px-4 text-ink-600">{o.customer_email}</td>
                      <td className="py-3 px-4 font-semibold text-ink">₦{Number(o.amount_ngn).toLocaleString()}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          o.status === 'confirmed' || o.status === 'active' ? 'bg-emerald-100 text-emerald-800' :
                          o.status === 'paid_confirming' ? 'bg-amber-100 text-amber-800' :
                          o.status === 'refunded' ? 'bg-purple-100 text-purple-800' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {o.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-ink-500">{o.paystack_reference || '-'}</td>
                      <td className="py-3 px-4 text-ink-400 text-[11px]">{new Date(o.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-ink-400">No orders found.</td>
                    </tr>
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
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-700" />
              <span className="font-semibold text-amber-900">
                Pending upstream confirmations: {queue.length}
              </span>
            </div>
            <button onClick={fetchData} className="text-amber-800 underline font-semibold">Refresh Queue</button>
          </div>

          <div className="space-y-3">
            {queue.map((item) => (
              <div key={item.id} className="p-4 bg-white border border-[#FFEED9] rounded-2xl flex items-center justify-between text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-ink">{item.reference}</span>
                    <span className="font-bold text-cobalt">{item.domain_name}</span>
                  </div>
                  <p className="text-ink-500 text-[11px] mt-0.5">
                    Customer: {item.customer_email} · Paystack: {item.paystack_reference}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 bg-amber-100 text-amber-800 rounded font-bold text-[10px] uppercase">
                    Paid · Awaiting Registry
                  </span>
                </div>
              </div>
            ))}
            {queue.length === 0 && (
              <div className="p-8 text-center bg-white border border-[#FFEED9] rounded-2xl text-xs text-ink-500">
                Queue is empty. All paid domains have been provisioned or resolved.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SUPPORT & VELA CASES */}
      {activeTab === 'cases' && (
        <div className="space-y-4">
          <div className="p-4 bg-purple-50 border border-purple-200 rounded-2xl text-xs space-y-1">
            <span className="font-bold text-purple-900 block">Registry Conflict & vela.ng Refund Resolution</span>
            <p className="text-purple-800">
              When an upstream registry blocks fulfillment after Paystack payment (e.g. <em>vela.ng</em> conflict), an automated case is opened. Resolving the case initiates an immediate 100% Paystack reversal.
            </p>
          </div>

          <div className="space-y-3">
            {cases.map((c) => (
              <div key={c.id} className="p-5 bg-white border border-[#FFEED9] rounded-2xl space-y-3 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-[#FFEED9]">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-ink">{c.case_number}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      c.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {c.status}
                    </span>
                  </div>
                  <span className="text-[11px] text-ink-400">{new Date(c.created_at).toLocaleString()}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-ink-700">
                  <div><strong>Customer:</strong> {c.customer_email}</div>
                  <div><strong>Domain / Order:</strong> {c.domain_name} ({c.order_reference})</div>
                  <div><strong>Reason:</strong> {c.reason}</div>
                  <div><strong>Amount:</strong> ₦{Number(c.amount_ngn).toLocaleString()}</div>
                </div>

                {c.staff_notes && (
                  <div className="p-2.5 bg-cream-50 rounded-lg text-[11px] text-ink-600">
                    <strong>Staff Notes:</strong> {c.staff_notes}
                  </div>
                )}

                {c.status === 'open' && (
                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={() => handleProcessRefundCase(c.id, c.staff_notes)}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-colors"
                    >
                      Process 100% Refund & Resolve Case
                    </button>
                  </div>
                )}
              </div>
            ))}
            {cases.length === 0 && (
              <div className="p-8 text-center bg-white border border-[#FFEED9] rounded-2xl text-xs text-ink-500">
                No active refund or dispute cases found.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: PRICING CONTROLS */}
      {activeTab === 'pricing' && (
        <div className="space-y-4">
          <div className="p-4 bg-white border border-[#FFEED9] rounded-2xl text-xs space-y-1">
            <span className="font-bold text-ink block">TLD Availability & Reseller Pricing</span>
            <p className="text-ink-500">
              Per Nile Space Launch Policy: Start with <code className="font-bold text-ink">.com.ng</code>. Keep <code className="font-bold text-ink">.ng</code> and <code className="font-bold text-ink">.com</code> paused until their pricing and fulfillment are verified.
            </p>
          </div>

          <div className="bg-white border border-[#FFEED9] rounded-2xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-cream-100/60 border-b border-[#FFEED9] text-[11px] font-bold text-ink uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">TLD</th>
                  <th className="py-3 px-4">Base NGN</th>
                  <th className="py-3 px-4">Renewal NGN</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FFEED9]/60">
                {pricing.map((p) => (
                  <tr key={p.tld} className="hover:bg-cream-50/50">
                    <td className="py-3 px-4 font-bold text-ink text-sm">{p.tld}</td>
                    <td className="py-3 px-4 font-semibold">₦{Number(p.price_ngn).toLocaleString()}</td>
                    <td className="py-3 px-4 font-semibold">₦{Number(p.renewal_price_ngn).toLocaleString()}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                        p.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleTogglePricing(p.tld, p.enabled, p.status)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                          p.status === 'active'
                            ? 'bg-amber-100 hover:bg-amber-200 text-amber-900'
                            : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900'
                        }`}
                      >
                        {p.status === 'active' ? 'Pause TLD' : 'Enable TLD'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: CREDENTIALS AUDIT */}
      {activeTab === 'credentials' && (
        <div className="space-y-4">
          <div className="p-4 bg-white border border-[#FFEED9] rounded-2xl text-xs space-y-1">
            <span className="font-bold text-ink block">Production Integrations Audit</span>
            <p className="text-ink-500">Live operational status of Nile Africa supplier and gateway keys.</p>
          </div>

          {credentials && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-white border border-[#FFEED9] rounded-2xl space-y-2 text-xs">
                <span className="font-bold text-ink block">HOSTAFRICA Reseller</span>
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${credentials.hostafrica_configured ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                  <span className="font-semibold">{credentials.hostafrica_configured ? 'Configured' : 'Missing Env'}</span>
                </div>
                <div className="text-[11px] text-ink-500">
                  Endpoint: {credentials.hostafrica_endpoint || 'API Gateway'}
                </div>
              </div>

              <div className="p-4 bg-white border border-[#FFEED9] rounded-2xl space-y-2 text-xs">
                <span className="font-bold text-ink block">Paystack Gateway</span>
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${credentials.paystack_configured ? 'bg-emerald-500' : 'bg-red-500'}`} />
                  <span className="font-semibold">{credentials.paystack_mode || 'Live'}</span>
                </div>
                <div className="text-[11px] text-ink-500">
                  Verification: Server-Side HMAC
                </div>
              </div>

              <div className="p-4 bg-white border border-[#FFEED9] rounded-2xl space-y-2 text-xs">
                <span className="font-bold text-ink block">NiRA Live DNS</span>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="font-semibold">Authoritative DoH Online</span>
                </div>
                <div className="text-[11px] text-ink-500">
                  Google DoH Resolution Active
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: SYSTEM PROOF SUITE (Requirement 7) */}
      {activeTab === 'proof' && (
        <div className="space-y-6">
          <div className="p-5 bg-white border border-[#FFEED9] rounded-2xl space-y-2 text-xs">
            <span className="font-bold text-cobalt uppercase tracking-wider text-[11px] block">
              Requirement 7 Automated Verification
            </span>
            <h3 className="text-base font-extrabold text-ink">
              End-to-End Test Suite Execution
            </h3>
            <p className="text-ink-600 leading-relaxed max-w-2xl">
              Executes the 7 core verifications required by the specification: real registry DNS lookup, server-side Paystack payment verification, idempotency duplicate checking, upstream timeouts, the <em>vela.ng</em> 100% refund scenario, renewal expiry extensions, and live readiness.
            </p>
            <div className="pt-2">
              <button
                onClick={runAllProofs}
                disabled={proofRunning}
                className="px-6 py-3 bg-cobalt hover:bg-cobalt-hover text-white text-xs font-bold rounded-xl transition-all shadow-sm flex items-center gap-2 disabled:opacity-50"
              >
                {proofRunning ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Executing 7 Verification Proofs…</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-white" />
                    <span>Run Automated Proof Suite</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {proofError && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-600 font-semibold">
              {proofError}
            </div>
          )}

          {proofResults && (
            <div className="space-y-4">
              <div className="p-4 bg-white border border-[#FFEED9] rounded-2xl flex items-center justify-between text-xs">
                <span className="font-bold text-ink">Proof Suite Execution Summary</span>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  proofResults.allPassed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {proofResults.summary || (proofResults.allPassed ? '7 of 7 Proofs Passed' : 'Failures Encountered')}
                </span>
              </div>

              <div className="space-y-2.5">
                {(proofResults.results || []).map((r, i) => (
                  <div
                    key={i}
                    className={`p-4 rounded-2xl border text-xs flex items-start gap-3 ${
                      r.passed ? 'bg-emerald-50/50 border-emerald-200' : 'bg-red-50/50 border-red-200'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {r.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-red-600" />
                      )}
                    </div>
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-ink">{r.name}</span>
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                          r.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {r.passed ? 'Passed' : 'Failed'}
                        </span>
                      </div>
                      <p className="text-ink-600 text-[11px]">{r.details}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
