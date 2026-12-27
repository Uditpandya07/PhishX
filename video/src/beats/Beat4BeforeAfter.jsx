import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../theme';

const LEGACY_ROWS = [
  'Domain-only blocklists miss newly registered subdomains',
  'Blind to compromised paths (e.g. /loads/newZoho/newzoho1.html)',
  'Ignores free-hosting abuse (ucoz.com, 000webhostapp.com)',
  'No email address DNS/MX or breach exposure context',
  'Opaque block screens with zero explanation for users',
];

const PHISHX_ROWS = [
  '22 stateless lexical + kit features (0.032 ms extraction)',
  'Catches brand_in_subdomain_or_path (P=0.9409 on newZoho kit)',
  'Flags free-hosting kits (P=0.7751 on ucoz.com/fb/confirm.html)',
  'Phyloc checks DNS/MX + Kickbox + EmailRep + LeakCheck + XON',
  'Gemini Live AI explains triggered risk flags in plain English',
];

export const Beat4BeforeAfter = () => {
  const frame = useCurrentFrame(); // 0..330 (15.0s..20.5s)
  const { fps } = useVideoConfig();

  const leftSpring = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const rightSpring = spring({ frame: Math.max(0, frame - 14), fps, config: { damping: 18, stiffness: 120 } });

  const leftX = interpolate(leftSpring, [0, 1], [-80, 0]);
  const rightX = interpolate(rightSpring, [0, 1], [80, 0]);

  return (
    <AbsoluteFill
      style={{
        background: THEME.bgDark,
        fontFamily: THEME.fontSans,
        padding: '74px 96px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <div style={{ color: THEME.emerald, fontSize: 17, fontWeight: 700, letterSpacing: '0.06em', marginBottom: 10 }}>
            BEFORE VS. AFTER
          </div>
          <h2 style={{ margin: 0, fontSize: 58, fontWeight: 800, color: THEME.textLight, letterSpacing: '-0.03em' }}>
            Why PhishX + Phyloc beats static filters
          </h2>
        </div>
        <div style={{ fontFamily: THEME.fontMono, fontSize: 17, color: THEME.textMuted }}>
          Evaluated on 101,439 untouched test URLs (77.5% Safe / 22.5% Phish)
        </div>
      </div>

      {/* 2-Panel Split Comparison */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32, flex: 1, marginTop: 34 }}>
        {/* Left: Legacy */}
        <div
          style={{
            transform: `translateX(${leftX}px)`,
            background: 'rgba(244, 63, 94, 0.06)',
            border: '1px solid rgba(244, 63, 94, 0.3)',
            borderRadius: 24,
            padding: '38px 36px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <span style={{ color: '#fda4af', fontSize: 28, fontWeight: 800 }}>Legacy Static Filters</span>
              <span style={{ fontFamily: THEME.fontMono, fontSize: 15, color: THEME.rose, fontWeight: 700 }}>
                BLIND SPOTS
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {LEGACY_ROWS.map((row, idx) => {
                const op = interpolate(frame, [16 + idx * 14, 30 + idx * 14], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });
                return (
                  <div
                    key={row}
                    style={{
                      opacity: op,
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 14,
                      padding: '15px 18px',
                      background: 'rgba(2, 6, 23, 0.55)',
                      borderRadius: 14,
                      border: '1px solid rgba(244, 63, 94, 0.18)',
                    }}
                  >
                    <span style={{ color: THEME.rose, fontWeight: 800, fontSize: 20 }}>✕</span>
                    <span style={{ color: '#e2e8f0', fontSize: 20, lineHeight: 1.4 }}>{row}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ marginTop: 20, fontSize: 16, color: '#fda4af', fontFamily: THEME.fontMono }}>
            Result: Zero-day phishing kits pass until reported hours later
          </div>
        </div>

        {/* Right: PhishX + Phyloc */}
        <div
          style={{
            transform: `translateX(${rightX}px)`,
            background: 'rgba(74, 222, 128, 0.06)',
            border: '1px solid rgba(74, 222, 128, 0.35)',
            borderRadius: 24,
            padding: '38px 36px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <span style={{ color: THEME.emerald, fontSize: 28, fontWeight: 800 }}>PhishX + Phyloc</span>
              <span style={{ fontFamily: THEME.fontMono, fontSize: 15, color: THEME.emerald, fontWeight: 700 }}>
                6.34 MB · PR-AUC 0.861
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {PHISHX_ROWS.map((row, idx) => {
                const op = interpolate(frame, [24 + idx * 14, 38 + idx * 14], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });
                return (
                  <div
                    key={row}
                    style={{
                      opacity: op,
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 14,
                      padding: '15px 18px',
                      background: 'rgba(2, 6, 23, 0.65)',
                      borderRadius: 14,
                      border: '1px solid rgba(74, 222, 128, 0.22)',
                    }}
                  >
                    <span style={{ color: THEME.emerald, fontWeight: 800, fontSize: 20 }}>✓</span>
                    <span style={{ color: THEME.textLight, fontSize: 20, lineHeight: 1.4 }}>{row}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ marginTop: 20, fontSize: 16, color: THEME.emerald, fontFamily: THEME.fontMono }}>
            Result: Structural URL + multi-API email verification in one flow
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
