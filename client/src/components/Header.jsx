import React, { useState } from 'react';
import { Link as RouterLink, useNavigate as useRouterNavigate, useLocation as useRouterLocation } from 'react-router-dom';
import { Menu, X, User, Globe, Server, Mail, HelpCircle, LogOut, ShieldCheck } from 'lucide-react';

export default function Header({ user, onOpenAuth, onSignOut }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useRouterNavigate();
  const location = useRouterLocation();

  const handleAccountClick = (e) => {
    e.preventDefault();
    if (user) {
      navigate('/account');
    } else {
      onOpenAuth('login', location.pathname);
    }
  };

  const navLinks = [
    { label: 'Domains', path: '/domains', icon: Globe },
    { label: 'Hosting', path: '/hosting', icon: Server },
    { label: 'Business Email', path: '/email', icon: Mail },
    { label: 'Pricing', path: '/pricing', icon: ShieldCheck },
    { label: 'Support', path: '/support', icon: HelpCircle },
  ];

  return (
    <header className="sticky top-0 z-40 bg-cream/95 backdrop-blur-md border-b border-[#FFEED9] transition-all">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-18 sm:h-20 flex items-center justify-between">
        
        {/* Nile Space Logo -> Home */}
        <RouterLink
          to="/"
          className="flex items-center gap-2 group transition-transform active:scale-[0.98]"
        >
          <img
            src="/nilespace-logo.png"
            alt="Nile Space"
            className="h-12 sm:h-14 w-auto object-contain rounded"
          />
        </RouterLink>

        {/* Desktop Header Menu: Domains | Hosting | Business Email | Support | My account */}
        <nav className="hidden md:flex items-center gap-1 sm:gap-2">
          {navLinks.map((link) => {
            const isActive = location.pathname.startsWith(link.path);
            return (
              <RouterLink
                key={link.path}
                to={link.path}
                className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                  isActive
                    ? 'text-cobalt bg-cobalt-50'
                    : 'text-ink-700 hover:text-ink hover:bg-[#FFEED9]/60'
                }`}
              >
                {link.label}
              </RouterLink>
            );
          })}
        </nav>

        {/* Desktop Right Side: My account / User menu */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-2">
              <RouterLink
                to="/account"
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 ${
                  location.pathname.startsWith('/account')
                    ? 'bg-cobalt text-white shadow-sm'
                    : 'bg-white text-ink border border-[#FFEED9] hover:border-cobalt/40'
                }`}
              >
                <User className="w-4 h-4 text-peach-dark" />
                <span>My account</span>
              </RouterLink>

              {(user.role === 'staff' || user.role === 'admin') && (
                <RouterLink
                  to="/staff"
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-ink text-white hover:bg-ink-900 transition-colors flex items-center gap-1.5"
                  title="Staff Operations & Verification Suite"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-peach" />
                  <span>Staff Ops</span>
                </RouterLink>
              )}

              <button
                onClick={onSignOut}
                title="Sign out"
                className="p-2 text-ink-500 hover:text-ink hover:bg-[#FFEED9]/70 rounded-xl transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={handleAccountClick}
              className="px-5 py-2.5 bg-cobalt hover:bg-cobalt-hover active:bg-cobalt-dark text-white text-sm font-semibold rounded-xl transition-all shadow-sm flex items-center gap-2"
            >
              <User className="w-4 h-4" />
              <span>My account</span>
            </button>
          )}
        </div>

        {/* Mobile Header: Logo and Account visible, hamburger for menu */}
        <div className="flex md:hidden items-center gap-2">
          <button
            onClick={handleAccountClick}
            className="px-3 py-1.5 bg-cobalt text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
          >
            <User className="w-3.5 h-3.5" />
            <span>{user ? 'Account' : 'Sign in'}</span>
          </button>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-ink-700 hover:bg-[#FFEED9] rounded-lg transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-cream border-b border-[#FFEED9] px-4 pt-3 pb-6 space-y-2">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname.startsWith(link.path);
            return (
              <RouterLink
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold ${
                  isActive
                    ? 'text-cobalt bg-cobalt-50'
                    : 'text-ink-700 hover:bg-[#FFEED9]/60'
                }`}
              >
                <Icon className="w-4 h-4 text-cobalt" />
                <span>{link.label}</span>
              </RouterLink>
            );
          })}

          <div className="pt-2 border-t border-[#FFEED9] space-y-2">
            <RouterLink
              to="/account"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-ink bg-white border border-[#FFEED9]"
            >
              <User className="w-4 h-4 text-peach-dark" />
              <span>{user ? `Account (${user.full_name?.split(' ')[0]})` : 'Sign in to Account'}</span>
            </RouterLink>

            {user && (user.role === 'staff' || user.role === 'admin') && (
              <RouterLink
                to="/staff"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-white bg-ink"
              >
                <ShieldCheck className="w-4 h-4 text-peach" />
                <span>Staff Operations Portal</span>
              </RouterLink>
            )}

            {user && (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignOut();
                }}
                className="w-full text-left flex items-center gap-3 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
