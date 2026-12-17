import React, { useState } from 'react';
import { X, User, Mail, Lock, Phone, MapPin, Loader2, Check } from 'lucide-react';
import { apiRequest, setStoredToken, setStoredUser } from '../api';

export default function AuthModal({
  initialMode = 'login',
  selectedDomain,
  onClose,
  onAuthSuccess,
}) {
  const [mode, setMode] = useState(initialMode); // 'login' or 'signup'
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    full_name: '',
    phone: '+2348012345678',
    city: 'Lagos',
    state: 'Lagos',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload = mode === 'login'
        ? { email: formData.email, password: formData.password }
        : {
            email: formData.email,
            password: formData.password,
            full_name: formData.full_name,
            phone: formData.phone,
            city: formData.city,
            state: formData.state,
          };

      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (data.token && data.user) {
        setStoredToken(data.token);
        setStoredUser(data.user);
        onAuthSuccess(data.user);
        onClose();
      } else {
        setError(data.message || 'Authentication failed');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-cream rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-[#FFEED9] overflow-hidden my-8">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#FFEED9]">
          <div>
            <h3 className="text-xl font-bold text-ink">
              {mode === 'login' ? 'Sign in to Nile Space' : 'Create Nile Space Account'}
            </h3>
            <p className="text-xs text-ink-500 mt-0.5">
              {mode === 'login'
                ? 'Access your domains and manage nameservers.'
                : 'Direct domain account. No Nile store required.'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-ink-400 hover:text-ink hover:bg-[#FFEED9]/80 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Selected Domain reminder banner if preserving */}
        {selectedDomain && (
          <div className="mt-4 p-3 bg-cobalt-50 border border-cobalt-100 rounded-2xl flex items-center justify-between text-xs">
            <span className="text-ink-600">Preserved Domain:</span>
            <span className="font-extrabold text-cobalt">{selectedDomain.domain}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium">
              {error}
            </div>
          )}

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-ink-600 mb-1">Full Name</label>
              <div className="relative flex items-center">
                <User className="w-4 h-4 text-ink-400 absolute left-3" />
                <input
                  type="text"
                  required
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  placeholder="e.g. Babatunde Fashola"
                  className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#FFEED9] rounded-xl text-xs text-ink focus:outline-none focus:border-cobalt font-medium"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-ink-600 mb-1">Email Address</label>
            <div className="relative flex items-center">
              <Mail className="w-4 h-4 text-ink-400 absolute left-3" />
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="name@business.ng"
                className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#FFEED9] rounded-xl text-xs text-ink focus:outline-none focus:border-cobalt font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-600 mb-1">Password</label>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-ink-400 absolute left-3" />
              <input
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#FFEED9] rounded-xl text-xs text-ink focus:outline-none focus:border-cobalt font-medium"
              />
            </div>
          </div>

          {mode === 'signup' && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-ink-600 mb-1">Phone</label>
                <div className="relative flex items-center">
                  <Phone className="w-3.5 h-3.5 text-ink-400 absolute left-2.5" />
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full pl-8 pr-2 py-2.5 bg-white border border-[#FFEED9] rounded-xl text-xs text-ink focus:outline-none focus:border-cobalt font-medium"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-600 mb-1">City</label>
                <div className="relative flex items-center">
                  <MapPin className="w-3.5 h-3.5 text-ink-400 absolute left-2.5" />
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full pl-8 pr-2 py-2.5 bg-white border border-[#FFEED9] rounded-xl text-xs text-ink focus:outline-none focus:border-cobalt font-medium"
                  />
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-cobalt hover:bg-cobalt-hover active:bg-cobalt-dark text-white font-bold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{mode === 'login' ? 'Signing in…' : 'Creating Account…'}</span>
              </>
            ) : (
              <span>{mode === 'login' ? 'Sign in' : 'Create Account & Continue'}</span>
            )}
          </button>
        </form>

        <div className="mt-5 text-center text-xs text-ink-600">
          {mode === 'login' ? (
            <p>
              Don't have a domain account yet?{' '}
              <button
                type="button"
                onClick={() => { setMode('signup'); setError(''); }}
                className="text-cobalt font-bold hover:underline"
              >
                Create one now
              </button>
            </p>
          ) : (
            <p>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); }}
                className="text-cobalt font-bold hover:underline"
              >
                Sign in
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
