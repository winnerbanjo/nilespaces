import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import HelpLauncher from './components/HelpLauncher';
import CheckoutModal from './components/CheckoutModal';
import AuthModal from './components/AuthModal';

// Pages
import HomePage from './pages/HomePage';
import DomainsPage from './pages/DomainsPage';
import HostingPage from './pages/HostingPage';
import EmailPage from './pages/EmailPage';
import SupportPage from './pages/SupportPage';
import PricingPage from './pages/PricingPage';
import PoliciesPage from './pages/PoliciesPage';
import StaffPortalPage from './pages/StaffPortalPage';

// Account Sub-pages
import AccountLayout from './pages/account/AccountLayout';
import OverviewTab from './pages/account/OverviewTab';
import DomainsTab from './pages/account/DomainsTab';
import DomainDetailPage from './pages/account/DomainDetailPage';
import HostingTab from './pages/account/HostingTab';
import EmailTab from './pages/account/EmailTab';
import BillingTab from './pages/account/BillingTab';
import SupportTab from './pages/account/SupportTab';

import { apiRequest, getStoredToken, getStoredUser, setStoredToken, setStoredUser } from './api';

function AppContent() {
  const [user, setUser] = useState(null);
  const [selectedDomain, setSelectedDomain] = useState(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [postAuthRedirect, setPostAuthRedirect] = useState(null);

  const navigate = useNavigate();
  const location = useLocation();

  // Load user session on mount
  useEffect(() => {
    const token = getStoredToken();
    const storedUser = getStoredUser();
    if (token && storedUser) {
      setUser(storedUser);
      apiRequest('/auth/me')
        .then((res) => {
          if (res.user) {
            setUser(res.user);
            setStoredUser(res.user);
          }
        })
        .catch(() => {
          setStoredToken(null);
          setStoredUser(null);
          setUser(null);
        });
    }
  }, []);

  const handleOpenAuth = (mode = 'login', redirectPath = null) => {
    setAuthMode(mode);
    setPostAuthRedirect(redirectPath);
    setIsAuthOpen(true);
  };

  const handleAuthSuccess = (authenticatedUser) => {
    setUser(authenticatedUser);
    setIsAuthOpen(false);
    if (selectedDomain) {
      setIsCheckoutOpen(true);
    }
    if (postAuthRedirect) {
      navigate(postAuthRedirect);
      setPostAuthRedirect(null);
    }
  };

  const handleSignOut = () => {
    setStoredToken(null);
    setStoredUser(null);
    setUser(null);
    if (location.pathname.startsWith('/account') || location.pathname.startsWith('/staff')) {
      navigate('/');
    }
  };

  const handleSelectDomain = (domainItem) => {
    setSelectedDomain(domainItem);
    setIsCheckoutOpen(true);
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col font-sans text-ink selection:bg-peach selection:text-ink">
      {/* Universal Desktop & Mobile Header */}
      <Header
        user={user}
        onOpenAuth={handleOpenAuth}
        onSignOut={handleSignOut}
      />

      {/* Main Routed Content Area */}
      <main className="flex-1">
        <Routes>
          {/* Public Storefront Routes */}
          <Route
            path="/"
            element={
              <HomePage
                user={user}
                onSelectDomain={handleSelectDomain}
              />
            }
          />
          <Route
            path="/domains"
            element={
              <DomainsPage
                onSelectDomain={handleSelectDomain}
              />
            }
          />
          <Route
            path="/hosting"
            element={
              <HostingPage
                user={user}
                onOpenAuth={handleOpenAuth}
              />
            }
          />
          <Route
            path="/email"
            element={
              <EmailPage
                user={user}
                onOpenAuth={handleOpenAuth}
              />
            }
          />
          <Route
            path="/pricing"
            element={<PricingPage onSelectDomain={handleSelectDomain} />}
          />
          <Route
            path="/support"
            element={<SupportPage />}
          />
          <Route
            path="/policies"
            element={<PoliciesPage />}
          />

          {/* Permanent Customer Account Route & Sub-routes */}
          <Route
            path="/account"
            element={
              user ? (
                <AccountLayout user={user} />
              ) : (
                <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
                  <div className="p-8 bg-white border border-[#FFEED9] rounded-3xl shadow-sm space-y-4">
                    <h2 className="text-xl font-bold text-ink">Sign In to Your Account</h2>
                    <p className="text-xs text-ink-500 leading-relaxed">
                      Access your domain portfolio, DNS zone editor, web hosting accounts, and mailboxes.
                    </p>
                    <button
                      onClick={() => handleOpenAuth('login', '/account')}
                      className="w-full py-3 bg-cobalt hover:bg-cobalt-hover text-white text-xs font-bold rounded-xl transition-all shadow-xs"
                    >
                      Sign in to Nile Space
                    </button>
                    <button
                      onClick={() => handleOpenAuth('signup', '/account')}
                      className="w-full py-2.5 bg-white border border-[#FFEED9] hover:bg-cream-100 text-ink text-xs font-semibold rounded-xl transition-all"
                    >
                      Create a new account
                    </button>
                  </div>
                </div>
              )
            }
          >
            <Route index element={<OverviewTab />} />
            <Route path="domains" element={<DomainsTab />} />
            <Route path="domains/:id" element={<DomainDetailPage user={user} />} />
            <Route path="hosting" element={<HostingTab user={user} />} />
            <Route path="email" element={<EmailTab user={user} />} />
            <Route path="billing" element={<BillingTab />} />
            <Route path="support" element={<SupportTab />} />
          </Route>

          {/* Internal Staff Operations Portal */}
          <Route
            path="/staff"
            element={
              <StaffPortalPage
                user={user}
                onAuthSuccess={handleAuthSuccess}
              />
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Customer Footer */}
      <Footer />

      {/* Persistent Floating Support Help Launcher */}
      <HelpLauncher
        user={user}
        onOpenAuth={handleOpenAuth}
      />

      {/* Domain Checkout Modal */}
      {isCheckoutOpen && selectedDomain && (
        <CheckoutModal
          selectedDomain={selectedDomain}
          user={user}
          onClose={() => setIsCheckoutOpen(false)}
          onOpenAuth={handleOpenAuth}
          onComplete={() => {
            setIsCheckoutOpen(false);
            navigate('/account/domains');
          }}
        />
      )}

      {/* Auth Modal */}
      {isAuthOpen && (
        <AuthModal
          initialMode={authMode}
          selectedDomain={selectedDomain}
          onClose={() => setIsAuthOpen(false)}
          onAuthSuccess={handleAuthSuccess}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
