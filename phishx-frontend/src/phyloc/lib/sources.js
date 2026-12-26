import { formatAge, formatDay, formatMonth, plural } from "./format";
import { leaksOf } from "./breaches";
import { verdictByScore } from "./verdict";

// Heaviest first. Weights mirror WEIGHTS in backend/app/services/phyloc/scoring.py.
export const SOURCES = [
  { id: "dns", name: "Mail servers", weight: 0.2, asking: "Asking the domain how it handles mail" },
  { id: "threatfeeds", name: "Threat feeds", weight: 0.17, asking: "Asking Cloudflare and Quad9" },
  { id: "registration", name: "Domain age", weight: 0.13, asking: "Asking the registry when it was registered" },
  { id: "spamreports", name: "Spam reports", weight: 0.12, asking: "Asking StopForumSpam" },
  { id: "lookalike", name: "Lookalike check", weight: 0.1, asking: "Comparing it with well-known names" },
  { id: "disposable", name: "Disposable lists", weight: 0.1, asking: "Checking throwaway providers" },
  { id: "patterns", name: "Address pattern", weight: 0.06, asking: "Reading how the address is written" },
  { id: "leakcheck", name: "LeakCheck", weight: 0.04, asking: "Searching breach databases" },
  { id: "xposedornot", name: "XposedOrNot", weight: 0.04, asking: "Matching known breaches" },
  { id: "emailrep", name: "EmailRep", weight: 0.04, asking: "Looking up its reputation" },
];

// Used by reports saved before the current engine.
const RETIRED = { syntax: "Format", domain: "Domain standing" };

// A saved report lists the sources that scored it. A running check uses the current ones.
export function sourcesIn(components) {
  if (!components) return SOURCES;
  return [...components]
    .sort((a, b) => b.weight - a.weight)
    .map(({ id, weight }) => ({ ...SOURCES.find((source) => source.id === id), id, weight, name: SOURCES.find((source) => source.id === id)?.name || RETIRED[id] || id }));
}

// Findings that decide the matter, whatever the average says.
export const CAPS = {
  syntax: () => "This is not a valid email address, so nothing else was checked.",
  threat_listed: (lookup) => `${lookup.threatfeeds.listedBy.join(" and ")} ${lookup.threatfeeds.listedBy.length > 1 ? "list" : "lists"} this domain for phishing or malware.`,
  mailbox_missing: () => "The mail server says this mailbox does not exist.",
  spam_reported: (lookup) => `This address was reported for spam ${plural(lookup.spamreports.reports, "time")}.`,
  spam_suspected: () => "This address has been reported for spam, though not often.",
  disposable: () => "Disposable addresses are held at this score, whatever the other sources say.",
  lookalike: (lookup) => `This address borrows the name of ${lookup.lookalike.real} but does not belong to it.`,
  lookalike_possible: (lookup) => `The name is close to ${lookup.lookalike.real}. Make sure it is who you think it is.`,
  no_mail_server: () => "This domain has no mail server, so nobody can answer from it.",
  new_domain: (lookup) => `The domain was registered ${formatAge(lookup.registration.ageDays)} ago. Most phishing domains are that new.`,
  young_domain: (lookup) => `The domain was registered only ${formatAge(lookup.registration.ageDays)} ago.`,
};

export const branchTone = (component) =>
  !component ? "pending" : component.available ? verdictByScore(component.score).key : "absent";

