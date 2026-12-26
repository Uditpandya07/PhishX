import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FileUp } from "lucide-react";
import { findAddresses } from "../lib/address";
import { useSession } from "../lib/session";
import { formatDayTime, plural } from "../lib/format";
import { verdictByName } from "../lib/verdict";
import { JobStrip } from "../components/charts";
import { Button, Empty, Field } from "../components/ui";
import { Page } from "../components/Shell";

const LIMIT = 250;

export default function Bulk() {
  const { dashboard, api, setDashboard, notify } = useSession();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const file = useRef(null);
  const navigate = useNavigate();
  const list = useMemo(() => findAddresses(text), [text]);
  const sending = list.addresses.slice(0, LIMIT);
  const skipped = list.words + list.invalid.length;
  const over = list.addresses.length - sending.length;

  const openFile = async (picked) => {
    if (!picked) return;
    if (picked.size > 2_000_000) {
      setError("That file is over 2 MB. Split it into smaller lists.");
      return;
    }
    const content = await picked.text();
    if (!findAddresses(content).addresses.length) {
      setError(`No email addresses found in ${picked.name}.`);
      return;
    }
    setError("");
    setText((current) => (current.trim() ? `${current.trim()}\n${content}` : content));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!sending.length) {
      setError(text.trim() ? "There is no email address in that text. One looks like name@company.com." : "Add at least one address first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { job } = await api("/phyloc/bulk-jobs", { method: "POST", body: { emails: sending } });
      setDashboard((current) => ({ ...current, bulkJobs: [job, ...current.bulkJobs] }));
      notify(`Checking ${plural(sending.length, "address", "addresses")}${skipped ? `. Skipped ${skipped === 1 ? "one entry that is not an address" : `${skipped} entries that are not addresses`}` : ""}`);
      navigate(`/bulk/${job.id}`);
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  };

  const notes = [
    list.words && list.addresses.length && `Skipping ${plural(list.words, "word")} that ${list.words === 1 ? "is not an address" : "are not addresses"}`,
    list.repeats && `${plural(list.repeats, "repeat")} skipped`,
    list.invalid.length && `${list.invalid.length} not valid: ${list.invalid.slice(0, 3).join(", ")}${list.invalid.length > 3 ? " and more" : ""}`,
    over > 0 && `${over} over the limit of ${LIMIT} and will be left out`,
  ].filter(Boolean);

  return (
    <Page title="Bulk check" intro={`Check up to ${LIMIT} addresses in one go`}>
      <form
        className="bulk-form"
        onSubmit={onSubmit}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          openFile(event.dataTransfer.files[0]);
        }}
      >
        <Field label="Addresses" hint={notes.length ? notes.join(". ") : "Paste a list, or drop a CSV or text file here"} error={error}>
          {(props) => (
            <textarea
              {...props}
              className="input"
              rows={8}
              spellCheck="false"
              placeholder={"billing@example.com\nhello@example.org"}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setError("");
              }}
            />
          )}
        </Field>
        <div className="actions">
          <Button type="submit" busy={busy}>
            {sending.length ? `Check ${plural(sending.length, "address", "addresses")}` : "Check addresses"}
          </Button>
          <Button variant="secondary" icon={FileUp} onClick={() => file.current.click()}>
            Open a file
          </Button>
          <input
            ref={file}
            type="file"
            accept=".csv,.txt,text/csv,text/plain"
            hidden
            onChange={(event) => {
              openFile(event.target.files[0]);
              event.target.value = "";
            }}
          />
        </div>
      </form>
      <section>
        <h2>Earlier bulk checks</h2>
        {dashboard.bulkJobs.length === 0 ? (
          <Empty title="No bulk checks yet">Each one is kept here with its results.</Empty>
        ) : (
          <ul className="jobs">
            {dashboard.bulkJobs.map((job) => (
              <li key={job.id}>
                <Link to={`/bulk/${job.id}`}>
                  <span className="job-text">
                    <strong>{plural(job.total, "address", "addresses")}</strong>
                    <span>{formatDayTime(job.createdAt)}</span>
                  </span>
                  <JobStrip results={job.results} total={job.total} verdictKey={(result) => verdictByName(result.verdict).key} />
                  <span className={job.status === "failed" ? "job-state text-high" : "job-state"}>
                    {job.status === "processing" ? `${job.progress}% done` : job.status === "failed" ? "Stopped early" : countSevere(job)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Page>
  );
}

const countSevere = (job) => {
  const count = job.results.filter((result) => ["high", "critical"].includes(verdictByName(result.verdict).key)).length;
  return count ? `${count} high or critical` : "None at high risk";
};
