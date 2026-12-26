// Used by the page and by the downloadable report, so both count breaches the same way.

const plain = (name) => String(name || "").toLowerCase().replace(/\.(com|net|org|io)$/, "").replace(/[^a-z0-9]/g, "");
const domainName = (domain) => plain(String(domain || "").split(".")[0]);

// "CarnivalCorp" and "CarnivalCorporation" are one breach under two names.
const sameBreach = (a, b) => a === b || (Math.min(a.length, b.length) >= 6 && (a.startsWith(b) || b.startsWith(a)));

/**
 * One list of the breaches an address was in, from both sources.
 * XposedOrNot knows more about each breach, so its entry wins when both have it.
 */
export function leaksOf(lookup) {
  const leaks = (lookup.xposedornot?.breaches || []).map((breach) => ({ ...breach, from: ["XposedOrNot"] }));
  (lookup.leakcheck?.sources || []).forEach((source) => {
    const name = plain(source.name);
    const known = leaks.find((leak) => sameBreach(plain(leak.name), name) || (domainName(leak.domain) && domainName(leak.domain) === name));
    if (known) {
      if (!known.from.includes("LeakCheck")) known.from.push("LeakCheck");
      return;
    }
    const date = /^\d{4}-\d{2}/.test(source.date) ? `${source.date.slice(0, 7)}-01T00:00:00Z` : null;
    leaks.push({ name: source.name, domain: "", breachedDate: date, exposedData: null, exposedRecords: null, passwordRisk: null, stolenByMalware: /stealer/i.test(source.name), from: ["LeakCheck"] });
  });
  return leaks.sort((a, b) => (Date.parse(b.breachedDate) || 0) - (Date.parse(a.breachedDate) || 0));
}

// Which breach someone means when they type its name or its website.
export function findBreach(list, asked) {
  const wanted = plain(asked);
  if (!wanted) return null;
  return (
    list.find((breach) => plain(breach.name) === wanted || domainName(breach.domain) === wanted) ||
    (wanted.length >= 4 && list.find((breach) => plain(breach.name).startsWith(wanted))) ||
    null
  );
}
