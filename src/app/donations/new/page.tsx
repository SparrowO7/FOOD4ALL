import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import DonationForm from '@/components/DonationForm';

export const metadata: Metadata = {
  title: 'Create a donation',
  description: 'List surplus food for collection by a verified NGO: quantity, freshness window and pickup details.',
  robots: { index: false, follow: false },
};

export default async function NewDonationPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-black">Create a donation (draft)</h1>
      <p className="text-sm text-slate-600">Save as draft, then publish when ready. Publish requires <code>best_before</code> in the future.</p>
      <DonationForm />
    </div>
  );
}
