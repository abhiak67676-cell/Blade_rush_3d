import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, HelpCircle, ShieldCheck, Mail, Lock, LogIn, UserPlus } from 'lucide-react';
import {
  firebaseEmailLogin,
  firebaseEmailRegister,
  firebaseGoogleLogin,
} from '../game/firebaseAuth';
import { type GuestAuthSession } from '../game/guestAuth';
import { GuideBenModal } from './GuideBenModal';

interface GuestAuthModalProps {
  onAuthenticated: (session: GuestAuthSession) => void;
}

export function GuestAuthModal({ onAuthenticated }: GuestAuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid Gmail / email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      const session =
        mode === 'register'
          ? await firebaseEmailRegister(cleanEmail, password)
          : await firebaseEmailLogin(cleanEmail, password);
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Firebase authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleAuth = async () => {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      const session = await firebaseGoogleLogin();
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4"
      data-testid="firebase-auth-gate"
    >
      <div className="w-full max-w-md rounded-2xl border border-cyan-400/40 bg-slate-950/96 p-6 text-white shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
        <div className="flex items-center gap-3 pb-4 border-b border-white/10">
          <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-400/45 flex items-center justify-center shrink-0">
            <Mail className="w-6 h-6 text-cyan-300" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-wide text-cyan-200 leading-tight">
              Blade Arena 3D
            </h1>
            <p className="text-xs text-slate-300">
              Sign in with your Gmail or Firebase account to sync progress
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-2 mt-4 p-1 rounded-xl bg-slate-900 border border-white/10">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-cyan-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Register</span>
          </button>
        </div>

        {/* Google OAuth Button */}
        <button
          type="button"
          disabled={busy}
          onClick={handleGoogleAuth}
          className="mt-4 w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer shadow disabled:opacity-50"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.19v3.15C3.17 21.32 7.25 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.19C.43 8.1 0 9.99 0 12s.43 3.9 1.19 5.42l4.09-3.15z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.25 0 3.17 2.68 1.19 6.58l4.09 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
            />
          </svg>
          <span>Continue with Google / Gmail</span>
        </button>

        <div className="flex items-center my-3 text-[11px] text-slate-500 uppercase tracking-widest font-mono-num">
          <div className="flex-1 border-t border-white/10" />
          <span className="px-2">or email</span>
          <div className="flex-1 border-t border-white/10" />
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-slate-200">Gmail / Email Address</span>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="email"
                required
                autoFocus
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="yourname@gmail.com"
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-slate-200">Password</span>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-slate-900 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-white cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </label>

          {error && (
            <div
              className="px-3 py-2 rounded-lg bg-red-950/80 border border-red-400/50 text-xs text-red-200"
              role="alert"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className={`mt-1 w-full py-2.5 rounded-xl font-display text-sm font-bold tracking-wide transition-colors cursor-pointer disabled:opacity-60 ${
              mode === 'register'
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
            }`}
          >
            {busy
              ? 'Authenticating...'
              : mode === 'register'
                ? 'Register with Gmail & Play'
                : 'Sign In with Gmail'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="mt-3 w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-cyan-950/60 hover:bg-cyan-900/70 border border-cyan-400/40 text-xs font-bold text-cyan-200 transition-colors cursor-pointer"
        >
          <HelpCircle className="w-4 h-4 text-cyan-300" />
          <span>Guide Ben · Controls &amp; Tips (All Devices)</span>
        </button>

        <div className="mt-3 pt-3 border-t border-white/10 flex items-start gap-2 text-[11px] text-slate-400 leading-snug">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            Secured by Firebase Authentication. Sign in with your Gmail to sync your coins, weapon skins, and progression across all devices.
          </span>
        </div>
      </div>

      {guideOpen && <GuideBenModal onClose={() => setGuideOpen(false)} />}
    </div>
  );
}
