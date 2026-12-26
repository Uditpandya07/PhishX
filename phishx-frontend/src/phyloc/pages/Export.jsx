import { useMemo, useState } from "react";
import { FileDown } from "lucide-react";
import { useSession } from "../lib/session";
import { allRecords, csvCell, inRange, RANGES } from "../lib/records";
import { localDateStamp, plural, saveFile } from "../lib/format";
import { isSevere, signalLabel } from "../lib/verdict";
import FirstChecks from "../components/FirstChecks";
import { Button, Choice, Empty } from "../components/ui";
import { Page } from "../components/Shell";

const FORMATS = [
  { value: "csv", label: "CSV", note: "One row per check, for a spreadsheet." },
  { value: "json", label: "JSON", note: "The same rows for another program. Checks run one by one include every source's full answer." },
  { value: "txt", label: "Text log", note: "One line per check, easy to read and to search." },
];
const PREVIEW = 6;

function write(records, format) {
  if (format === "csv") {
    const rows = records.map((record) =>
      [record.createdAt, record.email, record.trustScore, record.verdict, record.breachCount, record.signals.map(signalLabel).join("; "), record.source]
        .map(csvCell)
        .join(","),
    );
    return ["Checked at,Address,Score,Verdict,Breaches,Findings,Kind", ...rows].join("\r\n");
  }
  if (format === "json") return JSON.stringify(records.map(({ href, ...record }) => record), null, 2);
  const widest = Math.max(...records.map((record) => record.email.length), 0);
  return records
    .map((record) => `${record.createdAt}  ${record.email.padEnd(widest)}  ${String(record.trustScore).padStart(3)}  ${record.verdict}`)
    .join("\n");
}

export default function Export() {
  const { dashboard, api, notify } = useSession();
  const [format, setFormat] = useState("csv");
  const [range, setRange] = useState("all");
  const [scope, setScope] = useState("all");
  const [busy, setBusy] = useState(false);
  const records = useMemo(() => allRecords(dashboard), [dashboard]);
  const chosen = useMemo(
    () => inRange(records, range).filter((record) => scope === "all" || isSevere(record)),
    [records, range, scope],
  );
  const preview = useMemo(() => write(chosen.slice(0, PREVIEW), format), [chosen, format]);

  const download = async () => {
    setBusy(true);
    try {
      let rows = chosen;
      if (format === "json") {
        const { lookups } = await api("/phyloc/lookups");
        const full = new Map(lookups.map((lookup) => [lookup.id, lookup]));
        rows = chosen.map((record) => ({ ...full.get(record.id), ...record }));
      }
      const type = { csv: "text/csv", json: "application/json", txt: "text/plain" }[format];
      saveFile(write(rows, format), `phyloc-checks-${localDateStamp()}.${format}`, type);
      notify(`Exported ${plural(rows.length, "check")}`);
    } catch (error) {
      notify(error.message, { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page title="Export" intro="Take your checks into a spreadsheet, a script or an archive">
      {records.length === 0 ? (
        <>
          <Empty title="Nothing to export yet">Check an address first. It will show up here.</Empty>
          <FirstChecks />
        </>
      ) : (
        <div className="export-grid">
          <div className="export-options">
            <Choice label="Format" options={FORMATS} value={format} onChange={setFormat} />
            <p className="quiet">{FORMATS.find((entry) => entry.value === format).note}</p>
            <Choice label="Period" options={RANGES} value={range} onChange={setRange} />
            <Choice
              label="Include"
              options={[
                { value: "all", label: "Every check" },
                { value: "severe", label: "High risk and critical" },
              ]}
              value={scope}
              onChange={setScope}
            />
            <Button icon={FileDown} busy={busy} disabled={!chosen.length} onClick={download}>
              {chosen.length ? `Export ${plural(chosen.length, "check")}` : "No checks to export"}
            </Button>
          </div>
          <div className="export-preview">
            <h2>{chosen.length > PREVIEW ? `First ${PREVIEW} of ${chosen.length}` : "Preview"}</h2>
            <pre tabIndex={0}>{chosen.length ? preview : "Nothing matches these choices."}</pre>
          </div>
        </div>
      )}
    </Page>
  );
}
