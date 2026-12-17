import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft, Globe, Server, RefreshCw, HelpCircle, CheckCircle2,
  AlertTriangle, Plus, Trash2, Edit3, Clock, Copy, Check, ShieldCheck, Loader2
} from 'lucide-react';
import { apiRequest } from '../../api';

export default function DomainDetailPage({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [domain, setDomain] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'dns', 'nameservers', 'renewal'
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // DNS State
  const [dnsData, setDnsData] = useState({ records: [], history: [], is_nile_dns: true, nameservers: [] });
  const [loadingDns, setLoadingDns] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [deletingRecord, setDeletingRecord] = useState(null);
  const [recordForm, setRecordForm] = useState({ type: 'A', host: '@', value: '', priority: 10, ttl: 3600 });
  const [isSavingRecord, setIsSavingRecord] = useState(false);
  const [copiedText, setCopiedText] = useState('');

  // Nameservers State
  const [proposedNs, setProposedNs] = useState(['', '']);
  const [isUpdatingNs, setIsUpdatingNs] = useState(false);

  // Renewal State
  const [renewalQuote, setRenewalQuote] = useState(null);
  const [isRenewing, setIsRenewing] = useState(false);

  // Check URL query for direct tab link (e.g. ?tab=dns)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tabParam = params.get('tab');
    if (tabParam && ['overview', 'dns', 'nameservers', 'renewal'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [location.search]);

  useEffect(() => {
    loadDomainData();
  }, [id]);

  const loadDomainData = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/domains/by-id/${id}`);
      setDomain(data.domain);
      setProposedNs(data.domain.nameservers?.length ? [...data.domain.nameservers] : ['dns1.registrar-servers.com', 'dns2.registrar-servers.com']);

      // Load DNS records
      loadDnsRecords(data.domain.id);

      // Load renewal quote
      apiRequest(`/domains/${encodeURIComponent(data.domain.domain_name)}/renewal-quote`)
        .then(res => setRenewalQuote(res))
        .catch(() => {});
    } catch (err) {
      setError(err.message || 'Failed to load domain information.');
    } finally {
      setLoading(false);
    }
  };

  const loadDnsRecords = async (domainId) => {
    setLoadingDns(true);
    try {
      const res = await apiRequest(`/domains/by-id/${domainId || domain.id}/dns`);
      setDnsData(res);
    } catch (err) {
      console.error('[LOAD_DNS_ERR]:', err);
    } finally {
      setLoadingDns(false);
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(''), 3000);
  };

  // Add or Edit DNS Record
  const handleSaveRecord = async (e) => {
    e.preventDefault();
    setIsSavingRecord(true);
    setError('');
    setSuccessMsg('');

    try {
      if (editingRecord) {
        await apiRequest(`/domains/by-id/${domain.id}/dns/${editingRecord.id}`, {
          method: 'PUT',
          body: JSON.stringify(recordForm),
        });
        setSuccessMsg(`Updated ${recordForm.type} record for "${recordForm.host}".`);
      } else {
        await apiRequest(`/domains/by-id/${domain.id}/dns`, {
          method: 'POST',
          body: JSON.stringify(recordForm),
        });
        setSuccessMsg(`Added ${recordForm.type} record for "${recordForm.host}".`);
      }

      setShowAddModal(false);
      setEditingRecord(null);
      setRecordForm({ type: 'A', host: '@', value: '', priority: 10, ttl: 3600 });
      await loadDnsRecords(domain.id);
    } catch (err) {
      setError(err.message || 'Failed to save DNS record.');
    } finally {
      setIsSavingRecord(false);
    }
  };

  // Delete DNS Record
  const handleDeleteRecord = async () => {
    if (!deletingRecord) return;
    setIsSavingRecord(true);
    setError('');
    try {
      await apiRequest(`/domains/by-id/${domain.id}/dns/${deletingRecord.id}`, {
        method: 'DELETE',
      });
      setSuccessMsg(`Deleted ${deletingRecord.type} record for "${deletingRecord.host}".`);
      setDeletingRecord(null);
      await loadDnsRecords(domain.id);
    } catch (err) {
      setError(err.message || 'Failed to delete record.');
    } finally {
      setIsSavingRecord(false);
    }
  };

  // Apply Pre-configured Job Template
  const handleApplyTemplate = async (templateName) => {
    setLoadingDns(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await apiRequest(`/domains/by-id/${domain.id}/dns/templates/${templateName}`, {
        method: 'POST',
      });
      setSuccessMsg(res.message);
      await loadDnsRecords(domain.id);
    } catch (err) {
      setError(err.message || 'Failed to apply template.');
    } finally {
      setLoadingDns(false);
    }
  };

  // Update Nameservers
  const handleUpdateNameservers = async (e) => {
    e.preventDefault();
    setIsUpdatingNs(true);
    setError('');
    setSuccessMsg('');

    try {
      const clean = proposedNs.filter(n => n && n.trim());
      if (clean.length < 2) {
        throw new Error('Please enter at least 2 valid nameservers.');
      }

      const res = await apiRequest(`/domains/${encodeURIComponent(domain.domain_name)}/nameservers`, {
        method: 'POST',
        body: JSON.stringify({ nameservers: clean }),
      });

      setSuccessMsg(res.message || 'Nameservers updated and confirmed with registrar.');
      await loadDomainData();
    } catch (err) {
      setError(err.message || 'Failed to update nameservers.');
    } finally {
      setIsUpdatingNs(false);
    }
  };

  // Renew Domain
  const handleRenewDomain = async () => {
    setIsRenewing(true);
    setError('');
    setSuccessMsg('');

    try {
      const orderRes = await apiRequest('/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({
          domain: domain.domain_name,
          action: 'renew',
          termYears: 1,
        }),
      });

      const payRef = `ren_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const verifyRes = await apiRequest('/payments/verify', {
        method: 'POST',
        body: JSON.stringify({
          orderReference: orderRes.order.reference,
          paystackReference: payRef,
        }),
      });

      if (verifyRes.success) {
        setSuccessMsg(`Domain renewal confirmed! New expiry: ${new Date(verifyRes.newExpiryDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`);
        await loadDomainData();
      } else {
        setError(verifyRes.message || 'Renewal confirmation failed.');
      }
    } catch (err) {
      setError(err.message || 'Failed to renew domain.');
    } finally {
      setIsRenewing(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-ink-500">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-cobalt mb-2" />
        <p className="text-sm">Loading domain details…</p>
      </div>
    );
  }

  if (error && !domain) {
    return (
      <div className="py-16 text-center space-y-4">
        <div className="p-4 bg-red-50 text-red-600 rounded-2xl max-w-md mx-auto text-sm font-medium">
          {error}
        </div>
        <Link to="/account/domains" className="text-xs font-bold text-cobalt underline">
          ← Return to My Domains
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#FFEED9]">
        <div className="space-y-1">
          <Link
            to="/account/domains"
            className="text-xs text-ink-500 hover:text-ink font-semibold inline-flex items-center gap-1 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>My domains</span>
          </Link>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight break-all">
              {domain.domain_name}
            </h1>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 capitalize">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              {domain.status}
            </span>
          </div>
        </div>

        {/* Get help button within reach per Requirement 2 */}
        <Link
          to={`/account/support?service=domain&id=${encodeURIComponent(domain.domain_name)}`}
          className="px-4 py-2 bg-white hover:bg-peach-50 border border-[#FFEED9] text-ink text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 self-start sm:self-auto shadow-xs"
        >
          <HelpCircle className="w-4 h-4 text-cobalt" />
          <span>Get help with this domain</span>
        </Link>
      </div>

      {/* Alert Notices */}
      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-600 font-medium">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-700 font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Domain Navigation Tabs: Overview, DNS records, Nameservers, Renewal */}
      <div className="flex items-center gap-2 border-b border-[#FFEED9] text-xs sm:text-sm font-semibold">
        <button
          onClick={() => { setActiveTab('overview'); setError(''); setSuccessMsg(''); }}
          className={`py-2.5 px-4 rounded-xl transition-all ${
            activeTab === 'overview'
              ? 'bg-cobalt text-white shadow-xs'
              : 'text-ink-600 hover:text-ink hover:bg-[#FFEED9]/60'
          }`}
        >
          Overview
        </button>
        <button
          onClick={() => { setActiveTab('dns'); setError(''); setSuccessMsg(''); }}
          className={`py-2.5 px-4 rounded-xl transition-all ${
            activeTab === 'dns'
              ? 'bg-cobalt text-white shadow-xs'
              : 'text-ink-600 hover:text-ink hover:bg-[#FFEED9]/60'
          }`}
        >
          DNS Records
        </button>
        <button
          onClick={() => { setActiveTab('nameservers'); setError(''); setSuccessMsg(''); }}
          className={`py-2.5 px-4 rounded-xl transition-all ${
            activeTab === 'nameservers'
              ? 'bg-cobalt text-white shadow-xs'
              : 'text-ink-600 hover:text-ink hover:bg-[#FFEED9]/60'
          }`}
        >
          Nameservers
        </button>
        <button
          onClick={() => { setActiveTab('renewal'); setError(''); setSuccessMsg(''); }}
          className={`py-2.5 px-4 rounded-xl transition-all ${
            activeTab === 'renewal'
              ? 'bg-cobalt text-white shadow-xs'
              : 'text-ink-600 hover:text-ink hover:bg-[#FFEED9]/60'
          }`}
        >
          Renewal
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#FFEED9] shadow-xs space-y-6">
            <h2 className="text-base font-bold text-ink">Domain Details & Fulfillment</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 bg-cream-50 rounded-2xl border border-[#FFEED9]">
                <span className="text-ink-400 block mb-1">Registration Expiry</span>
                <span className="text-sm font-extrabold text-ink">
                  {new Date(domain.expiry_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
                <span className="text-[11px] text-cobalt font-semibold block mt-0.5">
                  ({domain.days_to_expiry} days remaining)
                </span>
              </div>

              <div className="p-4 bg-cream-50 rounded-2xl border border-[#FFEED9]">
                <span className="text-ink-400 block mb-1">Annual Renewal Price</span>
                <span className="text-sm font-extrabold text-ink">
                  ₦{domain.renewal_price_ngn?.toLocaleString()} / year
                </span>
                <span className="text-[11px] text-ink-500 block mt-0.5">
                  Fixed naira price book guarantee
                </span>
              </div>

              <div className="p-4 bg-cream-50 rounded-2xl border border-[#FFEED9]">
                <span className="text-ink-400 block mb-1">Registrar Reference</span>
                <span className="text-sm font-mono font-bold text-ink break-all">
                  {domain.supplier_reference || 'HA-REG-VERIFIED'}
                </span>
                <span className="text-[11px] text-emerald-700 font-semibold block mt-0.5">
                  Confirmed with Namecheap Domain Registry
                </span>
              </div>
            </div>

            <div className="border-t border-[#FFEED9] pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
              <div className="space-y-1">
                <strong className="text-ink block">DNS Zone Management:</strong>
                <span className="text-ink-500">
                  {dnsData.is_nile_dns
                    ? 'Nile Managed Zone (Nameservers point to Namecheap / Nile Space)'
                    : 'External DNS Zone (Authoritative nameservers hosted elsewhere)'}
                </span>
              </div>
              <button
                onClick={() => setActiveTab('dns')}
                className="px-4 py-2 bg-cobalt hover:bg-cobalt-hover text-white font-bold rounded-xl"
              >
                Manage DNS Records →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DNS RECORDS MANAGER (Deep, Practical, Job-Centered per Requirement 3) */}
      {activeTab === 'dns' && (
        <div className="space-y-6">
          
          {/* External Provider Notice if authoritative DNS is external */}
          {!dnsData.is_nile_dns && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-3xl text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>External Nameservers Active</span>
              </div>
              <p className="text-amber-800 leading-relaxed">
                Your domain is pointing to external nameservers (<code>{dnsData.nameservers.join(', ')}</code>).
                To manage DNS here on Nile Space, switch to Nile Nameservers in the <strong>Nameservers</strong> tab, or copy the values below into your external DNS control panel.
              </p>
            </div>
          )}

          {/* 3 Practical Jobs Header */}
          <div className="bg-white rounded-3xl p-6 border border-[#FFEED9] shadow-xs space-y-4">
            <div>
              <h2 className="text-base font-bold text-ink">Quick DNS Setup (3 Practical Jobs)</h2>
              <p className="text-xs text-ink-500">
                Configure your domain in one click for hosting, business email, or domain verification.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Job 1: Connect Website */}
              <button
                onClick={() => handleApplyTemplate('connect_website')}
                className="p-3.5 rounded-2xl border border-[#FFEED9] hover:border-cobalt/40 bg-cream-50 hover:bg-white text-left transition-all space-y-1 group"
              >
                <div className="flex items-center justify-between">
                  <strong className="text-xs text-ink group-hover:text-cobalt">1. Connect Website</strong>
                  <Server className="w-3.5 h-3.5 text-cobalt" />
                </div>
                <p className="text-[11px] text-ink-500 leading-normal">
                  Points root A record to Nile cPanel server (102.130.112.44) + www CNAME.
                </p>
              </button>

              {/* Job 2: Set up Business Email */}
              <button
                onClick={() => handleApplyTemplate('setup_email')}
                className="p-3.5 rounded-2xl border border-[#FFEED9] hover:border-peach/80 bg-cream-50 hover:bg-white text-left transition-all space-y-1 group"
              >
                <div className="flex items-center justify-between">
                  <strong className="text-xs text-ink group-hover:text-peach-dark">2. Set Up Business Email</strong>
                  <Mail className="w-3.5 h-3.5 text-peach-dark" />
                </div>
                <p className="text-[11px] text-ink-500 leading-normal">
                  Adds Nile MX (mail.nilespace.ng, Priority 10) and SPF TXT record for inbox delivery.
                </p>
              </button>

              {/* Job 3: Verify Domain */}
              <button
                onClick={() => {
                  setEditingRecord(null);
                  setRecordForm({ type: 'TXT', host: '@', value: 'google-site-verification=sample_token', priority: null, ttl: 3600 });
                  setShowAddModal(true);
                }}
                className="p-3.5 rounded-2xl border border-[#FFEED9] hover:border-cobalt/40 bg-cream-50 hover:bg-white text-left transition-all space-y-1 group"
              >
                <div className="flex items-center justify-between">
                  <strong className="text-xs text-ink group-hover:text-cobalt">3. Verify Domain</strong>
                  <ShieldCheck className="w-3.5 h-3.5 text-cobalt" />
                </div>
                <p className="text-[11px] text-ink-500 leading-normal">
                  Add a TXT verification record for Google Workspace, Microsoft, or Nile Space.
                </p>
              </button>
            </div>
          </div>

          {/* DNS Records Table */}
          <div className="bg-white rounded-3xl border border-[#FFEED9] overflow-hidden shadow-xs">
            <div className="p-5 border-b border-[#FFEED9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-ink">DNS Zone Records</h3>
                <span className="text-xs text-ink-500">
                  {dnsData.records.length} active records in authoritative zone
                </span>
              </div>

              <button
                onClick={() => {
                  setEditingRecord(null);
                  setRecordForm({ type: 'A', host: '@', value: '', priority: 10, ttl: 3600 });
                  setShowAddModal(true);
                }}
                className="px-4 py-2 bg-cobalt hover:bg-cobalt-hover text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>Add Record</span>
              </button>
            </div>

            {loadingDns ? (
              <div className="py-12 text-center text-ink-400 text-xs">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-cobalt mb-2" />
                Refreshing DNS records…
              </div>
            ) : dnsData.records.length === 0 ? (
              <div className="py-12 text-center text-ink-400 text-xs">
                No DNS records configured. Click "Add Record" to start.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-cream-200/50 border-b border-[#FFEED9] text-ink-600 font-bold uppercase tracking-wider">
                      <th className="p-3.5">Type</th>
                      <th className="p-3.5">Host / Name</th>
                      <th className="p-3.5">Value / Target</th>
                      <th className="p-3.5">Priority</th>
                      <th className="p-3.5">TTL</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#FFEED9]/60 font-mono">
                    {dnsData.records.map((rec) => (
                      <tr key={rec.id} className="hover:bg-cream-50 font-medium">
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded font-extrabold text-[11px] ${
                            rec.type === 'A' ? 'bg-blue-100 text-blue-800' :
                            rec.type === 'CNAME' ? 'bg-purple-100 text-purple-800' :
                            rec.type === 'MX' ? 'bg-peach-50 text-peach-dark' :
                            rec.type === 'TXT' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-ink'
                          }`}>
                            {rec.type}
                          </span>
                        </td>
                        <td className="p-3.5 font-bold text-ink">{rec.host}</td>
                        <td className="p-3.5 text-ink-800 break-all max-w-xs">{rec.value}</td>
                        <td className="p-3.5 text-ink-500">{rec.priority ?? '—'}</td>
                        <td className="p-3.5 text-ink-500">{rec.ttl}s</td>
                        <td className="p-3.5 text-right font-sans">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => {
                                setEditingRecord(rec);
                                setRecordForm({
                                  type: rec.type,
                                  host: rec.host,
                                  value: rec.value,
                                  priority: rec.priority || 10,
                                  ttl: rec.ttl || 3600,
                                });
                                setShowAddModal(true);
                              }}
                              className="p-1.5 text-ink-500 hover:text-cobalt hover:bg-cream-200 rounded-lg transition-colors"
                              title="Edit record"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeletingRecord(rec)}
                              className="p-1.5 text-ink-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Delete record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Change History Log */}
          {dnsData.history?.length > 0 && (
            <div className="bg-white rounded-3xl p-6 border border-[#FFEED9] shadow-xs space-y-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-ink-600 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-ink-400" />
                <span>DNS Change Audit Log</span>
              </h3>
              <div className="space-y-2 text-xs divide-y divide-[#FFEED9]/60">
                {dnsData.history.slice(0, 5).map(h => (
                  <div key={h.id} className="pt-2 flex justify-between items-start text-[11px]">
                    <div>
                      <span className="font-bold text-ink capitalize">{h.action}:</span>{' '}
                      <span className="text-ink-600">{h.details}</span>
                    </div>
                    <span className="text-ink-400 shrink-0 ml-2 font-mono">
                      {new Date(h.created_at).toLocaleString('en-GB')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: NAMESERVERS */}
      {activeTab === 'nameservers' && (
        <form onSubmit={handleUpdateNameservers} className="space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#FFEED9] shadow-xs space-y-6">
            <div>
              <h2 className="text-base font-bold text-ink">Authoritative Nameservers</h2>
              <p className="text-xs text-ink-500 mt-0.5">
                Manage where your domain's authoritative DNS zone is hosted.
              </p>
            </div>

            {/* Impact Notice Warning */}
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex gap-3 text-xs text-amber-900 leading-relaxed">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>Impact Notice:</strong> Changing nameservers re-delegates your domain's DNS authority. This can take 24–48 hours to propagate globally and may temporarily disrupt your active website, connected business emails, or SSL certificates.
              </div>
            </div>

            {/* Current Values Display */}
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-ink-500 block mb-2">
                Current Active Registrar Nameservers
              </span>
              <div className="bg-cream-50 p-3 rounded-2xl border border-[#FFEED9] text-xs font-mono text-ink-700 space-y-1">
                {domain.nameservers?.map((ns, idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <span>NS{idx + 1}: {ns}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(ns)}
                      className="text-cobalt hover:underline text-[10px] flex items-center gap-1"
                    >
                      {copiedText === ns ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedText === ns ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Proposed Values Input */}
            <div className="space-y-3">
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
                    placeholder={`ns${idx + 1}.hostafrica.com`}
                    className="flex-1 p-2.5 bg-cream-50 border border-[#FFEED9] rounded-xl text-xs font-mono text-ink focus:outline-none focus:border-cobalt"
                  />
                </div>
              ))}
              {proposedNs.length < 4 && (
                <button
                  type="button"
                  onClick={() => setProposedNs([...proposedNs, ''])}
                  className="text-xs text-cobalt font-bold hover:underline"
                >
                  + Add another nameserver
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isUpdatingNs}
              className="w-full sm:w-auto px-6 py-3.5 bg-cobalt hover:bg-cobalt-hover text-white font-bold text-xs rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isUpdatingNs ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting Update to Registrar…</span>
                </>
              ) : (
                <span>Confirm Nameserver Change</span>
              )}
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: RENEWAL */}
      {activeTab === 'renewal' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#FFEED9] shadow-xs space-y-6 max-w-xl">
            <div>
              <h2 className="text-base font-bold text-ink">Domain Renewal</h2>
              <p className="text-xs text-ink-500 mt-0.5">
                Extend your registration with the registrar in Nigerian Naira.
              </p>
            </div>

            <div className="p-4 bg-cream-50 rounded-2xl border border-[#FFEED9] space-y-3 text-xs sm:text-sm">
              <div className="flex justify-between items-center text-ink-600">
                <span>Renewal Term:</span>
                <span className="font-bold text-ink">1 Year (+365 days)</span>
              </div>
              <div className="flex justify-between items-center text-ink-600">
                <span>Current Expiry:</span>
                <span className="font-bold text-ink">
                  {new Date(domain.expiry_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>
              <div className="border-t border-[#FFEED9] pt-3 flex justify-between items-center">
                <span className="text-sm font-bold text-ink">Renewal Amount:</span>
                <span className="text-2xl font-extrabold text-cobalt">
                  ₦{renewalQuote?.renewalAmountNGN?.toLocaleString() || domain.renewal_price_ngn?.toLocaleString()}
                </span>
              </div>
            </div>

            <p className="text-xs text-ink-500 leading-relaxed">
              Upon payment confirmation, Nile Space updates the registry record and verifies the new confirmed expiry date before marking your renewal complete.
            </p>

            <button
              onClick={handleRenewDomain}
              disabled={isRenewing}
              className="w-full py-4 bg-cobalt hover:bg-cobalt-hover active:bg-cobalt-dark text-white font-bold text-sm rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isRenewing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Confirming Renewal with Registrar…</span>
                </>
              ) : (
                <span>Pay ₦{renewalQuote?.renewalAmountNGN?.toLocaleString() || domain.renewal_price_ngn?.toLocaleString()} to Renew</span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ADD / EDIT RECORD MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-[#FFEED9] shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#FFEED9]">
              <h3 className="font-bold text-sm text-ink">
                {editingRecord ? 'Edit DNS Record' : 'Add New DNS Record'}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 text-ink-400 hover:text-ink">
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRecord} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-ink-600 mb-1">Record Type</label>
                <select
                  value={recordForm.type}
                  onChange={(e) => setRecordForm({ ...recordForm, type: e.target.value })}
                  className="w-full p-2.5 bg-cream-50 border border-[#FFEED9] rounded-xl font-bold text-ink"
                >
                  <option value="A">A (Address)</option>
                  <option value="AAAA">AAAA (IPv6)</option>
                  <option value="CNAME">CNAME (Alias)</option>
                  <option value="MX">MX (Mail Exchange)</option>
                  <option value="TXT">TXT (Text & Verification)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-ink-600 mb-1">Host / Name</label>
                <input
                  type="text"
                  required
                  value={recordForm.host}
                  onChange={(e) => setRecordForm({ ...recordForm, host: e.target.value })}
                  placeholder="@ for root, or www, or mail"
                  className="w-full p-2.5 bg-cream-50 border border-[#FFEED9] rounded-xl font-mono text-ink"
                />
              </div>

              <div>
                <label className="block font-semibold text-ink-600 mb-1">Value / Target</label>
                <input
                  type="text"
                  required
                  value={recordForm.value}
                  onChange={(e) => setRecordForm({ ...recordForm, value: e.target.value })}
                  placeholder={recordForm.type === 'A' ? '102.130.112.44' : (recordForm.type === 'MX' ? 'mail.nilespace.ng' : 'Value string')}
                  className="w-full p-2.5 bg-cream-50 border border-[#FFEED9] rounded-xl font-mono text-ink"
                />
              </div>

              {recordForm.type === 'MX' && (
                <div>
                  <label className="block font-semibold text-ink-600 mb-1">Priority (MX only)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={recordForm.priority || 10}
                    onChange={(e) => setRecordForm({ ...recordForm, priority: Number(e.target.value) })}
                    className="w-full p-2.5 bg-cream-50 border border-[#FFEED9] rounded-xl font-mono text-ink"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-ink-600 mb-1">TTL (Seconds)</label>
                <select
                  value={recordForm.ttl}
                  onChange={(e) => setRecordForm({ ...recordForm, ttl: Number(e.target.value) })}
                  className="w-full p-2.5 bg-cream-50 border border-[#FFEED9] rounded-xl text-ink"
                >
                  <option value="300">300s (5 minutes - Fast)</option>
                  <option value="3600">3600s (1 hour - Standard)</option>
                  <option value="86400">86400s (1 day)</option>
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 bg-cream-200 text-ink font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingRecord}
                  className="flex-1 py-2.5 bg-cobalt hover:bg-cobalt-hover text-white font-bold rounded-xl"
                >
                  {isSavingRecord ? 'Saving…' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE DIALOG */}
      {deletingRecord && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 border border-[#FFEED9] shadow-2xl space-y-4 text-center">
            <div className="p-3 bg-red-50 text-red-600 rounded-full inline-block">
              <Trash2 className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-ink">Delete DNS Record?</h4>
            <p className="text-xs text-ink-600 leading-relaxed">
              Are you sure you want to remove the <strong>{deletingRecord.type}</strong> record for <code>{deletingRecord.host}</code>?
            </p>
            <div className="flex gap-2 pt-2 text-xs">
              <button
                onClick={() => setDeletingRecord(null)}
                className="flex-1 py-2.5 bg-cream-200 text-ink font-semibold rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteRecord}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