// One plain sentence per source. `lookup` is missing while a check is still running.
export function describeSource(source, component, lookup) {
  if (!component) return source.asking;
  if (!component.available) return absentReason(source.id, lookup);
  if (!lookup) return summaryWhileRunning(component);

  switch (source.id) {
    case "dns":
      return describeMail(lookup.dns);
    case "threatfeeds":
      return lookup.threatfeeds.listed
        ? `Listed by ${lookup.threatfeeds.listedBy.join(" and ")}`
        : `Not listed by ${new Intl.ListFormat("en", { type: "disjunction" }).format(lookup.threatfeeds.asked)}`;
    case "registration":
      if (!lookup.registration) return "A long-established mail provider";
      if (lookup.registration.onHold) return "Switched off by its registry or registrar";
      return `Registered ${formatDay(lookup.registration.createdAt)}, ${formatAge(lookup.registration.ageDays)} ago`;
    case "spamreports":
      return lookup.spamreports.reported
        ? `Reported ${plural(lookup.spamreports.reports, "time")}, last on ${formatDay(lookup.spamreports.lastSeen)}`
        : "Never reported for spam";
    case "lookalike":
      return describeLookalike(lookup.lookalike, component.score);
    case "leakcheck":
      return lookup.leakcheck?.found ? `Listed in ${plural(lookup.leakcheck.breachCount ?? lookup.leakcheck.sources.length, "breach database")}` : "Not in any breach database it covers";
    case "xposedornot": {
      const breaches = lookup.xposedornot?.breaches || [];
      if (!breaches.length) return "Not in any breach it knows of";
      const latest = leaksOf({ xposedornot: lookup.xposedornot })[0];
      return `In ${plural(breaches.length, "known breach", "known breaches")}, latest ${latest.name}${latest.breachedDate ? ` in ${formatMonth(latest.breachedDate)}` : ""}`;
    }
    case "emailrep": {
      const reputation = lookup.emailrep?.reputation;
      return !reputation || ["unknown", "none"].includes(reputation) ? "Had no history for this address, so it was counted as neutral" : `Rates this address ${reputation}`;
    }
    case "disposable":
      return !lookup.disposable?.isDisposable
        ? "Not a known throwaway provider"
        : lookup.disposable.server
          ? "Shares its mail server with throwaway providers"
          : `${lookup.disposable.domain} hands out throwaway addresses`;
    case "patterns":
      return lookup.patterns?.length ? lookup.patterns.map((pattern) => PATTERNS[pattern] || pattern).join(". ") : "Nothing unusual in how it is written";
    case "domain":
      return component.score >= 100 ? "A major, well-known domain" : component.score >= 70 ? "An established domain ending" : "An uncommon domain ending, which lowers confidence";
    default:
      return component.score === 100 ? "Written correctly" : lookup.syntax?.error || "Not written like an email address";
  }
}

const PATTERNS = {
  "Role-based email account": "A shared address, normal for a company",
  "Role name at a free mail provider": "A company role at a free mail provider",
  "Suspicious top-level domain": "A domain ending phishing uses often",
  "Throwaway name": "A name people use for throwaway addresses",
  "Random-looking name": "The name looks randomly generated",
  "Numeric-heavy local part": "Mostly digits",
  "Dotted to look different": "Dots scattered to pass as a new address",
};

function describeLookalike(lookalike, score) {
  if (lookalike.official) return "The real domain of a well-known name";
  if (!lookalike.match || score === 100) return "Does not imitate a well-known name";
  return {
    before_the_at: `Uses the name of ${lookalike.real} at a domain that is not theirs`,
    other_ending: `Same name as ${lookalike.real}, different ending`,
    subdomain: `Hides ${lookalike.real} inside another domain`,
  }[lookalike.kind] || `Resembles ${lookalike.real}`;
}

const FORGERIES = { reject: " Forged mail is rejected", quarantine: " Forged mail goes to spam" };

function describeMail(dns) {
  if (dns.mx?.refusesMail) return "The domain says it never accepts mail";
  if (!dns.mx?.hasMx) return "No mail server, so it cannot receive email";
  if (dns.smtp?.mailbox === "missing") return "Mail server found, but it says this mailbox does not exist";
  const rules = dns.senderRules;
  const forged = !rules || rules.known === false ? "" : FORGERIES[rules.dmarc?.policy] || (rules.spf || rules.dmarc ? " Forged mail may get through" : " Nothing stops others forging it");
  return `${dns.smtp?.valid ? "Mail server confirmed this mailbox." : "Has a mail server."}${forged}`;
}

function absentReason(id, lookup) {
  if (lookup?.syntax?.valid === false) return "Not checked";
  if (id === "emailrep" && (!lookup || lookup.scores?.emailrep?.needsKey)) return "Not connected, left out of the score";
  if (id === "registration" && lookup?.registration?.registered === false) return "Nobody has registered this domain";
  if (id === "registration" && lookup?.registration && !lookup.registration.error) return "This registry does not publish dates, left out of the score";
  return "Did not answer, left out of the score";
}

function summaryWhileRunning(component) {
  if (component.score >= 80) return "Nothing against it";
  if (component.score >= 55) return "Some doubts";
  return "Counts against it";
}
