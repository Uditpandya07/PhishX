import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSession } from "../lib/session";
import { allRecords, bucketByTime, firstUsefulRange, inRange, latestPerAddress, RANGES, summarize } from "../lib/records";
import { formatNumber, plural } from "../lib/format";
import { signalLabel } from "../lib/verdict";
import { ActivityChart, RankedBars, VerdictSplit } from "../components/charts";
import CheckForm from "../components/CheckForm";
import RecordTable from "../components/RecordTable";
import Lattice from "../components/Lattice";
import { Choice, Empty } from "../components/ui";
import { Page } from "../components/Shell";

export default function Overview() {
  const { dashboard } = useSession();
  const records = useMemo(() => allRecords(dashboard), [dashboard]);
  const specimens = useMemo(() => latestPerAddress(records), [records]);
  const [range, setRange] = useState(() => firstUsefulRange(records));
  const slice = useMemo(() => inRange(records, range), [records, range]);
  const facts = useMemo(() => summarize(slice), [slice]);
  const activity = useMemo(() => bucketByTime(slice, range), [slice, range]);

  const hero = (
    <div className="hero">
      <div className="hero-words">
        <h1>Can this address be trusted?</h1>
        <CheckForm large />
        <p className="hero-note">
          {specimens.length
            ? "Each crystal is an address you have checked. The higher it floats, the higher it scored."
            : "Your first check sets a crystal here. Every address you check adds one."}
        </p>
        {specimens.length > 0 && (
          <p className="legend">
            {summarize(specimens)
              .split.filter((part) => part.count > 0)
              .map((part) => (
                <span key={part.key}>
                  <i className={`swatch fill-${part.key}`} /> {part.label}
                </span>
              ))}
          </p>
        )}
      </div>
      <Lattice records={specimens} />
    </div>
  );

  return (
    <Page title="Overview" hero={hero}>
      {records.length === 0 ? (
        <Empty title="Nothing checked yet">
          Type an address above to see how it scores, or <Link to="/bulk">check a whole list at once</Link>.
        </Empty>
      ) : (
        <>
          <Choice label="Period" hideLabel options={RANGES} value={range} onChange={setRange} />
          <section className="figures" aria-label="Summary">
            <Figure value={formatNumber(facts.total)} label={facts.total === 1 ? "address checked" : "addresses checked"} lead />
            <Figure value={facts.average ?? "–"} label="average score" />
            <Figure value={formatNumber(facts.severe)} label="high risk or critical" tone={facts.severe ? "high" : undefined} />
            <Figure value={formatNumber(facts.breached)} label="found in a breach" />
          </section>
          {facts.total === 0 ? (
            <Empty title="No checks in this period">Choose a longer period to see earlier ones.</Empty>
          ) : (
            <>
              <div className="overview-grid">
                <section>
                  <h2>Checks per {activity.unit}</h2>
                  <ActivityChart {...activity} />
                </section>
                <section>
                  <h2>How they scored</h2>
                  <VerdictSplit split={facts.split} total={facts.total} />
                  {facts.reasons.length > 0 && (
                    <>
                      <h2 className="spaced">What counted against them</h2>
                      <RankedBars rows={facts.reasons.slice(0, 5).map((reason) => ({ label: signalLabel(reason.signal), count: reason.count }))} total={facts.total} />
                    </>
                  )}
                </section>
              </div>
              <section>
                <div className="section-head">
                  <h2>Latest checks</h2>
                  <Link to="/history">See all {plural(records.length, "check")}</Link>
                </div>
                <RecordTable records={slice.slice(0, 8)} label="Latest checks" />
              </section>
            </>
          )}
        </>
      )}
    </Page>
  );
}

function Figure({ value, label, tone, lead }) {
  return (
    <p className={lead ? "figure figure-lead" : "figure"}>
      <strong className={tone ? `text-${tone}` : undefined}>{value}</strong>
      <span>{label}</span>
    </p>
  );
}
