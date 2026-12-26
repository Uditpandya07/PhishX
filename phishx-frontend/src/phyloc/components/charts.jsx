import { useState } from "react";
import { formatNumber, plural } from "../lib/format";

const dayLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const monthLabel = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" });

function niceTop(value) {
  if (value <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 3, 4, 6, 8, 10].map((multiple) => multiple * step).find((candidate) => candidate >= value);
}

// Checks per day, week or month, split into addresses that scored 55 or more and those below.
export function ActivityChart({ unit, buckets }) {
  const label = (bucket) => (unit === "month" ? monthLabel : dayLabel).format(bucket.start);
  return (
    <StackedBars
      bars={buckets.map((bucket) => ({
        key: bucket.start.getTime(),
        tick: label(bucket),
        name: unit === "week" ? `Week of ${label(bucket)}` : label(bucket),
        total: plural(bucket.calm + bucket.risky, "check"),
        detail: `${bucket.risky} scored below 55`,
        ...bucket,
      }))}
      calm="Scored 55 or more"
      risky="Scored below 55"
    />
  );
}

export function BreachYears({ years }) {
  return (
    <StackedBars
      bars={years.map(({ year, calm, risky }, index) => ({
        key: year,
        tick: String(year),
        name: index === years.length - 1 ? `${year} so far` : String(year),
        total: plural(calm + risky, "breach", "breaches"),
        detail: `${risky} kept passwords poorly`,
        calm,
        risky,
      }))}
      calm="Passwords safe, not taken or not known"
      risky="Passwords in plain text or weakly protected"
    />
  );
}

function StackedBars({ bars, calm, risky }) {
  const [active, setActive] = useState(null);
  const top = niceTop(Math.max(...bars.map((bar) => bar.calm + bar.risky), 1));
  const every = Math.ceil(bars.length / 6);
  const shown = active === null ? null : bars[active];

  return (
    <figure className="activity">
      <div className="activity-plot">
        <div className="activity-axis" aria-hidden="true">
          {[top, top / 2, 0].map((tick) => (
            <span key={tick}>{formatNumber(tick)}</span>
          ))}
        </div>
        <div className="activity-bars" onPointerLeave={() => setActive(null)}>
          {bars.map((bar, index) => (
            <button
              type="button"
              key={bar.key}
              className={index === active ? "activity-slot is-active" : "activity-slot"}
              aria-label={`${bar.name}: ${bar.total}, ${bar.detail}`}
              onPointerEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
            >
              <span className="activity-bar" aria-hidden="true">
                {bar.risky > 0 && <span className="bar-risky" style={{ height: `${(bar.risky / top) * 100}%` }} />}
                {bar.calm > 0 && <span className="bar-calm" style={{ height: `${(bar.calm / top) * 100}%` }} />}
              </span>
              {index % every === 0 && (
                <span className="activity-tick" aria-hidden="true">
                  {bar.tick}
                </span>
              )}
            </button>
          ))}
          {shown && (
            <div className="tooltip" style={{ left: `clamp(80px, ${((active + 0.5) / bars.length) * 100}%, calc(100% - 80px))`, top: `${100 - ((shown.calm + shown.risky) / top) * 100}%` }}>
              <strong>{shown.total}</strong>
              <span>{shown.detail}</span>
              <span className="tooltip-quiet">{shown.name}</span>
            </div>
          )}
        </div>
      </div>
      <figcaption className="legend">
        <span>
          <i className="swatch bar-calm" /> {calm}
        </span>
        <span>
          <i className="swatch bar-risky" /> {risky}
        </span>
      </figcaption>
    </figure>
  );
}

// One whole, split by verdict, with the counts beside their names.
export function VerdictSplit({ split, total }) {
  const present = split.filter((part) => part.count > 0);
  return (
    <div className="split">
      <div className="split-bar" role="img" aria-label={present.map((part) => `${part.label} ${part.count}`).join(", ")}>
        {present.map((part) => (
          <span key={part.key} className={`fill-${part.key}`} style={{ flexGrow: part.count }} title={`${part.label}: ${part.count}`} />
        ))}
      </div>
      <ul className="split-key">
        {split.map((part) => (
          <li key={part.key}>
            <i className={`swatch fill-${part.key}`} />
            {part.label}
            <strong>{formatNumber(part.count)}</strong>
            <span>{total ? Math.round((part.count / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RankedBars({ rows, total }) {
  const most = Math.max(...rows.map((row) => row.count), 1);
  return (
    <ul className="ranked">
      {rows.map((row) => (
        <li key={row.label} title={`${row.count} of ${total}`}>
          <span className="ranked-label">{row.label}</span>
          <span className="ranked-track" aria-hidden="true">
            <span style={{ width: `${(row.count / most) * 100}%` }} />
          </span>
          <strong>{formatNumber(row.count)}</strong>
        </li>
      ))}
    </ul>
  );
}

// One tick per address in the order it was checked. Height is the score, colour the verdict.
export function JobStrip({ results, total, verdictKey }) {
  return (
    <div className="strip" role="img" aria-label={`${results.length} of ${plural(total, "address", "addresses")} checked`}>
      {Array.from({ length: total }, (_, index) => {
        const result = results[index];
        return (
          <span
            key={index}
            className={result ? `fill-${verdictKey(result)}` : "is-waiting"}
            style={{ height: result ? `${18 + (result.trustScore || 0) * 0.82}%` : "18%" }}
          />
        );
      })}
    </div>
  );
}
