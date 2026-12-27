import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../theme';

const SCENARIO_CARDS = [
  {
    tag: 'FREE-HOSTING KIT',
    url: 'confirm-id-help.ucoz.com/fb/confirm.html',
    reason: 'Brand impersonation in path + free hosting domain',
    accent: THEME.rose,
    delay: 18,
    yOffset: -18,
    rotate: -2.2,
  },
  {
    tag: 'COMPROMISED PATH',
    url: 'eventoya.com/loads/newZoho/newzoho1.html',
    reason: 'Legitimate root domain abused to host credential kit',
    accent: THEME.amber,
    delay: 50,
    yOffset: 10,
    rotate: 1.4,
  },
  {
    tag: 'DISPOSABLE / BREACHED EMAIL',
    url: 'alert-verify@mailinator.com',
    reason: 'Disposable domain + missing corporate MX reputation',
    accent: THEME.sky,
    delay: 82,
    yOffset: 38,
    rotate: -0.8,
  },
];

export const Beat1Hook = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleSpring = spring({ frame, fps, config: { damping: 18, stiffness: 130 } });
  const titleY = interpolate(titleSpring, [0, 1], [36, 0]);
  const titleOpacity = interpolate(frame, [0, 18], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 75% 30%, rgba(244, 63, 94, 0.14), transparent 52%), radial-gradient(circle at 20% 80%, rgba(6, 182, 212, 0.12), transparent 50%), ${THEME.bgDark}`,
        fontFamily: THEME.fontSans,
        padding: '88px 110px',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 64,
      }}
    >
      {/* Left: Real-world pain point */}
      <div
        style={{
          flex: 1,
          transform: `translateY(${titleY}px)`,
          opacity: titleOpacity,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '8px 16px',
            borderRadius: 10,
            border: `1px solid rgba(244, 63, 94, 0.35)`,
            background: 'rgba(244, 63, 94, 0.1)',
            color: '#fda4af',
            fontSize: 18,
            fontWeight: 600,
            letterSpacing: '0.04em',
            marginBottom: 28,
          }}
        >
          THE EVERYDAY PHISHING GAP
        </div>

        <h1
          style={{
            margin: 0,
            color: THEME.textLight,
            fontSize: 74,
            fontWeight: 800,
            lineHeight: 1.06,
            letterSpacing: '-0.03em',
          }}
        >
          Static blocklists miss
          <br />
          <span style={{ color: THEME.rose }}>lookalike paths</span> and
          <br />
          spoofed senders.
        </h1>

        <p
          style={{
            marginTop: 28,
            color: THEME.textMuted,
            fontSize: 27,
            lineHeight: 1.48,
            maxWidth: 680,
          }}
        >
          Attackers hide credential kits on free hosting subdomains and compromised sites—slipping past basic domain-only checks.
        </p>

        <div
          style={{
            marginTop: 36,
            display: 'flex',
            gap: 28,
            color: THEME.textLight,
            fontSize: 19,
            fontWeight: 600,
          }}
        >
          <div style={{ borderLeft: `3px solid ${THEME.emerald}`, paddingLeft: 14 }}>
            <div style={{ color: THEME.textMuted, fontSize: 14, fontWeight: 500 }}>DATASET</div>
            <div>507,195 Unique URLs</div>
          </div>
          <div style={{ borderLeft: `3px solid ${THEME.cyan}`, paddingLeft: 14 }}>
            <div style={{ color: THEME.textMuted, fontSize: 14, fontWeight: 500 }}>URL SIGNALS</div>
            <div>22 Lexical &amp; Kit Features</div>
          </div>
          <div style={{ borderLeft: `3px solid ${THEME.sky}`, paddingLeft: 14 }}>
            <div style={{ color: THEME.textMuted, fontSize: 14, fontWeight: 500 }}>EMAIL INTEL</div>
            <div>DNS/MX + 4 OSINT APIs</div>
          </div>
        </div>
      </div>

      {/* Right: 3D-stacked problem/scenario cards */}
      <div
        style={{
          width: 740,
          height: 680,
          position: 'relative',
          perspective: 1400,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 22,
        }}
      >
        {SCENARIO_CARDS.map((card, i) => {
          const s = spring({
            frame: Math.max(0, frame - card.delay),
            fps,
            config: { damping: 16, stiffness: 120 },
          });
          const tx = interpolate(s, [0, 1], [160, 0]);
          const op = interpolate(frame, [card.delay, card.delay + 14], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <div
              key={card.tag}
              style={{
                opacity: op,
                transform: `translateX(${tx}px) translateY(${card.yOffset}px) rotateY(-10deg) rotateZ(${card.rotate}deg)`,
                background: 'rgba(15, 23, 42, 0.92)',
                border: `1px solid ${card.accent}55`,
                borderRadius: 20,
                padding: '24px 28px',
                boxShadow: `0 24px 50px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255,255,255,0.04)`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    color: card.accent,
                  }}
                >
                  {card.tag}
                </span>
                <span style={{ fontSize: 13, color: THEME.textMuted, fontFamily: THEME.fontMono }}>
                  CASE 0{i + 1}
                </span>
              </div>
              <div
                style={{
                  fontFamily: THEME.fontMono,
                  fontSize: 21,
                  color: THEME.textLight,
                  background: 'rgba(2, 6, 23, 0.85)',
                  border: `1px solid ${THEME.borderDark}`,
                  borderRadius: 10,
                  padding: '10px 14px',
                  marginBottom: 12,
                }}
              >
                {card.url}
              </div>
              <div style={{ fontSize: 18, color: THEME.textMuted }}>{card.reason}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
