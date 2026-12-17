import React, { useState, useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { HelpCircle, X, Send, BookOpen, MessageSquare, Plus, ExternalLink, Loader2, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api';

export default function HelpLauncher({ user, onOpenAuth }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('new'); // 'new', 'tickets', 'guides'
  const location = useLocation();
  const navigate = useNavigate();

  // Context-aware prefill
  const [serviceType, setServiceType] = useState('general');
  const [serviceIdentifier, setServiceIdentifier] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestName, setGuestName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdTicket, setCreatedTicket] = useState(null);
  const [error, setError] = useState('');

  // Guides & user tickets
  const [guides, setGuides] = useState([]);
  const [userTickets, setUserTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  // Detect context from URL path
  useEffect(() => {
    const path = location.pathname;
    if (path.includes('/domains/')) {
      const parts = path.split('/domains/');
      const domainVal = parts[1]?.split('/')[0];
      setServiceType('domain');
      setServiceIdentifier(domainVal ? decodeURIComponent(domainVal) : '');
      setSubject(domainVal ? `Assistance with domain ${decodeURIComponent(domainVal)}` : 'Domain Help');
    } else if (path.includes('/hosting')) {
      setServiceType('hosting');
      setServiceIdentifier('Basic Web Hosting');
      setSubject('Basic Hosting setup & cPanel query');
    } else if (path.includes('/email')) {
      setServiceType('email');
      setServiceIdentifier('Business Email');
      setSubject('Business Mailbox & DNS setup assistance');
    } else if (path.includes('/billing')) {
      setServiceType('billing');
      setServiceIdentifier('Invoices & Orders');
      setSubject('Billing or refund inquiry');
    } else {
      setServiceType('general');
      setServiceIdentifier('');
      setSubject('');
    }
  }, [location.pathname, isOpen]);

  // Fetch guides on mount or open
  useEffect(() => {
    if (isOpen) {
      apiRequest('/support/guides')
        .then(res => setGuides(res.guides || []))
        .catch(() => {});

      if (user) {
        setLoadingTickets(true);
        apiRequest('/support/tickets')
          .then(res => setUserTickets(res.tickets || []))
          .catch(() => {})
          .finally(() => setLoadingTickets(false));
      }
    }
  }, [isOpen, user]);

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await apiRequest('/support/tickets', {
        method: 'POST',
        body: JSON.stringify({
          service_type: serviceType,
          service_identifier: serviceIdentifier,
          subject,
          message,
          email: user?.email || guestEmail,
          name: user?.full_name || guestName,
        }),
      });

      setCreatedTicket(res.ticket);
      setSubject('');
      setMessage('');
      if (user) {
        const tRes = await apiRequest('/support/tickets');
        setUserTickets(tRes.tickets || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to create ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Floating Launcher Button */}
      <div className="fixed bottom-5 right-5 z-40">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="group flex items-center gap-2 px-4 py-3 bg-cobalt hover:bg-cobalt-hover active:bg-cobalt-dark text-white rounded-full shadow-xl transition-all duration-200 hover:scale-105 active:scale-95 border-2 border-white"
          aria-label="Open customer support help desk"
        >
          <HelpCircle className="w-5 h-5" />
          <span className="font-bold text-xs tracking-wide pr-0.5">Help</span>
        </button>
      </div>

      {/* Lightweight Drawer / Panel */}
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/40 backdrop-blur-xs flex items-end sm:items-center justify-end p-0 sm:p-6">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-md w-full max-h-[85vh] sm:max-h-[620px] flex flex-col shadow-2xl border border-[#FFEED9] overflow-hidden animate-in slide-in-from-bottom sm:slide-in-from-right duration-200">
            
            {/* Header */}
            <div className="p-4 sm:p-5 bg-cream border-b border-[#FFEED9] flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-cobalt uppercase tracking-wider block">
                  Nile Space Support Desk
                </span>
                <h3 className="text-base font-extrabold text-ink">
                  How can we help you?
                </h3>
                <span className="text-[10px] text-ink-500 block mt-0.5">
                  Mon – Sat, 8 AM – 7 PM WAT · Technical response under 30m
                </span>
              </div>
              <button
                onClick={() => { setIsOpen(false); setCreatedTicket(null); }}
                className="p-1.5 text-ink-400 hover:text-ink hover:bg-[#FFEED9] rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-[#FFEED9] text-xs font-semibold bg-white">
              <button
                onClick={() => { setActiveTab('new'); setCreatedTicket(null); }}
                className={`flex-1 py-3 text-center border-b-2 transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'new'
                    ? 'border-cobalt text-cobalt bg-cobalt-50/40'
                    : 'border-transparent text-ink-600 hover:text-ink'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Open Ticket</span>
              </button>
              <button
                onClick={() => setActiveTab('tickets')}
                className={`flex-1 py-3 text-center border-b-2 transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'tickets'
                    ? 'border-cobalt text-cobalt bg-cobalt-50/40'
                    : 'border-transparent text-ink-600 hover:text-ink'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>My Tickets {userTickets.length > 0 && `(${userTickets.length})`}</span>
              </button>
              <button
                onClick={() => setActiveTab('guides')}
                className={`flex-1 py-3 text-center border-b-2 transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'guides'
                    ? 'border-cobalt text-cobalt bg-cobalt-50/40'
                    : 'border-transparent text-ink-600 hover:text-ink'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Setup Guides</span>
              </button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4 text-xs">
              
              {/* TAB 1: OPEN TICKET */}
              {activeTab === 'new' && (
                <>
                  {createdTicket ? (
                    <div className="py-6 text-center space-y-4">
                      <div className="inline-flex p-3 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
                        <CheckCircle2 className="w-8 h-8" />
                      </div>
                      <div>
                        <h4 className="text-base font-bold text-ink">Ticket Created!</h4>
                        <p className="font-mono text-sm text-cobalt font-extrabold mt-1">
                          {createdTicket.ticket_number}
                        </p>
                        <p className="text-xs text-ink-600 mt-2 leading-relaxed">
                          Our engineering team has received your inquiry. A confirmation and initial reply have been posted to your ticket thread.
                        </p>
                      </div>

                      <div className="flex gap-2 pt-2">
                        <button
                          onClick={() => {
                            setIsOpen(false);
                            navigate('/account/support');
                          }}
                          className="flex-1 py-2.5 bg-cobalt hover:bg-cobalt-hover text-white font-bold rounded-xl transition-colors"
                        >
                          View in Support Dashboard
                        </button>
                        <button
                          onClick={() => setCreatedTicket(null)}
                          className="px-4 py-2.5 bg-white border border-[#FFEED9] text-ink font-semibold rounded-xl"
                        >
                          New Ticket
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitTicket} className="space-y-3">
                      {/* Context badge if populated from page */}
                      {serviceIdentifier && (
                        <div className="p-2.5 bg-cream-200/50 border border-[#FFEED9] rounded-xl flex items-center justify-between">
                          <span className="text-[11px] text-ink-500 font-medium">Linked Service:</span>
                          <span className="font-bold text-cobalt text-xs">{serviceIdentifier}</span>
                        </div>
                      )}

                      {!user && (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-ink-600 font-semibold mb-1">Your Name</label>
                            <input
                              type="text"
                              required
                              value={guestName}
                              onChange={(e) => setGuestName(e.target.value)}
                              placeholder="Adewale"
                              className="w-full p-2.5 bg-cream-50 border border-[#FFEED9] rounded-xl text-ink focus:outline-none focus:border-cobalt"
                            />
                          </div>
                          <div>
                            <label className="block text-ink-600 font-semibold mb-1">Your Email</label>
                            <input
                              type="email"
                              required
                              value={guestEmail}
                              onChange={(e) => setGuestEmail(e.target.value)}
                              placeholder="name@business.ng"
                              className="w-full p-2.5 bg-cream-50 border border-[#FFEED9] rounded-xl text-ink focus:outline-none focus:border-cobalt"
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label className="block text-ink-600 font-semibold mb-1">Subject</label>
                        <input
                          type="text"
                          required
                          value={subject}
                          onChange={(e) => setSubject(e.target.value)}
                          placeholder="e.g. Need assistance pointing DNS to Shopify"
                          className="w-full p-2.5 bg-cream-50 border border-[#FFEED9] rounded-xl text-ink font-medium focus:outline-none focus:border-cobalt"
                        />
                      </div>

                      <div>
                        <label className="block text-ink-600 font-semibold mb-1">Message</label>
                        <textarea
                          rows={4}
                          required
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          placeholder="Describe what you are looking to do or any error you noticed..."
                          className="w-full p-2.5 bg-cream-50 border border-[#FFEED9] rounded-xl text-ink focus:outline-none focus:border-cobalt"
                        />
                      </div>

                      {error && (
                        <div className="p-2.5 bg-red-50 text-red-600 rounded-xl font-medium">
                          {error}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-3 bg-cobalt hover:bg-cobalt-hover text-white font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Opening Ticket…</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" />
                            <span>Submit Ticket</span>
                          </>
                        )}
                      </button>
                    </form>
                  )}
                </>
              )}

              {/* TAB 2: MY TICKETS */}
              {activeTab === 'tickets' && (
                <div className="space-y-3">
                  {!user ? (
                    <div className="p-6 text-center text-ink-500 space-y-3">
                      <p>Sign in to view and track your ongoing support conversation threads.</p>
                      <button
                        onClick={() => {
                          setIsOpen(false);
                          onOpenAuth('login', '/account/support');
                        }}
                        className="px-4 py-2 bg-cobalt text-white font-bold rounded-xl"
                      >
                        Sign in
                      </button>
                    </div>
                  ) : loadingTickets ? (
                    <div className="py-8 text-center text-ink-400">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-cobalt mb-2" />
                      Loading tickets…
                    </div>
                  ) : userTickets.length === 0 ? (
                    <div className="py-8 text-center text-ink-400">
                      No support tickets yet. Click "Open Ticket" if you need any assistance!
                    </div>
                  ) : (
                    userTickets.map((t) => (
                      <Link
                        key={t.id}
                        to="/account/support"
                        onClick={() => setIsOpen(false)}
                        className="block p-3 rounded-xl border border-[#FFEED9] hover:border-cobalt/40 bg-cream-50 hover:bg-white transition-all space-y-1"
                      >
                        <div className="flex justify-between items-start">
                          <span className="font-mono font-bold text-cobalt text-[11px]">
                            {t.ticket_number}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            t.status === 'resolved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {t.status}
                          </span>
                        </div>
                        <div className="font-bold text-ink text-xs">{t.subject}</div>
                        <div className="text-[11px] text-ink-500 line-clamp-1">{t.last_message}</div>
                      </Link>
                    ))
                  )}
                </div>
              )}

              {/* TAB 3: SETUP GUIDES */}
              {activeTab === 'guides' && (
                <div className="space-y-2.5">
                  {guides.map((g) => (
                    <div key={g.id} className="p-3 bg-cream-50 rounded-xl border border-[#FFEED9] space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-ink text-xs">{g.title}</span>
                        <span className="text-[10px] text-cobalt font-semibold">{g.category}</span>
                      </div>
                      <p className="text-[11px] text-ink-600 leading-relaxed">{g.summary}</p>
                      <Link
                        to="/support"
                        onClick={() => setIsOpen(false)}
                        className="text-[11px] font-bold text-cobalt hover:underline inline-flex items-center gap-1 pt-1"
                      >
                        <span>View complete guide</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer inside drawer */}
            <div className="p-3 bg-cream border-t border-[#FFEED9] text-center text-[11px] text-ink-500">
              Nile Engineering Desk · Victoria Island, Lagos · <strong>support@nile.ng</strong>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
