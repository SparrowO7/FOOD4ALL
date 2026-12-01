import type { Metadata } from 'next';

// login/page.tsx is a client component, and a client component cannot export
// metadata — so the title lives in this layout instead.
export const metadata: Metadata = {
  title: 'Log in',
  description: 'Log in to Food4All India to post surplus food or to accept a collection as a verified NGO.',
  robots: { index: false, follow: true },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
