import { useEffect, useId, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { buildLattice } from "../lib/crystal";
import { verdictByName } from "../lib/verdict";
import { formatDay, plural } from "../lib/format";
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
 * Every address checked, set as a crystal from the Phyloc logo. Height is the
 * trust score and colour is the verdict. History lists the same data as a table.
 */
export default function Lattice({ records, largest = 76, decorative = false }) {
  const [frame, width] = useWidth();
  const [active, setActive] = useState(null);
  const navigate = useNavigate();
  const id = useId().replaceAll(":", "");
  const lattice = useMemo(() => buildLattice(records.slice(0, MOST), width, largest), [records, width, largest]);
  const headroom = 12;
  const height = lattice.height + headroom;

  useEffect(() => setActive(null), [lattice]);

  if (!records.length) return <EmptyLattice />;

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
      navigate(active.record.href);
    } else if (event.key === "Escape") {
      setActive(null);
    }
  };
  const interactive = decorative
    ? { "aria-hidden": true }
    : {
        role: "group",
        tabIndex: 0,
        "aria-label": `${plural(lattice.gems.length, "address", "addresses")}, one crystal each. Use the arrow keys to move between them and Enter to open one.`,
        onPointerOver: (event) => setActive(gemAt(event)),
        onPointerLeave: () => setActive(null),
        onClick: (event) => {
          const gem = gemAt(event);
          if (gem) navigate(gem.record.href);
        },
        onKeyDown,
        onBlur: () => setActive(null),
      };
  const left = width / 2 + lattice.centre;
  const toneOf = (gem) => (TINTS[gem.verdict] ? gem.verdict : "low");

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
            {Object.keys(TINTS).map((tone) => (
              <Gem key={tone} id={id} tone={tone} />
            ))}
          </defs>
          <g transform={`translate(${left} ${headroom - lattice.top})`}>
            {lattice.painted.map((gem) => {
              const place = `translate(${gem.x.toFixed(1)} ${gem.y.toFixed(1)}) scale(${lattice.scale.toFixed(3)})`;
              const state = gem === active ? "is-active" : active?.domain === gem.domain ? "is-kin" : "";
              return (
                <g key={gem.record.id} className={`gem ${state}`} style={{ "--ring": gem.ring }}>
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
          <strong>{active.record.email}</strong>
          <span>
            {active.record.trustScore} out of 100, {verdictByName(active.record.verdict).label.toLowerCase()}
          </span>
          <span className="tooltip-quiet">
            {active.record.source === "bulk" ? "Bulk check" : "Checked"} on {formatDay(active.record.createdAt)}
          </span>
        </div>
      )}
    </div>
  );
}

// Outlines where the first crystals will go.
function EmptyLattice() {
  return (
    <div className="lattice lattice-empty" aria-hidden="true">
      <svg viewBox="-110 -52 220 160">
        {[[0, -30], [-35, -15], [35, -15], [-70, 0], [0, 0], [70, 0], [-35, 15], [35, 15], [0, 30]].map(([x, y]) => (
          <polygon key={`${x} ${y}`} points="0,-15 35,0 0,15 -35,0" transform={`translate(${x} ${y}) scale(0.92)`} />
        ))}
        <path d="M-105 0L-95 35L-70 65L-60 45L-35 80L-25 60L0 95L25 60L35 80L60 45L70 65L95 35L105 0" />
      </svg>
    </div>
  );
}
