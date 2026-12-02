import type { Metadata } from 'next';
import FoodPassport from '@/components/FoodPassport';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Food passport demo',
  description:
    'See how a Food4All India batch records its journey from kitchen to plate — a live demo of the food passport.',
  alternates: { canonical: '/passport-demo' },
  openGraph: {
    title: 'Food passport demo · Food4All India',
    description:
      'See how a Food4All India batch records its journey from kitchen to plate — a live demo of the food passport.',
    url: '/passport-demo',
  },
  twitter: {
    title: 'Food passport demo · Food4All India',
    description:
      'See how a Food4All India batch records its journey from kitchen to plate — a live demo of the food passport.',
  },
};

export default function PassportDemo(){return <div className="passport-demo-page"><div><Link href="/">â† Back to Food4All India</Link><p>INTERACTIVE PRODUCT DEMO</p><h1>Every meal has a story.<br/>This is how you follow it.</h1><p>This fictional batch demonstrates a QR journey. Select Packed, Collected or Served to explore the record. No donation is created or changed.</p></div><FoodPassport standalone/></div>;}
