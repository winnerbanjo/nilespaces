import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, BookOpen, MessageSquare, ArrowRight, CheckCircle2, ChevronDown, ChevronUp, Globe, Server, Mail, CreditCard, Clock, ShieldCheck, FileText } from 'lucide-react';

const SUPPORT_PATHS = [
  {
    id: 'domains_dns',
    title: 'Domains & DNS',
    icon: Globe,
    description: 'Zone records, nameservers, verification strings, and propagation.',
    tasks: [
      {
        id: 'txt_record',
        question: 'How to add a TXT verification record (Google, Microsoft 365)',
        steps: [
          'Navigate to My Account → Domains → Click your domain.',
          'Switch to the DNS records tab and click "+ Add record".',
          'Select Type TXT, leave Host as @ (or enter the subdomain provided, e.g. _verify), and paste your verification string into the Value field.',
          'Click Save Record. TXT records propagate globally in 5–15 minutes.',
        ],
      },
      {
        id: 'connect_domain',
        question: 'Connecting your domain to an external site (Shopify, Vercel, Wix)',
        steps: [
          'Open your domain in the DNS Manager.',
          'Under Guided DNS Setup, click "Connect Website".',
          'Enter your provider\'s target IP (e.g. Shopify 23.227.38.65) or CNAME.',
          'Ensure your MX and mail records remain untouched so your business email is never interrupted.',
        ],
      },
      {
        id: 'nameserver_timeline',
        question: 'Nameserver propagation timelines in Nigeria',
        steps: [
          'When you change nameservers, your update is immediately sent to the NiRA registry (.ng) or ICANN root servers.',
          'Local Nigerian ISPs (MTN, Airtel, Starlink, Spectranet) cache records for 2 to 24 hours depending on the previous TTL.',
          'Your existing website and email continue functioning on old servers during cache expiry.',
        ],
      },
    ],
  },
  {
    id: 'hosting',
    title: 'Web Hosting',
    icon: Server,
    description: 'cPanel login, file uploads, SSL installation, and WordPress.',
    tasks: [
      {
        id: 'cpanel_login',
        question: 'How to access your cPanel control panel (Port 2083)',
        steps: [
          'Go to My Account → Hosting.',
          'Find your active subscription and click the "Open cPanel" button.',
          'You will be redirected securely to port 2083 with your authenticated credentials.',
          'From cPanel, you can upload files, create databases, or install applications.',
        ],
      },
      {
        id: 'wordpress_install',
        question: 'Installing WordPress with 1-click Softaculous',
        steps: [
          'Log in to cPanel and scroll to the "Software" section.',
          'Click "WordPress Manager by Softaculous".',
          'Click "Install", choose your domain, and set your admin username and password.',
          'Your WordPress site is live within 60 seconds with AutoSSL active.',
        ],
      },
      {
        id: 'assisted_setup',
        question: 'Requesting Assisted Setup from Nile Engineers',
        steps: [
          'In your Hosting tab, click "Request Assisted Setup".',
          'Our engineering team in Lagos will point your DNS, configure AutoSSL, and ensure your site is reachable.',
          'Assisted setup is included at zero additional charge for all Basic Web Hosting customers.',
        ],
      },
    ],
  },
  {
    id: 'email',
    title: 'Business Email',
    icon: Mail,
    description: 'Mobile phone sync, Webmail access, MX records, and spam defense.',
    tasks: [
      {
        id: 'phone_setup',
        question: 'Setting up custom business email on iPhone & Android',
        steps: [
          'Open your device Settings → Mail → Accounts → Add Account → Other.',
          'Incoming Mail Server (IMAP): Host mail.nilespace.ng, Port 993, SSL ON.',
          'Outgoing Mail Server (SMTP): Host mail.nilespace.ng, Port 465, SSL ON.',
          'Username: your full email address (e.g. you@yourbrand.com.ng). Password: your mailbox password.',
        ],
      },
      {
        id: 'mx_spf_records',
        question: 'Configuring MX and SPF deliverability records',
        steps: [
          'For 100% email inbox delivery and zero spam filtering, add these two records:',
          'Type MX: Host @, Points to mail.nilespace.ng, Priority 10.',
          'Type TXT: Host @, Value v=spf1 include:spf.nilespace.ng ~all.',
          'If your domain is registered with Nile Space, these are injected automatically.',
        ],
      },
      {
        id: 'webmail_browser',
        question: 'Opening Webmail directly from any browser',
        steps: [
          'Navigate to My Account → Business Email.',
          'Click "Open Webmail" beside your mailbox.',
          'You can immediately read messages, send replies, or test delivery with the built-in 2-way simulator.',
        ],
      },
    ],
  },
  {
    id: 'billing_renewals',
    title: 'Billing & Renewals',
    icon: CreditCard,
    description: 'Paystack receipts, order tracing, renewal timelines, and refund policy.',
    tasks: [
      {
        id: 'trace_paystack',
        question: 'Tracing a paid Paystack order & downloading receipts',
        steps: [
          'Navigate to My Account → Billing & Invoices.',
          'Every completed payment generates an official invoice with the Paystack reference and timestamp.',
          'Click "View Receipt" to review line items or print an official PDF payment receipt for company bookkeeping.',
        ],
      },
      {
        id: 'renewal_pricing',
        question: 'How domain and hosting renewals work',
        steps: [
          'Domain renewal prices are identical to the standard first-year price (.com.ng is ₦8,500/yr).',
          'Nile Space sends renewal reminder notices at 30 days, 14 days, and 7 days before expiration.',
          'Renewing extends your confirmed registry expiration date by exactly 1 calendar year.',
        ],
      },
      {
        id: 'vela_refund',
        question: '100% Refund policy for upstream registry conflicts',
        steps: [
          'If a domain is paid for but rejected upstream by NiRA/registry (e.g. the vela.ng scenario), an automated resolution case is opened.',
          'A 100% Paystack refund reversal is processed immediately to your original payment method.',
          'We do NOT force an arbitrary alternative domain on your account without your explicit approval.',
        ],
      },
    ],
  },
];

