import { useMemo } from "react";
import { findBreach } from "../lib/breaches";
import { summarizeCatalogue } from "../lib/catalogue";
import { formatCompact, formatMonth, formatNumber } from "../lib/format";
import { passwordOf } from "../lib/passwords";
import { BreachYears } from "./charts";
import { Button, Empty, Field } from "./ui";

/** Every breach on record, whoever was in it. `asked` is the site being looked up. */
export default function KnownBreaches({ catalogue, asked, onAsk }) {
  const { breaches, failed, retry } = catalogue;
  const facts = useMemo(() => breaches && summarizeCatalogue(breaches), [breaches]);

  if (failed) {
    return (
      <Empty title="The breach list did not load" action={<Button variant="secondary" onClick={retry}>Try again</Button>}>
        Checking addresses still works.
      </Empty>
    );
  }
  if (!facts) return null;
  return (
    <section id="breaches" className="known">
      <h2>What has already leaked</h2>
      <div className="figures">
        <Figure value={formatNumber(facts.total)} label="known breaches" lead />
        <Figure value={formatCompact(facts.records)} label="records taken" />
        <Figure value={formatNumber(facts.readable)} label="kept passwords poorly" />
        <Figure value={formatNumber(facts.recent)} label={`so far in ${facts.thisYear}`} />
      </div>
      <Site breaches={breaches} asked={asked} onAsk={onAsk} />
      <div className="overview-grid">
        <div>
          <h3>Breaches per year</h3>
          <BreachYears years={facts.years} />
        </div>
        <div>
          <h3>Latest breaches</h3>
          <ul className="latest">
            {facts.latest.map((breach) => (
              <li key={breach.name}>
                <button type="button" onClick={() => onAsk(breach.name)}>
                  <strong>{breach.name}</strong>
                  <span>{formatMonth(breach.breachedDate)}</span>
                  <span className="latest-size">{formatCompact(breach.exposedRecords)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const PASSWORD_LINES = {
  plain: "Passwords were in plain text.",
  weak: "Passwords were only weakly protected.",
  strong: "Passwords were well protected.",
  unknown: "Nobody knows how its passwords were protected.",
  none: "No passwords were taken.",
};

function Site({ breaches, asked, onAsk }) {
  const breach = findBreach(breaches, asked);
  let answer = null;
  if (breach) {
    const taken = (breach.exposedData || []).filter((kind) => !/password/i.test(kind)).join(", ").toLowerCase();
    answer = (
      <>
        <strong>{breach.name}</strong> lost {formatCompact(breach.exposedRecords)} records in {formatMonth(breach.breachedDate)}
        {taken && `: ${taken}`}. {PASSWORD_LINES[passwordOf(breach).key]}
      </>
    );
  } else if (asked.trim().length > 2) {
    answer = "No breach by that name is on record. That does not prove there was none.";
  }
  return (
    <div className="one-breach">
      <Field label="Has a site you use been breached?">
        {(props) => (
          <>
            <input {...props} className="input" type="search" list="every-breach" autoComplete="off" placeholder="LinkedIn, Adobe, canva.com" value={asked} onChange={(event) => onAsk(event.target.value)} />
            <datalist id="every-breach">
              {breaches.map((entry) => (
                <option key={entry.name} value={entry.name} />
              ))}
            </datalist>
          </>
        )}
      </Field>
      <p role="status" className="one-answer">
        <span>{answer || <span className="quiet">Type a name, or pick one from the latest breaches.</span>}</span>
      </p>
    </div>
  );
}

export function Figure({ value, label, tone, lead }) {
  return (
    <p className={lead ? "figure figure-lead" : "figure"}>
      <strong className={tone ? `text-${tone}` : undefined}>{value}</strong>
      <span>{label}</span>
    </p>
  );
}
