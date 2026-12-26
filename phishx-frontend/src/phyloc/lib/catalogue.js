import { useCallback, useEffect, useState } from "react";
import { request } from "./api";
import { formatCompact, formatMonth } from "./format";
import { isReadable, passwordOf } from "./passwords";

let pending = null;

// Every breach on record, whoever was in it. Fetched once per visit.
export function loadCatalogue() {
  pending ||= request("/phyloc/breaches")
    .then((answer) => answer.breaches)
    .catch((error) => {
      pending = null;
      throw error;
    });
  return pending;
}

export function useCatalogue() {
  const [state, setState] = useState({ breaches: null, failed: false });
  const load = useCallback(() => {
    let current = true;
    setState({ breaches: null, failed: false });
    loadCatalogue()
      .then((breaches) => current && setState({ breaches, failed: false }))
      .catch(() => current && setState({ breaches: null, failed: true }));
    return () => {
      current = false;
    };
  }, []);
  useEffect(load, [load]);
  return { ...state, retry: load };
}

// Sites whose name alone says something private about their users stay out of the drawings. Search still finds them.
const presentable = (breaches) => breaches.filter((breach) => !breach.sensitive);

const TONES = { plain: "critical", weak: "high", malware: "critical", unknown: "low" };
const KINDS = [
  { tone: "critical", label: "Passwords in plain text" },
  { tone: "high", label: "Weakly protected" },
  { tone: "safe", label: "Well protected or not taken" },
  { tone: "low", label: "Not known" },
];

/** The largest breaches as crystals, the biggest in the middle and highest. */
export function crystalsOfBreaches(breaches, count) {
  const largest = presentable(breaches)
    .sort((a, b) => b.exposedRecords - a.exposedRecords)
    .slice(0, count);
  // Cube roots, because the first is fifty times the last. The last one sits on the ground.
  const sizeOf = (breach) => Math.cbrt(breach.exposedRecords || 0);
  const [top, base] = [sizeOf(largest[0] || {}), sizeOf(largest.at(-1) || {})];
  return largest.map((breach) => {
    const password = passwordOf(breach);
    return {
      id: breach.name,
      kin: breach.name,
      name: breach.name,
      height: (100 * (sizeOf(breach) - base)) / (top - base || 1),
      tone: TONES[password.key] || "safe",
      line: `${formatCompact(breach.exposedRecords)} records in ${formatMonth(breach.breachedDate)}`,
      quiet: `Passwords: ${password.label.toLowerCase()}`,
    };
  });
}

export const kindsIn = (crystals) => KINDS.filter((kind) => crystals.some((crystal) => crystal.tone === kind.tone));

export function summarizeCatalogue(breaches, now = new Date()) {
  const thisYear = now.getFullYear();
  const years = new Map();
  breaches.forEach((breach) => {
    const year = new Date(breach.breachedDate).getUTCFullYear();
    if (!year) return;
    const entry = years.get(year) || { risky: 0, calm: 0 };
    entry[isReadable(breach) ? "risky" : "calm"] += 1;
    years.set(year, entry);
  });
  const first = Math.min(...years.keys());
  return {
    total: breaches.length,
    records: breaches.reduce((sum, breach) => sum + (breach.exposedRecords || 0), 0),
    readable: breaches.filter(isReadable).length,
    thisYear,
    recent: (years.get(thisYear)?.risky || 0) + (years.get(thisYear)?.calm || 0),
    years: Array.from({ length: thisYear - first + 1 }, (_, index) => ({ year: first + index, ...(years.get(first + index) || { risky: 0, calm: 0 }) })),
    latest: presentable(breaches)
      .sort((a, b) => Date.parse(b.breachedDate) - Date.parse(a.breachedDate) || b.exposedRecords - a.exposedRecords)
      .slice(0, 7),
  };
}
