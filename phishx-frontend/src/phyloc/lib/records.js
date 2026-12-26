import { verdictByName, VERDICTS, isReasonForRisk, isSevere } from "./verdict";

const DAY = 24 * 60 * 60 * 1000;

export const RANGES = [
  { value: "7", label: "7 days", days: 7 },
  { value: "30", label: "30 days", days: 30 },
  { value: "90", label: "90 days", days: 90 },
  { value: "all", label: "All time", days: null },
];

// Older versions also scored words and sentences. Those entries stay in the database
// but are not addresses, so they are left out of lists and totals.
const isAddress = (record) => !record.signals.includes("INVALID_SYNTAX");

// One list of every address checked, alone or in bulk, newest first.
export function allRecords(dashboard) {
  if (!dashboard) return [];
  const single = dashboard.lookups.map((entry) => ({ ...entry, source: "single", href: `/lookups/${entry.id}` }));
  const bulk = dashboard.bulkJobs.flatMap((job) =>
    job.results.map((entry, index) => ({
      ...entry,
      id: `${job.id}-${index}`,
      createdAt: job.createdAt,
      source: "bulk",
      href: `/bulk/${job.id}`,
    })),
  );
  return [...single, ...bulk].filter(isAddress).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function latestPerAddress(records) {
  const seen = new Set();
  return records.filter((record) => {
    const key = record.email.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function inRange(records, rangeValue) {
  const days = RANGES.find((range) => range.value === rangeValue)?.days;
  if (!days) return records;
  const start = startOfDay(Date.now() - (days - 1) * DAY);
  return records.filter((record) => new Date(record.createdAt).getTime() >= start);
}

// Opens on the shortest range that has something in it, so the page never starts empty by accident.
export const firstUsefulRange = (records) =>
  RANGES.find((range) => range.value !== "7" && inRange(records, range.value).length)?.value || "all";

export function summarize(records) {
  const total = records.length;
  const reasons = new Map();
  records.forEach((record) =>
    record.signals.filter(isReasonForRisk).forEach((signal) => reasons.set(signal, (reasons.get(signal) || 0) + 1)),
  );
  return {
    total,
    average: total ? Math.round(records.reduce((sum, record) => sum + (record.trustScore || 0), 0) / total) : null,
    severe: records.filter(isSevere).length,
    breached: records.filter((record) => record.breachCount > 0).length,
    split: VERDICTS.map((verdict) => ({
      ...verdict,
      count: records.filter((record) => verdictByName(record.verdict).key === verdict.key).length,
    })),
    reasons: [...reasons].map(([signal, count]) => ({ signal, count })).sort((a, b) => b.count - a.count),
  };
}

export function bucketByTime(records, rangeValue) {
  if (!records.length) return { unit: "day", buckets: [] };
  const days = RANGES.find((range) => range.value === rangeValue)?.days;
  const oldest = Math.min(...records.map((record) => new Date(record.createdAt).getTime()));
  const span = days || Math.ceil((Date.now() - oldest) / DAY) + 1;
  const unit = span <= 31 ? "day" : span <= 190 ? "week" : "month";

  let cursor = new Date(startOfDay(days ? Date.now() - (days - 1) * DAY : oldest));
  if (unit === "week") cursor.setDate(cursor.getDate() - ((cursor.getDay() + 6) % 7));
  if (unit === "month") cursor.setDate(1);

  const buckets = [];
  while (cursor.getTime() <= Date.now()) {
    const next = new Date(cursor);
    if (unit === "day") next.setDate(next.getDate() + 1);
    if (unit === "week") next.setDate(next.getDate() + 7);
    if (unit === "month") next.setMonth(next.getMonth() + 1);
    buckets.push({ start: cursor, end: next, calm: 0, risky: 0 });
    cursor = next;
  }
  records.forEach((record) => {
    const time = new Date(record.createdAt).getTime();
    const bucket = buckets.find((entry) => time >= entry.start.getTime() && time < entry.end.getTime());
    if (bucket) bucket[record.trustScore >= 55 ? "calm" : "risky"] += 1;
  });
  return { unit, buckets };
}

function startOfDay(time) {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

export function filterRecords(records, { query = "", verdict = "all", source = "all" }) {
  const needle = query.trim().toLowerCase();
  return records.filter(
    (record) =>
      (!needle || record.email.toLowerCase().includes(needle)) &&
      (verdict === "all" || verdictByName(record.verdict).key === verdict) &&
      (source === "all" || record.source === source),
  );
}

// Quotes a CSV cell, and defuses values a spreadsheet would run as a formula.
export function csvCell(value) {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}
