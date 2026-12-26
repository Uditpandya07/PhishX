import { useMemo, useState } from "react";
import { cutShield } from "../lib/crystal";
import { branchTone, describeSource, sourcesIn } from "../lib/sources";
import { VerdictIcon } from "./Verdict";

const OUTLINE = "M50 15L85 30L75 65L50 95L25 65L15 30Z";

/**
 * How a score came to be: the Phyloc shield cut into one facet per
 * source. A facet's size is its share of the score, its colour what it found.
 */
export default function ShieldReading({ components, lookup }) {
  const [focus, setFocus] = useState(null);
  const sources = useMemo(() => sourcesIn(lookup?.breakdown.components), [lookup]);
  const facets = useMemo(() => cutShield(sources.map((source) => source.weight)), [sources]);
  const tones = sources.map((source) => branchTone(components[source.id]));

  return (
    <div className="reading">
      <svg className={focus === null ? "shield" : "shield has-focus"} viewBox="11 11 78 88" aria-hidden="true">
        <path d={OUTLINE} className="shield-bed" />
        {facets.map((facet, index) => {
          const tone = tones[index];
          const answered = tone !== "pending" && tone !== "absent";
          return (
            <g
              key={`${sources[index].id}${answered}`}
              className={`facet is-${tone}${focus === index ? " is-focus" : ""}`}
              style={{ "--away-x": `${(facet.away[0] * 14).toFixed(1)}px`, "--away-y": `${(facet.away[1] * 14).toFixed(1)}px` }}
              onPointerEnter={() => setFocus(index)}
              onPointerLeave={() => setFocus(null)}
            >
              <polygon points={facet.outer} className="facet-face" />
              {answered && (
                <>
                  <polygon points={facet.outer} fill="#0d0a2a" opacity={facet.shade} />
                  <polygon points={facet.inner} fill="#fff" opacity="0.2" />
                </>
              )}
              <polygon points={facet.outer} className="facet-edge" />
            </g>
          );
        })}
        <polygon points="50,43 65,50 50,57 35,50" className="shield-core" />
      </svg>
      <ul className="reading-rows">
        {sources.map((source, index) => {
          const component = components[source.id];
          const tone = tones[index];
          return (
            <li
              key={source.id}
              className={`reading-row is-${tone}${focus === index ? " is-focus" : ""}`}
              onPointerEnter={() => setFocus(index)}
              onPointerLeave={() => setFocus(null)}
            >
              <svg className="locator" viewBox="13 13 74 84" aria-hidden="true">
                <path d={OUTLINE} />
                <polygon points={facets[index].outer} className={`facet is-${tone}`} />
              </svg>
              <span className="reading-text">
                <strong>{source.name}</strong>
                <span>{describeSource(source, component, lookup)}</span>
              </span>
              <span className="reading-score">
                {component?.available && (
                  <span>
                    <VerdictIcon tone={tone} size={15} />
                    {component.score}
                  </span>
                )}
                {tone !== "absent" && <small>{Math.round(source.weight * 100)}% of score</small>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
