'use client';
import { useState } from 'react';
import Link from 'next/link';
import AuthFrame from '@/components/AuthFrame';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState<'admin' | 'donor' | 'ngo'>('admin');
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (role !== 'admin') { setMsg('You are not verified by the COMPANY'); return; }
    setLoading(true); setMsg(null);
    try {
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { setMsg(error.message); return; }
    const { data: profile, error: profileError } = await supabase.from('profiles').select('role').eq('id', data.user.id).single();
    if (profileError || profile?.role !== 'admin') {
      await supabase.auth.signOut();
      setMsg('You are not verified by the COMPANY');
      return;
    }
    const next = new URLSearchParams(window.location.search).get('next');
    const destination = next?.startsWith('/') && !next.startsWith('//') && !next.includes('\\') ? next : '/dashboard';
    router.push(destination); router.refresh();
    setLoading(false);
    } catch { setMsg('Connection interrupted. Please try again.'); } finally { setLoading(false); }
  }
  return (
    <AuthFrame>
      <div className="auth-form-panel">
                <div className="p-7">
          <h1 className="font-display text-2xl font-extrabold tracking-tight dark:text-white">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Private pilot · Company-approved admin access.</p>
          <div className="mt-5 grid grid-cols-3 gap-2" role="group" aria-label="Account type">
            {([['donor', 'Lawn / donor'], ['ngo', 'NGO'], ['admin', 'Admin']] as const).map(([value, label]) => <button key={value} type="button" disabled={loading} aria-pressed={role === value} onClick={() => { setRole(value); setMsg(null); }} className={`rounded-full border px-2 py-2 text-sm font-bold ${role === value ? 'bg-brand-600 text-white' : 'dark:border-white/20'}`}>{label}</button>)}
          </div>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            {role === 'admin' ? <>
            <label className="block"><span className="text-sm font-bold dark:text-slate-200">Email</span><input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" required placeholder="you@example.com" className="mt-1.5 w-full rounded-2xl border bg-white px-3.5 py-2.5 text-sm shadow-soft focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100 dark:border-white/10 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" /></label>
            <label className="block"><span className="text-sm font-bold dark:text-slate-200">Password</span><input value={password} onChange={(e) => setPassword(e.target.value)} type="password" autoComplete="current-password" required className="mt-1.5 w-full rounded-2xl border bg-white px-3.5 py-2.5 text-sm shadow-soft focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100 dark:border-white/10 dark:bg-slate-800 dark:text-white" /></label>
            </> : <p role="status" className="rounded-2xl bg-amber-50 p-3 font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">You are not verified by the COMPANY</p>}
            {msg && <p role="status" className="rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-200">{msg}</p>}
            <button disabled={loading} className="w-full rounded-full bg-slate-900 py-3 font-extrabold text-white shadow-soft hover:bg-black disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100">{loading ? 'Signing in…' : 'Sign in'}</button>
          </form>
          <p className="mt-4 text-center text-sm text-slate-600 dark:text-slate-400">Access by invitation only. <Link href="/auth/signup" className="font-extrabold text-brand-700 hover:underline dark:text-brand-400">Onboarding information</Link></p>
        </div>
      </div>
    </AuthFrame>
  );
}
