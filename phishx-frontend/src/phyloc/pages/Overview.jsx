import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSession } from "../lib/session";
import { allRecords, bucketByTime, firstUsefulRange, inRange, latestPerAddress, RANGES, summarize } from "../lib/records";
import { formatNumber, plural } from "../lib/format";
import { signalLabel } from "../lib/verdict";
import { crystalsOfBreaches, kindsIn, useCatalogue } from "../lib/catalogue";
import { crystalsOfChecks } from "../lib/crystal";
import { ActivityChart, RankedBars, VerdictSplit } from "../components/charts";
import CheckForm from "../components/CheckForm";
import FirstChecks from "../components/FirstChecks";
import KnownBreaches, { Figure } from "../components/KnownBreaches";
import RecordTable from "../components/RecordTable";
import Lattice from "../components/Lattice";
import { Choice, Empty } from "../components/ui";
import { Page } from "../components/Shell";

// Breaches shown to someone with no checks yet, and the cells a first few checks stand in.
const BREACHES = 81;
const BED = 25;
const ENOUGH = 9;

export default function Overview() {
  const { dashboard } = useSession();
  const navigate = useNavigate();
  const catalogue = useCatalogue();
  const [site, setSite] = useState("");
  const records = useMemo(() => allRecords(dashboard), [dashboard]);
  const specimens = useMemo(() => latestPerAddress(records), [records]);
  const [range, setRange] = useState(() => firstUsefulRange(records));
  const slice = useMemo(() => inRange(records, range), [records, range]);
  const facts = useMemo(() => summarize(slice), [slice]);
  const activity = useMemo(() => bucketByTime(slice, range), [slice, range]);
  const isNew = records.length === 0;
  const crystals = useMemo(
    () => (isNew ? crystalsOfBreaches(catalogue.breaches || [], BREACHES) : crystalsOfChecks(specimens)),
    [isNew, catalogue.breaches, specimens],
  );

  const showBreach = (crystal) => {
    setSite(crystal.name);
    document.getElementById("breaches")?.scrollIntoView({ behavior: "smooth" });
  };

  const hero = (
    <div className="hero">
      <div className="hero-words">
        <h1>Can this address be trusted?</h1>
        <CheckForm large />
        {isNew ? <BreachNote crystals={crystals} /> : <CheckNote specimens={specimens} />}
      </div>
      {isNew ? (
        <Lattice crystals={crystals} bed={BREACHES} rise={1.6} onOpen={showBreach} label={`${crystals.length} of the largest data breaches, one crystal each.`} />
      ) : (
        <Lattice
          crystals={crystals}
          bed={crystals.length < ENOUGH ? BED : 0}
          onOpen={(crystal) => navigate(crystal.href)}
          label={`${plural(crystals.length, "address", "addresses")}, one crystal each.`}
        />
      )}
    </div>
  );

  return (
    <Page title="Overview" hero={hero}>
      {isNew ? (
        <FirstChecks />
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
      <KnownBreaches catalogue={catalogue} asked={site} onAsk={setSite} />
    </Page>
  );
}

function CheckNote({ specimens }) {
  return (
    <>
      <p className="hero-note">Each crystal is an address you have checked. The higher it floats, the higher it scored.</p>
      <Legend
        entries={summarize(specimens)
          .split.filter((part) => part.count > 0)
          .map((part) => ({ tone: part.key, label: part.label }))}
      />
    </>
  );
}

function BreachNote({ crystals }) {
  if (!crystals.length) return <p className="hero-note">Your first check sets a crystal here. Every address you check adds one.</p>;
  return (
    <>
      <p className="hero-note">
        These are {crystals.length} of the largest breaches on record. The higher a crystal floats, the more was taken. Once you check an
        address, your own crystals stand here.
      </p>
      <Legend entries={kindsIn(crystals)} />
    </>
  );
}

function Legend({ entries }) {
  return (
    <p className="legend">
      {entries.map((entry) => (
        <span key={entry.tone}>
          <i className={`swatch fill-${entry.tone}`} /> {entry.label}
        </span>
      ))}
    </p>
  );
}
