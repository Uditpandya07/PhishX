import { useMemo, useState } from "react";
import { formatCompact, formatMonth } from "../lib/format";
import { useWidth } from "../lib/hooks";
import { Button, TableFrame } from "./ui";

const FIRST = 12;

const PASSWORDS = {
  plaintext: { label: "In plain text", tone: "critical" },
  easytocrack: { label: "Weakly protected", tone: "high" },
  hardtocrack: { label: "Well protected", tone: "safe" },
  unknown: { label: "Not known", tone: "safe" },
};

function passwordOf(breach) {
  if (breach.stolenByMalware) return { label: "Taken by malware", tone: "critical" };
  if (!breach.exposedData) return PASSWORDS.unknown;
  const leaked = breach.exposedData.some((kind) => kind.toLowerCase().includes("password"));
  return leaked ? PASSWORDS[breach.passwordRisk] || PASSWORDS.unknown : { label: "Not exposed", tone: "safe" };
}

export default function BreachRecord({ breaches }) {
  const dated = useMemo(() => breaches.filter((breach) => breach.breachedDate), [breaches]);
  const [all, setAll] = useState(false);
  const shown = all ? breaches : breaches.slice(0, FIRST);
  return (
    <>
      {dated.length > 1 && <Timeline breaches={dated} />}
      <TableFrame label="Known breaches">
        <table className="breaches">
          <thead>
            <tr>
              <th scope="col">Breach</th>
              <th scope="col">When</th>
              <th scope="col" className="is-number">
                Records
              </th>
              <th scope="col">Passwords</th>
              <th scope="col">What was exposed</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((breach) => {
              const password = passwordOf(breach);
              return (
                <tr key={breach.name}>
                  <td>
                    <strong>{breach.name}</strong>
                    {breach.domain && <span className="quiet block">{breach.domain}</span>}
                  </td>
                  <td className="nowrap breach-when">{breach.breachedDate ? formatMonth(breach.breachedDate) : "Not stated"}</td>
                  <td className="is-number" data-label="Records">{breach.exposedRecords ? formatCompact(breach.exposedRecords) : "–"}</td>
                  <td className={`nowrap text-${password.tone}`} data-label="Passwords">{password.label}</td>
                  <td data-label="Exposed">{(breach.exposedData || []).join(", ") || "Not stated"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableFrame>
      {breaches.length > shown.length && (
        <Button variant="secondary" onClick={() => setAll(true)}>
          Show all {breaches.length} breaches
        </Button>
      )}
    </>
  );
}

// Breaches along the years. A bigger crystal means more records were taken in that breach.
function Timeline({ breaches }) {
  const [frame, width] = useWidth();
  const [active, setActive] = useState(null);
  const height = 116;
  const axis = height - 26;
  const years = breaches.map((breach) => new Date(breach.breachedDate).getUTCFullYear()).filter(Boolean);
  const first = Math.min(...years);
  const last = new Date().getFullYear() + 1;
  const most = Math.max(...breaches.map((breach) => breach.exposedRecords || 0), 1);
  const side = 26;
  const x = (date) => side + ((new Date(date).getTime() - Date.UTC(first, 0)) / (Date.UTC(last, 0) - Date.UTC(first, 0))) * (width - side * 2);
  const every = Math.max(1, Math.ceil((last - first) / (width / 70)));
  const shown = active === null ? null : breaches[active];

  return (
    <div className="timeline" ref={frame}>
      {width > 0 && years.length > 0 && (
        <svg width={width} height={height} role="group" aria-label="Breaches by year">
          <line x1={side} x2={width - side} y1={axis} y2={axis} className="axis" />
          {Array.from({ length: last - first + 1 }, (_, index) => first + index)
            .filter((year) => (year - first) % every === 0)
            .map((year) => (
              <text key={year} x={x(Date.UTC(year, 0))} y={height - 6} textAnchor="middle" className="axis-label">
                {year}
              </text>
            ))}
          {breaches.map((breach, index) => {
            const size = 5 + 17 * Math.sqrt((breach.exposedRecords || 0) / most);
            return (
              <g
                key={breach.name}
                transform={`translate(${x(breach.breachedDate)} ${axis})`}
                tabIndex={0}
                role="img"
                aria-label={`${breach.name}, ${formatMonth(breach.breachedDate)}, ${formatCompact(breach.exposedRecords)} records`}
                onPointerEnter={() => setActive(index)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
                className={index === active ? "breach-dot is-active" : "breach-dot"}
              >
                <polygon points="0,-40 35,-25 25,10 0,40 -25,10 -35,-25" transform={`translate(0 ${-size - 8}) scale(${(size / 38).toFixed(3)})`} className={`mark-${passwordOf(breach).tone}`} />
                <rect x={-14} y={-60} width={28} height={64} fill="transparent" />
              </g>
            );
          })}
        </svg>
      )}
      {shown && (
        <div className="tooltip" style={{ left: Math.min(Math.max(x(shown.breachedDate), 100), width - 100), top: 34 }}>
          <strong>{shown.name}</strong>
          <span>{formatCompact(shown.exposedRecords)} records</span>
          <span className="tooltip-quiet">{formatMonth(shown.breachedDate)}</span>
        </div>
      )}
      <p className="legend">
        <span>Bigger means more records taken</span>
        {["critical", "high"].map((tone) => {
          const kind = Object.values(PASSWORDS).find((entry) => entry.tone === tone);
          return breaches.some((breach) => passwordOf(breach).tone === tone) ? (
            <span key={tone}>
              <i className={`swatch swatch-round fill-${tone}`} /> Passwords {kind.label.toLowerCase()}
            </span>
          ) : null;
        })}
      </p>
    </div>
  );
}
