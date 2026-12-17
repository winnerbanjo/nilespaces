import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Server, ExternalLink, ShieldCheck, CheckCircle2, Clock, Plus, Loader2, HardDrive, Key } from 'lucide-react';
import { apiRequest } from '../../api';

export default function HostingTab() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requestingSetupId, setRequestingSetupId] = useState(null);
  const [actionMsg, setActionMsg] = useState('');

  useEffect(() => {
    loadHosting();
  }, []);

  const loadHosting = async () => {
    try {
      const data = await apiRequest('/hosting/my');
      setSubscriptions(data.subscriptions || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAssistedSetup = async (subId) => {
    setRequestingSetupId(subId);
    try {
      const res = await apiRequest(`/hosting/${subId}/request-setup`, {
        method: 'POST',
        body: JSON.stringify({ notes: 'Requesting engineer assisted setup and cPanel configuration.' }),
      });
      setActionMsg(res.message);
      setTimeout(() => setActionMsg(''), 6000);
    } catch (err) {
      setActionMsg(`Error: ${err.message}`);
    } finally {
      setRequestingSetupId(null);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-ink-500">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-cobalt mb-2" />
        <p className="text-sm">Loading hosting subscriptions…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-ink">Web Hosting Subscriptions</h2>
          <p className="text-xs text-ink-500">Manage cPanel access, server IPs, and website storage.</p>
        </div>

        <Link
          to="/hosting"
          className="px-4 py-2.5 bg-cobalt hover:bg-cobalt-hover text-white text-xs font-bold rounded-xl transition-colors shadow-xs flex items-center justify-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Hosting Plan</span>
        </Link>
      </div>

      {actionMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 font-medium">
          {actionMsg}
        </div>
      )}

      {subscriptions.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-[#FFEED9] shadow-xs space-y-4">
          <div className="p-4 rounded-full bg-cream-200 inline-block text-ink-500">
            <Server className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-ink">No active hosting plans</h3>
          <p className="text-xs text-ink-500 max-w-sm mx-auto">
            Host your business website with cPanel, 10 GB NVMe SSD storage, and daily backups for ₦25,000/year.
          </p>
          <Link
            to="/hosting"
            className="inline-block px-5 py-2.5 bg-cobalt hover:bg-cobalt-hover text-white font-bold text-xs rounded-xl"
          >
            View Basic Hosting
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {subscriptions.map((sub) => (
            <div
              key={sub.id}
              className="bg-white rounded-3xl p-6 border border-[#FFEED9] shadow-xs space-y-4 hover:border-cobalt/40 transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#FFEED9]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-base text-ink">{sub.domain_name}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                      {sub.status}
                    </span>
                    {sub.is_external_domain === 1 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-cream-200 text-ink-600">
                        External Domain
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-ink-500 block">
                    Plan: <strong className="text-ink-700">{sub.plan_name}</strong> · Annual Renewal: ₦{sub.annual_cost_ngn?.toLocaleString()}
                  </span>
                </div>

                {/* Primary cPanel Action Button */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleRequestAssistedSetup(sub.id)}
                    disabled={requestingSetupId === sub.id}
                    className="px-3.5 py-2 bg-white hover:bg-cream-100 border border-[#FFEED9] text-ink text-xs font-semibold rounded-xl transition-colors"
                  >
                    {requestingSetupId === sub.id ? 'Logging…' : 'Request Setup'}
                  </button>

                  <a
                    href={sub.cpanel_url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 bg-cobalt hover:bg-cobalt-hover text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 shadow-xs"
                  >
                    <span>Open cPanel</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* cPanel Connection Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-cream-50 p-4 rounded-2xl border border-[#FFEED9]">
                <div>
                  <span className="text-ink-400 block mb-0.5 font-medium">Server IP Address</span>
                  <span className="font-mono font-bold text-ink">{sub.server_ip}</span>
                </div>
                <div>
                  <span className="text-ink-400 block mb-0.5 font-medium">cPanel Username</span>
                  <span className="font-mono font-bold text-ink">{sub.cpanel_username}</span>
                </div>
                <div>
                  <span className="text-ink-400 block mb-0.5 font-medium">Subscription Expiry</span>
                  <span className="font-semibold text-ink">
                    {new Date(sub.expiry_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
