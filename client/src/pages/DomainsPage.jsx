import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, Check, ArrowRight, ShieldCheck, Sparkles, RefreshCw } from 'lucide-react';
import { apiRequest } from '../api';

export default function DomainsPage({ onSelectDomain }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const navigate = useNavigate();

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    try {
      const data = await apiRequest(`/domains/search?q=${encodeURIComponent(query.trim())}`);
      setResults(data.results || []);
    } catch (err) {
      console.error(err);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-16">
      
      {/* Banner */}
      <div className="text-center max-w-2xl mx-auto space-y-4">
        <span className="px-3 py-1 bg-cobalt-50 text-cobalt rounded-full text-xs font-bold uppercase tracking-wider">
          Accredited Nigerian Registrar
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
          Nigeria's Home for .com.ng & .ng Domains
        </h1>
        <p className="text-sm sm:text-base text-ink-600 leading-relaxed">
          Instantly search, register, and point your business domain in seconds with transparent naira pricing.
        </p>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex gap-2 max-w-lg mx-auto pt-4">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search domain e.g. lagosbakery.com.ng"
            className="flex-1 p-3.5 bg-white border border-[#FFEED9] rounded-xl text-ink font-medium focus:outline-none focus:border-cobalt text-sm"
          />
          <button
            type="submit"
            disabled={searching}
            className="px-6 py-3.5 bg-cobalt hover:bg-cobalt-hover text-white font-bold rounded-xl text-sm transition-colors"
          >
            {searching ? 'Checking…' : 'Check'}
          </button>
        </form>
      </div>

      {/* Results if any */}
      {results.length > 0 && (
        <div className="bg-white rounded-3xl p-6 border border-[#FFEED9] space-y-3 max-w-2xl mx-auto">
          {results.map((r) => (
            <div key={r.domain} className="flex items-center justify-between p-3.5 rounded-xl border border-[#FFEED9] bg-cream-50/50">
              <div>
                <span className="font-bold text-ink text-base">{r.domain}</span>
                <span className="text-xs text-ink-500 block">
                  {r.available ? `₦${r.priceNGN?.toLocaleString()}/1st yr • renews at ₦${r.renewalPriceNGN?.toLocaleString()}/yr` : r.message}
                </span>
              </div>
              {r.available && (
                <button
                  onClick={() => onSelectDomain(r)}
                  className="px-4 py-2 bg-cobalt text-white font-bold text-xs rounded-xl hover:bg-cobalt-hover"
                >
                  Register
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Price Book Transparency Table */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#FFEED9] shadow-sm space-y-6">
        <div>
          <h2 className="text-xl font-bold text-ink">Nile Space Extension Price Book</h2>
          <p className="text-xs text-ink-500 mt-1">Verified registry costs and renewal pricing in Nigerian Naira (NGN).</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-cream-200/50 border-b border-[#FFEED9] text-ink-600 font-bold uppercase tracking-wider">
                <th className="p-3">Extension</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Registration (1 Year)</th>
                <th className="p-3 text-right">Renewal (1 Year)</th>
                <th className="p-3">Registry Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FFEED9]/60">
              <tr className="hover:bg-cream-50">
                <td className="p-3.5 font-extrabold text-cobalt text-base">.com.ng</td>
                <td className="p-3.5"><span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700">Active</span></td>
                <td className="p-3.5 text-right font-bold text-ink tabular-nums">₦8,500</td>
                <td className="p-3.5 text-right font-bold text-ink tabular-nums">₦8,500</td>
                <td className="p-3.5 text-ink-500">Nigeria Commercial. Direct NiRA registry fulfillment.</td>
              </tr>
              <tr className="hover:bg-cream-50 text-ink-500">
                <td className="p-3.5 font-bold text-ink">.ng</td>
                <td className="p-3.5"><span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700">Paused</span></td>
                <td className="p-3.5 text-right font-medium text-ink-700 tabular-nums">₦18,500</td>
                <td className="p-3.5 text-right font-medium text-ink-700 tabular-nums">₦18,500</td>
                <td className="p-3.5">Premium Country TLD. Paused pending supplier agreement.</td>
              </tr>
              <tr className="hover:bg-cream-50 text-ink-500">
                <td className="p-3.5 font-bold text-ink">.com</td>
                <td className="p-3.5"><span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700">Paused</span></td>
                <td className="p-3.5 text-right font-medium text-ink-700 tabular-nums">₦24,500</td>
                <td className="p-3.5 text-right font-medium text-ink-700 tabular-nums">₦24,500</td>
                <td className="p-3.5">Global Generic TLD. Paused pending multi-currency settlement.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
