import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Mail, Check, ShieldCheck, ArrowRight, Loader2, CreditCard, Send, ExternalLink } from 'lucide-react';
import { apiRequest } from '../api';

export default function EmailPage({ user, onOpenAuth }) {
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const initialQty = parseInt(queryParams.get('quantity'), 10) || 1;

  const [quantity, setQuantity] = useState(initialQty);
  const [emailPrefix, setEmailPrefix] = useState('hello');
  const [domainOption, setDomainOption] = useState('owned'); // 'owned', 'external'
  const [selectedDomain, setSelectedDomain] = useState('');
  const [externalDomain, setExternalDomain] = useState('');
  const [userDomains, setUserDomains] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const q = parseInt(new URLSearchParams(location.search).get('quantity'), 10);
    if (q && q > 0) setQuantity(q);
  }, [location.search]);

  useEffect(() => {
    if (user) {
      apiRequest('/domains/my')
        .then(res => {
          setUserDomains(res.domains || []);
          if (res.domains?.length > 0) {
            setSelectedDomain(res.domains[0].domain_name);
          }
        })
        .catch(() => {});
    }
  }, [user]);

  const activeDomain = domainOption === 'owned' ? selectedDomain : externalDomain.trim().toLowerCase();
  const fullAddress = `${emailPrefix || 'hello'}@${activeDomain || 'yourdomain.com.ng'}`;

  const handleOrderEmail = async (e) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth('login', '/email');
      return;
    }

    if (!activeDomain) {
      setError('Please provide a domain name for your mailbox.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      // 1. Order mailbox
      const orderRes = await apiRequest('/email/order', {
        method: 'POST',
        body: JSON.stringify({
          email_prefix: emailPrefix,
          domain_name: activeDomain,
          is_external: domainOption === 'external',
          quantity,
        }),
      });

      // 2. Verify payment & activate
      const payRef = `pay_mail_${Date.now()}`;
      await new Promise(r => setTimeout(r, 1200));

      const verifyRes = await apiRequest('/email/verify-payment', {
        method: 'POST',
        body: JSON.stringify({
          orderReference: orderRes.order.reference,
          paystackReference: payRef,
        }),
      });

      if (verifyRes.success) {
        navigate('/account/email');
      } else {
        setError(verifyRes.error || 'Mailbox activation failed.');
      }
    } catch (err) {
      setError(err.message || 'Failed to complete mailbox setup.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-16">
      
      {/* Header Banner */}
      <div className="text-center max-w-2xl mx-auto space-y-4">
        <span className="px-3 py-1 bg-peach-50 text-peach-dark rounded-full text-xs font-bold uppercase tracking-wider">
          Professional Identity
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
          Business Email for Nigerian Brands
        </h1>
        <p className="text-sm sm:text-base text-ink-600 leading-relaxed">
          Send and receive professional business emails from your own domain. Works with any domain registered with Nile Space or elsewhere.
        </p>
      </div>

      {/* Specifications & Price Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#FFEED9] shadow-sm grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <h2 className="text-xl font-bold text-ink">
            What's included in every mailbox
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm text-ink-700">
            <div className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-ink">10 GB High-Speed Storage</strong>
                <span className="text-xs text-ink-500">Ample room for attachments, contracts, and archives.</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-ink">Webmail & Mobile Sync</strong>
                <span className="text-xs text-ink-500">Modern webmail plus IMAP/SMTP sync for iPhone, Android, and Outlook.</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-ink">Anti-Spam & Phishing Guard</strong>
                <span className="text-xs text-ink-500">Built-in ClamAV engine keeps spam and malware out of your inbox.</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-ink">Keep Your Existing Registrar</strong>
                <span className="text-xs text-ink-500">No domain transfer required. Simply add 2 DNS records to connect.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Pricing Column */}
        <div className="bg-cream-200/50 rounded-2xl p-6 border border-[#FFEED9] flex flex-col justify-between text-center space-y-4">
          <div>
            <span className="text-xs font-bold text-ink-500 uppercase tracking-wider block">
              Mailbox Quantity
            </span>
            <div className="flex justify-center gap-1.5 my-3">
              {[1, 2, 3, 5, 10].map((qty) => (
                <button
                  key={qty}
                  type="button"
                  onClick={() => setQuantity(qty)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    quantity === qty
                      ? 'bg-cobalt text-white shadow-xs'
                      : 'bg-white text-ink border border-[#FFEED9] hover:bg-cream-100'
                  }`}
                >
                  {qty}
                </button>
              ))}
            </div>
            <div className="text-3xl font-extrabold text-ink tabular-nums mt-2">
              ₦{(quantity * 12000).toLocaleString()} <span className="text-xs font-normal text-ink-500">/year</span>
            </div>
            <div className="text-xs text-ink-600 mt-1 tabular-nums">
              ({quantity} {quantity === 1 ? 'mailbox' : 'mailboxes'} at ₦12,000/yr each)
            </div>
            <div className="text-xs text-ink-500 mt-3 pt-3 border-t border-[#FFEED9]">
              Renews at <strong className="tabular-nums">₦{(quantity * 12000).toLocaleString()}/year</strong>. Zero escalations.
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Mailbox Configurator */}
      <div className="bg-cream rounded-3xl p-6 sm:p-10 border border-[#FFEED9] shadow-sm max-w-xl mx-auto space-y-6">
        <h3 className="text-xl font-bold text-ink text-center">
          Choose Your Mailbox Address
        </h3>

        <form onSubmit={handleOrderEmail} className="space-y-5 text-xs sm:text-sm">
          {/* Address Preview */}
          <div className="p-4 bg-white rounded-2xl border border-[#FFEED9] text-center shadow-xs">
            <span className="text-xs text-ink-500 font-semibold block mb-1">Live Address Preview:</span>
            <span className="text-xl sm:text-2xl font-extrabold text-cobalt tracking-tight break-all font-mono">
              {fullAddress}
            </span>
          </div>

          {/* Prefix Input */}
          <div>
            <label className="block font-semibold text-ink-700 mb-1">Mailbox Username</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={emailPrefix}
                onChange={(e) => setEmailPrefix(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ''))}
                placeholder="hello"
                className="flex-1 p-3 bg-white border border-[#FFEED9] rounded-xl text-ink font-mono font-medium focus:outline-none focus:border-cobalt"
              />
              <span className="text-ink-500 font-bold text-sm">@</span>
            </div>
            <div className="flex gap-2 mt-2">
              {['hello', 'orders', 'info', 'support', 'billing'].map(preset => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setEmailPrefix(preset)}
                  className="px-2.5 py-1 bg-white border border-[#FFEED9] rounded-lg text-xs font-medium text-ink-600 hover:text-ink"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Domain Selection */}
          <div>
            <label className="block font-semibold text-ink-700 mb-2">Domain for Mailbox</label>
            <div className="flex gap-2 mb-3">
              <button
                type="button"
                onClick={() => setDomainOption('owned')}
                className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold ${
                  domainOption === 'owned'
                    ? 'bg-cobalt text-white border-cobalt'
                    : 'bg-white text-ink-600 border-[#FFEED9]'
                }`}
              >
                Select Nile Domain
              </button>
              <button
                type="button"
                onClick={() => setDomainOption('external')}
                className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold ${
                  domainOption === 'external'
                    ? 'bg-cobalt text-white border-cobalt'
                    : 'bg-white text-ink-600 border-[#FFEED9]'
                }`}
              >
                External Domain (No Transfer Needed)
              </button>
            </div>

            {domainOption === 'owned' ? (
              userDomains.length > 0 ? (
                <select
                  value={selectedDomain}
                  onChange={(e) => setSelectedDomain(e.target.value)}
                  className="w-full p-3 bg-white border border-[#FFEED9] rounded-xl text-ink font-medium focus:outline-none focus:border-cobalt"
                >
                  {userDomains.map(d => (
                    <option key={d.id} value={d.domain_name}>{d.domain_name}</option>
                  ))}
                </select>
              ) : (
                <div className="p-3 bg-white rounded-xl border border-[#FFEED9] text-xs text-ink-500 text-center">
                  You don't have any domains registered yet.{' '}
                  <button
                    type="button"
                    onClick={() => setDomainOption('external')}
                    className="text-cobalt font-bold underline"
                  >
                    Enter domain name manually
                  </button>
                </div>
              )
            ) : (
              <input
                type="text"
                value={externalDomain}
                onChange={(e) => setExternalDomain(e.target.value)}
                placeholder="e.g. yourbrand.ng"
                className="w-full p-3 bg-white border border-[#FFEED9] rounded-xl text-ink font-medium focus:outline-none focus:border-cobalt"
              />
            )}
          </div>

          {/* Total */}
          <div className="p-4 bg-white rounded-2xl border border-[#FFEED9] flex justify-between items-center">
            <span className="font-bold text-ink">Total Due (1 Year):</span>
            <span className="text-xl font-extrabold text-cobalt">₦12,000</span>
          </div>

          {error && (
            <div className="p-3 bg-red-50 text-red-600 rounded-xl text-xs font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 bg-cobalt hover:bg-cobalt-hover active:bg-cobalt-dark text-white font-bold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Activating Mailbox…</span>
              </>
            ) : (
              <>
                <CreditCard className="w-5 h-5" />
                <span>Pay ₦12,000 & Setup Mailbox</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
