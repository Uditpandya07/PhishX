import { formatDay } from "./format";
import { verdictByName } from "./verdict";

/*
 * Geometry taken from the Phyloc logo, in its own 100 by 100 drawing units:
 * a lid 70 wide and 30 deep, and a body that narrows to a point 65 below the lid's centre.
 */
const LID_WIDTH = 70;
const LID_DEPTH = 30;
const DROP = 65;
const OUTLINE = [[50, 15], [85, 30], [75, 65], [50, 95], [25, 65], [15, 30]];
const HEART = [50, 50];

const domainOf = (record) => (record.email.split("@")[1] || "no domain").toLowerCase();

/** One crystal per address. Addresses at the same domain sit together, the largest domains in the middle. */
export function crystalsOfChecks(records) {
  const sizes = new Map();
  records.forEach((record) => sizes.set(domainOf(record), (sizes.get(domainOf(record)) || 0) + 1));
  return [...records]
    .sort((a, b) => {
      const [left, right] = [domainOf(a), domainOf(b)];
      return sizes.get(right) - sizes.get(left) || left.localeCompare(right) || a.email.localeCompare(b.email);
    })
    .map((record) => {
      const verdict = verdictByName(record.verdict);
      return {
        id: record.id,
        kin: domainOf(record),
        name: record.email,
        height: record.trustScore || 0,
        tone: verdict.key,
        href: record.href,
        line: `${record.trustScore} out of 100, ${verdict.label.toLowerCase()}`,
        quiet: `${record.source === "bulk" ? "Bulk check" : "Checked"} on ${formatDay(record.createdAt)}`,
      };
    });
}

/**
 * Sets crystals on a lattice from the middle outward, in the order given. A
 * crystal's height, 0 to 100, lifts it by up to `rise` cells. Cells up to `bed`
 * that have no crystal yet are filled with glass.
 */
export function buildLattice(crystals, width, { largest, rise, bed }) {
  const cells = spiral(Math.max(crystals.length, bed));
  const across = cells.map(([column, row]) => (column - row) / 2);
  const left = Math.min(...across, 0) - 0.5;
  const right = Math.max(...across, 0) + 0.5;
  const cell = Math.min(largest, width / (right - left));

  const gems = cells.map(([column, row], index) => {
    const crystal = crystals[index] || null;
    return {
      index,
      crystal,
      ring: Math.max(Math.abs(column), Math.abs(row)),
      depth: column + row,
      x: across[index] * cell,
      y: ((column + row) / 2) * cell * (LID_DEPTH / LID_WIDTH) - ((crystal?.height || 0) / 100) * rise * cell,
    };
  });

  const scale = (cell / LID_WIDTH) * 0.95;
  const top = Math.min(...gems.map((gem) => gem.y), 0) - (LID_DEPTH / 2) * scale;
  const bottom = Math.max(...gems.map((gem) => gem.y), 0) + DROP * scale;
  return {
    gems: gems.slice(0, crystals.length),
    // Furthest first, so nearer crystals are painted over the ones behind them.
    painted: [...gems].sort((a, b) => a.depth - b.depth || a.x - b.x),
    scale,
    centre: -((left + right) / 2) * cell,
    top,
    height: bottom - top,
  };
}

// Grid cells from the middle outward, each next to the one before it.
function spiral(count) {
  const cells = [];
  let [column, row, stride] = [0, 0, 1];
  const turns = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  for (let leg = 0; cells.length < count; leg += 1) {
    for (let step = 0; step < stride && cells.length < count; step += 1) {
      cells.push([column, row]);
      column += turns[leg % 4][0];
      row += turns[leg % 4][1];
    }
    if (leg % 2) stride += 1;
  }
  return cells;
}

const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
const from = (point) => [point[0] - HEART[0], point[1] - HEART[1]];
const between = (a, b, share) => [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];
const list = (points) => points.map((point) => point.map((value) => value.toFixed(2)).join(",")).join(" ");

/**
 * Cuts the logo's shield into facets that meet at its heart, clockwise from the
 * top. Each facet's area matches its share of the whole.
 */
export function cutShield(shares) {
  const edges = OUTLINE.map((start, index) => {
    const end = OUTLINE[(index + 1) % OUTLINE.length];
    return { start, end, area: Math.abs(cross(from(start), from(end))) / 2 };
  });
  const whole = edges.reduce((sum, edge) => sum + edge.area, 0);
  const total = shares.reduce((sum, share) => sum + share, 0);

  const pointAt = (area) => {
    let left = area;
    for (const edge of edges) {
      if (left <= edge.area) return between(edge.start, edge.end, left / edge.area);
      left -= edge.area;
    }
    return edges[0].start;
  };

  let used = 0;
  return shares.map((share) => {
    const begin = used;
    used += (share / total) * whole;
    const rim = [pointAt(begin)];
    let corner = 0;
    edges.forEach((edge) => {
      corner += edge.area;
      if (corner > begin + 0.01 && corner < used - 0.01) rim.push(edge.end);
    });
    rim.push(pointAt(Math.min(used, whole - 0.0001)));
    const [dx, dy] = from(pointAt((begin + used) / 2));
    const length = Math.hypot(dx, dy);
    return {
      outer: list([HEART, ...rim]),
      inner: list([HEART, ...rim.map((point) => between(HEART, point, 0.56))]),
      away: [dx / length, dy / length],
      // Light falls from above, so facets darken toward the point of the shield.
      shade: 0.06 + 0.46 * ((dy / length + 1) / 2) + (dx < 0 ? 0.1 : 0),
    };
  });
}

// Made-up addresses for the drawing on the sign-in page.
export function sampleRecords(count) {
  const scores = [96, 91, 88, 97, 84, 93, 72, 95, 89, 24, 98, 86, 66, 92, 90, 45, 94, 87, 99, 78, 12, 91, 85, 96];
  const nameOf = (score) => (score >= 80 ? "Safe" : score >= 55 ? "Low Risk" : score >= 35 ? "Caution" : score >= 15 ? "High Risk" : "Critical Risk");
  return Array.from({ length: count }, (_, index) => {
    const trustScore = scores[(index * 7 + Math.floor(index / 9) * 5) % scores.length];
    return { id: `sample-${index}`, email: `${String(index).padStart(3, "0")}@example.com`, trustScore, verdict: nameOf(trustScore) };
  });
}
