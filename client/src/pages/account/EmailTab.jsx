import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Send, CheckCircle2, AlertTriangle, ExternalLink, RefreshCw, Plus, Loader2, Inbox, ArrowRight, ShieldCheck, X } from 'lucide-react';
import { apiRequest } from '../../api';

export default function EmailTab({ user }) {
  const [mailboxes, setMailboxes] = useState([]);
  const [totalSlots, setTotalSlots] = useState(0);
  const [remainingSlots, setRemainingSlots] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedMailbox, setSelectedMailbox] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Send message simulation state (Demonstrate message sent & reply received per Requirement 4)
  const [composeTo, setComposeTo] = useState('partner@lagosclient.ng');
  const [composeSubject, setComposeSubject] = useState('Commercial Quote & Proposal');
  const [composeBody, setComposeBody] = useState('Hello,\n\nPlease find our business proposal attached.\n\nWarm regards,\nNile Space Merchant');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [feedback, setFeedback] = useState('');

  // DNS verification state
  const [verifyingDnsId, setVerifyingDnsId] = useState(null);

  // Setup additional mailbox modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [additionalPrefix, setAdditionalPrefix] = useState('');
  const [additionalDomain, setAdditionalDomain] = useState('');
  const [userDomains, setUserDomains] = useState([]);
  const [creatingAdditional, setCreatingAdditional] = useState(false);

  useEffect(() => {
    loadMailboxes();
    apiRequest('/domains/my')
      .then((res) => {
        setUserDomains(res.domains || []);
        if (res.domains?.length > 0) {
          setAdditionalDomain(res.domains[0].domain_name);
        }
      })
      .catch(() => {});
  }, []);

  const loadMailboxes = async () => {
    try {
      const data = await apiRequest('/email/my');
      setMailboxes(data.mailboxes || []);
      setTotalSlots(data.totalSlots || data.mailboxes?.length || 0);
      setRemainingSlots(data.remainingSlots || 0);
      if (data.mailboxes?.length > 0 && !selectedMailbox) {
        openWebmail(data.mailboxes[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openWebmail = async (mb) => {
    setSelectedMailbox(mb);
    setLoadingMessages(true);
    setFeedback('');
    try {
      const res = await apiRequest(`/email/mailboxes/${mb.id}/messages`);
      setMessages(res.messages || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!selectedMailbox) return;
    setSendingMsg(true);
    setFeedback('');

    try {
      const res = await apiRequest(`/email/mailboxes/${selectedMailbox.id}/send`, {
        method: 'POST',
        body: JSON.stringify({
          recipient: composeTo,
          subject: composeSubject,
          body: composeBody,
        }),
      });

      setMessages(res.messages || []);
      setFeedback(res.message);
    } catch (err) {
      setFeedback(`Error sending: ${err.message}`);
    } finally {
      setSendingMsg(false);
    }
  };

  const handleVerifyDns = async (mbId) => {
    setVerifyingDnsId(mbId);
    try {
      const res = await apiRequest(`/email/mailboxes/${mbId}/verify-dns`, {
        method: 'POST',
      });
      setFeedback(res.message);
      await loadMailboxes();
    } catch (err) {
      setFeedback(`DNS Verification: ${err.message}`);
    } finally {
      setVerifyingDnsId(null);
    }
  };

  const handleCreateAdditional = async (e) => {
    e.preventDefault();
    if (!additionalPrefix || !additionalDomain) return;
    setCreatingAdditional(true);

    try {
      const res = await apiRequest('/email/create-additional', {
        method: 'POST',
        body: JSON.stringify({
          email_prefix: additionalPrefix,
          domain_name: additionalDomain,
        }),
      });
      setShowAddModal(false);
      setAdditionalPrefix('');
      setFeedback(res.message);
      await loadMailboxes();
    } catch (err) {
      alert(err.message || 'Failed to setup mailbox.');
    } finally {
      setCreatingAdditional(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-ink-500">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-cobalt mb-2" />
        <p className="text-sm font-medium">Loading mailboxes…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-ink">Business Email Accounts</h2>
          <p className="text-xs text-ink-500">Custom business email with 10 GB cloud storage, Webmail access & IMAP sync.</p>
        </div>

        <Link
          to="/email"
          className="px-4 py-2.5 bg-cobalt hover:bg-cobalt-hover text-white text-xs font-bold rounded-xl transition-colors shadow-xs flex items-center justify-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Order More Mailboxes</span>
        </Link>
      </div>

      {/* Multi-Mailbox Allocation Summary Banner per Requirement 4 */}
      {totalSlots > 0 && (
        <div className="p-4 sm:p-5 bg-white rounded-2xl border border-[#FFEED9] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm text-ink font-mono">
                Configured Mailboxes: {mailboxes.length} of {totalSlots}
              </span>
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                remainingSlots > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
              }`}>
                {remainingSlots > 0 ? `${remainingSlots} Remaining to Set Up` : 'All Slots Configured'}
              </span>
            </div>
            <p className="text-xs text-ink-500">
              {remainingSlots > 0
                ? `You have ${remainingSlots} unassigned mailbox slot${remainingSlots > 1 ? 's' : ''} available under your active plan.`
                : 'All purchased mailbox slots are active and configured.'}
            </p>
          </div>

          {remainingSlots > 0 && (
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-cobalt hover:bg-cobalt-hover text-white text-xs font-bold rounded-xl transition-colors shadow-xs flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Set up next mailbox</span>
            </button>
          )}
        </div>
      )}

      {feedback && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {mailboxes.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-[#FFEED9] shadow-xs space-y-4">
          <div className="p-4 rounded-full bg-cream-200 inline-block text-ink-500">
            <Mail className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-ink">No mailboxes created yet</h3>
          <p className="text-xs text-ink-500 max-w-sm mx-auto">
            Get an address such as orders@yourbrand.com.ng with 10 GB storage and webmail for ₦12,000/year.
          </p>
          <Link
            to="/email"
            className="inline-block px-5 py-2.5 bg-cobalt hover:bg-cobalt-hover text-white font-bold text-xs rounded-xl"
          >
            Get Business Email
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Mailboxes Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mailboxes.map((mb) => {
              const isPendingDns = mb.status === 'pending_dns';
              const isSelected = selectedMailbox?.id === mb.id;

              return (
                <div
                  key={mb.id}
                  className={`bg-white rounded-2xl p-5 border transition-all ${
                    isSelected ? 'border-cobalt shadow-xs ring-1 ring-cobalt/20' : 'border-[#FFEED9] hover:border-cobalt/40'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2 mb-3">
                    <div>
                      <span className="font-extrabold text-sm sm:text-base text-ink block font-mono">{mb.email_address}</span>
                      <span className="text-xs text-ink-500 mt-0.5 block">
                        Linked Domain: <strong className="text-ink">{mb.domain_name}</strong>
                      </span>
                    </div>

                    <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                      isPendingDns ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {mb.status === 'pending_dns' ? 'Pending DNS' : 'Active'}
                    </span>
                  </div>

                  {/* If pending DNS, provide direct resume setup */}
                  {isPendingDns && (
                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs space-y-2 mb-3">
                      <div className="flex items-center gap-1.5 font-bold text-amber-900">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                        <span>External DNS Verification Required</span>
                      </div>
                      <p className="text-[11px] text-amber-800 leading-normal">
                        Add this MX record to your DNS host: <code>mail.nilespace.ng</code> (Priority 10).
                      </p>
                      <button
                        onClick={() => handleVerifyDns(mb.id)}
                        disabled={verifyingDnsId === mb.id}
                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition-colors flex items-center gap-1"
                      >
                        {verifyingDnsId === mb.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                        <span>Verify DNS Now</span>
                      </button>
                    </div>
                  )}

                  <div className="py-2 border-t border-[#FFEED9] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <span className="text-ink-500">
                      Storage: <strong className="text-ink">10 GB Cloud</strong> · Renews: <strong className="text-ink tabular-nums">₦12,000/yr</strong>
                    </span>
                    <button
                      onClick={() => openWebmail(mb)}
                      className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-colors shrink-0 ${
                        isSelected ? 'bg-cobalt text-white' : 'bg-cream-100 hover:bg-cream-200 text-ink'
                      }`}
                    >
                      {isSelected ? 'Viewing Webmail' : 'Open Webmail'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Webmail Client Interface & Demonstration per Requirement 4 */}
          {selectedMailbox && (
            <div className="bg-white rounded-2xl border border-[#FFEED9] shadow-xs overflow-hidden">
              <div className="p-4 sm:p-5 bg-cream-100/60 border-b border-[#FFEED9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-cobalt rounded-xl text-white">
                    <Inbox className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-ink font-mono">{selectedMailbox.email_address}</h3>
                    <span className="text-xs text-ink-500">Nile Space Webmail Client (Simulated 2-way dispatch)</span>
                  </div>
                </div>

                <a
                  href={selectedMailbox.webmail_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-1.5 bg-white border border-[#FFEED9] hover:border-cobalt/40 text-xs font-semibold rounded-xl text-ink inline-flex items-center gap-1 self-start sm:self-auto"
                >
                  <span>Launch External Webmail</span>
                  <ExternalLink className="w-3.5 h-3.5 text-cobalt" />
                </a>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#FFEED9]">
                {/* Left: Inbox Messages */}
                <div className="p-5 space-y-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-xs uppercase tracking-wider text-ink-600">
                      Inbox ({messages.length} Messages)
                    </span>
                    <button
                      onClick={() => openWebmail(selectedMailbox)}
                      className="text-cobalt hover:underline text-xs flex items-center gap-1 font-semibold"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Refresh inbox</span>
                    </button>
                  </div>

                  {loadingMessages ? (
                    <div className="py-12 text-center text-ink-400 text-xs">
                      <Loader2 className="w-5 h-5 animate-spin mx-auto text-cobalt mb-1" />
                      Checking incoming mail…
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="py-12 text-center text-ink-400 text-xs">
                      Inbox is empty. Send a message to test 2-way delivery!
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                      {messages.map((m) => (
                        <div key={m.id} className="p-3 bg-cream-50 rounded-xl border border-[#FFEED9] text-xs space-y-1">
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="font-bold text-ink">{m.sender}</span>
                            <span className="text-ink-400">{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <div className="font-semibold text-ink text-xs">{m.subject}</div>
                          <p className="text-[11px] text-ink-600 line-clamp-2 leading-relaxed">{m.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right: Interactive 2-Way Message Dispatcher */}
                <div className="p-5 space-y-3">
                  <span className="font-bold text-xs uppercase tracking-wider text-ink-600 block mb-2">
                    Compose & Test 2-Way Delivery
                  </span>

                  <form onSubmit={handleSendMessage} className="space-y-3 text-xs">
                    <div>
                      <label className="block text-ink-500 font-semibold mb-1">To</label>
                      <input
                        type="email"
                        value={composeTo}
                        onChange={(e) => setComposeTo(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#FFEED9] text-xs focus:outline-none focus:border-cobalt"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-ink-500 font-semibold mb-1">Subject</label>
                      <input
                        type="text"
                        value={composeSubject}
                        onChange={(e) => setComposeSubject(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#FFEED9] text-xs focus:outline-none focus:border-cobalt"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-ink-500 font-semibold mb-1">Message Body</label>
                      <textarea
                        value={composeBody}
                        onChange={(e) => setComposeBody(e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 rounded-xl border border-[#FFEED9] text-xs focus:outline-none focus:border-cobalt resize-none"
                        required
                      />
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="submit"
                        disabled={sendingMsg}
                        className="px-5 py-2.5 bg-cobalt hover:bg-cobalt-hover text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {sendingMsg ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        <span>{sendingMsg ? 'Dispatching…' : 'Send Test Email'}</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Set Up Next Mailbox Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-[#FFEED9] relative animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-[#FFEED9]">
              <div>
                <h3 className="text-base font-bold text-ink">Set Up Next Mailbox</h3>
                <p className="text-xs text-ink-500 mt-0.5">
                  Slot 1 of {remainingSlots} available under your active plan
                </p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 text-ink-400 hover:text-ink rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAdditional} className="pt-4 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-ink mb-1">Mailbox Username / Prefix</label>
                <div className="flex items-center">
                  <input
                    type="text"
                    value={additionalPrefix}
                    onChange={(e) => setAdditionalPrefix(e.target.value)}
                    placeholder="e.g. support, billing, sales"
                    className="flex-1 px-3 py-2 rounded-l-xl border border-r-0 border-[#FFEED9] text-xs focus:outline-none focus:border-cobalt font-mono"
                    required
                  />
                  <span className="px-3 py-2 bg-cream-100 border border-[#FFEED9] text-ink-500 font-bold rounded-r-xl">
                    @{additionalDomain || 'domain.com.ng'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-ink mb-1">Assign to Domain</label>
                {userDomains.length > 0 ? (
                  <select
                    value={additionalDomain}
                    onChange={(e) => setAdditionalDomain(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#FFEED9] text-xs bg-white text-ink focus:outline-none focus:border-cobalt"
                  >
                    {userDomains.map((d) => (
                      <option key={d.id} value={d.domain_name}>
                        {d.domain_name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={additionalDomain}
                    onChange={(e) => setAdditionalDomain(e.target.value)}
                    placeholder="e.g. mybusiness.com.ng"
                    className="w-full px-3 py-2 rounded-xl border border-[#FFEED9] text-xs focus:outline-none focus:border-cobalt"
                    required
                  />
                )}
              </div>

              <div className="pt-4 flex items-center justify-end gap-2 border-t border-[#FFEED9]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-[#FFEED9] hover:bg-cream-100 rounded-xl text-xs font-semibold text-ink transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingAdditional || !additionalPrefix}
                  className="px-5 py-2 bg-cobalt hover:bg-cobalt-hover text-white text-xs font-bold rounded-xl transition-all shadow-xs disabled:opacity-50 flex items-center gap-1.5"
                >
                  {creatingAdditional && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{creatingAdditional ? 'Configuring…' : 'Activate Mailbox'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
