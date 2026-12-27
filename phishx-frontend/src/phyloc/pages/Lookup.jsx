import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { animate, useReducedMotion } from "framer-motion";
import { FileDown, RotateCw } from "lucide-react";
import { useSession } from "../lib/session";
import { CAPS, SOURCES } from "../lib/sources";
import { leaksOf } from "../lib/breaches";
import { formatDay, formatDayTime, formatSeconds, localDateStamp, plural, saveFile } from "../lib/format";
import { verdictByName } from "../lib/verdict";
import { useSlow } from "../lib/hooks";
import { renderReport } from "../lib/report";
import Leaks from "../components/Leaks";
import CheckForm from "../components/CheckForm";
import ShieldReading from "../components/ShieldReading";
import { VerdictIcon } from "../components/Verdict";
import { Button, Empty } from "../components/ui";
import { Page } from "../components/Shell";

const byId = (components) => Object.fromEntries(components.map((component) => [component.id, component]));

export default function Lookup() {
  const { id = "new" } = useParams();
  const { api, user, scan, startCheck, canCheck } = useSession();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(null);
  const [problem, setProblem] = useState(null);
  const live = id === "new";
  const fromScan = scan?.lookup && (live || scan.lookup.id === id) ? scan.lookup : null;
  const lookup = fromScan || (saved?.id === id ? saved : null);

  // Once the running check is saved it gets its own address. Checks without an account are not saved.
  useEffect(() => {
    if (live && scan?.lookup?.id) navigate(`/lookups/${scan.lookup.id}`, { replace: true });
  }, [live, scan?.lookup?.id, navigate]);

  useEffect(() => {
    if (live || fromScan) return undefined;
    let current = true;
    setProblem(null);
    api(`/phyloc/lookups/${id}`)
      .then((answer) => current && setSaved(answer.lookup))
      .catch((error) => current && setProblem(error));
    return () => {
      current = false;
    };
  }, [id, live, fromScan, api]);

  if (live && !scan) return <Navigate to="/" replace />;

  if (problem) {
    return (
      <Page title="Report" heading={problem.status === 404 ? "No such report" : "The report did not load"}>
        <Empty title={problem.status === 404 ? "This report does not exist, or it belongs to another account" : problem.message}>
          Find it in History, or check the address again.
        </Empty>
      </Page>
    );
  }

  const failed = live && scan.status === "failed";
  const running = live && scan.status === "running";
  const email = lookup?.email || (live ? scan.email : "");
  const components = lookup ? byId(lookup.breakdown.components) : live ? scan.components : {};

  const recheck = () => {
    startCheck(email, { fresh: true });
    navigate("/lookups/new");
  };
  const download = () => saveFile(renderReport(lookup, user), `phyloc-report-${localDateStamp(new Date(lookup.createdAt))}.html`, "text/html");

  const hero = (
    <div className="report">
      <div className="report-top">
        <h1>{email || "Loading report"}</h1>
        <CheckForm />
      </div>
      <div className="report-body">
        <div className="report-score">
          {lookup ? (
            <Score lookup={lookup} counts={Boolean(fromScan)} />
          ) : failed ? (
            <div role="alert">
              <p className="report-verdict">The check failed</p>
              <p>{scan.error}</p>
            </div>
          ) : running ? (
            <Progress scan={scan} />
          ) : null}
          {(lookup || failed) && (
            <div className="actions">
              {lookup && (
                <Button icon={FileDown} onClick={download}>
                  Download report
                </Button>
              )}
              {canCheck ? (
                <Button variant={lookup ? "secondary" : "primary"} icon={RotateCw} onClick={recheck}>
                  Check again
                </Button>
              ) : (
                <Link className="button button-secondary" to="/?mode=register">
                  Create an account
                </Link>
              )}
            </div>
          )}
          {lookup && !user && <p className="report-meta">This check is not saved. An account keeps your checks and can check 250 addresses at once.</p>}
        </div>
        {(lookup || live) && <ShieldReading components={components} lookup={lookup} />}
      </div>
    </div>
  );

  return (
    // The title reaches Google Analytics, so the address stays out of it.
    <Page title="Report" hero={hero}>
      {lookup ? (
        <Details lookup={lookup} />
      ) : (
        !failed && <p className="quiet">Breaches and mail servers appear here when the check is done.</p>
      )}
    </Page>
  );
}

