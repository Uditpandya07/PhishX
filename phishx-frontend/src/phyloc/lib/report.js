import { leaksOf } from "./breaches";
import { formatDayTime, plural } from "./format";
import { describeSource, sourcesIn } from "./sources";
import { verdictByName } from "./verdict";

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const text = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ESCAPES[character]);
const row = (cells) => `<tr>${cells.map((cell) => `<td>${text(cell)}</td>`).join("")}</tr>`;

/** A report as one HTML file that opens and prints without Phyloc. */
export function renderReport(lookup, user) {
  const components = lookup.breakdown.components;
  const sources = sourcesIn(components).map((source) => {
    const component = components.find((entry) => entry.id === source.id);
    return row([source.name, component.available ? `${Math.round(source.weight * 100)}%` : "–", component.available ? component.score : "–", describeSource(source, component, lookup)]);
  });
  const leaks = leaksOf(lookup);
  const breaches = leaks.map((leak) => row([leak.name, leak.breachedDate?.slice(0, 7) || "Not stated", leak.exposedData?.join(", ") || "Not stated"]));

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Phyloc report</title>
    <style>
      body { margin: 0; font: 16px/1.5 system-ui, sans-serif; color: #161238; background: #fff; }
      header { background: #161238; color: #fff; padding: 40px max(24px, calc(50vw - 400px)); }
      header h1 { margin: 0; font-size: 28px; overflow-wrap: anywhere; }
      header p { margin: 8px 0 0; }
      .brand { display: flex; align-items: center; gap: 10px; margin: 0 0 32px; }
      .brand strong { font-weight: 600; }
      .brand b { color: #38bdf8; }
      .brand span { color: #c3bde3; }
      .score { font-size: 56px; line-height: 1; margin: 24px 0 0; }
      main { padding: 32px max(24px, calc(50vw - 400px)); }
      h2 { font-size: 20px; margin: 32px 0 8px; }
      table { width: 100%; border-collapse: collapse; }
      td, th { border-bottom: 1px solid #dedbf0; padding: 10px 12px 10px 0; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
      footer { margin-top: 40px; color: #655f91; font-size: 14px; }
      @media print { header { print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
    </style>
  </head>
  <body>
    <header>
      <p class="brand">
        <svg width="30" height="30" viewBox="10 12 80 86" aria-hidden="true">
          <path d="M15 30 50 45V95L25 65Z" fill="#4338ca"/><path d="M85 30 50 45V95L75 65Z" fill="#0b7db4"/><path d="M50 15 85 30 50 45 15 30Z" fill="#5fa8f8"/><path d="M50 23 65 30 50 37 35 30Z" fill="#fff"/>
        </svg>
        <strong>Phyloc<b>.</b></strong> <span>A PhishX product</span>
      </p>
      <h1>${text(lookup.email)}</h1>
      <p class="score">${text(lookup.trustScore)}</p>
      <p>${text(verdictByName(lookup.verdict).label)}, scored out of 100</p>
      <p>Checked ${text(formatDayTime(lookup.createdAt))}${user ? ` for ${text(user.email)}` : ""}</p>
    </header>
    <main>
      <h2>How the score was made</h2>
      <table>
        <thead><tr><th>Source</th><th>Share</th><th>Score</th><th>What it said</th></tr></thead>
        <tbody>${sources.join("")}</tbody>
      </table>
      ${
        leaks.length
          ? `<h2>Leaked in ${plural(leaks.length, "known breach", "known breaches")}</h2>
      <table>
        <thead><tr><th>Breach</th><th>Date</th><th>What was exposed</th></tr></thead>
        <tbody>${breaches.join("")}</tbody>
      </table>`
          : ""
      }
      <footer>Made with Phyloc, a PhishX product.</footer>
    </main>
  </body>
</html>`;
}
