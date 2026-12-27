import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../theme';

const PLATFORMS = [
  { name: 'Web Dashboard (/)', desc: 'URL Scanner + Scan History + Live AI Chat', color: THEME.emerald },
  { name: 'Phyloc (/phyloc)', desc: 'Standalone Email Threat Intelligence + Bulk Jobs', color: THEME.sky },
  { name: 'Chromium Extension', desc: '15-day OTP trial + one-click toolbar URL check', color: THEME.cyan },
  { name: 'SecOps Webhooks', desc: 'Slack, Microsoft Teams & Discord phishing alerts', color: '#a855f7' },
];

export const Beat5Ecosystem = () => {
  const frame = useCurrentFrame(); // 0..300 (20.5s..25.5s)
  const { fps } = useVideoConfig();

  const panelSpring = spring({ frame, fps, config: { damping: 18, stiffness: 115 } });
  const rotY = interpolate(frame, [0, 300], [-8, -3]);
  const scale = interpolate(panelSpring, [0, 1], [0.94, 1]);

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 80% 70%, rgba(56, 189, 248, 0.14), transparent 55%), ${THEME.bgDark}`,
        fontFamily: THEME.fontSans,
        padding: '74px 96px',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 56,
      }}
    >
      {/* Left: Supported Platforms */}
      <div style={{ width: 640 }}>
        <div style={{ color: THEME.sky, fontSize: 17, fontWeight: 700, letterSpacing: '0.06em', marginBottom: 12 }}>
          COMPLETE WORKFLOW
        </div>
        <h2 style={{ margin: '0 0 18px 0', fontSize: 56, fontWeight: 800, color: THEME.textLight, letterSpacing: '-0.03em', lineHeight: 1.08 }}>
          Ready across every surface today.
        </h2>
        <p style={{ margin: '0 0 34px 0', fontSize: 23, color: THEME.textMuted, lineHeight: 1.45 }}>
          Start with 1 free guest URL scan and 1 free Phyloc email lookup—no sign-up required.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {PLATFORMS.map((p, i) => {
            const s = spring({ frame: Math.max(0, frame - i * 14), fps, config: { damping: 16, stiffness: 130 } });
            const tx = interpolate(s, [0, 1], [-40, 0]);
            const op = interpolate(frame, [i * 14, i * 14 + 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <div
                key={p.name}
                style={{
                  opacity: op,
                  transform: `translateX(${tx}px)`,
                  background: 'rgba(15, 23, 42, 0.85)',
                  border: `1px solid ${THEME.borderDark}`,
                  borderLeft: `4px solid ${p.color}`,
                  borderRadius: 14,
                  padding: '16px 20px',
                }}
              >
                <div style={{ fontSize: 21, fontWeight: 700, color: THEME.textLight, marginBottom: 4 }}>{p.name}</div>
                <div style={{ fontSize: 17, color: THEME.textMuted }}>{p.desc}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: 3D-Tilted Phyloc + Dashboard Portal Preview */}
      <div style={{ flex: 1, perspective: 1600, display: 'flex', justifyContent: 'center' }}>
        <div
          style={{
            width: 960,
            background: '#0b1224',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: 24,
            padding: 32,
            boxShadow: '0 40px 90px rgba(0, 0, 0, 0.65)',
            transform: `scale(${scale}) rotateY(${rotY}deg) rotateX(3deg)`,
            display: 'flex',
            flexDirection: 'column',
            gap: 22,
          }}
        >
          {/* Phyloc Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${THEME.borderDark}`, paddingBottom: 16 }}>
            <div>
              <div style={{ fontSize: 24, fontWeight: 800, color: THEME.sky }}>Phyloc Email Intelligence</div>
              <div style={{ fontSize: 15, color: THEME.textMuted, fontFamily: THEME.fontMono }}>
                https://phishx-app.vercel.app/phyloc
              </div>
            </div>
            <div style={{ background: 'rgba(74, 222, 128, 0.14)', border: '1px solid rgba(74, 222, 128, 0.4)', color: THEME.emerald, padding: '8px 16px', borderRadius: 10, fontWeight: 700, fontSize: 16 }}>
              Trust Score: 15 / 100 · Critical Risk
            </div>
          </div>

          {/* 3-card Phyloc telemetry */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            <div style={{ background: '#020617', border: `1px solid ${THEME.borderDark}`, borderRadius: 14, padding: 18 }}>
              <div style={{ fontSize: 14, color: THEME.textMuted, marginBottom: 6 }}>DISPOSABLE CHECK</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: THEME.rose }}>Detected</div>
              <div style={{ fontSize: 14, color: THEME.textMuted, marginTop: 6, fontFamily: THEME.fontMono }}>Kickbox Open API</div>
            </div>
            <div style={{ background: '#020617', border: `1px solid ${THEME.borderDark}`, borderRadius: 14, padding: 18 }}>
              <div style={{ fontSize: 14, color: THEME.textMuted, marginBottom: 6 }}>DNS / MX RECORDS</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: THEME.amber }}>Unverified</div>
              <div style={{ fontSize: 14, color: THEME.textMuted, marginTop: 6, fontFamily: THEME.fontMono }}>dnspython · 2s</div>
            </div>
            <div style={{ background: '#020617', border: `1px solid ${THEME.borderDark}`, borderRadius: 14, padding: 18 }}>
              <div style={{ fontSize: 14, color: THEME.textMuted, marginBottom: 6 }}>BREACH EXPOSURE</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: THEME.sky }}>LeakCheck + XON</div>
              <div style={{ fontSize: 14, color: THEME.textMuted, marginTop: 6, fontFamily: THEME.fontMono }}>EmailRep + Pastes</div>
            </div>
          </div>

          {/* Webhook + CyberPulse strip */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div style={{ background: 'rgba(168, 85, 247, 0.08)', border: '1px solid rgba(168, 85, 247, 0.28)', borderRadius: 14, padding: 18 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#d8b4fe', marginBottom: 6 }}>SECOPS WEBHOOK ALERT</div>
              <div style={{ fontSize: 15, color: THEME.textMuted, fontFamily: THEME.fontMono }}>
                POST hooks.slack.com · Phishing verdict + AI summary
              </div>
            </div>
            <div style={{ background: 'rgba(6, 182, 212, 0.08)', border: '1px solid rgba(6, 182, 212, 0.28)', borderRadius: 14, padding: 18 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#67e8f9', marginBottom: 6 }}>CYBERPULSE FEED</div>
              <div style={{ fontSize: 15, color: THEME.textMuted, fontFamily: THEME.fontMono }}>
                GET /api/v1/news/ · Cached security stories
              </div>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
