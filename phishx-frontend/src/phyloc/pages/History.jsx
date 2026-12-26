import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSession } from "../lib/session";
import { allRecords, filterRecords } from "../lib/records";
import { verdictByName, VERDICTS } from "../lib/verdict";
import { plural } from "../lib/format";
import RecordTable from "../components/RecordTable";
import FirstChecks from "../components/FirstChecks";
import { Button, Choice, Empty, Field } from "../components/ui";
import { Page } from "../components/Shell";

const STEP = 50;

export default function History() {
  const { dashboard } = useSession();
  const records = useMemo(() => allRecords(dashboard), [dashboard]);
  const [query, setQuery] = useState("");
  const [verdict, setVerdict] = useState("all");
  const [source, setSource] = useState("all");
  const [sort, setSort] = useState({ key: "createdAt", down: true });
  const [limit, setLimit] = useState(STEP);

  // Counts follow the other filters, so each choice says how many rows it would show.
  const scoped = useMemo(() => filterRecords(records, { query, source }), [records, query, source]);
  const rows = useMemo(() => {
    const direction = sort.down ? -1 : 1;
    return filterRecords(scoped, { verdict }).sort((a, b) => {
      const [left, right] = [a[sort.key], b[sort.key]];
      return direction * (typeof left === "number" ? left - right : String(left).localeCompare(String(right)));
    });
  }, [scoped, verdict, sort]);

  const narrow = (apply) => (value) => {
    apply(value);
    setLimit(STEP);
  };
  const onSort = (key) => setSort((current) => ({ key, down: current.key === key ? !current.down : key !== "email" }));
  const clear = () => {
    setQuery("");
    setVerdict("all");
    setSource("all");
  };

  return (
    <Page title="History" intro={`${plural(records.length, "check")}, alone and in bulk`}>
      {records.length === 0 ? (
        <>
          <Empty title="Nothing checked yet">
            Check an address above, or <Link to="/bulk">check a whole list at once</Link>.
          </Empty>
          <FirstChecks />
        </>
      ) : (
        <>
          <div className="filters">
            <Field label="Find an address">
              {(props) => <input {...props} className="input" type="search" placeholder="Part of an address or domain" value={query} onChange={(event) => narrow(setQuery)(event.target.value)} />}
            </Field>
            <Choice
              label="Checked"
              options={[
                { value: "all", label: "Either way" },
                { value: "single", label: "One by one" },
                { value: "bulk", label: "In bulk" },
              ]}
              value={source}
              onChange={narrow(setSource)}
            />
          </div>
          <Choice
            label="Verdict"
            hideLabel
            options={[
              { value: "all", label: "All", count: scoped.length },
              ...VERDICTS.map(({ key, label }) => ({
                value: key,
                label,
                count: scoped.filter((record) => verdictByName(record.verdict).key === key).length,
              })),
            ]}
            value={verdict}
            onChange={narrow(setVerdict)}
          />
          {rows.length === 0 ? (
            <Empty title="No checks match" action={<Button variant="secondary" onClick={clear}>Clear filters</Button>}>
              Try a shorter search or another verdict.
            </Empty>
          ) : (
            <>
              <RecordTable records={rows.slice(0, limit)} label="All checks" sort={sort} onSort={onSort} />
              {rows.length > limit && (
                <div className="more">
                  <Button variant="secondary" onClick={() => setLimit(limit + STEP)}>
                    Show {Math.min(STEP, rows.length - limit)} more
                  </Button>
                  <span>
                    {limit} of {rows.length}
                  </span>
                </div>
              )}
            </>
          )}
        </>
      )}
    </Page>
  );
}
