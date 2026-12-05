// Generates the site's tiling artwork. Run from the repo root:  node tools/gen-art.mjs
//   static/img/tile.svg            repeating meander tessellation (used as a CSS mask)
//   assets/art/metamorphosis.svg   home-page band: lattice -> meander metamorphosis
import { writeFileSync, mkdirSync } from "node:fs";

const f = (n) => +n.toFixed(2);

// Square meander spiral, after the maeander icon. The tail runs to the cell edge so
// neighbouring cells join up. m = number of segments drawn (fractional = partly drawn).
function spiralPoints(s) {
  const h = 0.4 * s, d = 0.13 * s;
  const pts = [[-h, 0.5 * s]];
  for (let k = 0; h - k * d > 0.12 * s; k++) {
    const a = -h + k * d, b = h - k * d;
    pts.push([a, a], [b, a], [b, b], [a + d, b]);
  }
  return pts;
}

function spiralPath(cx, cy, s, m, rot) {
  const pts = spiralPoints(s);
  m = Math.min(m, pts.length - 1);
  if (m <= 0) return "";
  const r = (rot * Math.PI) / 180, c = Math.cos(r), sn = Math.sin(r);
  const tr = ([x, y]) => [cx + x * c - y * sn, cy + x * sn + y * c];
  const out = [tr(pts[0])];
  const whole = Math.floor(m);
  for (let i = 1; i <= whole; i++) out.push(tr(pts[i]));
  const frac = m - whole;
  if (frac > 0 && whole + 1 < pts.length) {
    const [x0, y0] = pts[whole], [x1, y1] = pts[whole + 1];
    out.push(tr([x0 + (x1 - x0) * frac, y0 + (y1 - y0) * frac]));
  }
  return "M" + out.map(([x, y]) => `${f(x)} ${f(y)}`).join("L");
}

const MAX = spiralPoints(1).length - 1;
const PINWHEEL = [0, 90, 270, 180];
const rotFor = (r, c) => PINWHEEL[(r % 2) * 2 + (c % 2)];

// 1) Background tile: 2x2 pinwheel of full spirals
{
  const s = 48, paths = [];
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 2; c++)
      paths.push(spiralPath(c * s + s / 2, r * s + s / 2, s, MAX, rotFor(r, c)));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${2 * s}" height="${2 * s}" viewBox="0 0 ${2 * s} ${2 * s}"><path d="${paths.join("")}" fill="none" stroke="#000" stroke-width="2.2" stroke-linecap="square"/></svg>\n`;
  mkdirSync("static/img", { recursive: true });
  writeFileSync("static/img/tile.svg", svg);
}

// 2) Metamorphosis band
{
  const s = 40, cols = 30, rows = 5, W = cols * s, H = rows * s;
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const ctr = (r, c) => [c * s + s / 2, r * s + s / 2];
  const edges = [], nodes = [], spirals = [];

  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const t = c / (cols - 1);
      const lat = 1 - smooth(0.18, 0.42, t);       // lattice visibility
      const m = smooth(0.2, 0.85, t) * MAX;        // spiral growth
      const [x, y] = ctr(r, c);
      if (lat > 0.02) {
        const nb = [[r, c + 1], [r + 1, c], [r + 1, c - 1]];
        for (const [r2, c2] of nb) {
          if (r2 >= rows || c2 < 0 || c2 >= cols) continue;
          const [x2, y2] = ctr(r2, c2);
          edges.push(`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" opacity="${f(lat)}"/>`);
        }
        nodes.push(`<circle cx="${x}" cy="${y}" r="${f(3.2 * lat + 0.8)}" opacity="${f(Math.max(lat, 0.25))}"/>`);
      }
      const d = spiralPath(x, y, s, m, rotFor(r, c));
      if (d) spirals.push(`<path d="${d}" opacity="${f(0.35 + 0.65 * smooth(0.2, 0.7, t))}"/>`);
    }

  // red chain of nodes, like the logo
  const chain = [[3, 1], [2, 2], [2, 3], [1, 4], [1, 5], [0, 6]];
  const chainPath = "M" + chain.map(([r, c]) => ctr(r, c).join(" ")).join("L");
  const rings = chain.map(([r, c]) => { const [x, y] = ctr(r, c); return `<circle cx="${x}" cy="${y}" r="7.5"/>`; }).join("");

  // spin wave: sinusoid with arrows from the baseline
  const y0 = H / 2, A = 30, lam = 160, pts = [], ticks = [];
  for (let x = 0; x <= W; x += 4) pts.push(`${x} ${f(y0 - A * Math.sin((2 * Math.PI * x) / lam))}`);
  for (let x = 10; x < W; x += 10) {
    const v = -A * Math.sin((2 * Math.PI * x) / lam);
    if (Math.abs(v) < 6) continue;
    const op = f(0.25 + 0.75 * smooth(0.05, 0.4, x / W));
    ticks.push(`<line x1="${x}" y1="${y0}" x2="${x}" y2="${f(y0 + v * 0.92)}" opacity="${op}" marker-end="url(#mm-arrow)"/>`);
  }

  const svg = `<svg class="metamorphosis" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
<defs>
<radialGradient id="mm-glow"><stop offset="0" class="mm-glow-in"/><stop offset="1" class="mm-glow-out"/></radialGradient>
<marker id="mm-arrow" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L6 3L0 6z" class="mm-arrowhead"/></marker>
</defs>
<circle cx="${8 * s}" cy="${H / 2}" r="${2.6 * s}" fill="url(#mm-glow)"/>
<g class="mm-edges">${edges.join("")}</g>
<g class="mm-spirals">${spirals.join("")}</g>
<g class="mm-nodes">${nodes.join("")}</g>
<g class="mm-ticks">${ticks.join("")}</g>
<path class="mm-wave" d="M${pts.join("L")}"/>
<path class="mm-chain" d="${chainPath}"/>
<g class="mm-rings">${rings}</g>
</svg>
`;
  mkdirSync("assets/art", { recursive: true });
  writeFileSync("assets/art/metamorphosis.svg", svg);
}
console.log("ok");
