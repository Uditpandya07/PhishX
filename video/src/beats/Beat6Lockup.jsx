import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../theme';

export const Beat6Lockup = () => {
  const frame = useCurrentFrame(); // 0..270 (25.5s..30.0s)
  const { fps } = useVideoConfig();

  const logoSpring = spring({ frame, fps, config: { damping: 16, stiffness: 110 } });
  const scale = interpolate(logoSpring, [0, 1], [0.88, 1]);
  const opacity = interpolate(frame, [0, 18], [0, 1], { extrapolateRight: 'clamp' });
  const ctaOpacity = interpolate(frame, [26, 48], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 42%, rgba(74, 222, 128, 0.16), transparent 55%), radial-gradient(circle at 50% 60%, rgba(6, 182, 212, 0.12), transparent 60%), ${THEME.bgDark}`,
        fontFamily: THEME.fontSans,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '0 120px',
      }}
    >
      <div
        style={{
          transform: `scale(${scale})`,
          opacity,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 22, marginBottom: 30 }}>
          <Img src={staticFile('logo-icon.png')} style={{ width: 92, height: 92, objectFit: 'contain' }} />
          <Img src={staticFile('brand-text.png')} style={{ height: 82, objectFit: 'contain' }} />
        </div>

        <h1
          style={{
            margin: '0 0 18px 0',
            fontSize: 64,
            fontWeight: 800,
            color: THEME.textLight,
            letterSpacing: '-0.03em',
          }}
        >
          Inspect suspicious URLs and emails before you click.
        </h1>

        <p style={{ margin: '0 0 44px 0', fontSize: 26, color: THEME.textMuted, maxWidth: 920 }}>
          22-feature Random Forest URL scoring · Phyloc multi-API email verification · Gemini Live AI analyst
        </p>
      </div>

      <div
        style={{
          opacity: ctaOpacity,
          display: 'flex',
          alignItems: 'center',
          gap: 24,
        }}
      >
        <div
          style={{
            background: `linear-gradient(135deg, ${THEME.emeraldDeep}, ${THEME.emerald})`,
            color: '#020617',
            fontSize: 24,
            fontWeight: 800,
            padding: '18px 40px',
            borderRadius: 14,
            boxShadow: '0 16px 40px rgba(74, 222, 128, 0.28)',
          }}
        >
          Try 1 Free URL &amp; Email Scan
        </div>
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.9)',
            border: '1px solid rgba(56, 189, 248, 0.45)',
            color: THEME.sky,
            fontFamily: THEME.fontMono,
            fontSize: 22,
            fontWeight: 600,
            padding: '18px 34px',
            borderRadius: 14,
          }}
        >
          phishx-app.vercel.app · /phyloc
        </div>
      </div>
    </AbsoluteFill>
  );
};
