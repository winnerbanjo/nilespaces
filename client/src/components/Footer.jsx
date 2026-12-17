import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-[#FFEED9] mt-24 text-xs text-ink-600">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        
        {/* Brand & Customer Groups */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-8 sm:gap-10 pb-12 border-b border-[#FFEED9]">
          
          {/* Brand Column */}
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="inline-block">
              <img
                src="/nilespace-logo.png"
                alt="Nile Space"
                className="h-12 sm:h-14 w-auto object-contain rounded"
              />
            </Link>
            <p className="text-xs text-ink-500 leading-relaxed max-w-sm">
              Nile Space is Nigeria's fast, mobile-first domain registrar, web hosting, and business email provider. Registered and operated by Nile Africa Technologies Ltd.
            </p>
            <div className="text-[11px] font-semibold text-ink-700 bg-cream-100 p-2.5 rounded-xl border border-[#FFEED9] max-w-xs">
              🇳🇬 Built and operated in Lagos, Nigeria.
            </div>
          </div>

          {/* Group 1: Manage Services */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink">Manage Services</h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link to="/account/domains" className="hover:text-cobalt transition-colors">
                  Manage domains
                </Link>
              </li>
              <li>
                <Link to="/account/domains" className="hover:text-cobalt transition-colors">
                  DNS records
                </Link>
              </li>
              <li>
                <Link to="/account/hosting" className="hover:text-cobalt transition-colors">
                  Manage hosting
                </Link>
              </li>
              <li>
                <Link to="/account/email" className="hover:text-cobalt transition-colors">
                  Open webmail
                </Link>
              </li>
            </ul>
          </div>

          {/* Group 2: Account & Billing */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink">Account & Billing</h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link to="/account/billing" className="hover:text-cobalt transition-colors">
                  Billing & receipts
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-cobalt transition-colors">
                  Pricing catalogue
                </Link>
              </li>
              <li>
                <Link to="/account/support" className="hover:text-cobalt transition-colors">
                  My tickets
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-cobalt transition-colors">
                  Portfolio overview
                </Link>
              </li>
            </ul>
          </div>

          {/* Group 3: Help & Policies */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink">Help & Policies</h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link to="/account/support" className="hover:text-cobalt transition-colors">
                  Open a ticket
                </Link>
              </li>
              <li>
                <Link to="/support" className="hover:text-cobalt transition-colors">
                  Setup guides
                </Link>
              </li>
              <li>
                <Link to="/policies#terms" className="hover:text-cobalt transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/policies#privacy" className="hover:text-cobalt transition-colors">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Sub-strip */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <p className="text-xs text-ink-500">
            © {new Date().getFullYear()} Nile Space. A service of <strong className="text-ink-700">Nile Africa Technologies Ltd</strong>. All rights reserved.
          </p>
          <div className="flex items-center gap-3 text-xs text-ink-500">
            <span>Pay in Naira via Paystack</span>
            <span>•</span>
            <span>NiRA Accredited (.ng)</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
