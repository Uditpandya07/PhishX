import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp } from "lucide-react";
import { formatDayTime } from "../lib/format";
import { reasonsOf, signalLabel } from "../lib/verdict";
import { TableFrame } from "./ui";
import { VerdictTag } from "./Verdict";

const COLUMNS = [
  { key: "email", label: "Address" },
  { key: "verdict", label: "Verdict", fixed: true },
  { key: "trustScore", label: "Score", number: true },
  { key: "reason", label: "Counted against it", fixed: true, className: "col-reason" },
  { key: "createdAt", label: "Checked", className: "col-date" },
];

const reasonOf = (record) => {
  const reasons = reasonsOf(record);
  if (!reasons.length) return "Nothing";
  return reasons.length === 1 ? signalLabel(reasons[0]) : `${signalLabel(reasons[0])} and ${reasons.length - 1} more`;
};

export default function RecordTable({ records, label, sort, onSort }) {
  return (
    <TableFrame label={label}>
      <table className="records">
        <thead>
          <tr>
            {COLUMNS.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={[column.className, column.number && "is-number"].filter(Boolean).join(" ") || undefined}
                aria-sort={sort?.key === column.key ? (sort.down ? "descending" : "ascending") : undefined}
              >
                {onSort && !column.fixed ? (
                  <button type="button" onClick={() => onSort(column.key)}>
                    {column.label}
                    {sort.key === column.key && (sort.down ? <ArrowDown size={14} aria-hidden="true" /> : <ArrowUp size={14} aria-hidden="true" />)}
                  </button>
                ) : (
                  column.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.id}>
              <td className="col-address">
                <Link to={record.href}>{record.email}</Link>
              </td>
              <td>
                <VerdictTag verdict={record.verdict} />
              </td>
              <td className="is-number">{record.trustScore ?? "–"}</td>
              <td className="col-reason">{reasonOf(record)}</td>
              <td className="col-date">{formatDayTime(record.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableFrame>
  );
}
