import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";

const OUTLINE = "M50 15L85 30L75 65L50 95L25 65L15 30Z";

/**
 * The Phyloc crystal: an envelope folded into a shield, three facets and a white core.
 * motion="loop"  assembles, then keeps its light sweeps running (sign-in, splash)
 * motion="once"  assembles and settles (navigation)
 * motion="none"  still
 */
export default function PhylocLogo({ size = 32, showText = true, motion: mode = "none" }) {
  const id = useId().replaceAll(":", "");
  const calm = useReducedMotion();
  const plays = mode !== "none" && !calm;
  const loops = mode === "loop" && !calm;
  const when = (props) => (plays ? props : {});
  const facet = (from, delay) =>
    when({
      initial: { opacity: 0, ...from },
      animate: { opacity: 1, x: 0, y: 0, scale: 1 },
      transition: { duration: 1.1, ease: "backOut", delay },
    });

  return (
    <span className="logo" style={{ "--logo": `${size}px` }}>
      <svg width={size} height={size} viewBox="10 10 80 90" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}top`} x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#818cf8" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id={`${id}left`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#1e1b4b" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id={`${id}right`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#082f49" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id={`${id}flare`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <clipPath id={`${id}clip`}>
            <path d={OUTLINE} />
          </clipPath>
        </defs>

        <motion.g
          {...(loops && {
            animate: { y: [0, -2, 2, 0] },
            transition: { repeat: Infinity, duration: 5, ease: "easeInOut" },
          })}
        >
          <motion.polygon points="15,30 50,45 50,95 25,65" fill={`url(#${id}left)`} stroke="rgba(255,255,255,0.2)" strokeWidth="0.5" strokeLinejoin="round" {...facet({ x: -30, y: 15 }, 0)} />
          <motion.polygon points="85,30 50,45 50,95 75,65" fill={`url(#${id}right)`} stroke="rgba(255,255,255,0.2)" strokeWidth="0.5" strokeLinejoin="round" {...facet({ x: 30, y: 15 }, 0.1)} />
          <motion.polygon points="50,15 85,30 50,45 15,30" fill={`url(#${id}top)`} stroke="rgba(255,255,255,0.4)" strokeLinejoin="round" {...facet({ y: -40, scale: 0.8 }, 0.2)} />
          <path d="M50 45V95" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
          <motion.polygon
            points="50,23 65,30 50,37 35,30"
            fill="#ffffff"
            {...when({ initial: { opacity: 0, scale: 0 }, animate: { opacity: 1, scale: 1 }, transition: { duration: 0.7, delay: 0.8, ease: "backOut" } })}
          />
          {loops && (
            <g clipPath={`url(#${id}clip)`}>
              <g transform="rotate(45)">
                <motion.rect x="-50" width="200" height="15" fill={`url(#${id}flare)`} initial={{ y: -100 }} animate={{ y: 250 }} transition={{ repeat: Infinity, duration: 3, ease: "linear", delay: 2, repeatDelay: 3 }} />
              </g>
            </g>
          )}
        </motion.g>

        {plays && (
          <>
            <motion.path
              d={OUTLINE}
              stroke="#06b6d4"
              strokeWidth="1.5"
              strokeDasharray="40 280"
              strokeLinecap="round"
              initial={{ strokeDashoffset: 320, opacity: 0 }}
              animate={{ strokeDashoffset: 0, opacity: [0, 1, 1, 0] }}
              transition={{ repeat: loops ? Infinity : 0, duration: loops ? 3.5 : 1.6, ease: "linear", delay: 1.2 }}
            />
            {loops && (
              <motion.path
                d="M50 15L15 30L25 65L50 95L75 65L85 30Z"
                stroke="#818cf8"
                strokeWidth="1.5"
                strokeDasharray="20 280"
                strokeLinecap="round"
                initial={{ strokeDashoffset: 320, opacity: 0 }}
                animate={{ strokeDashoffset: 0, opacity: [0, 1, 1, 0] }}
                transition={{ repeat: Infinity, duration: 4.5, ease: "linear", delay: 2.5 }}
              />
            )}
          </>
        )}
      </svg>
      {showText && (
        <span className="logo-word">
          Phyloc<b>.</b>
        </span>
      )}
    </span>
  );
}
