import type { Metadata } from 'next';
import Link from 'next/link';
import PageIntro from '@/components/PageIntro';

// A plain, readable guide page aimed at the search "food donation". It only
// states what the platform actually does (see the home page journey); no
// invented cities, partner names or numbers.

const TITLE = 'Food donation in India — donate surplus food safely';
const DESCRIPTION =
  'How to donate surplus food in India: what food can be donated, how a verified NGO collects it, and how Food4All India tracks every food donation from pickup to handover.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords: [
    'food donation',
    'food donation India',
    'donate food',
    'donate surplus food',
    'food donation NGO',
    'wedding food donation',
    'leftover food donation',
  ],
  alternates: { canonical: '/food-donation' },
  openGraph: { title: TITLE, description: DESCRIPTION, url: '/food-donation' },
  twitter: { title: TITLE, description: DESCRIPTION },
};

const STEPS = [
  {
    n: '01',
    title: 'Record the food batch',
    body: 'The donor — a lawn, banquet hall, caterer or household — records what was cooked, roughly how much, and a safe pickup window.',
  },
  {
    n: '02',
    title: 'A verified NGO claims it',
    body: 'A verified NGO claims the batch. Pickup details unlock only for that organisation, so it can collect the food directly from the donor.',
  },
  {
    n: '03',
    title: 'A QR scan closes the loop',
    body: 'Each batch carries a QR code. At handover the NGO scans it and records where the food was served and how many people it reached.',
  },
];

const ACCEPTED = [
  'Freshly cooked vegetarian food, kept covered and at a safe temperature',
  'Food that can be collected within its safe pickup window',
  'Packed or sealed food that is within its use-by date',
];

const NOT_ACCEPTED = [
  'Non-vegetarian food (Food4All handles vegetarian food only)',
  'Food that has been served on plates or left uncovered',
  'Food that smells, looks or tastes off, or is past its use-by date',
];

const FAQS = [
  {
    q: 'How can I donate food in India?',
    a: 'Record the surplus food on Food4All India with its quantity and a pickup window. A verified NGO claims it and collects it directly from you, and the handover is recorded against the batch QR.',
  },
  {
    q: 'Can I donate leftover food from a wedding or party?',
    a: 'Yes, if it is vegetarian, was never served on plates, and has been kept covered and at a safe temperature. Record it as soon as the event ends so an NGO can collect it inside the safe window.',
  },
  {
    q: 'Which food cannot be donated?',
    a: 'Non-vegetarian food, food that was already served or left uncovered, and anything past its use-by date or showing signs of spoilage.',
  },
  {
    q: 'Who collects the donated food?',
    a: 'A verified partner NGO. Pickup details are shared only with the NGO that claims the batch, and it collects the food directly.',
  },
  {
    q: 'How do I know my food donation reached people?',
    a: 'Every batch has a QR record. When the NGO hands the food over it records where it was served and how many people were reached, so the journey of each donation stays visible.',
  },
  {
    q: 'Is there a fee to donate food?',
    a: 'No. Donors and NGOs do not pay to use Food4All India. Donor and NGO access currently requires partner verification.',
  },
];

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map(({ q, a }) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: { '@type': 'Answer', text: a },
  })),
};

export default function FoodDonationPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <PageIntro
        eyebrow="FOOD DONATION GUIDE"
        title="Food donation in India, done safely."
        description="Surplus food from a wedding, event or kitchen can still feed people — if it moves quickly and safely. This is how food donation works on Food4All India."
        action={{ href: '/auth/signup', label: 'Donate food' }}
      />

      <section className="space-y-4">
        <h2 className="text-2xl font-bold">How food donation works</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="glass rounded-2xl p-5">
              <span className="text-xs font-bold tracking-[.15em] opacity-60">{s.n} / 03</span>
              <h3 className="mt-2 font-bold">{s.title}</h3>
              <p className="mt-2 text-sm leading-6 opacity-80">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="glass rounded-2xl p-5">
          <h2 className="text-xl font-bold">Food you can donate</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 opacity-85">
            {ACCEPTED.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>
        <div className="glass rounded-2xl p-5">
          <h2 className="text-xl font-bold">Food we can’t accept</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 opacity-85">
            {NOT_ACCEPTED.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Food donation after a wedding or event</h2>
        <p className="text-sm leading-7 opacity-85">
          Indian weddings and celebrations often end with trays of untouched food. Keep the extra food covered and away
          from the serving line, and record it as soon as the event wraps up — the sooner an NGO is told, the sooner it
          can collect. Food4All India is built for exactly this handover between lawns, banquet halls and caterers and
          the NGOs that can serve the food the same day.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">For NGOs that collect food</h2>
        <p className="text-sm leading-7 opacity-85">
          Verified NGOs see food batches near them, claim the ones they can collect in time, and record each handover
          with a QR scan. Every collection becomes part of a public{' '}
          <Link href="/impact" className="underline">impact record</Link>.
        </p>
        <Link href="/auth/signup" className="food-button">Connect as an NGO<span aria-hidden>↗</span></Link>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Food donation — common questions</h2>
        <div className="space-y-3">
          {FAQS.map(({ q, a }) => (
            <details key={q} className="glass rounded-2xl p-5">
              <summary className="cursor-pointer font-bold">{q}</summary>
              <p className="mt-3 text-sm leading-7 opacity-85">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </article>
  );
}
