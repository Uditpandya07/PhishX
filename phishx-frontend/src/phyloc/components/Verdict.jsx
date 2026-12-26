import { Check, CircleHelp, Minus, OctagonAlert, OctagonX, TriangleAlert } from "lucide-react";
import { verdictByName } from "../lib/verdict";

const icons = { safe: Check, low: Minus, caution: TriangleAlert, high: OctagonAlert, critical: OctagonX, unknown: CircleHelp };

export function VerdictIcon({ tone, size = 16 }) {
  const Icon = icons[tone] || CircleHelp;
  return <Icon size={size} strokeWidth={tone === "safe" || tone === "low" ? 2.5 : 2} className={`verdict-icon tone-${tone}`} aria-hidden="true" />;
}

export function VerdictTag({ verdict }) {
  const { key, label } = verdictByName(verdict);
  return (
    <span className="verdict-tag">
      <VerdictIcon tone={key} />
      {label}
    </span>
  );
}
