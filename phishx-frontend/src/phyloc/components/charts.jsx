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
  const [active, setActive] = useState(null);
  const top = niceTop(Math.max(...buckets.map((bucket) => bucket.calm + bucket.risky), 1));
  const label = (bucket) => (unit === "month" ? monthLabel : dayLabel).format(bucket.start);
  const name = (bucket) => (unit === "week" ? `Week of ${label(bucket)}` : label(bucket));
  const every = Math.ceil(buckets.length / 6);
  const shown = active === null ? null : buckets[active];

  return (
    <figure className="activity">
      <div className="activity-plot">
        <div className="activity-axis" aria-hidden="true">
          {[top, top / 2, 0].map((tick) => (
            <span key={tick}>{formatNumber(tick)}</span>
          ))}
        </div>
        <div className="activity-bars" onPointerLeave={() => setActive(null)}>
          {buckets.map((bucket, index) => (
            <button
              type="button"
              key={bucket.start.getTime()}
              className={index === active ? "activity-slot is-active" : "activity-slot"}
              aria-label={`${name(bucket)}: ${plural(bucket.calm + bucket.risky, "check")}, ${bucket.risky} below 55`}
              onPointerEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
            >
              <span className="activity-bar" aria-hidden="true">
                {bucket.risky > 0 && <span className="bar-risky" style={{ height: `${(bucket.risky / top) * 100}%` }} />}
                {bucket.calm > 0 && <span className="bar-calm" style={{ height: `${(bucket.calm / top) * 100}%` }} />}
              </span>
              {index % every === 0 && (
                <span className="activity-tick" aria-hidden="true">
                  {label(bucket)}
                </span>
              )}
            </button>
          ))}
          {shown && (
            <div className="tooltip" style={{ left: `clamp(80px, ${((active + 0.5) / buckets.length) * 100}%, calc(100% - 80px))`, top: `${100 - ((shown.calm + shown.risky) / top) * 100}%` }}>
              <strong>{plural(shown.calm + shown.risky, "check")}</strong>
              <span>{shown.risky} scored below 55</span>
              <span className="tooltip-quiet">{name(shown)}</span>
            </div>
          )}
        </div>
      </div>
      <figcaption className="legend">
        <span>
          <i className="swatch bar-calm" /> Scored 55 or more
        </span>
        <span>
          <i className="swatch bar-risky" /> Scored below 55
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
