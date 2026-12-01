import { useEffect, useState } from 'react';
import { db } from './data';
import { Icon } from './Icon';

const stages = [
  { name: 'Packed', time: '7:10 PM', by: 'Sample wedding venue', count: '48 veg servings packed' },
  { name: 'Collected', time: '7:45 PM', by: 'Sample community NGO', count: '48 servings collected' },
  { name: 'Reported', time: '8:30 PM', by: 'Sample community NGO', count: '46 people reached' },
] as const;

type PublicImpact = {
  meals_served?: number | null;
  partner_ngos?: number | null;
  active_volunteers?: number | null;
};

export default function BatchWelcome({ onSignIn }: { onSignIn: () => void }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [impact, setImpact] = useState<PublicImpact | null>(null);
  const stage = stages[selected ?? 2];

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await db.rpc('public_impact').single();
        if (active && !res.error && res.data) {
          setImpact(res.data as PublicImpact);
        }
      } catch {
        /* Leave metrics absent if offline or unavailable. */
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="batch-welcome" aria-labelledby="welcome-title">
      <div className="welcome-copy">
        <span className="welcome-kicker">
          <i aria-hidden="true" />
          FOOD4ALL INDIA · EVERY MEAL MATTERS
        </span>
        <h1 id="welcome-title">
          FOOD TO
          <br />
          <em>LIFE.</em>
        </h1>
        <p>
          When the celebration ends, a new story begins. Connect vegetarian surplus food with
          verified NGOs before it spoils.
        </p>
        <button className="primary welcome-signin" type="button" onClick={onSignIn}>
          <span>Sign in to workspace</span>
          <Icon name="arrow" />
        </button>
        <p className="welcome-access-note">
          Donor and NGO access is currently restricted; partner verification is required.
        </p>

        {impact && (
          <div className="welcome-metrics" aria-label="Recorded community impact">
            <div>
              <strong>{Number(impact.meals_served ?? 0).toLocaleString('en-IN')}</strong>
              <span>Servings recorded</span>
            </div>
            <div>
              <strong>{Number(impact.partner_ngos ?? 0).toLocaleString('en-IN')}</strong>
              <span>NGOs in handovers</span>
            </div>
            <div>
              <strong>{Number(impact.active_volunteers ?? 0).toLocaleString('en-IN')}</strong>
              <span>Volunteers</span>
            </div>
          </div>
        )}
      </div>

      <section className="receipt-scanner" aria-label="Food Batch Passport demo">
        <div className="receipt-viewfinder">
          <i className="corner top-left" aria-hidden="true" />
          <i className="corner top-right" aria-hidden="true" />
          <i className="corner bottom-left" aria-hidden="true" />
          <i className="corner bottom-right" aria-hidden="true" />
          <div className="batch-paper">
            <div className="receipt-top">
              <div className="receipt-glyph">
                <Icon name="scan" />
              </div>
              <span className="receipt-stamp" key={stage.name}>
                {stage.name}
              </span>
            </div>
            <span className="receipt-eyebrow">✳ FOOD4ALL INDIA · SAMPLE PASSPORT</span>
            <h2>FOOD BATCH PASSPORT.</h2>
            <p className="receipt-id">Demo batch · F4A-IND-0342</p>
            <div className="receipt-detail-slot" id="demo-stage" aria-live="polite">
              {selected === null ? (
                <p className="receipt-hint">Tap a handover step below to inspect its QR trail.</p>
              ) : (
                <dl className="receipt-details" key={stage.name}>
                  <div>
                    <dt>Recorded by</dt>
                    <dd>{stage.by}</dd>
                  </div>
                  <div>
                    <dt>{stage.time} · Example</dt>
                    <dd>{stage.count}</dd>
                  </div>
                </dl>
              )}
            </div>
          </div>
          {selected !== null && (
            <span className="receipt-scanline" key={selected} aria-hidden="true" />
          )}
        </div>
        <div className="receipt-track" role="group" aria-label="Demo batch steps">
          {stages.map(({ name }, index) => (
            <button
              key={name}
              type="button"
              aria-controls="demo-stage"
              aria-pressed={selected === index}
              data-current={stage.name === name}
              onClick={() => setSelected(index)}
            >
              <span aria-hidden="true" />
              {name}
            </button>
          ))}
        </div>
      </section>
    </section>
  );
}
