import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Globe, Server, Mail, Check, ArrowRight, ShieldCheck, HelpCircle, AlertCircle, Sparkles, ExternalLink } from 'lucide-react';
import { apiRequest } from '../api';

export default function PricingPage({ onSelectDomain }) {
  const [catalogue, setCatalogue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [emailQuantity, setEmailQuantity] = useState(1);
  const [activeAnchor, setActiveAnchor] = useState('domains');
  const navigate = useNavigate();

  useEffect(() => {
    apiRequest('/pricing/catalogue')
      .then((data) => setCatalogue(data))
      .catch((err) => console.error('Failed to load price catalogue:', err))
      .finally(() => setLoading(false));
  }, []);

  // Format currency with tabular numerals
  const formatNaira = (amt) => `₦${Number(amt || 0).toLocaleString('en-NG')}`;

  const scrollToSection = (id) => {
    setActiveAnchor(id);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDomainAction = (ext) => {
    // Navigate to homepage with pre-filled extension search
    navigate(`/?tld=${encodeURIComponent(ext)}`);
  };

  const handleHostingAction = () => {
    navigate('/hosting');
  };

  const handleEmailAction = () => {
    navigate(`/email?quantity=${emailQuantity}`);
  };

  return (
    <div className="min-h-screen bg-cream text-ink font-sans pb-24">
      {/* Top Header Section */}
      <section className="pt-12 pb-8 sm:pt-16 sm:pb-12 px-4 sm:px-6 max-w-5xl mx-auto text-center">
        <span className="text-xs font-bold text-cobalt uppercase tracking-wider block mb-2">
          Transparent Nigerian Pricing
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
          One price catalogue. No surprises.
        </h1>
        <p className="mt-3 text-sm sm:text-base text-ink-600 max-w-2xl mx-auto leading-relaxed">
          See exactly what you pay today and at renewal in Nigerian Naira (₦). Every search result, invoice, and renewal reads directly from this price book.
        </p>

        {/* 3 Top Anchors */}
        <div className="flex items-center justify-center gap-2 sm:gap-3 mt-8">
          {[
            { id: 'domains', label: 'Domains', icon: Globe },
            { id: 'hosting', label: 'Web hosting', icon: Server },
            { id: 'email', label: 'Business email', icon: Mail },
          ].map((anchor) => {
            const Icon = anchor.icon;
            const isActive = activeAnchor === anchor.id;
            return (
              <button
                key={anchor.id}
                onClick={() => scrollToSection(anchor.id)}
                className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 ${
                  isActive
                    ? 'bg-cobalt text-white shadow-sm'
                    : 'bg-white text-ink border border-[#FFEED9] hover:border-cobalt/40'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{anchor.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-20">
        {/* ========================================================= */}
        {/* SECTION 1: DOMAINS                                        */}
        {/* ========================================================= */}
        <section id="domains" className="scroll-mt-24 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#FFEED9]">
            <div>
              <span className="text-xs font-bold text-cobalt uppercase tracking-wider block">
                Extension Catalog
              </span>
              <h2 className="text-2xl font-extrabold text-ink tracking-tight mt-0.5">
                Domain Name Pricing
              </h2>
            </div>
            <p className="text-xs text-ink-500 max-w-xs">
              First-year registration and annual renewal amounts are guaranteed identical on standard names.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Compact Table */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-[#FFEED9] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-cream-100/70 border-b border-[#FFEED9] text-[11px] font-bold text-ink-700 uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 px-4 sm:px-5">Extension</th>
                      <th className="py-3.5 px-3 sm:px-4 text-right">Register (1 yr)</th>
                      <th className="py-3.5 px-3 sm:px-4 text-right">Renew (1 yr)</th>
                      <th className="py-3.5 px-3 sm:px-4 text-left">Transfer</th>
                      <th className="py-3.5 px-4 sm:px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#FFEED9]/60">
                    {(catalogue?.domains || [
                      {
                        tld: '.com',
                        name: 'Global Commercial',
                        registerPriceNGN: 24500,
                        renewalPriceNGN: 24500,
                        transferPriceNGN: 24500,
                        transferSupported: true,
                        status: 'active',
                        canRegister: true,
                      },
                      {
                        tld: '.net',
                        name: 'Global Network',
                        registerPriceNGN: 28500,
                        renewalPriceNGN: 28500,
                        transferPriceNGN: 28500,
                        transferSupported: true,
                        status: 'active',
                        canRegister: true,
                      },
                      {
                        tld: '.org',
                        name: 'Organization / Public Interest',
                        registerPriceNGN: 29500,
                        renewalPriceNGN: 29500,
                        transferPriceNGN: 29500,
                        transferSupported: true,
                        status: 'active',
                        canRegister: true,
                      },
                      {
                        tld: '.com.ng',
                        name: 'Nigeria Commercial (Connect Only)',
                        registerPriceNGN: null,
                        renewalPriceNGN: null,
                        transferPriceNGN: null,
                        transferSupported: false,
                        status: 'unsupported_on_namecheap',
                        canRegister: false,
                      },
                      {
                        tld: '.ng',
                        name: 'Nigeria National TLD (Connect Only)',
                        registerPriceNGN: null,
                        renewalPriceNGN: null,
                        transferPriceNGN: null,
                        transferSupported: false,
                        status: 'unsupported_on_namecheap',
                        canRegister: false,
                      },
                    ]).map((d) => {
                      const isActive = d.status === 'active' && d.canRegister !== false;
                      const isUnsupported = d.status === 'unsupported_on_namecheap' || d.canRegister === false;

                      return (
                        <tr key={d.tld} className="hover:bg-cream-50/50 transition-colors">
                          <td className="py-4 px-4 sm:px-5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-extrabold text-ink text-base">{d.tld}</span>
                              {isActive ? (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Namecheap API
                                </span>
                              ) : isUnsupported ? (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                  External Connect Only
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-gray-100 text-ink-600 border border-gray-200">
                                  Paused
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-ink-500 block mt-0.5">{d.name}</span>
                          </td>
                          <td className="py-4 px-3 sm:px-4 text-right font-bold text-ink tabular-nums text-sm">
                            {d.registerPriceNGN ? formatNaira(d.registerPriceNGN) : <span className="text-xs text-ink-400 font-normal">Connect only</span>}
                          </td>
                          <td className="py-4 px-3 sm:px-4 text-right font-medium text-ink-700 tabular-nums text-sm">
                            {d.renewalPriceNGN ? formatNaira(d.renewalPriceNGN) : <span className="text-xs text-ink-400">—</span>}
                          </td>
                          <td className="py-4 px-3 sm:px-4 text-left">
                            {d.transferSupported ? (
                              <span className="text-xs text-ink-700 font-medium">
                                {formatNaira(d.transferPriceNGN)}
                              </span>
                            ) : (
                              <span className="text-xs text-ink-400">
                                {isUnsupported ? 'Connect only' : 'Unavailable'}
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4 sm:px-5 text-right">
                            {isActive ? (
                              <button
                                onClick={() => handleDomainAction(d.tld)}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold transition-all bg-cobalt hover:bg-cobalt-hover text-white shadow-xs"
                              >
                                Search {d.tld}
                              </button>
                            ) : (
                              <Link
                                to="/hosting"
                                className="inline-block px-3 py-1.5 rounded-xl text-xs font-bold transition-all bg-cream-200 text-ink-800 hover:bg-cream-300 border border-[#FFEED9]"
                              >
                                Connect Domain
                              </Link>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Col: Registry & Infrastructure Explanation */}
            <div className="bg-white rounded-2xl border border-[#FFEED9] p-5 sm:p-6 space-y-4 text-xs leading-relaxed">
              <div className="flex items-center gap-2 text-ink font-bold text-sm">
                <HelpCircle className="w-4 h-4 text-cobalt" />
                <span>Infrastructure & TLD Coverage</span>
              </div>
              <p className="text-ink-600">
                <strong className="text-ink">Sole Infrastructure Provider:</strong> Nile Space uses Namecheap as its backend domain registrar and reseller hosting platform.
              </p>
              <div className="p-3 bg-cream-50 rounded-xl border border-[#FFEED9] space-y-2 text-[11px]">
                <span className="font-bold text-ink block">Extension Support Audit:</span>
                <p className="text-ink-600">
                  <strong className="text-emerald-700">.com, .net, .org:</strong> Registered and renewed directly via Namecheap Domain API with instant DNS activation.
                </p>
                <p className="text-ink-600">
                  <strong className="text-amber-800">.com.ng & .ng:</strong> Namecheap Domain API does not support Nigerian ccTLDs. Direct purchase is disabled. You can register at any NiRA registrar and connect your domain to Nile Basic Hosting or Business Email.
                </p>
              </div>
              <div className="pt-2 text-[11px] text-ink-400">
                All prices include mandatory ICANN fees ($0.18) converted at current exchange rates. Quotes are permanently recorded on order placement.
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* SECTION 2: BASIC WEB HOSTING                              */}
        {/* ========================================================= */}
        <section id="hosting" className="scroll-mt-24 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#FFEED9]">
            <div>
              <span className="text-xs font-bold text-cobalt uppercase tracking-wider block">
                cPanel Hosting
              </span>
              <h2 className="text-2xl font-extrabold text-ink tracking-tight mt-0.5">
                Basic Web Hosting
              </h2>
            </div>
            <p className="text-xs text-ink-500 max-w-xs">
              One straightforward plan. Total billed, renewal price, and exact limits together.
            </p>
          </div>

          {/* Offer Card */}
          <div className="bg-white rounded-2xl border border-[#FFEED9] p-6 sm:p-8 shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
              
              {/* Col 1: Pricing & Action */}
              <div className="space-y-4 lg:border-r lg:border-[#FFEED9] lg:pr-8">
                <div>
                  <span className="px-2.5 py-1 bg-cobalt-50 text-cobalt rounded-lg text-xs font-bold uppercase tracking-wider">
                    Annual Plan
                  </span>
                  <h3 className="text-xl font-bold text-ink mt-2">Basic Web Hosting</h3>
                  <p className="text-xs text-ink-500 mt-1">
                    Ideal for business websites, portfolios, blogs, and stores.
                  </p>
                </div>

                <div className="pt-2 pb-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl sm:text-4xl font-extrabold text-ink tabular-nums">
                      ₦25,000
                    </span>
                    <span className="text-xs text-ink-500 font-medium">/ 1st year</span>
                  </div>
                  <div className="text-xs text-ink-600 mt-1 space-y-0.5">
                    <p>Total billed today: <strong className="text-ink tabular-nums">₦25,000</strong> for 12 months</p>
                    <p>Renews at: <strong className="text-ink tabular-nums">₦25,000 / year</strong></p>
                    <p className="text-ink-400 text-[11px]">(Equivalent to ₦2,500 / month, billed annually)</p>
                  </div>
                </div>

                <button
                  onClick={handleHostingAction}
                  className="w-full py-3 bg-cobalt hover:bg-cobalt-hover text-white text-xs sm:text-sm font-bold rounded-xl transition-all shadow-xs flex items-center justify-center gap-2"
                >
                  <span>Choose Basic Hosting</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <p className="text-[11px] text-ink-500 text-center">
                  Instant cPanel setup · Works with Nile or external domains
                </p>
              </div>

              {/* Col 2 & 3: Inclusions, Policy & Email Distinction */}
              <div className="lg:col-span-2 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-ink block">1 Website (+ 3 subdomains)</strong>
                        <span className="text-ink-500 text-[11px]">Deploy 1 primary business domain</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-ink block">10 GB NVMe SSD Storage</strong>
                        <span className="text-ink-500 text-[11px]">Ultra-fast solid-state drives</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-ink block">Unmetered Monthly Bandwidth</strong>
                        <span className="text-ink-500 text-[11px]">No throttling on regular traffic</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-ink block">cPanel Control Panel (Port 2083)</strong>
                        <span className="text-ink-500 text-[11px]">Industry standard management suite</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-ink block">Free Automated SSL Certificate</strong>
                        <span className="text-ink-500 text-[11px]">HTTPS padlocks issued automatically</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-ink block">Automated Daily Backups</strong>
                        <span className="text-ink-500 text-[11px]">Nightly snapshots for disaster recovery</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-ink block">Softaculous 1-Click Installer</strong>
                        <span className="text-ink-500 text-[11px]">WordPress, Joomla, Laravel with 1 click</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-ink block">Lagos & Johannesburg Edge</strong>
                        <span className="text-ink-500 text-[11px]">Low latency for Nigerian visitors</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Important Distinction Banner per Requirement 1 */}
                <div className="p-4 bg-cream-50 rounded-xl border border-[#FFEED9] flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-cobalt shrink-0 mt-0.5" />
                  <div className="text-xs text-ink-700 leading-relaxed">
                    <strong className="text-ink block">Business Email Policy</strong>
                    <p>
                      Basic Web Hosting includes standard cPanel server routing. Dedicated, high-deliverability <strong>Business Email</strong> (with spam filtering and mobile sync) is sold separately at ₦12,000/yr per mailbox and integrates seamlessly with your domain.
                    </p>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* SECTION 3: BUSINESS EMAIL                                 */}
        {/* ========================================================= */}
        <section id="email" className="scroll-mt-24 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#FFEED9]">
            <div>
              <span className="text-xs font-bold text-cobalt uppercase tracking-wider block">
                Custom Domain Mailboxes
              </span>
              <h2 className="text-2xl font-extrabold text-ink tracking-tight mt-0.5">
                Business Email
              </h2>
            </div>
            <p className="text-xs text-ink-500 max-w-xs">
              Sold individually per mailbox. Adjust the quantity below to see the exact total before checkout.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#FFEED9] p-6 sm:p-8 shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
              
              {/* Col 1: Interactive Quantity Selector & Live Total */}
              <div className="space-y-5 lg:border-r lg:border-[#FFEED9] lg:pr-8">
                <div>
                  <span className="px-2.5 py-1 bg-cobalt-50 text-cobalt rounded-lg text-xs font-bold uppercase tracking-wider">
                    Mailbox Configurator
                  </span>
                  <h3 className="text-xl font-bold text-ink mt-2">Professional Mailbox</h3>
                  <p className="text-xs text-ink-500 mt-1">
                    Send & receive email as <code className="text-ink font-bold">you@yourdomain.com.ng</code>
                  </p>
                </div>

                {/* Quantity Controls */}
                <div className="p-4 bg-cream-50 rounded-2xl border border-[#FFEED9] space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-ink">Number of Mailboxes</label>
                    <span className="text-xs font-mono font-bold text-cobalt bg-white px-2 py-0.5 rounded border border-[#FFEED9]">
                      {emailQuantity} {emailQuantity === 1 ? 'mailbox' : 'mailboxes'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 5, 10].map((qty) => (
                      <button
                        key={qty}
                        onClick={() => setEmailQuantity(qty)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          emailQuantity === qty
                            ? 'bg-cobalt text-white shadow-xs'
                            : 'bg-white text-ink border border-[#FFEED9] hover:bg-cream-100'
                        }`}
                      >
                        {qty}
                      </button>
                    ))}
                  </div>

                  <div className="text-[11px] text-ink-500 text-center">
                    ₦12,000 / mailbox / year (₦1,000 / month equivalent)
                  </div>
                </div>

                {/* Total Calculation Display */}
                <div className="pt-2 pb-2">
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl sm:text-4xl font-extrabold text-ink tabular-nums">
                      {formatNaira(emailQuantity * 12000)}
                    </span>
                    <span className="text-xs text-ink-500 font-medium">/ 1st year</span>
                  </div>
                  <div className="text-xs text-ink-600 mt-1 space-y-0.5">
                    <p>Total billed today for {emailQuantity} {emailQuantity === 1 ? 'mailbox' : 'mailboxes'}: <strong className="text-ink tabular-nums">{formatNaira(emailQuantity * 12000)}</strong></p>
                    <p>Renews at: <strong className="text-ink tabular-nums">{formatNaira(emailQuantity * 12000)} / year</strong></p>
                  </div>
                </div>

                <button
                  onClick={handleEmailAction}
                  className="w-full py-3 bg-cobalt hover:bg-cobalt-hover text-white text-xs sm:text-sm font-bold rounded-xl transition-all shadow-xs flex items-center justify-center gap-2"
                >
                  <span>Get Business Email</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <p className="text-[11px] text-ink-500 text-center">
                  Select a Nile domain, register a new one, or use an external domain
                </p>
              </div>

              {/* Col 2 & 3: Specifications and Inclusions */}
              <div className="lg:col-span-2 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-ink block">10 GB Cloud Storage per Mailbox</strong>
                        <span className="text-ink-500 text-[11px]">Separate high-capacity storage for messages & attachments</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-ink block">Modern Webmail Client</strong>
                        <span className="text-ink-500 text-[11px]">Access anywhere via web browser with zero setup</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-ink block">Mobile Sync (IMAP & SMTP)</strong>
                        <span className="text-ink-500 text-[11px]">Compatible with Apple Mail, Outlook, Android & Gmail apps</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-ink block">Spam & Anti-Phishing Shield</strong>
                        <span className="text-ink-500 text-[11px]">Inbound threat protection with automated filtering</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-ink block">Works with Any Domain</strong>
                        <span className="text-ink-500 text-[11px]">Use Nile Space domains or domains from any external registrar</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-ink block">Guaranteed Renewal Price</strong>
                        <span className="text-ink-500 text-[11px]">₦12,000/yr per mailbox fixed renewal rate</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Practical Job Distinction Banner */}
                <div className="p-4 bg-cream-50 rounded-xl border border-[#FFEED9] space-y-2 text-xs text-ink-700 leading-relaxed">
                  <div className="font-bold text-ink">Multi-Mailbox Management in Account</div>
                  <p>
                    When you order multiple mailboxes (e.g. 3 mailboxes for ₦36,000), you configure your first address immediately (e.g. <code className="font-bold text-ink">hello@yourdomain.com.ng</code>). Your permanent account dashboard displays:
                  </p>
                  <div className="p-2.5 bg-white rounded-lg border border-[#FFEED9] font-mono text-[11px] text-ink-800">
                    Configured Mailboxes: 1 of 3 (2 remaining to set up) · [+ Set up next mailbox]
                  </div>
                  <p className="text-[11px] text-ink-500">
                    Remaining slots can be assigned to teammates whenever you are ready with zero additional charges.
                  </p>
                </div>
              </div>

            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
