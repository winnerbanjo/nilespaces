import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Server, Check, ShieldCheck, HardDrive, Database, Globe, ArrowRight, Loader2, CreditCard, Lock } from 'lucide-react';
import { apiRequest } from '../api';

export default function HostingPage({ user, onOpenAuth }) {
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [billingCycle, setBillingCycle] = useState('annual'); // 'annual', 'monthly'
  const [domainOption, setDomainOption] = useState('owned'); // 'owned', 'external'
  const [selectedDomain, setSelectedDomain] = useState('');
  const [externalDomain, setExternalDomain] = useState('');
  const [userDomains, setUserDomains] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [provisioningOrder, setProvisioningOrder] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    apiRequest('/hosting/plan')
      .then(res => setPlan(res.plan))
      .catch(() => {})
      .finally(() => setLoading(false));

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

  const handleOrderHosting = async (e) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth('login', '/hosting');
      return;
    }

    const targetDomain = domainOption === 'owned' ? selectedDomain : externalDomain.trim().toLowerCase();
    if (!targetDomain) {
      setError(domainOption === 'owned' ? 'Please select a domain.' : 'Please enter your external domain name.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      // 1. Create order
      const orderRes = await apiRequest('/hosting/order', {
        method: 'POST',
        body: JSON.stringify({
          domain_name: targetDomain,
          is_external: domainOption === 'external',
          billing_cycle: billingCycle,
        }),
      });

      // 2. Simulate Paystack payment verification & provisioning
      setProvisioningOrder(orderRes.order);
      const payRef = `pay_host_${Date.now()}`;

      await new Promise(r => setTimeout(r, 1500));

      const verifyRes = await apiRequest('/hosting/verify-payment', {
        method: 'POST',
        body: JSON.stringify({
          orderReference: orderRes.order.reference,
          paystackReference: payRef,
        }),
      });

      if (verifyRes.success) {
        navigate('/account/hosting');
      } else {
        setError(verifyRes.error || 'Provisioning verification failed.');
      }
    } catch (err) {
      setError(err.message || 'Failed to complete hosting order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-ink-500">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-cobalt mb-2" />
        <p className="text-sm">Loading hosting plans…</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-16">
      
      {/* Header Banner */}
      <div className="text-center max-w-2xl mx-auto space-y-4">
        <span className="px-3 py-1 bg-cobalt-50 text-cobalt rounded-full text-xs font-bold uppercase tracking-wider">
          Managed Nigerian Cloud
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
          Basic Web Hosting with cPanel
        </h1>
        <p className="text-sm sm:text-base text-ink-600 leading-relaxed">
          Ultra-fast, low-latency web hosting for Nigerian businesses, startups, and agencies.
        </p>
      </div>

      {/* The 5 Key Questions Answered Immediately per Requirement 4 */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#FFEED9] shadow-sm space-y-8">
        <div className="border-b border-[#FFEED9] pb-6">
          <h2 className="text-lg font-bold text-ink mb-1">
            Plan Specifications & Plain Pricing
          </h2>
          <p className="text-xs text-ink-500">
            Everything you get with our single, honest Basic Hosting plan.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm">
          {/* Question 1: What does it cost in naira? */}
          <div className="p-4 bg-cream-50 rounded-2xl border border-[#FFEED9] space-y-1.5">
            <span className="font-bold text-cobalt block text-xs uppercase tracking-wider">
              1. What does it cost in naira?
            </span>
            <div className="text-2xl font-extrabold text-ink">
              ₦25,000 <span className="text-xs font-normal text-ink-500">/year (or ₦2,500/month)</span>
            </div>
            <p className="text-xs text-ink-600">
              Paid in naira through Paystack with instant receipt and zero hidden foreign conversion fees.
            </p>
          </div>

          {/* Question 2: What does it cost to renew? */}
          <div className="p-4 bg-cream-50 rounded-2xl border border-[#FFEED9] space-y-1.5">
            <span className="font-bold text-cobalt block text-xs uppercase tracking-wider">
              2. What does it cost to renew?
            </span>
            <div className="text-2xl font-extrabold text-ink">
              ₦25,000 <span className="text-xs font-normal text-ink-500">/year renewal</span>
            </div>
            <p className="text-xs text-ink-600">
              Predictable, flat pricing. We never hike your renewal price after the first year.
            </p>
          </div>

          {/* Question 3: How many websites can I host? */}
          <div className="p-4 bg-cream-50 rounded-2xl border border-[#FFEED9] space-y-1.5">
            <span className="font-bold text-cobalt block text-xs uppercase tracking-wider">
              3. How many websites can I host?
            </span>
            <div className="text-base font-bold text-ink">
              1 Primary Website (+ 3 Subdomains)
            </div>
            <p className="text-xs text-ink-600">
              Host your main corporate domain (e.g. <code>mybrand.com.ng</code>) plus subdomains such as <code>app.mybrand.com.ng</code> or <code>portal.mybrand.com.ng</code>.
            </p>
          </div>

          {/* Question 4: What storage and backup entitlement do I get? */}
          <div className="p-4 bg-cream-50 rounded-2xl border border-[#FFEED9] space-y-1.5">
            <span className="font-bold text-cobalt block text-xs uppercase tracking-wider">
              4. Storage and backup entitlement
            </span>
            <div className="text-base font-bold text-ink">
              10 GB NVMe SSD + Automated Daily Backups
            </div>
            <p className="text-xs text-ink-600">
              High-speed NVMe storage with daily automated offsite snapshots for instant 1-click recovery.
            </p>
          </div>

          {/* Question 5: How do I access cPanel? */}
          <div className="p-4 bg-cream-50 rounded-2xl border border-[#FFEED9] space-y-1.5 md:col-span-2">
            <span className="font-bold text-cobalt block text-xs uppercase tracking-wider">
              5. How do I access cPanel?
            </span>
            <div className="text-base font-bold text-ink">
              Direct Single Sign-On (SSO) from Nile Space Account
            </div>
            <p className="text-xs text-ink-600">
              Launch cPanel with one click directly from your Nile Space dashboard, or access via standard cPanel port <code>https://cpanel.nilespace.ng:2083</code> using your generated credentials.
            </p>
          </div>
        </div>
      </div>

      {/* Setup / Order Configuration */}
      <div className="bg-cream rounded-3xl p-6 sm:p-10 border border-[#FFEED9] shadow-sm max-w-xl mx-auto space-y-6">
        <h3 className="text-xl font-bold text-ink text-center">
          Configure Your Hosting
        </h3>

        <form onSubmit={handleOrderHosting} className="space-y-5 text-xs sm:text-sm">
          {/* Billing Cycle */}
          <div>
            <label className="block font-semibold text-ink-700 mb-2">Billing Term</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`py-3 px-4 rounded-xl border font-bold text-center transition-all ${
                  billingCycle === 'annual'
                    ? 'border-cobalt bg-cobalt-50 text-cobalt shadow-xs'
                    : 'border-[#FFEED9] bg-white text-ink-600'
                }`}
              >
                <div>Annual (1 Year)</div>
                <div className="text-xs font-normal text-ink-500 mt-0.5">₦25,000 / year</div>
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`py-3 px-4 rounded-xl border font-bold text-center transition-all ${
                  billingCycle === 'monthly'
                    ? 'border-cobalt bg-cobalt-50 text-cobalt shadow-xs'
                    : 'border-[#FFEED9] bg-white text-ink-600'
                }`}
              >
                <div>Monthly</div>
                <div className="text-xs font-normal text-ink-500 mt-0.5">₦2,500 / month</div>
              </button>
            </div>
          </div>

          {/* Domain Selection */}
          <div>
            <label className="block font-semibold text-ink-700 mb-2">Linked Domain</label>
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
                Use External Domain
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
                placeholder="e.g. yourcompany.ng"
                className="w-full p-3 bg-white border border-[#FFEED9] rounded-xl text-ink font-medium focus:outline-none focus:border-cobalt"
              />
            )}
          </div>

          {/* Price Summary */}
          <div className="p-4 bg-white rounded-2xl border border-[#FFEED9] flex justify-between items-center">
            <span className="font-bold text-ink">Total Due:</span>
            <span className="text-xl font-extrabold text-cobalt">
              ₦{(billingCycle === 'annual' ? 25000 : 2500).toLocaleString()}
            </span>
          </div>

          {error && (
            <div className="p-3 bg-red-50 text-red-600 rounded-xl text-xs font-medium">
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 bg-cobalt hover:bg-cobalt-hover active:bg-cobalt-dark text-white font-bold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>{provisioningOrder ? 'Auto-provisioning cPanel…' : 'Processing Payment…'}</span>
              </>
            ) : (
              <>
                <CreditCard className="w-5 h-5" />
                <span>Pay & Provision Hosting</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
