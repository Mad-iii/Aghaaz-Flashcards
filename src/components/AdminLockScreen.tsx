import React, { useState } from 'react';
import { Lock, ShieldCheck, ArrowLeft } from 'lucide-react';

interface AdminLockScreenProps {
  // Resolves to an error message, or null when signed in
  onSignIn: (email: string, password: string) => Promise<string | null>;
  onCancel: () => void;
}

export default function AdminLockScreen({ onSignIn, onCancel }: AdminLockScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const message = await onSignIn(email, password);
      if (message) {
        setError(message);
        setPassword('');
      }
    } catch (err) {
      console.error('Sign-in failed:', err);
      setError('Could not reach the server. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const inputClass = 'w-full px-4 py-3 text-sm bg-[#07080A] border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500';
  const labelClass = 'block text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-2 font-semibold';

  return (
    <div className="min-h-screen bg-[#07080A] flex flex-col items-center justify-center relative p-6 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(#1E293B_1px,transparent_1px)] [background-size:16px_16px] opacity-20 pointer-events-none"></div>

      <form onSubmit={handleSubmit} className="w-full max-w-md bg-[#0F1115]/90 border border-slate-800/85 backdrop-blur-md rounded-2xl p-8 relative shadow-2xl z-10">
        <div className="flex flex-col items-center text-center mb-8">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${
            error ? 'bg-rose-500/10 border-rose-500/30 text-rose-400' : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
          }`}>
            <Lock className="w-5 h-5" />
          </div>
          <h2 className="font-display text-lg font-bold text-white mt-4 tracking-tight uppercase">Aghaaz Admin</h2>
          <p className="text-xs text-slate-500 mt-1">Sign in with your Aghaaz Portal admin account</p>
        </div>

        <div className="space-y-4 mb-6">
          <div>
            <label htmlFor="admin-email" className={labelClass}>Email</label>
            <input id="admin-email" type="email" autoComplete="username" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="admin-password" className={labelClass}>Password</label>
            <input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
          </div>
          {error && <p role="alert" className="text-rose-400 text-xs">{error}</p>}
        </div>

        <div className="space-y-3">
          <button type="submit" disabled={busy} className="w-full py-3.5 rounded-xl font-mono text-[11px] uppercase tracking-wider font-bold transition-all flex items-center justify-center gap-2 cursor-pointer bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-60 disabled:cursor-wait">
            <ShieldCheck className="w-4 h-4" />
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
          <button type="button" onClick={onCancel} className="w-full py-2.5 bg-transparent border border-slate-800/60 hover:border-slate-700/80 hover:bg-slate-900/30 text-slate-400 hover:text-slate-200 rounded-xl font-mono text-[10px] uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to the client flow
          </button>
        </div>
      </form>
    </div>
  );
}
