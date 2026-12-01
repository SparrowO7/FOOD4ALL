import type { Metadata } from 'next';
import Link from 'next/link';
import AuthFrame from '@/components/AuthFrame';

export const metadata: Metadata = {
  title: 'Request access',
  description:
    'Food4All India is invitation-only while the pilot runs. Request access as a food donor or as a verified NGO.',
  robots: { index: false, follow: true },
};

export default function SignupPage() {
  return <AuthFrame signup><div className="auth-form-panel p-7">
    <p className="eyebrow">PRIVATE PILOT</p>
    <h1 className="mt-3 font-display text-2xl font-extrabold dark:text-white">Access by invitation</h1>
    <p role="status" className="mt-5 rounded-2xl bg-amber-50 p-4 font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">You are not verified by the COMPANY</p>
    <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">Currently, only company-approved admin accounts are active. Contact Food4All India for onboarding.</p>
    <Link href="/auth/login" className="mt-6 block rounded-full bg-brand-600 px-5 py-3 text-center font-bold text-white">Admin sign in</Link>
  </div></AuthFrame>;
}
