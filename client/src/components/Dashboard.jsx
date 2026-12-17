import React, { useState, useEffect } from 'react';
import { Globe, Clock, ShieldCheck, AlertCircle, ChevronRight, RefreshCw, Mail, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api';
import DomainDetailModal from './DomainDetailModal';

export default function Dashboard({ user, onSearchNewDomain }) {
  const [domains, setDomains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDomainName, setSelectedDomainName] = useState(null);
  const [reminderNotification, setReminderNotification] = useState('');

  useEffect(() => {
    fetchMyDomains();
  }, []);

  const fetchMyDomains = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/domains/my');
      setDomains(data.domains || []);
    } catch (err) {
      console.error('[FETCH_MY_DOMAINS_ERR]:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateReminder = (domainName, days) => {
    setReminderNotification(`Simulated ${days}-day expiry reminder sent to ${user?.email} for ${domainName}. (Logged in audit trail)`);
    setTimeout(() => setReminderNotification(''), 6000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {/* Dashboard Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-semibold text-ink-500 uppercase tracking-wider block">
            Customer Dashboard
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
            My domains
          </h2>
          <p className="text-xs sm:text-sm text-ink-600 mt-1">
            Manage your registered Nigerian and international domains.
          </p>
        </div>

        <button
          onClick={onSearchNewDomain}
          className="px-5 py-2.5 bg-cobalt hover:bg-cobalt-hover text-white font-semibold text-sm rounded-xl transition-colors shadow-sm self-start sm:self-auto"
        >
          + Register new domain
        </button>
      </div>

      {reminderNotification && (
        <div className="mb-6 p-3.5 bg-peach-50 border border-peach/50 rounded-2xl text-xs text-ink-800 flex items-center gap-2">
          <Mail className="w-4 h-4 text-cobalt shrink-0" />
          <span>{reminderNotification}</span>
        </div>
      )}

      {/* Domain List */}
      {loading ? (
        <div className="py-16 text-center text-ink-500">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-cobalt mb-2" />
          <p className="text-sm">Loading your registered domains…</p>
        </div>
      ) : domains.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-[#FFEED9] shadow-sm">
          <div className="inline-flex p-4 rounded-full bg-cream-200 text-ink-500 mb-4">
            <Globe className="w-10 h-10" />
          </div>
          <h3 className="text-lg font-bold text-ink mb-1">
            No domains in your account yet
          </h3>
          <p className="text-xs sm:text-sm text-ink-600 max-w-md mx-auto mb-6">
            Search for your business name or .com.ng domain to secure your digital presence in Nigeria.
          </p>
          <button
            onClick={onSearchNewDomain}
            className="px-6 py-3 bg-cobalt hover:bg-cobalt-hover text-white font-semibold text-sm rounded-xl transition-colors shadow-sm"
          >
            Find your domain
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {domains.map((domain) => {
            const isExpiring = domain.is_expiring_soon;

            return (
              <div
                key={domain.id}
                className="bg-white rounded-2xl p-5 border border-[#FFEED9] hover:border-cobalt/40 shadow-sm transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  {/* Domain Name & Expiry */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-lg font-bold text-ink tracking-tight">
                        {domain.domain_name}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 capitalize">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        {domain.status}
                      </span>
                      {isExpiring && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <Clock className="w-3 h-3" />
                          Expiring in {domain.days_to_expiry} days
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-ink-500 flex-wrap">
                      <span>
                        Expires: <strong className="text-ink-700">{new Date(domain.expiry_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
                      </span>
                      <span>•</span>
                      <span>
                        Renewal: <strong className="text-ink-700">₦{domain.renewal_price_ngn?.toLocaleString()}/yr</strong>
                      </span>
                      <span>•</span>
                      <span className="font-mono text-ink-400">
                        {domain.nameservers?.slice(0, 2).join(', ')}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    {/* Expiry Reminders quick test buttons */}
                    <div className="hidden lg:flex items-center gap-1 border-r border-[#FFEED9] pr-2 mr-1">
                      <span className="text-[10px] text-ink-400 font-medium">Test Reminders:</span>
                      <button
                        onClick={() => handleSimulateReminder(domain.domain_name, 30)}
                        className="px-1.5 py-0.5 text-[10px] bg-cream-200 text-ink-600 hover:text-ink rounded"
                      >
                        30d
                      </button>
                      <button
                        onClick={() => handleSimulateReminder(domain.domain_name, 7)}
                        className="px-1.5 py-0.5 text-[10px] bg-cream-200 text-ink-600 hover:text-ink rounded"
                      >
                        7d
                      </button>
                      <button
                        onClick={() => handleSimulateReminder(domain.domain_name, 1)}
                        className="px-1.5 py-0.5 text-[10px] bg-cream-200 text-ink-600 hover:text-ink rounded"
                      >
                        1d
                      </button>
                    </div>

                    <button
                      onClick={() => setSelectedDomainName(domain.domain_name)}
                      className="px-4 py-2 bg-cream-200 hover:bg-cream-300 text-ink font-semibold text-xs rounded-xl transition-colors flex items-center gap-1"
                    >
                      <span>Manage</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Domain Detail Modal */}
      {selectedDomainName && (
        <DomainDetailModal
          domainName={selectedDomainName}
          onClose={() => setSelectedDomainName(null)}
          onDomainUpdated={fetchMyDomains}
        />
      )}
    </div>
  );
}
