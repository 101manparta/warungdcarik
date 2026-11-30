import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Lock, LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_LOGO_ASSET } from '../../context/RestaurantContext';

export const AdminLoginPage: React.FC = () => {
  const {
    user,
    isAuthReady,
    isAdmin,
    authError,
    clearAuthError,
    signInWithEmail,
    signInWithGoogle,
    logout,
  } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthReady && user && isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [isAuthReady, user, isAdmin, navigate]);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const ok = await signInWithEmail(email, password);
    setSubmitting(false);
    if (ok) {
      navigate('/admin', { replace: true });
    }
  };

  const handleGoogleLogin = async () => {
    setSubmitting(true);
    await signInWithGoogle();
    setSubmitting(false);
  };

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-white/60" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080808] text-white flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs text-[#B8B8B8] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Website Restoran</span>
        </Link>

        <div className="liquid-glass rounded-3xl p-7 sm:p-9 space-y-6">
          <div className="flex items-center gap-3.5">
            <span className="w-11 h-11 rounded-full bg-white p-0.5 overflow-hidden border border-white/25 shrink-0">
              <img
                src={DEFAULT_LOGO_ASSET}
                alt="Warung D’carik Soeper"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover rounded-full"
              />
            </span>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                Dashboard Admin
              </h1>
              <p className="text-xs text-[#B8B8B8]">Warung D’carik Soeper · Sanur Kaja</p>
            </div>
          </div>

          {user && !isAdmin ? (
            <div className="p-5 rounded-2xl border border-rose-400/30 bg-rose-500/10 space-y-4">
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h2 className="text-sm font-semibold text-white">Akses Ditolak</h2>
                  <p className="text-xs text-[#B8B8B8] leading-relaxed">
                    Akun <span className="text-white">{user.email}</span> tidak memiliki izin peran ADMIN atau email belum terverifikasi.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs font-medium text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar & Ganti Akun</span>
              </button>
            </div>
          ) : (
            <>
              <form onSubmit={handleEmailSubmit} className="space-y-4">
                <div>
                  <label htmlFor="admin-email" className="block text-xs text-[#B8B8B8] mb-1.5">
                    Email Admin
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      clearAuthError();
                      setEmail(e.target.value);
                    }}
                    placeholder="admin@domain.com"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-white/45"
                  />
                </div>

                <div>
                  <label htmlFor="admin-password" className="block text-xs text-[#B8B8B8] mb-1.5">
                    Kata Sandi
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      clearAuthError();
                      setPassword(e.target.value);
                    }}
                    placeholder="••••••••"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#151515] border border-white/15 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-white/45"
                  />
                </div>

                {authError && (
                  <div className="p-3.5 rounded-xl border border-rose-400/30 bg-rose-500/10 text-xs text-rose-200 leading-relaxed">
                    {authError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-[#080808] text-sm font-semibold hover:bg-white/90 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                  <span>Masuk dengan Email</span>
                </button>
              </form>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-white/10" />
                <span className="shrink mx-3 text-[11px] uppercase tracking-wider text-[#B8B8B8]">
                  atau
                </span>
                <div className="flex-grow border-t border-white/10" />
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleLogin}
                className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl border border-white/20 bg-white/5 text-sm font-medium text-white hover:bg-white/10 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <span>Masuk dengan Akun Google Admin</span>
              </button>

              <p className="text-[11px] text-[#B8B8B8]/80 leading-relaxed text-center">
                Pendaftaran admin publik dinonaktifkan demi keamanan. Akun admin pertama dikelola melalui Firebase Console.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
