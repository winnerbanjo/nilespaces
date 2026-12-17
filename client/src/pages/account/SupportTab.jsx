import React, { useState, useEffect } from 'react';
import { MessageSquare, Plus, Send, Clock, CheckCircle2, AlertCircle, ArrowLeft, RefreshCw, User, HelpCircle, FileText } from 'lucide-react';
import { apiRequest } from '../../api';

export default function SupportTab() {
  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [ticketMessages, setTicketMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);

  // New ticket form
  const [newForm, setNewForm] = useState({
    service_type: 'domain',
    service_identifier: '',
    subject: '',
    message: '',
    priority: 'normal',
  });
  const [creatingTicket, setCreatingTicket] = useState(false);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/support/tickets');
      setTickets(data.tickets || []);
    } catch (err) {
      console.error('Failed to load tickets:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadTicketThread = async (ticketNumber) => {
    try {
      const data = await apiRequest(`/support/tickets/${ticketNumber}`);
      setSelectedTicket(data.ticket);
      setTicketMessages(data.messages || []);
    } catch (err) {
      console.error('Failed to load thread:', err);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedTicket) return;
    setSendingReply(true);

    try {
      const data = await apiRequest(`/support/tickets/${selectedTicket.ticket_number}/reply`, {
        method: 'POST',
        body: JSON.stringify({ message: replyText.trim() }),
      });
      setTicketMessages(data.messages || []);
      setReplyText('');
      fetchTickets();
    } catch (err) {
      alert(err.message || 'Failed to post reply.');
    } finally {
      setSendingReply(false);
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!newForm.subject.trim() || !newForm.message.trim()) return;
    setCreatingTicket(true);

    try {
      const res = await apiRequest('/support/tickets', {
        method: 'POST',
        body: JSON.stringify(newForm),
      });
      setShowNewModal(false);
      setNewForm({
        service_type: 'domain',
        service_identifier: '',
        subject: '',
        message: '',
        priority: 'normal',
      });
      await fetchTickets();
      if (res.ticketNumber) {
        loadTicketThread(res.ticketNumber);
      }
    } catch (err) {
      alert(err.message || 'Failed to open ticket.');
    } finally {
      setCreatingTicket(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-ink-500">
        <RefreshCw className="w-7 h-7 animate-spin mx-auto text-cobalt mb-3" />
        <p className="text-sm font-medium">Loading support tickets…</p>
      </div>
    );
  }

  // If a ticket thread is open, show the full conversation view
  if (selectedTicket) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setSelectedTicket(null)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-cobalt hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to all tickets</span>
          </button>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-ink-500">{selectedTicket.ticket_number}</span>
            <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase ${
              selectedTicket.status === 'open'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-gray-100 text-gray-700'
            }`}>
              {selectedTicket.status}
            </span>
          </div>
        </div>

        {/* Thread Header */}
        <div className="p-5 bg-white border border-[#FFEED9] rounded-2xl space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-cobalt block">
                {selectedTicket.service_type} · {selectedTicket.service_identifier || 'General'}
              </span>
              <h2 className="text-lg font-bold text-ink mt-0.5">{selectedTicket.subject}</h2>
            </div>
            <span className="text-[11px] text-ink-400 whitespace-nowrap">
              {new Date(selectedTicket.created_at).toLocaleDateString('en-NG', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
        </div>

        {/* Message Thread */}
        <div className="space-y-4">
          {ticketMessages.map((msg) => {
            const isStaff = msg.sender_role === 'staff' || msg.sender_role === 'admin';
            return (
              <div
                key={msg.id}
                className={`p-4 sm:p-5 rounded-2xl border text-xs ${
                  isStaff
                    ? 'bg-cobalt-50/50 border-cobalt/20 ml-0 sm:mr-8'
                    : 'bg-white border-[#FFEED9] mr-0 sm:ml-8'
                }`}
              >
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#FFEED9]/60">
                  <div className="flex items-center gap-2">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] ${
                      isStaff ? 'bg-cobalt text-white' : 'bg-peach-light text-ink'
                    }`}>
                      {isStaff ? 'NS' : <User className="w-3.5 h-3.5" />}
                    </div>
                    <div>
                      <span className="font-bold text-ink block">{msg.sender_name}</span>
                      <span className="text-[10px] text-ink-400 capitalize">
                        {isStaff ? 'Nile Space Support Engineering' : 'Account Owner'}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] text-ink-400">
                    {new Date(msg.created_at).toLocaleTimeString('en-NG', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <div className="whitespace-pre-line text-ink-800 leading-relaxed text-xs">
                  {msg.message}
                </div>
              </div>
            );
          })}
        </div>

        {/* Reply Form */}
        <form onSubmit={handleSendReply} className="p-4 bg-white border border-[#FFEED9] rounded-2xl space-y-3">
          <label className="block text-xs font-bold text-ink">Reply to support engineers</label>
          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            rows={4}
            placeholder="Type your reply here..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#FFEED9] focus:outline-none focus:border-cobalt text-xs resize-none"
            required
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sendingReply || !replyText.trim()}
              className="px-5 py-2.5 bg-cobalt hover:bg-cobalt-hover text-white text-xs font-bold rounded-xl transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {sendingReply ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>{sendingReply ? 'Posting…' : 'Send reply'}</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header bar */}
      <div className="p-4 sm:p-5 bg-white border border-[#FFEED9] rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-ink">Support Tickets & Inquiries</h2>
          <p className="text-xs text-ink-500 mt-0.5">
            Direct assistance with DNS configuration, cPanel hosting, and domain issues from engineers in Lagos.
          </p>
        </div>
        <button
          onClick={() => setShowNewModal(true)}
          className="px-4 py-2.5 bg-cobalt hover:bg-cobalt-hover text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Open new ticket</span>
        </button>
      </div>

      {/* Tickets List */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-ink flex items-center gap-1.5">
          <MessageSquare className="w-4 h-4 text-cobalt" />
          <span>My Tickets ({tickets.length})</span>
        </h3>

        {tickets.length === 0 ? (
          <div className="p-10 bg-white border border-[#FFEED9] rounded-2xl text-center space-y-3">
            <HelpCircle className="w-8 h-8 text-ink-400 mx-auto" />
            <p className="text-xs font-medium text-ink-600">You don't have any open support tickets.</p>
            <p className="text-[11px] text-ink-400 max-w-sm mx-auto">
              Need help connecting your domain to a hosting account or setting up business email? Our engineers are ready to assist.
            </p>
            <button
              onClick={() => setShowNewModal(true)}
              className="mt-2 px-4 py-2 bg-cobalt text-white text-xs font-bold rounded-xl"
            >
              Open a ticket
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {tickets.map((t) => (
              <div
                key={t.id}
                onClick={() => loadTicketThread(t.ticket_number)}
                className="p-4 bg-white border border-[#FFEED9] hover:border-cobalt/40 rounded-2xl cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs group"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-ink group-hover:text-cobalt transition-colors">
                      {t.ticket_number}
                    </span>
                    <span className="px-2 py-0.5 bg-cream-200 text-ink-700 font-bold rounded text-[10px] capitalize">
                      {t.service_type}
                    </span>
                    {t.service_identifier && (
                      <span className="text-[11px] text-ink-500 font-mono">
                        ({t.service_identifier})
                      </span>
                    )}
                  </div>
                  <h4 className="font-bold text-ink text-sm">{t.subject}</h4>
                  <p className="text-[11px] text-ink-500 line-clamp-1">
                    {t.last_message || 'Awaiting review...'}
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    t.status === 'open'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-gray-100 text-gray-700'
                  }`}>
                    {t.status}
                  </span>
                  <span className="text-[10px] text-ink-400">
                    {new Date(t.updated_at || t.created_at).toLocaleDateString('en-NG', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* New Ticket Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-[#FFEED9] relative animate-in fade-in zoom-in-95">
            <h3 className="text-base font-extrabold text-ink mb-1">Open a Support Ticket</h3>
            <p className="text-xs text-ink-500 mb-6">
              Our engineering team responds promptly to all DNS, registration, and hosting inquiries.
            </p>

            <form onSubmit={handleCreateTicket} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-ink mb-1">Service Type</label>
                  <select
                    value={newForm.service_type}
                    onChange={(e) => setNewForm({ ...newForm, service_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#FFEED9] bg-white text-ink text-xs focus:outline-none focus:border-cobalt"
                  >
                    <option value="domain">Domain & DNS</option>
                    <option value="hosting">Web Hosting (cPanel)</option>
                    <option value="email">Business Email</option>
                    <option value="billing">Billing & Refund</option>
                    <option value="other">General Inquiries</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-ink mb-1">Service / Domain Name</label>
                  <input
                    type="text"
                    value={newForm.service_identifier}
                    onChange={(e) => setNewForm({ ...newForm, service_identifier: e.target.value })}
                    placeholder="e.g. mysite.com.ng"
                    className="w-full px-3 py-2 rounded-xl border border-[#FFEED9] text-xs focus:outline-none focus:border-cobalt font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-ink mb-1">Subject</label>
                <input
                  type="text"
                  value={newForm.subject}
                  onChange={(e) => setNewForm({ ...newForm, subject: e.target.value })}
                  placeholder="Summary of issue or question..."
                  className="w-full px-3 py-2 rounded-xl border border-[#FFEED9] text-xs focus:outline-none focus:border-cobalt"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-ink mb-1">Description / Details</label>
                <textarea
                  value={newForm.message}
                  onChange={(e) => setNewForm({ ...newForm, message: e.target.value })}
                  rows={4}
                  placeholder="Provide any error messages, desired DNS records, or steps to reproduce..."
                  className="w-full px-3 py-2 rounded-xl border border-[#FFEED9] text-xs focus:outline-none focus:border-cobalt resize-none"
                  required
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#FFEED9]">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 border border-[#FFEED9] hover:bg-cream-100 rounded-xl text-xs font-semibold text-ink transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingTicket || !newForm.subject || !newForm.message}
                  className="px-5 py-2 bg-cobalt hover:bg-cobalt-hover text-white text-xs font-bold rounded-xl transition-all disabled:opacity-50 flex items-center gap-1.5"
                >
                  {creatingTicket && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{creatingTicket ? 'Submitting…' : 'Submit Ticket'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
