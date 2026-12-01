import { ImageResponse } from 'next/og';

// Generated at build time rather than shipped as a PNG, so the strapline and
// the palette stay in sync with the site. No custom font is loaded on purpose:
// @vercel/og's built-in face always renders, and a fetch for Archivo here would
// be one more thing that can fail during a deploy.
export const alt = 'Food4All India — surplus food, rescued before it spoils';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          // rescue.deep → rescue.green, from tailwind.config.ts
          background: 'linear-gradient(135deg, #06251C 0%, #0C3F2E 62%, #15543E 100%)',
          padding: '72px 80px',
          fontFamily: 'sans-serif',
          color: '#FBF9F3',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div
            style={{
              width: 18,
              height: 18,
              borderRadius: 999,
              background: '#F5B312',
            }}
          />
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: -0.5 }}>food4all.</div>
          <div style={{ fontSize: 20, letterSpacing: 6, color: '#C9D4CE' }}>INDIA</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div
            style={{
              fontSize: 82,
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: -2,
              maxWidth: 940,
            }}
          >
            Surplus food, rescued before it spoils.
          </div>
          <div style={{ fontSize: 30, lineHeight: 1.4, color: '#C9D4CE', maxWidth: 880 }}>
            Donors and verified NGOs, connected for direct collection — with QR batch tracking and a
            recorded handover.
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ height: 4, width: 96, background: '#F5B312', borderRadius: 999 }} />
          <div style={{ fontSize: 24, color: '#C9D4CE', letterSpacing: 1 }}>food4all.tech</div>
        </div>
      </div>
    ),
    size,
  );
}