function Score({ lookup, counts }) {
  const verdict = verdictByName(lookup.verdict);
  const cap = CAPS[lookup.breakdown.cap]?.(lookup);
  const leaks = leaksOf(lookup).length;
  return (
    <>
      <p className="score">
        <CountUp to={lookup.trustScore} play={counts} />
        <span>out of 100</span>
      </p>
      <p className="report-verdict">
        <VerdictIcon tone={verdict.key} size={22} />
        {verdict.label}
      </p>
      <p>{cap ? `${cap} ${verdict.advice}` : verdict.advice}</p>
      {leaks > 0 && (
        <p>
          <a href="#leaks">Leaked in {plural(leaks, "breach", "breaches")}</a>. That happened to its owner, and makes a taken-over account more likely.
        </p>
      )}
      <p className="report-meta">
        Checked {formatDayTime(lookup.createdAt)}
        {lookup.cached ? ", from answers less than a day old" : ` in ${formatSeconds(lookup.executionTimeMs)}`}
      </p>
    </>
  );
}

function CountUp({ to, play }) {
  const still = useReducedMotion();
  const node = useRef(null);
  useEffect(() => {
    if (!play || still) {
      node.current.textContent = String(to);
      return undefined;
    }
    const run = animate(0, to, {
      duration: 0.7,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (value) => {
        if (node.current) node.current.textContent = String(Math.round(value));
      },
    });
    return () => run.stop();
  }, [to, play, still]);
  return <strong ref={node}>{to}</strong>;
}

function Progress({ scan }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(timer);
  }, []);
  const answered = Object.keys(scan.components).length;
  const slow = useSlow();
  return (
    <div>
      <p className="score is-running">
        <strong>{answered}</strong>
        <span>of {SOURCES.length} answers in</span>
      </p>
      <p className="report-verdict" role="status">
        Checking
      </p>
      <p>
        {slow && !answered
          ? "The server was asleep and is waking up. This can take a minute."
          : "Each facet locks into place when its source answers. Most checks take a few seconds."}
      </p>
      <p className="report-meta">{formatSeconds(Math.max(0, now - scan.startedAt))}</p>
    </div>
  );
}

function Details({ lookup }) {
  const servers = lookup.dns?.mx?.mxRecords || [];
  const addresses = [...(lookup.dns?.dns?.ipv4 || []), ...(lookup.dns?.dns?.ipv6 || [])];
  const invalid = lookup.syntax?.valid === false;

  if (invalid) {
    return (
      <Empty title="Nothing more to show">{lookup.syntax.error}. Fix the address and check it again.</Empty>
    );
  }

  return (
    <>
      <Leaks lookup={lookup} />
      <section>
        <h2>Mail servers and domain</h2>
        <dl className="facts">
          <Fact term="Domain">{lookup.syntax?.domain}</Fact>
          <Fact term="Mail servers">{servers.length ? servers.map((server) => <span key={server.exchange}>{server.exchange}</span>) : "None"}</Fact>
          <Fact term="Resolves to">{addresses.length ? addresses.slice(0, 6).map((address) => <span key={address}>{address}</span>) : "No address"}</Fact>
          <Fact term="Mailbox check">
            {lookup.dns?.smtp?.valid ? "Confirmed by the mail server" : lookup.dns?.smtp?.error || "Not possible without a mail server"}
          </Fact>
          {lookup.registration?.createdAt && <Fact term="Registered">{formatDay(lookup.registration.createdAt)}</Fact>}
          {lookup.dns?.senderRules?.known && (
            <Fact term="Protection against forgery">
              <span>SPF {lookup.dns.senderRules.spf ? "set" : "missing"}</span>
              <span>DMARC {DMARC[lookup.dns.senderRules.dmarc?.policy] || "missing"}</span>
            </Fact>
          )}
        </dl>
        <p className="quiet">
          Got a link from this sender too?{" "}
          <a href="/scanner">Check it in PhishX</a>
        </p>
      </section>
    </>
  );
}

const DMARC = { none: "set to watch only", quarantine: "sends forgeries to spam", reject: "rejects forgeries" };

function Fact({ term, children }) {
  return (
    <div>
      <dt>{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}
