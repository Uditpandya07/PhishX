import { useEffect, useMemo, useState } from "react";
import { Check, TriangleAlert } from "lucide-react";
import { request } from "../lib/api";
import { findBreach, leaksOf } from "../lib/breaches";
import { formatCompact, formatMonth, plural } from "../lib/format";
import BreachRecord from "./BreachRecord";
import { Field } from "./ui";

/** Was this address leaked, where, and what went with it. */
export default function Leaks({ lookup }) {
  const leaks = useMemo(() => leaksOf(lookup), [lookup]);
  const answered = [
    ["XposedOrNot", !lookup.scores?.xposedornot?.error],
    ["LeakCheck", !lookup.scores?.leakcheck?.error],
  ];
  const asked = answered.filter(([, ok]) => ok).map(([name]) => name);
  const silent = answered.filter(([, ok]) => !ok).map(([name]) => name);

  const title = leaks.length
    ? `Yes, this address was leaked in ${plural(leaks.length, "known breach", "known breaches")}`
    : asked.length
      ? "This address is not in any known breach"
      : "Nobody could say whether this address was leaked";

  return (
    <section id="leaks">
      <h2>{title}</h2>
      {silent.length > 0 && (
        <p className="quiet">
          {silent.join(" and ")} did not answer{asked.length ? `, so this is what ${asked[0]} knows` : ". Check the address again in a minute"}.
        </p>
      )}
      {asked.length > 0 && <OneBreach leaks={leaks} complete={silent.length === 0} />}
      {leaks.length > 0 && <BreachRecord breaches={leaks} />}
      {leaks.length > 0 && <p className="quiet">Breach sources name the kinds of data that leaked, never the data itself.</p>}
    </section>
  );
}

function OneBreach({ leaks, complete }) {
  const [asked, setAsked] = useState("");
  const [catalogue, setCatalogue] = useState([]);
  useEffect(() => {
    let current = true;
    request("/phyloc/breaches")
      .then((answer) => current && setCatalogue(answer.breaches))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, []);

  const leak = findBreach(leaks, asked);
  const known = leak || findBreach(catalogue, asked);

  let answer = null;
  if (leak) {
    const what = leak.exposedData?.length ? `, with ${leak.exposedData.join(", ").toLowerCase()}` : "";
    answer = { yes: true, text: `Yes, it was in the ${leak.name} breach${leak.breachedDate ? ` of ${formatMonth(leak.breachedDate)}` : ""}${what}.` };
  } else if (known) {
    answer = {
      yes: false,
      text: `${complete ? "No" : "Not as far as we could check"}. ${known.name} lost ${formatCompact(known.exposedRecords)} records${known.breachedDate ? ` in ${formatMonth(known.breachedDate)}` : ""}, and this address is not among them.`,
    };
  } else if (asked.trim().length > 2) {
    answer = { text: "No breach by that name is on record. That does not prove there was none." };
  }

  return (
    <div className="one-breach">
      <Field label="Was it in a particular breach?">
        {(props) => (
          <>
            <input {...props} className="input" type="text" list="known-breaches" autoComplete="off" placeholder="LinkedIn, Adobe, canva.com" value={asked} onChange={(event) => setAsked(event.target.value)} />
            <datalist id="known-breaches">
              {catalogue.map((breach) => (
                <option key={breach.name} value={breach.name} />
              ))}
            </datalist>
          </>
        )}
      </Field>
      <p role="status" className={answer?.yes ? "one-answer is-yes" : "one-answer"}>
        {answer?.yes && <TriangleAlert size={18} aria-hidden="true" />}
        {answer?.yes === false && <Check size={18} aria-hidden="true" />}
        {answer?.text}
      </p>
    </div>
  );
}
