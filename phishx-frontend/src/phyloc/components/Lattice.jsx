import { useEffect, useId, useMemo, useState } from "react";
import { buildLattice } from "../lib/crystal";
import { useWidth } from "../lib/hooks";

const MOST = 225;

// Lid, left side and right side of a crystal, each from lighter to darker. "safe" is the logo itself.
const TINTS = {
  safe: [["#38bdf8", "#818cf8"], ["#4f46e5", "#1e1b4b"], ["#0ea5e9", "#082f49"]],
  low: [["#a99cfb", "#7c6cf0"], ["#4c3bb3", "#1c1645"], ["#6a58dc", "#231a59"]],
  caution: [["#fde047", "#eab308"], ["#8f5d0c", "#33210a"], ["#c98d10", "#4a300b"]],
  high: [["#ff9b7a", "#f4623c"], ["#94301b", "#38120f"], ["#cc4a2a", "#4d1812"]],
  critical: [["#fb4d74", "#d3113f"], ["#7a0c2b", "#2e0716"], ["#a81138", "#40091d"]],
};

function Gem({ id, tone }) {
  return (
    <g id={`${id}${tone}`}>
      <polygon points="-35,0 0,15 0,65 -25,35" fill={`url(#${id}${tone}1)`} stroke="rgba(255,255,255,0.2)" strokeWidth="0.6" />
      <polygon points="35,0 0,15 0,65 25,35" fill={`url(#${id}${tone}2)`} stroke="rgba(255,255,255,0.2)" strokeWidth="0.6" />
      <polygon points="0,-15 35,0 0,15 -35,0" fill={`url(#${id}${tone}0)`} stroke="rgba(255,255,255,0.45)" />
      {tone === "safe" && <polygon points="0,-7 15,0 0,7 -15,0" fill="#fff" />}
    </g>
  );
}

/**
 * Crystals from the Phyloc logo, set on a lattice. What their height and colour
 * mean is up to the caller, and so is what opening one does.
 */
export default function Lattice({ crystals, label, onOpen, largest = 76, rise = 0.95, bed = 0, decorative = false }) {
  const [frame, width] = useWidth();
  const [active, setActive] = useState(null);
  const id = useId().replaceAll(":", "");
  const lattice = useMemo(() => buildLattice(crystals.slice(0, MOST), width, { largest, rise, bed }), [crystals, width, largest, rise, bed]);
  const headroom = 12;
  const height = lattice.height + headroom;

  useEffect(() => setActive(null), [lattice]);

  const gemAt = (event) => {
    const index = event.target.dataset?.gem;
    return index === undefined ? null : lattice.gems[index];
  };
  const onKeyDown = (event) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    const count = lattice.gems.length;
    if (step) {
      event.preventDefault();
      const start = active ? active.index : step > 0 ? -1 : count;
      setActive(lattice.gems[(start + step + count) % count]);
    } else if (event.key === "Enter" && active) {
      onOpen(active.crystal);
    } else if (event.key === "Escape") {
      setActive(null);
    }
  };
  const interactive = decorative || !crystals.length
    ? { "aria-hidden": true }
    : {
        role: "group",
        tabIndex: 0,
        "aria-label": `${label} Use the arrow keys to move between them and Enter to open one.`,
        onPointerOver: (event) => setActive(gemAt(event)),
        onPointerLeave: () => setActive(null),
        onClick: (event) => {
          const gem = gemAt(event);
          if (gem) onOpen(gem.crystal);
        },
        onKeyDown,
        onBlur: () => setActive(null),
      };
  const left = width / 2 + lattice.centre;
  const toneOf = (gem) => (TINTS[gem.crystal.tone] ? gem.crystal.tone : "low");

  return (
    <div className="lattice" ref={frame} style={{ height: width ? height : 320 }}>
      {width > 0 && (
        <svg width={width} height={height} className={active ? "has-active" : undefined} {...interactive}>
          <defs>
            {Object.entries(TINTS).map(([tone, sides]) =>
              sides.map(([light, dark], side) => (
                <linearGradient key={`${tone}${side}`} id={`${id}${tone}${side}`} x1={side ? "0" : "0.2"} y1="0" x2={side ? "1" : "0.8"} y2="1">
                  <stop stopColor={light} />
                  <stop offset="1" stopColor={dark} />
                </linearGradient>
              )),
            )}
            <path id={`${id}bed`} d="M0-15L35 0L25 35L0 65L-25 35L-35 0Z" />
            <g id={`${id}glass`}>
              <polygon points="-35,0 0,15 0,65 -25,35" fillOpacity="0.035" />
              <polygon points="35,0 0,15 0,65 25,35" fillOpacity="0.015" />
              <polygon points="0,-15 35,0 0,15 -35,0" fillOpacity="0.07" />
            </g>
            {Object.keys(TINTS).map((tone) => (
              <Gem key={tone} id={id} tone={tone} />
            ))}
          </defs>
          <g transform={`translate(${left} ${headroom - lattice.top})`}>
            {lattice.painted.map((gem) => {
              const place = `translate(${gem.x.toFixed(1)} ${gem.y.toFixed(1)}) scale(${lattice.scale.toFixed(3)})`;
              if (!gem.crystal) {
                return (
                  <g key={`glass-${gem.index}`} className="glass">
                    <use href={`#${id}bed`} transform={place} className="gem-bed" />
                    <use href={`#${id}glass`} transform={place} />
                  </g>
                );
              }
              const state = gem === active ? "is-active" : active?.crystal.kin === gem.crystal.kin ? "is-kin" : "";
              return (
                <g key={gem.crystal.id} className={`gem ${state}`} style={{ "--ring": gem.ring }}>
                  <use href={`#${id}bed`} transform={place} className="gem-bed" />
                  <use href={`#${id}${toneOf(gem)}`} transform={place} className="gem-face" data-gem={gem.index} />
                </g>
              );
            })}
          </g>
        </svg>
      )}
      {active && (
        <div
          className="tooltip"
          role="status"
          style={{ left: Math.min(Math.max(left + active.x, 110), width - 110), top: headroom - lattice.top + active.y - 12 * lattice.scale }}
        >
          <strong>{active.crystal.name}</strong>
          <span>{active.crystal.line}</span>
          <span className="tooltip-quiet">{active.crystal.quiet}</span>
        </div>
      )}
    </div>
  );
}
