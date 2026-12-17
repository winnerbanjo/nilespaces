import React from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, Globe, Server, Mail, CreditCard, MessageSquare, ShieldCheck } from 'lucide-react';

export default function AccountLayout({ user }) {
  const location = useLocation();

  const accountTabs = [
    { label: 'Overview', path: '/account', end: true, icon: LayoutDashboard },
    { label: 'Domains', path: '/account/domains', icon: Globe },
    { label: 'Hosting', path: '/account/hosting', icon: Server },
    { label: 'Business Email', path: '/account/email', icon: Mail },
    { label: 'Billing & Invoices', path: '/account/billing', icon: CreditCard },
    { label: 'Support Tickets', path: '/account/support', icon: MessageSquare },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Top Account Identity Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#FFEED9] mb-8">
        <div>
          <span className="text-[11px] font-bold text-cobalt uppercase tracking-wider block">
            Customer Account
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mt-0.5">
            {user?.full_name || 'My Account'}
          </h1>
          <p className="text-xs text-ink-500 mt-0.5">
            {user?.email} · Nile Space Portfolio
          </p>
        </div>

        {user && (user.role === 'staff' || user.role === 'admin') && (
          <NavLink
            to="/staff"
            className="px-3.5 py-2 bg-ink hover:bg-ink-900 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 self-start sm:self-auto"
          >
            <ShieldCheck className="w-4 h-4 text-peach" />
            <span>Staff Ops Portal</span>
          </NavLink>
        )}
      </div>

      {/* Persistent Account Navigation Tabs */}
      <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-2 mb-8 border-b border-[#FFEED9] text-xs sm:text-sm font-semibold">
        {accountTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.path}
              to={tab.path}
              end={tab.end}
              className={({ isActive }) =>
                `py-2.5 px-3.5 sm:px-4 rounded-xl transition-all whitespace-nowrap flex items-center gap-2 ${
                  isActive
                    ? 'bg-cobalt text-white shadow-xs'
                    : 'text-ink-600 hover:text-ink hover:bg-[#FFEED9]/60'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}
      </div>

      {/* Tab Content Routed Here */}
      <div className="min-h-[450px]">
        <Outlet />
      </div>
    </div>
  );
}
