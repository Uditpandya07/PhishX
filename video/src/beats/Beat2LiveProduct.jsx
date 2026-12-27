import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../theme';

const TARGET_URL = 'confirm-id-help.ucoz.com/fb/confirm.html';

export const Beat2LiveProduct = () => {
  const frame = useCurrentFrame(); // local 0..330 (4.0s..9.5s)
  const { fps } = useVideoConfig();

  const windowSpring = spring({ frame, fps, config: { damping: 18, stiffness: 110 } });
  const winScale = interpolate(windowSpring, [0, 1], [0.92, 1]);
  const winRotateY = interpolate(frame, [0, 330], [7, 2]);
  const winRotateX = interpolate(frame, [0, 330], [4, 1.5]);

  // Typing URL from frame 12 to 44
  const typedCount = Math.floor(interpolate(frame, [10, 44], [0, TARGET_URL.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  const typedUrl = TARGET_URL.slice(0, typedCount);

  // Vector cursor glides to Scan button around frame 48 (0.8s into beat = 4.8s global)
  const cursorX = interpolate(frame, [18, 46], [520, 1185], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const cursorY = interpolate(frame, [18, 46], [470, 292], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const cursorScale = frame >= 46 && frame <= 54 ? interpolate(frame, [46, 50, 54], [1, 0.82, 1]) : 1;

  // Tap ripple at frame 48..75
  const rippleScale = interpolate(frame, [48, 78], [0.2, 2.8], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const rippleOpacity = interpolate(frame, [48, 78], [0.9, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Glowing vertical scanner wipe (frames 55..155 -> ~4.9s..6.6s)
  const wipeProgress = interpolate(frame, [55, 155], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const wipeActive = frame >= 55 && frame <= 155;

  // Verdict & AI reveal (frame >= 158)
  const resultSpring = spring({ frame: Math.max(0, frame - 158), fps, config: { damping: 16, stiffness: 120 } });
  const resultOpacity = interpolate(frame, [158, 174], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const resultY = interpolate(resultSpring, [0, 1], [24, 0]);

  const chatOpacity = interpolate(frame, [205, 225], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 20%, rgba(6, 182, 212, 0.16), transparent 55%), ${THEME.bgDark}`,
        fontFamily: THEME.fontSans,
        padding: '56px 96px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {/* Top context bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Img src={staticFile('logo-icon.png')} style={{ width: 38, height: 38, objectFit: 'contain' }} />
          <span style={{ color: THEME.emerald, fontSize: 20, fontWeight: 700, letterSpacing: '0.06em' }}>
            LIVE URL DETECTION + AI ANALYST
          </span>
        </div>
        <div style={{ color: THEME.textMuted, fontSize: 18, fontFamily: THEME.fontMono }}>
          POST /api/v1/scans/predict → WS /api/v1/ws/scans
        </div>
      </div>

      {/* 3D Perspective-Tilted Browser Window */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          perspective: 1800,
        }}
      >
        <div
          style={{
            width: 1540,
            background: '#0b1224',
            borderRadius: 24,
            border: '1px solid rgba(56, 189, 248, 0.28)',
            boxShadow: '0 40px 100px rgba(0,0,0,0.72), 0 0 0 1px rgba(255,255,255,0.05)',
            overflow: 'hidden',
            position: 'relative',
            transform: `scale(${winScale}) rotateY(${winRotateY}deg) rotateX(${winRotateX}deg)`,
          }}
        >
          {/* Browser Chrome */}
          <div
            style={{
              height: 52,
              background: '#0f172a',
              borderBottom: `1px solid ${THEME.borderDark}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 24px',
            }}
          >
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#ef4444' }} />
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#f59e0b' }} />
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#22c55e' }} />
            </div>
            <div
              style={{
                background: '#020617',
                border: `1px solid ${THEME.borderDark}`,
                borderRadius: 8,
                padding: '6px 22px',
                color: THEME.textMuted,
                fontSize: 15,
                fontFamily: THEME.fontMono,
              }}
            >
              https://phishx-app.vercel.app
            </div>
            <div style={{ color: THEME.emerald, fontSize: 14, fontWeight: 700 }}>22-Feature Engine</div>
          </div>

          {/* App Body */}
          <div style={{ padding: '34px 44px', position: 'relative' }}>
            {/* URL Input + Scan Button */}
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 28 }}>
              <div
                style={{
                  flex: 1,
                  height: 68,
                  background: '#020617',
                  border: `1px solid ${frame >= 48 ? THEME.cyan : THEME.borderDark}`,
                  borderRadius: 14,
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 22px',
                  fontFamily: THEME.fontMono,
                  fontSize: 23,
                  color: THEME.textLight,
                }}
              >
                {typedUrl || 'Enter URL to inspect...'}
              </div>
              <div
                style={{
                  height: 68,
                  padding: '0 38px',
                  borderRadius: 14,
                  background: `linear-gradient(135deg, ${THEME.emeraldDeep}, ${THEME.emerald})`,
                  color: '#020617',
                  fontSize: 22,
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                }}
              >
                Scan URL
                {/* Click Ripple */}
                {frame >= 48 && frame <= 78 && (
                  <div
                    style={{
                      position: 'absolute',
                      width: 60,
                      height: 60,
                      borderRadius: '50%',
                      border: `3px solid ${THEME.emerald}`,
                      transform: `scale(${rippleScale})`,
                      opacity: rippleOpacity,
                      pointerEvents: 'none',
                    }}
                  />
                )}
              </div>
            </div>

            {/* Scan Result + Live AI Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1.15fr',
                gap: 24,
                opacity: resultOpacity,
                transform: `translateY(${resultY}px)`,
              }}
            >
              {/* Left Result Card */}
              <div
                style={{
                  background: 'rgba(239, 68, 68, 0.08)',
                  border: '1px solid rgba(239, 68, 68, 0.38)',
                  borderRadius: 18,
                  padding: 26,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <span style={{ color: '#fca5a5', fontSize: 16, fontWeight: 700, letterSpacing: '0.06em' }}>
                    VERDICT
                  </span>
                  <span style={{ color: THEME.rose, fontSize: 30, fontWeight: 800 }}>High Risk · 77.5%</span>
                </div>

                {/* Risk bar */}
                <div style={{ height: 12, background: '#020617', borderRadius: 999, overflow: 'hidden', marginBottom: 20 }}>
                  <div style={{ width: '77.5%', height: '100%', background: 'linear-gradient(90deg, #f59e0b, #ef4444)' }} />
                </div>

                <div style={{ color: THEME.textMuted, fontSize: 15, fontWeight: 600, marginBottom: 12 }}>
                  TRIGGERED SIGNALS (22-FEATURE RANDOM FOREST)
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {[
                    'brand_in_subdomain_or_path = 1',
                    'is_free_hosting = 1 (ucoz.com)',
                    'dir_depth = 2',
                    'suspicious_keywords = 1',
                  ].map((flag) => (
                    <span
                      key={flag}
                      style={{
                        fontFamily: THEME.fontMono,
                        fontSize: 15,
                        color: '#fecdd3',
                        background: 'rgba(244, 63, 94, 0.14)',
                        border: '1px solid rgba(244, 63, 94, 0.35)',
                        borderRadius: 8,
                        padding: '6px 12px',
                      }}
                    >
                      {flag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Right Live AI Chat Card */}
              <div
                style={{
                  background: 'rgba(15, 23, 42, 0.95)',
                  border: '1px solid rgba(6, 182, 212, 0.35)',
                  borderRadius: 18,
                  padding: 26,
                  opacity: chatOpacity,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <span style={{ color: '#67e8f9', fontSize: 17, fontWeight: 800, letterSpacing: '0.05em' }}>
                    PHISHX LIVE AI · GEMINI THREAT ANALYST
                  </span>
                  <span style={{ color: THEME.textMuted, fontSize: 14, fontFamily: THEME.fontMono }}>
                    /api/v1/chat/message
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div
                    style={{
                      alignSelf: 'flex-end',
                      background: 'linear-gradient(135deg, #06b6d4, #0ea5e9)',
                      color: '#fff',
                      padding: '10px 16px',
                      borderRadius: '14px 14px 4px 14px',
                      fontSize: 17,
                      fontWeight: 500,
                    }}
                  >
                    Why was this URL flagged?
                  </div>
                  <div
                    style={{
                      alignSelf: 'flex-start',
                      background: 'rgba(255,255,255,0.06)',
                      border: `1px solid ${THEME.borderDark}`,
                      color: THEME.textLight,
                      padding: '14px 18px',
                      borderRadius: '4px 14px 14px 14px',
                      fontSize: 17,
                      lineHeight: 1.5,
                    }}
                  >
                    This link uses a free-hosting subdomain (<strong>ucoz.com</strong>) combined with brand and confirmation keywords (<code>/fb/confirm.html</code>) in the path—a common credential-harvesting kit pattern.
                  </div>
                </div>
              </div>
            </div>

            {/* Glowing Vertical Scanner Wipe */}
            {wipeActive && (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: `${wipeProgress * 100}%`,
                  width: 6,
                  background: `linear-gradient(180deg, transparent, ${THEME.emerald}, ${THEME.cyan}, transparent)`,
                  boxShadow: `0 0 36px 14px rgba(6, 182, 212, 0.45)`,
                  pointerEvents: 'none',
                }}
              />
            )}
          </div>

          {/* Vector Cursor */}
          {frame >= 16 && frame <= 95 && (
            <div
              style={{
                position: 'absolute',
                left: cursorX,
                top: cursorY,
                transform: `scale(${cursorScale})`,
                pointerEvents: 'none',
                zIndex: 20,
              }}
            >
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 2L20 12L12.5 14L9 21L4 2Z"
                  fill="#ffffff"
                  stroke="#020617"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};
