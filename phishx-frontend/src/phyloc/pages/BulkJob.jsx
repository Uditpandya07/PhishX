import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FileDown } from "lucide-react";
import { useSession } from "../lib/session";
import { formatDayTime, plural, saveFile } from "../lib/format";
import { csvCell, summarize } from "../lib/records";
import { reasonsOf, signalLabel, verdictByName } from "../lib/verdict";
import { JobStrip, VerdictSplit } from "../components/charts";
import { Button, Choice, Empty, TableFrame } from "../components/ui";
import { VerdictTag } from "../components/Verdict";
import { Page } from "../components/Shell";

export default function BulkJob() {
  const { id } = useParams();
  const { dashboard, startCheck } = useSession();
  const navigate = useNavigate();
  const [verdict, setVerdict] = useState("all");
  const job = dashboard.bulkJobs.find((entry) => entry.id === id);
  const facts = useMemo(() => summarize(job?.results || []), [job?.results]);

  if (!job) {
    return (
      <Page title="Bulk check" heading="No such bulk check">
        <Empty title="This bulk check does not exist, or it belongs to another account">
          <Link to="/bulk">See your bulk checks</Link>
        </Empty>
      </Page>
    );
  }

  const running = job.status === "processing";
  const rows = job.results
    .filter((result) => verdict === "all" || verdictByName(result.verdict).key === verdict)
    .sort((a, b) => (running ? 0 : a.trustScore - b.trustScore));

  const openReport = (email) => {
    startCheck(email);
    navigate("/lookups/new");
  };
  const download = () => {
    const lines = job.results.map((result) =>
      [result.email, result.trustScore, result.verdict, result.signals.map(signalLabel).join("; ")].map(csvCell).join(","),
    );
    saveFile(["Address,Score,Verdict,Findings", ...lines].join("\r\n"), `phyloc-bulk-${job.id}.csv`, "text/csv");
  };

  return (
    <Page
      title="Bulk check"
      heading={plural(job.total, "address", "addresses")}
      intro={
        running
          ? `${job.results.length} checked so far. You can leave this page, the check carries on.`
          : job.status === "failed"
            ? job.summary
            : `Checked ${formatDayTime(job.createdAt)}`
      }
    >
      <JobStrip results={job.results} total={job.total} verdictKey={(result) => verdictByName(result.verdict).key} />
      {job.results.length === 0 ? (
        <p className="quiet" role="status">
          {running ? "Waiting for the first answer" : "It stopped before the first address was checked."}
        </p>
      ) : (
        <>
          <VerdictSplit split={facts.split} total={facts.total} />
          <section>
            <div className="section-head">
              <Choice
                label="Verdict"
                hideLabel
                options={[
                  { value: "all", label: "All", count: facts.total },
                  ...facts.split.filter((part) => part.count).map((part) => ({ value: part.key, label: part.label, count: part.count })),
                ]}
                value={verdict}
                onChange={setVerdict}
              />
              <Button variant="secondary" icon={FileDown} onClick={download} disabled={running}>
                Download CSV
              </Button>
            </div>
            <TableFrame label="Results">
              <table className="records">
                <thead>
                  <tr>
                    <th scope="col">Address</th>
                    <th scope="col">Verdict</th>
                    <th scope="col" className="is-number">
                      Score
                    </th>
                    <th scope="col" className="col-reason">
                      Counted against it
                    </th>
                    <th scope="col">
                      <span className="sr-only">Report</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((result, index) => (
                    <tr key={`${result.email}-${index}`}>
                      <td className="col-address">{result.email}</td>
                      <td>
                        <VerdictTag verdict={result.verdict} />
                      </td>
                      <td className="is-number">{result.trustScore}</td>
                      <td className="col-reason">{reasonsOf(result).map(signalLabel).join(", ") || "Nothing"}</td>
                      <td className="is-number">
                        <button type="button" className="link nowrap" onClick={() => openReport(result.email)}>
                          Full report
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableFrame>
          </section>
        </>
      )}
    </Page>
  );
}
