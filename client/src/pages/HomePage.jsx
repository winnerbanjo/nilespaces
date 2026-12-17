import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Loader2, Server, Mail, ArrowRight, Check, X, AlertTriangle, Sparkles, RefreshCw } from 'lucide-react';
import { apiRequest } from '../api';

export default function HomePage({
  user,
  onSelectDomain,
  preservedSearchTerm,
  onSearchExecuted,
}) {
  const [query, setQuery] = useState(preservedSearchTerm || '');
  const [activeSearchTerm, setActiveSearchTerm] = useState(preservedSearchTerm || '');
  const [isSearching, setIsSearching] = useState(false);
  const [searchPerformed, setSearchPerformed] = useState(!!preservedSearchTerm);
  const [searchResults, setSearchResults] = useState([]);
  const navigate = useNavigate();

  const handleSearch = async (term) => {
    if (!term || !term.trim()) return;
    const clean = term.trim();
    setActiveSearchTerm(clean);
    setIsSearching(true);
    setSearchPerformed(true);
    onSearchExecuted && onSearchExecuted(clean);

    try {
      const data = await apiRequest(`/domains/search?q=${encodeURIComponent(clean)}`);
      setSearchResults(data.results || []);
    } catch (err) {
      console.error('[SEARCH_FAIL]:', err);
      setSearchResults([
        {
          domain: clean.includes('.') ? clean : `${clean}.com.ng`,
          tld: clean.includes('.') ? clean.slice(clean.lastIndexOf('.')) : '.com.ng',
          available: false,
          status: 'supplier_unavailable',
          message: "We couldn't check this name. Try again.",
          canCheckout: false,
          priceNGN: 8500,
          renewalPriceNGN: 8500,
        },
      ]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      handleSearch(query.trim());
    }
  };

  return (
    <div className="space-y-12">
      {/* Homepage Hero */}
      <section className="pt-12 pb-6 sm:pt-20 sm:pb-8 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto text-center">
          {/* Exact Approved Headline */}
          <h1 className="text-3xl sm:text-5xl font-extrabold text-ink tracking-tight mb-6 sm:mb-8">
            Find your domain.
          </h1>

          {/* Wide Search Field & Cobalt Button */}
          <form
            onSubmit={handleSubmit}
            className="relative flex flex-col sm:flex-row items-stretch gap-2 sm:gap-2 bg-white p-2 rounded-2xl shadow-sm border border-[#FFEED9] focus-within:border-cobalt/60 focus-within:ring-2 focus-within:ring-cobalt/20 transition-all"
          >
            <div className="relative flex-1 flex items-center pl-3">
              <Search className="w-5 h-5 text-ink-400 shrink-0 mr-2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter your business name or domain"
                className="w-full py-3 pr-4 text-base sm:text-lg text-ink placeholder:text-ink-400 bg-transparent focus:outline-none font-medium"
                autoFocus
                autoComplete="off"
                autoCorrect="off"
                spellCheck="false"
              />
            </div>

            <button
              type="submit"
              disabled={!query.trim() || isSearching}
              className="w-full sm:w-auto px-8 py-3.5 bg-cobalt hover:bg-cobalt-hover active:bg-cobalt-dark text-white font-semibold text-base rounded-xl transition-colors duration-150 flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              {isSearching ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Checking…</span>
                </>
              ) : (
                <span>Search</span>
              )}
            </button>
          </form>

          {/* Supported Extension Prices & View all domain prices Link */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-xs">
            <div className="flex items-center gap-1.5 px-3 py-1 bg-white rounded-lg border border-[#FFEED9] shadow-2xs">
              <span className="font-bold text-ink">.com</span>
              <span className="text-ink-300">·</span>
              <span className="font-bold text-cobalt tabular-nums">₦24,500/1st yr</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 bg-white rounded-lg border border-[#FFEED9] shadow-2xs">
              <span className="font-bold text-ink">.net</span>
              <span className="text-ink-300">·</span>
              <span className="font-medium text-ink-600 tabular-nums">₦28,500/1st yr</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 bg-white rounded-lg border border-[#FFEED9] shadow-2xs">
              <span className="font-bold text-ink">.org</span>
              <span className="text-ink-300">·</span>
              <span className="font-medium text-ink-600 tabular-nums">₦29,500/1st yr</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 bg-cream-100 rounded-lg border border-[#FFEED9] shadow-2xs">
              <span className="font-bold text-ink">.com.ng / .ng</span>
              <span className="text-ink-300">·</span>
              <span className="font-semibold text-amber-800">Connect to Hosting & Email</span>
            </div>
            <Link
              to="/pricing#domains"
              className="font-bold text-cobalt hover:underline inline-flex items-center gap-1 ml-1 py-1"
            >
              <span>View all domain prices</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Two Compact Product Entries Directly Below Search per Requirement 2 */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left max-w-2xl mx-auto">
            {/* Hosting Entry */}
            <div className="bg-white rounded-2xl p-5 border border-[#FFEED9] shadow-xs flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-cobalt uppercase tracking-wider">Web Hosting</span>
                  <span className="text-xs font-bold text-ink tabular-nums">₦25,000 / year</span>
                </div>
                <h3 className="font-bold text-ink text-sm sm:text-base">Basic Web Hosting</h3>
                <p className="text-xs text-ink-500 leading-relaxed">
                  High-speed cPanel hosting with 10GB SSD, unmetered bandwidth, free SSL, and daily backups for 1 website.
                </p>
                <div className="text-[11px] text-ink-400 tabular-nums">
                  Equivalent to ₦2,500 / month, billed annually
                </div>
              </div>
              <div className="pt-4">
                <Link
                  to="/hosting"
                  className="w-full py-2.5 px-4 bg-cobalt hover:bg-cobalt-hover text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>Choose Basic Hosting</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Email Entry */}
            <div className="bg-white rounded-2xl p-5 border border-[#FFEED9] shadow-xs flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-peach-dark uppercase tracking-wider">Business Email</span>
                  <span className="text-xs font-bold text-ink tabular-nums">₦12,000 / yr per mailbox</span>
                </div>
                <h3 className="font-bold text-ink text-sm sm:text-base">Custom Mailboxes</h3>
                <p className="text-xs text-ink-500 leading-relaxed">
                  Professional ad-free mailbox with 10GB cloud storage, Webmail access, mobile sync, and spam protection.
                </p>
                <div className="text-[11px] text-ink-400 tabular-nums">
                  Equivalent to ₦1,000 / month per mailbox
                </div>
              </div>
              <div className="pt-4">
                <Link
                  to="/email"
                  className="w-full py-2.5 px-4 bg-ink hover:bg-ink-900 text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>Get Business Email</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Results Area with steady reserved space */}
      {searchPerformed && (
        <section className="max-w-3xl mx-auto px-4 sm:px-6 pb-20 min-h-[300px]">
          <div className="flex items-center justify-between mb-4 px-1">
            <h2 className="text-sm font-semibold text-ink-600 uppercase tracking-wider">
              {isSearching ? (
                <span className="flex items-center gap-2 text-cobalt animate-pulse">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Checking availability…
                </span>
              ) : (
                <span>Results for "{activeSearchTerm}"</span>
              )}
            </h2>
          </div>

          {/* Loading Skeleton */}
          {isSearching && (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="bg-white/80 rounded-2xl p-5 border border-[#FFEED9] flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pulse"
                >
                  <div className="space-y-2">
                    <div className="h-6 bg-[#FFEED9] rounded w-48" />
                    <div className="h-4 bg-[#FFEED9]/60 rounded w-24" />
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="h-6 bg-[#FFEED9] rounded w-28" />
                    <div className="h-10 bg-[#FFEED9] rounded-xl w-28" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Results List */}
          {!isSearching && searchResults.length > 0 && (
            <div className="space-y-3">
              {searchResults.map((item) => {
                const isOwnedByCurrentUser = item.status === 'owned_by_you';
                const isPendingOrder = item.status === 'pending_order';
                const isAvailable = item.available && item.canCheckout;
                const isTaken = item.status === 'taken';
                const isPremium = item.isPremium || item.status === 'premium';
                const isUnavailable = item.status === 'supplier_unavailable';
                const isPaused = item.status === 'extension_paused';
                const isUnsupportedProvider = item.status === 'unsupported_provider' || item.isUnsupportedOnNamecheap;

                return (
                  <div
                    key={item.domain}
                    className={`bg-white rounded-2xl p-4 sm:p-5 border transition-all ${
                      isOwnedByCurrentUser
                        ? 'border-cobalt/60 bg-cobalt-50/20 shadow-sm'
                        : isAvailable
                        ? 'border-[#FFEED9] hover:border-cobalt/40 shadow-sm'
                        : isUnsupportedProvider
                        ? 'border-amber-200 bg-cream-50/30'
                        : 'border-[#FFEED9]/60 bg-white/70'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      {/* Left: Domain Name & Status Badge */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-lg sm:text-xl font-bold text-ink tracking-tight break-all">
                            {item.domain}
                          </span>

                          {/* Requirement 1: If account already holds confirmed domain */}
                          {isOwnedByCurrentUser && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-cobalt-50 text-cobalt border border-cobalt-200">
                              <Check className="w-3 h-3 stroke-[2.5]" />
                              You manage this domain
                            </span>
                          )}

                          {isPendingOrder && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              Order in Progress
                            </span>
                          )}

                          {isAvailable && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <Check className="w-3 h-3 stroke-[2.5]" />
                              Available
                            </span>
                          )}

                          {isUnsupportedProvider && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              Connect External Domain
                            </span>
                          )}

                          {isTaken && !isOwnedByCurrentUser && !isPendingOrder && !isUnsupportedProvider && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-ink-500 border border-gray-200">
                              <X className="w-3 h-3" />
                              Taken
                            </span>
                          )}

                          {isPremium && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-peach-50 text-peach-dark border border-peach/40">
                              <Sparkles className="w-3 h-3" />
                              Premium Name
                            </span>
                          )}

                          {isPaused && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                              Purchases Paused
                            </span>
                          )}

                          {isUnavailable && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-600 border border-red-200">
                              <AlertTriangle className="w-3 h-3" />
                              Check Failed
                            </span>
                          )}
                        </div>

                        <p className="text-xs sm:text-sm text-ink-500">
                          {isOwnedByCurrentUser
                            ? 'This domain is active in your Nile Space portfolio. Click Manage to edit DNS, renew or update nameservers.'
                            : isPendingOrder
                            ? item.message || 'Payment received. Registration confirmation in progress.'
                            : isUnsupportedProvider
                            ? 'Namecheap Domain API does not support direct registration of .com.ng/.ng. Connect your existing domain to Nile Basic Hosting or Business Email.'
                            : isUnavailable
                            ? "We couldn't check this name. Try again."
                            : (item.message || (isAvailable ? 'Ready for 1-year registration via Namecheap' : ''))}
                        </p>
                      </div>

                      {/* Right (Desktop & Mobile): Pricing & Register/Manage Button */}
                      <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#FFEED9]/50">
                        {isAvailable && (
                          <div className="text-left sm:text-right">
                            <div className="text-base sm:text-lg font-extrabold text-ink">
                              ₦{item.priceNGN?.toLocaleString()}
                              <span className="text-xs font-normal text-ink-500 ml-1">/1st yr</span>
                            </div>
                            <div className="text-xs text-ink-500">
                              renews at ₦{item.renewalPriceNGN?.toLocaleString()}/yr
                            </div>
                          </div>
                        )}

                        {/* Action Buttons */}
                        {isOwnedByCurrentUser ? (
                          <button
                            onClick={() => navigate(`/account/domains/${item.domainId || item.domain}`)}
                            className="px-5 py-2.5 sm:px-6 sm:py-3 bg-cobalt hover:bg-cobalt-hover text-white font-bold text-sm rounded-xl transition-all shadow-sm flex items-center gap-1.5 shrink-0"
                          >
                            <span>Manage</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        ) : isPendingOrder ? (
                          <button
                            onClick={() => navigate('/account/billing')}
                            className="px-4 py-2.5 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs rounded-xl"
                          >
                            Track Order
                          </button>
                        ) : isUnsupportedProvider ? (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => navigate(`/hosting?domain=${encodeURIComponent(item.domain)}`)}
                              className="px-3.5 py-2 bg-cobalt hover:bg-cobalt-hover text-white text-xs font-bold rounded-xl transition-colors shrink-0"
                            >
                              Add Hosting
                            </button>
                            <button
                              onClick={() => navigate(`/email?domain=${encodeURIComponent(item.domain)}`)}
                              className="px-3.5 py-2 bg-ink hover:bg-ink-900 text-white text-xs font-bold rounded-xl transition-colors shrink-0"
                            >
                              Add Email
                            </button>
                          </div>
                        ) : isAvailable ? (
                          <button
                            onClick={() => onSelectDomain(item)}
                            className="px-5 py-2.5 sm:px-6 sm:py-3 bg-cobalt hover:bg-cobalt-hover active:bg-cobalt-dark text-white font-semibold text-sm rounded-xl transition-all shadow-sm flex items-center gap-1.5 shrink-0"
                          >
                            <span>Register</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        ) : isUnavailable ? (
                          <button
                            onClick={() => handleSearch(activeSearchTerm)}
                            className="px-4 py-2 bg-white hover:bg-peach-50 text-ink border border-[#FFEED9] font-medium text-xs rounded-xl transition-colors flex items-center gap-1.5"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Try again</span>
                          </button>
                        ) : (
                          <button
                            disabled
                            className="px-4 py-2 bg-gray-100 text-ink-400 text-xs font-medium rounded-xl cursor-not-allowed"
                          >
                            Unavailable
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
