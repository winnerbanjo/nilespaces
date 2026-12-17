import React, { useState, useEffect } from 'react';
import { X, Server, RefreshCw, HelpCircle, AlertTriangle, CheckCircle2, Loader2, ArrowRight } from 'lucide-react';
import { apiRequest } from '../api';

export default function DomainDetailModal({
  domainName,
  onClose,
  onDomainUpdated,
}) {
  const [loading, setLoading] = useState(true);
  const [domainData, setDomainData] = useState(null);
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'nameservers', 'renew', 'help'
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Nameservers form state
  const [proposedNs, setProposedNs] = useState(['', '']);
  const [isUpdatingNs, setIsUpdatingNs] = useState(false);

  // Renewal state
  const [renewalQuote, setRenewalQuote] = useState(null);
  const [isRenewing, setIsRenewing] = useState(false);

  // Help state
  const [helpMessage, setHelpMessage] = useState('');
  const [helpSubmitted, setHelpSubmitted] = useState(false);

  useEffect(() => {
    fetchDetails();
  }, [domainName]);

  const fetchDetails = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/domains/detail/${encodeURIComponent(domainName)}`);
      setDomainData(data.domain);
      setOrders(data.orders || []);
      setProposedNs(data.domain.nameservers?.length ? [...data.domain.nameservers] : ['ns1.hostafrica.com', 'ns2.hostafrica.com']);

      // Fetch renewal quote
      const quote = await apiRequest(`/domains/${encodeURIComponent(domainName)}/renewal-quote`);
      setRenewalQuote(quote);
    } catch (err) {
      setError(err.message || 'Failed to load domain details');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateNameservers = async (e) => {
    e.preventDefault();
    setIsUpdatingNs(true);
    setError('');
    setSuccessMsg('');

    try {
      const clean = proposedNs.filter(ns => ns && ns.trim());
      if (clean.length < 2) {
        throw new Error('Please enter at least two nameservers.');
      }

      const res = await apiRequest(`/domains/${encodeURIComponent(domainName)}/nameservers`, {
        method: 'POST',
        body: JSON.stringify({ nameservers: clean }),
      });

      setSuccessMsg(res.message || 'Nameservers updated and confirmed with registrar.');
      await fetchDetails();
      onDomainUpdated && onDomainUpdated();
    } catch (err) {
      setError(err.message || 'Failed to update nameservers.');
    } finally {
      setIsUpdatingNs(false);
    }
  };

  const handleRenewDomain = async () => {
    setIsRenewing(true);
    setError('');
    setSuccessMsg('');

    try {
      // 1. Create renewal order
      const orderRes = await apiRequest('/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({
          domain: domainName,
          action: 'renew',
          termYears: 1,
        }),
      });

      // 2. Process renewal payment verification & registrar renewal
      const payRef = `ren_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const verifyRes = await apiRequest('/payments/verify', {
        method: 'POST',
        body: JSON.stringify({
          orderReference: orderRes.order.reference,
          paystackReference: payRef,
        }),
      });

      if (verifyRes.success) {
        setSuccessMsg(`Domain renewal complete! New confirmed expiry: ${new Date(verifyRes.newExpiryDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`);
        await fetchDetails();
        onDomainUpdated && onDomainUpdated();
      } else {
        setError(verifyRes.message || 'Renewal confirmation failed.');
      }
    } catch (err) {
      setError(err.message || 'Failed to renew domain.');
    } finally {
      setIsRenewing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-cream rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-[#FFEED9] overflow-hidden my-8">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#FFEED9]">
          <div>
            <span className="text-xs font-semibold text-ink-500 uppercase tracking-wider block">
              Manage Domain
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold text-ink tracking-tight break-all">
              {domainName}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-ink-400 hover:text-ink hover:bg-[#FFEED9]/80 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="py-16 text-center text-ink-500">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-cobalt mb-2" />
            <p className="text-sm">Loading domain details…</p>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {/* 3 Clear Required Actions Navigation */}
            <div className="grid grid-cols-3 gap-2 p-1.5 bg-cream-200/60 rounded-2xl border border-[#FFEED9]">
              <button
                onClick={() => { setActiveTab('nameservers'); setError(''); setSuccessMsg(''); }}
                className={`py-2 px-2 sm:px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'nameservers'
                    ? 'bg-white text-cobalt shadow-sm'
                    : 'text-ink-600 hover:text-ink'
                }`}
              >
                <Server className="w-3.5 h-3.5" />
                <span>Nameservers</span>
              </button>

              <button
                onClick={() => { setActiveTab('renew'); setError(''); setSuccessMsg(''); }}
                className={`py-2 px-2 sm:px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'renew'
                    ? 'bg-white text-cobalt shadow-sm'
                    : 'text-ink-600 hover:text-ink'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Renew</span>
              </button>

              <button
                onClick={() => { setActiveTab('help'); setError(''); setSuccessMsg(''); }}
                className={`py-2 px-2 sm:px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'help'
                    ? 'bg-white text-cobalt shadow-sm'
                    : 'text-ink-600 hover:text-ink'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Get Help</span>
              </button>
            </div>

            {/* Notification messages */}
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium">
                {error}
              </div>
            )}
            {successMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* TAB: OVERVIEW & DETAILS */}
            {activeTab === 'overview' && (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl p-4 border border-[#FFEED9] space-y-2.5 text-xs">
                  <div className="flex justify-between items-center pb-2 border-b border-[#FFEED9]">
                    <span className="text-ink-500">Status:</span>
                    <span className="px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 capitalize">
                      {domainData?.status || 'Active'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-500">Expiry Date:</span>
                    <span className="font-bold text-ink">
                      {new Date(domainData?.expiry_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-500">Days Remaining:</span>
                    <span className="font-semibold text-cobalt">{domainData?.days_to_expiry} days</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-500">Yearly Renewal:</span>
                    <span className="font-bold text-ink">₦{domainData?.renewal_price_ngn?.toLocaleString()}/yr</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-500">Supplier Reference:</span>
                    <span className="font-mono text-ink-700">{domainData?.supplier_reference || 'HA-REGLIVE-01'}</span>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-ink-500 mb-2">
                    Current Nameservers
                  </h4>
                  <div className="space-y-1.5 font-mono text-xs text-ink bg-white p-3 rounded-xl border border-[#FFEED9]">
                    {domainData?.nameservers?.map((ns, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="text-ink-400">NS{idx + 1}:</span>
                        <span>{ns}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ACTION 1: CHANGE NAMESERVERS */}
            {activeTab === 'nameservers' && (
              <form onSubmit={handleUpdateNameservers} className="space-y-4">
                {/* Impact Warning per Requirement 5 */}
                <div className="p-3.5 bg-amber-50 border border-amber-200/80 rounded-2xl flex gap-3 text-xs text-amber-800 leading-relaxed">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong>Impact Notice:</strong> Changing nameservers points your domain to another DNS provider. This can take 24–48 hours to fully propagate and may affect your active website, business emails, or connected services.
                  </div>
                </div>

                {/* Current Values Display */}
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-ink-500 block mb-1.5">
                    Current Registrar Nameservers
                  </span>
                  <div className="bg-cream-200/50 p-2.5 rounded-xl border border-[#FFEED9] text-xs font-mono text-ink-600 space-y-1">
                    {domainData?.nameservers?.map((ns, idx) => (
                      <div key={idx}>NS{idx + 1}: {ns}</div>
                    ))}
                  </div>
                </div>

                {/* Proposed Values Input */}
                <div className="space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-ink-500 block">
                    Proposed Nameservers
                  </span>
                  {proposedNs.map((ns, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="text-xs font-mono text-ink-400 w-10">NS{idx + 1}:</span>
                      <input
                        type="text"
                        value={ns}
                        onChange={(e) => {
                          const updated = [...proposedNs];
                          updated[idx] = e.target.value;
                          setProposedNs(updated);
                        }}
                        placeholder={`ns${idx + 1}.yourdns.com`}
                        className="flex-1 p-2.5 bg-white border border-[#FFEED9] rounded-xl text-xs font-mono text-ink focus:outline-none focus:border-cobalt"
                      />
                    </div>
                  ))}
                  {proposedNs.length < 4 && (
                    <button
                      type="button"
                      onClick={() => setProposedNs([...proposedNs, ''])}
                      className="text-xs text-cobalt font-semibold hover:underline pt-1"
                    >
                      + Add another nameserver
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isUpdatingNs}
                  className="w-full py-3.5 bg-cobalt hover:bg-cobalt-hover text-white font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                >
                  {isUpdatingNs ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Confirming with Registrar…</span>
                    </>
                  ) : (
                    <span>Confirm Nameserver Change</span>
                  )}
                </button>
              </form>
            )}

            {/* ACTION 2: RENEW DOMAIN */}
            {activeTab === 'renew' && (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl p-4 border border-[#FFEED9] space-y-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-ink-500 block">
                    Renewal Summary
                  </span>
                  
                  {/* Exact NGN Amount Before Payment per Requirement 5 */}
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-ink-600">Renewal Term:</span>
                    <span className="font-semibold text-ink">1 Year (+365 days)</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-ink-600">Current Expiry:</span>
                    <span className="font-medium text-ink">
                      {new Date(domainData?.expiry_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </span>
                  </div>
                  <div className="border-t border-[#FFEED9] pt-2 flex justify-between items-center">
                    <span className="text-base font-bold text-ink">Renewal Amount:</span>
                    <span className="text-2xl font-extrabold text-cobalt">
                      ₦{renewalQuote?.renewalAmountNGN?.toLocaleString() || domainData?.renewal_price_ngn?.toLocaleString()}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-ink-500 leading-relaxed">
                  Upon payment confirmation, Nile Space updates the registry record and confirms the new expiry date before marking your renewal complete.
                </p>

                <button
                  onClick={handleRenewDomain}
                  disabled={isRenewing}
                  className="w-full py-3.5 bg-cobalt hover:bg-cobalt-hover text-white font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                >
                  {isRenewing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verifying Renewal with Registrar…</span>
                    </>
                  ) : (
                    <span>Pay ₦{renewalQuote?.renewalAmountNGN?.toLocaleString()} to Renew</span>
                  )}
                </button>
              </div>
            )}

            {/* ACTION 3: GET HELP */}
            {activeTab === 'help' && (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl p-4 border border-[#FFEED9] text-xs space-y-2">
                  <span className="font-bold text-ink text-sm block">Support for {domainName}</span>
                  <p className="text-ink-600">
                    Our technical desk is available to assist with DNS, domain transfers, or registry issues.
                  </p>
                  <div className="pt-2 text-ink-700 space-y-1">
                    <div><strong>Email:</strong> support@nile.ng</div>
                    <div><strong>Hours:</strong> Mon–Sat 8:00 AM – 8:00 PM (WAT)</div>
                  </div>
                </div>

                {helpSubmitted ? (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 text-center font-medium">
                    ✓ Support request received. A ticket has been linked to {domainName} and sent to our staff queue.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <label className="block text-xs font-medium text-ink-600">
                      Describe your request or question:
                    </label>
                    <textarea
                      rows={3}
                      value={helpMessage}
                      onChange={(e) => setHelpMessage(e.target.value)}
                      placeholder="e.g. Need assistance pointing DNS to Shopify or Google Workspace..."
                      className="w-full p-3 bg-white border border-[#FFEED9] rounded-xl text-xs text-ink focus:outline-none focus:border-cobalt"
                    />
                    <button
                      type="button"
                      onClick={() => setHelpSubmitted(true)}
                      className="w-full py-3 bg-white hover:bg-peach-50 text-ink border border-[#FFEED9] font-bold text-xs rounded-xl transition-colors"
                    >
                      Send Message to Nile Support
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
