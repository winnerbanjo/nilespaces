import React from 'react';
import { Check, X, AlertTriangle, RefreshCw, Sparkles, ArrowRight } from 'lucide-react';

export default function SearchResults({
  searchPerformed,
  isSearching,
  results,
  searchTerm,
  onSelectDomain,
  onRetrySearch,
}) {
  // If search hasn't been performed yet, reserve a clean steady area
  if (!searchPerformed && !isSearching) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 min-h-[140px] flex items-center justify-center">
        {/* Intentionally clean initial view per requirement 2 */}
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pb-20 min-h-[300px] transition-all">
      {/* Search status header */}
      <div className="flex items-center justify-between mb-4 px-1">
        <h2 className="text-sm font-semibold text-ink-600 uppercase tracking-wider">
          {isSearching ? (
            <span className="flex items-center gap-2 text-cobalt animate-pulse">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              Checking availability…
            </span>
          ) : (
            <span>Results for "{searchTerm}"</span>
          )}
        </h2>
        {results.length > 0 && !isSearching && (
          <span className="text-xs text-ink-500 font-medium">
            {results.filter(r => r.available).length} available
          </span>
        )}
      </div>

      {/* Loading Skeleton state to keep space steady */}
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
      {!isSearching && results.length > 0 && (
        <div className="space-y-3">
          {results.map((item) => {
            const isAvailable = item.available && item.canCheckout;
            const isTaken = item.status === 'taken';
            const isPremium = item.isPremium || item.status === 'premium';
            const isUnavailable = item.status === 'supplier_unavailable';
            const isPaused = item.status === 'extension_paused';

            return (
              <div
                key={item.domain}
                className={`bg-white rounded-2xl p-4 sm:p-5 border transition-all ${
                  isAvailable
                    ? 'border-[#FFEED9] hover:border-cobalt/40 shadow-sm hover:shadow-md'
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

                      {/* Status Badges */}
                      {isAvailable && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Check className="w-3 h-3 stroke-[2.5]" />
                          Available
                        </span>
                      )}

                      {isTaken && (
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

                    {/* Explanatory Message */}
                    <p className="text-xs sm:text-sm text-ink-500">
                      {isUnavailable
                        ? "We couldn't check this name. Try again."
                        : (item.message || (isAvailable ? 'Ready for 1-year registration' : ''))}
                    </p>
                  </div>

                  {/* Right (Desktop & Mobile): Pricing & Register Button Kept Together */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#FFEED9]/50">
                    {/* Price Block */}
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
                    {isAvailable ? (
                      <button
                        onClick={() => onSelectDomain(item)}
                        className="px-5 py-2.5 sm:px-6 sm:py-3 bg-cobalt hover:bg-cobalt-hover active:bg-cobalt-dark text-white font-semibold text-sm rounded-xl transition-all shadow-sm flex items-center gap-1.5 shrink-0"
                      >
                        <span>Register</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    ) : isUnavailable ? (
                      <button
                        onClick={onRetrySearch}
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
    </div>
  );
}