export default function SupportPage() {
  const [openTaskId, setOpenTaskId] = useState('txt_record');

  const toggleTask = (id) => {
    setOpenTaskId(openTaskId === id ? null : id);
  };

  return (
    <div className="min-h-screen bg-cream text-ink font-sans pb-24">
      
      {/* Top Banner & Question Headline */}
      <section className="pt-12 pb-8 sm:pt-16 sm:pb-12 px-4 sm:px-6 max-w-4xl mx-auto text-center space-y-4">
        <span className="text-xs font-bold text-cobalt uppercase tracking-wider block">
          Nile Space Help Desk
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-ink tracking-tight">
          What do you need help with?
        </h1>
        <p className="text-sm sm:text-base text-ink-600 max-w-2xl mx-auto leading-relaxed">
          Select a category below for step-by-step solutions to real configuration tasks, or connect with our engineering team directly.
        </p>

        {/* Action Buttons Near Top per Requirement 5 */}
        <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/account/support"
            className="px-6 py-3 bg-cobalt hover:bg-cobalt-hover text-white text-xs sm:text-sm font-bold rounded-xl transition-all shadow-sm flex items-center gap-2"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Open a ticket</span>
          </Link>
          <Link
            to="/account/support"
            className="px-6 py-3 bg-white hover:bg-cream-100 text-ink text-xs sm:text-sm font-bold rounded-xl border border-[#FFEED9] transition-all flex items-center gap-2"
          >
            <FileText className="w-4 h-4 text-cobalt" />
            <span>My tickets</span>
          </Link>
        </div>

        {/* Confirmed Support Hours & Response Window Notice */}
        <div className="mt-8 p-4 bg-white rounded-2xl border border-[#FFEED9] max-w-2xl mx-auto text-xs text-ink-700 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-cobalt shrink-0" />
            <div className="text-left">
              <span className="font-bold text-ink block">Direct Desk Hours: Mon – Sat, 8:00 AM – 7:00 PM WAT</span>
              <span className="text-[11px] text-ink-500">Lagos Island, Nigeria · support@nile.ng</span>
            </div>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <span className="inline-block px-2.5 py-1 bg-emerald-50 text-emerald-800 font-bold rounded-md text-[10px] border border-emerald-200">
              Technical response: under 30 mins
            </span>
          </div>
        </div>
      </section>

      {/* Four Support Paths Grid */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {SUPPORT_PATHS.map((path) => {
            const Icon = path.icon;
            return (
              <div
                key={path.id}
                className="bg-white rounded-2xl border border-[#FFEED9] p-6 shadow-xs space-y-4"
              >
                <div className="flex items-center gap-3 pb-3 border-b border-[#FFEED9]">
                  <div className="p-2.5 rounded-xl bg-cream-100 text-cobalt">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-ink">{path.title}</h2>
                    <p className="text-xs text-ink-500">{path.description}</p>
                  </div>
                </div>

                {/* Practical Tasks Accordion */}
                <div className="space-y-2.5">
                  {path.tasks.map((task) => {
                    const isOpen = openTaskId === task.id;
                    return (
                      <div
                        key={task.id}
                        className="rounded-xl border border-[#FFEED9] overflow-hidden transition-all"
                      >
                        <button
                          onClick={() => toggleTask(task.id)}
                          className="w-full p-3.5 flex items-center justify-between text-left hover:bg-cream-50 transition-colors text-xs font-semibold text-ink"
                        >
                          <span className="pr-2">{task.question}</span>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 text-cobalt shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-ink-400 shrink-0" />
                          )}
                        </button>

                        {isOpen && (
                          <div className="px-4 pb-4 pt-1 bg-cream-50/50 text-xs text-ink-600 space-y-2 border-t border-[#FFEED9]">
                            <ol className="list-decimal pl-4 space-y-1.5 leading-relaxed text-[11px] pt-1">
                              {task.steps.map((s, idx) => (
                                <li key={idx}>{s}</li>
                              ))}
                            </ol>
                            <div className="pt-2 flex justify-end">
                              <Link
                                to="/account/support"
                                className="text-[11px] font-bold text-cobalt hover:underline inline-flex items-center gap-1"
                              >
                                <span>Need help with this? Open a ticket</span>
                                <ArrowRight className="w-3 h-3" />
                              </Link>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Contact Help Card */}
        <div className="p-8 bg-white rounded-2xl border border-[#FFEED9] text-center max-w-2xl mx-auto space-y-3">
          <HelpCircle className="w-8 h-8 text-cobalt mx-auto" />
          <h3 className="text-lg font-bold text-ink">Can't find what you're looking for?</h3>
          <p className="text-xs text-ink-500 max-w-md mx-auto leading-relaxed">
            Our technical support team is online right now in Lagos. Open a ticket from your account or use the floating Help launcher on any page.
          </p>
          <div className="pt-2">
            <Link
              to="/account/support"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-cobalt hover:bg-cobalt-hover text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Contact Nile Technical Desk</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
