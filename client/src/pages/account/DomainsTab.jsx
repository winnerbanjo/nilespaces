import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Globe, Search, ArrowRight, CheckCircle2, Clock, Plus, Loader2 } from 'lucide-react';
import { apiRequest } from '../../api';

export default function DomainsTab() {
  const [domains, setDomains] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/domains/my')
      .then(res => setDomains(res.domains || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = domains.filter(d =>
    d.domain_name.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top action row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search owned domains..."
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-[#FFEED9] rounded-xl text-xs sm:text-sm text-ink focus:outline-none focus:border-cobalt"
          />
        </div>

        <Link
          to="/"
          className="px-4 py-2.5 bg-cobalt hover:bg-cobalt-hover text-white text-xs font-bold rounded-xl transition-colors shadow-xs flex items-center justify-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Register New Domain</span>
        </Link>
      </div>

      {loading ? (
        <div className="py-20 text-center text-ink-500">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-cobalt mb-2" />
          <p className="text-sm">Loading domains…</p>
        </div>
      ) : domains.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-[#FFEED9] shadow-xs space-y-4">
          <div className="p-4 rounded-full bg-cream-200 inline-block text-ink-500">
            <Globe className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-ink">No domains registered yet</h3>
          <p className="text-xs text-ink-500 max-w-sm mx-auto">
            Find your unique Nigerian business domain name in naira with instant registrar activation.
          </p>
          <Link
            to="/"
            className="inline-block px-5 py-2.5 bg-cobalt hover:bg-cobalt-hover text-white font-bold text-xs rounded-xl"
          >
            Search domain
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-[#FFEED9] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-cream-200/50 border-b border-[#FFEED9] text-ink-600 font-bold uppercase tracking-wider">
                  <th className="p-4">Domain Name</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Registration Expiry</th>
                  <th className="p-4 text-right">Annual Renewal</th>
                  <th className="p-4">Nameservers</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FFEED9]/60">
                {filtered.map(d => (
                  <tr key={d.id} className="hover:bg-cream-50 transition-colors">
                    <td className="p-4 font-bold text-ink text-sm">
                      <Link to={`/account/domains/${d.id}`} className="hover:text-cobalt">
                        {d.domain_name}
                      </Link>
                    </td>
                    <td className="p-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 capitalize text-[11px]">
                        <CheckCircle2 className="w-3 h-3" />
                        {d.status}
                      </span>
                    </td>
                    <td className="p-4 text-ink-700">
                      <div className="font-semibold">
                        {new Date(d.expiry_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </div>
                      <div className="text-[11px] text-ink-400">
                        {d.days_to_expiry} days remaining
                      </div>
                    </td>
                    <td className="p-4 text-right font-bold text-ink tabular-nums">
                      ₦{d.renewal_price_ngn?.toLocaleString()}/yr
                    </td>
                    <td className="p-4 font-mono text-[11px] text-ink-500">
                      {d.nameservers?.slice(0, 2).join(', ')}
                    </td>
                    <td className="p-4 text-right">
                      <Link
                        to={`/account/domains/${d.id}`}
                        className="px-4 py-2 bg-cream-200 hover:bg-cream-300 text-ink font-semibold rounded-xl transition-colors inline-flex items-center gap-1"
                      >
                        <span>Manage</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
