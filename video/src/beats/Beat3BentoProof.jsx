import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../theme';

const BENTO_CARDS = [
  {
    step: '01',
    title: '22-Feature Random Forest',
    subtitle: 'Stateless lexical + phishing-kit extraction',
    accent: '#059669',
    metrics: [
      { label: 'Model Footprint', value: '6.34 MB' },
      { label: 'Feature Extraction', value: '0.032 ms / URL' },
      { label: 'Single-Row Inference', value: '~23 ms' },
      { label: 'Deduplicated Dataset', value: '507,195 URLs' },
    ],
    footer: 'Pruned 50-tree RF (max_depth=18, scikit-learn 1.9.0)',
    delay: 16,
  },
  {
    step: '02',
    title: 'Phyloc Email Intelligence',
    subtitle: 'Parallel DNS/MX + 4 OSINT threat APIs',
    accent: '#0284c7',
    metrics: [
      { label: 'DNS / MX Check', value: 'dnspython (2s)' },
      { label: 'Disposable Check', value: 'Kickbox API' },
      { label: 'Reputation', value: 'EmailRep API' },
      { label: 'Breach & Pastes', value: 'LeakCheck + XON' },
    ],
    footer: 'Weighted 0–100 Trust Score · 1 free guest lookup at /phyloc',
    delay: 44,
  },
  {
    step: '03',
    title: 'Live AI & Threat Intel',
    subtitle: 'Context-aware explanations & verification',
    accent: '#0f172a',
    metrics: [
      { label: 'AI Chat Analyst', value: 'Google Gemini' },
      { label: 'URL Cross-Check', value: 'VirusTotal v3' },
      { label: 'Domain Age', value: 'RDAP.org' },
      { label: 'Trusted Bypass', value: 'Top 10k Whitelist' },
    ],
    footer: 'Prompt-injection guardrails + WebSocket scan progress',
    delay: 72,
  },
];

export const Beat3BentoProof = () => {
  const frame = useCurrentFrame(); // 0..330 (9.5s..15.0s)
  const { fps } = useVideoConfig();

  const headerOpacity = interpolate(frame, [0, 14], [0, 1], { extrapolateRight: 'clamp' });
  const trackProgress = interpolate(frame, [10, 130], [0, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        background: THEME.bgLight,
        color: THEME.textDark,
        fontFamily: THEME.fontSans,
        padding: '74px 96px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {/* Header + Horizontal Progress Track */}
      <div style={{ opacity: headerOpacity }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 24 }}>
          <div>
            <div style={{ color: '#0284c7', fontSize: 17, fontWeight: 700, letterSpacing: '0.06em', marginBottom: 10 }}>
              VERIFIED ARCHITECTURE
            </div>
            <h2 style={{ margin: 0, fontSize: 60, fontWeight: 800, letterSpacing: '-0.03em', color: THEME.textDark }}>
              Three layers of detection. Zero guesswork.
            </h2>
          </div>
          <div style={{ fontFamily: THEME.fontMono, fontSize: 18, color: THEME.textDarkMuted }}>
            FastAPI · Next.js 15 · scikit-learn
          </div>
        </div>

        {/* Horizontal Progress Track */}
        <div style={{ position: 'relative', height: 8, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
          <div
            style={{
              width: `${trackProgress}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #059669, #0284c7)',
              borderRadius: 999,
            }}
          />
        </div>
      </div>

      {/* 3 Dense Bento Proof Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 28,
          marginTop: 28,
          flex: 1,
          alignItems: 'stretch',
        }}
      >
        {BENTO_CARDS.map((card) => {
          const s = spring({ frame: Math.max(0, frame - card.delay), fps, config: { damping: 17, stiffness: 125 } });
          const ty = interpolate(s, [0, 1], [40, 0]);
          const op = interpolate(frame, [card.delay, card.delay + 14], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });

          return (
            <div
              key={card.step}
              style={{
                opacity: op,
                transform: `translateY(${ty}px)`,
                background: THEME.bgLightCard,
                border: `1px solid ${THEME.borderLight}`,
                borderRadius: 22,
                padding: '32px 30px',
                boxShadow: '0 18px 40px rgba(15, 23, 42, 0.06)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <span
                    style={{
                      fontFamily: THEME.fontMono,
                      fontSize: 16,
                      fontWeight: 700,
                      color: card.accent,
                      background: `${card.accent}14`,
                      padding: '5px 12px',
                      borderRadius: 8,
                    }}
                  >
                    LAYER {card.step}
                  </span>
                </div>
                <h3 style={{ margin: '0 0 8px 0', fontSize: 30, fontWeight: 800, color: THEME.textDark }}>
                  {card.title}
                </h3>
                <p style={{ margin: '0 0 24px 0', fontSize: 19, color: THEME.textDarkMuted, lineHeight: 1.4 }}>
                  {card.subtitle}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {card.metrics.map((m) => (
                    <div
                      key={m.label}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '12px 14px',
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: 12,
                      }}
                    >
                      <span style={{ fontSize: 16, color: THEME.textDarkMuted, fontWeight: 500 }}>{m.label}</span>
                      <span style={{ fontSize: 17, color: THEME.textDark, fontWeight: 700, fontFamily: THEME.fontMono }}>
                        {m.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  marginTop: 22,
                  paddingTop: 16,
                  borderTop: '1px solid #e2e8f0',
                  fontSize: 15,
                  color: THEME.textDarkMuted,
                  fontWeight: 600,
                }}
              >
                {card.footer}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
