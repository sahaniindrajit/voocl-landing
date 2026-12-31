/**
 * Prints the pictures of the page: npm run print
 *
 * The microphone and the keys are small solids, lit from the upper left and turned into a square
 * halftone. The dot glyphs are drawn by hand below. Everything lands in src/assets/print/ as SVG, so
 * the page needs no script to show it.
 */
import { writeFileSync } from "node:fs";

const PINE = "#0e5a46";
const INK = "#111214";
const WHITE = "#ffffff";
const BUTTER = "#f7e5a7";
const out = new URL("../src/assets/print/", import.meta.url);
const save = (name, svg) => {
  writeFileSync(new URL(`${name}.svg`, out), `${svg}\n`);
  console.log(`${name}.svg`, `${(svg.length / 1024).toFixed(1)} kB`);
};

/* ---------- solids, as distances ---------- */

const { abs, cos, hypot, max, min, sin, sqrt } = Math;
const clamp = (v, a, b) => min(b, max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
/** Moves a point into the space of a solid that stands at `at` and is turned by x, then y, then z. */
function place([ax, ay, az], [rx, ry, rz], solid) {
  const [cx, sx, cy, sy, cz, sz] = [cos(rx), sin(rx), cos(ry), sin(ry), cos(rz), sin(rz)];
  return (x, y, z) => {
    x -= ax;
    y -= ay;
    z -= az;
    [x, y] = [x * cz + y * sz, -x * sz + y * cz];
    [x, z] = [x * cy - z * sy, x * sy + z * cy];
    [y, z] = [y * cx + z * sx, -y * sx + z * cx];
    return solid(x, y, z);
  };
}
/** A cone with a flat top and bottom, standing on y. */
function cone(x, y, z, h, r1, r2, round) {
  const q = hypot(x, z);
  const t = clamp((y + h) / (2 * h), 0, 1);
  const side = (q - mix(r1, r2, t)) * 0.99;
  const cap = abs(y) - h;
  return hypot(max(side + round, 0), max(cap + round, 0)) + min(max(side, cap) + round, 0) - round;
}
/** The microphone, head up. The head is a grille, so it's cut by a net of grooves. */
function microphone(x, y, z) {
  const Y = y - 0.62;
  const round = hypot(x, Y * 0.94, z);
  const net = max(
    abs(((Y * 9.5 + 40) % 1) - 0.5),
    abs((((Math.atan2(z, x) / 6.2832) * 22 + 40) % 1) - 0.5),
  );
  const head = round - 0.4 + (net > 0.36 && abs(Y) < 0.34 ? 0.022 : 0);
  const belt = hypot(max(hypot(x, z) - 0.43, 0), max(abs(Y + 0.03) - 0.045, 0)) - 0.025;
  const neck = cone(x, y - 0.21, z, 0.06, 0.3, 0.32, 0.03);
  const body = cone(x, y + 2.86, z, 3, 0.17, 0.26, 0.04);
  const button = hypot(max(abs(x) - 0.03, 0), max(abs(y + 0.2) - 0.09, 0), z - 0.22) - 0.05;
  return min(head * 0.7, belt, neck, body, button);
}
/** One key: wide at the foot, narrow at the top, with a dish for the finger. */
function key(x, y, z) {
  const t = clamp((y + 0.34) / 0.68, 0, 1);
  const inset = 0.2 * sqrt(t);
  const [a, b, c] = [abs(x) - 0.62 + inset + 0.09, abs(y) - 0.25, abs(z) - 0.62 + inset + 0.09];
  const block = hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - 0.09;
  const dish = 1.25 - hypot(x, y - 1.5, z * 0.55);
  return max(block, dish) * 0.75;
}
/** The letters on the keys, as distances on the flat: below 0 is ink. */
const LETTERS = {
  V: (x, z) => {
    const across = abs(x) - 0.17 * clamp(0.5 - z / 0.4, 0, 1);
    return max(abs(across) - 0.055, abs(z) - 0.2);
  },
  O: (x, z) => abs(hypot(x, z) - 0.16) - 0.052,
};
const union =
  (...solids) =>
  (x, y, z) =>
    min(...solids.map((solid) => solid(x, y, z)));

/* ---------- light, then dots ---------- */

/** The tone of a scene at one point: 0 is paper, 1 is full ink, and undefined is nothing there. */
function tone({ solid: scene, letters, shade = 0.2 }, x, y) {
  const [lx, ly, lz] = [-0.52, 0.62, 0.59];
  let z = 4;
  let d = 1;
  for (let k = 0; k < 260 && z > -4; k++) {
    d = scene(x, y, z);
    if (d < 0.003) break;
    z -= max(d * 0.8, 0.003);
  }
  if (d >= 0.003) return undefined;
  if (letters && scene(x, y, z) < 0.01 && letters(x, y, z) < 0) return 1;
  const e = 0.006;
  d = scene(x, y, z);
  let n = [scene(x + e, y, z) - d, scene(x, y + e, z) - d, scene(x, y, z + e) - d];
  const m = hypot(...n) || 1;
  n = n.map((v) => v / m);
  const open = (r) => clamp(scene(x + n[0] * r, y + n[1] * r, z + n[2] * r) / (r * 0.8), 0.2, 1);
  let sun = 1;
  for (let q = 0.05, k = 0; k < 40 && q < 3; k++) {
    const g = scene(x + lx * q, y + ly * q, z + lz * q);
    if (g < 0.003) {
      sun = shade;
      break;
    }
    q += max(g * 0.8, 0.02);
  }
  const light = max(n[0] * lx + n[1] * ly + n[2] * lz, 0) * sun * sqrt(open(0.16) * open(0.05));
  return clamp(1.04 - 0.1 - 0.98 * light - 0.12 * max(-n[0], 0), 0.05, 1);
}
/** Prints a scene. `size` is in dots, `view` is how much of the scene's space they cover across. */
function halftone(name, scene, { size: [cols, rows], view, at = [0, 0], ink, lit = false }) {
  const pitch = 8;
  const step = view / cols;
  const levels = new Map();
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      // Four looks at each dot, so an edge gets a smaller dot instead of a jagged one.
      let sum = 0;
      for (const [u, v] of [
        [0.25, 0.25],
        [0.75, 0.25],
        [0.25, 0.75],
        [0.75, 0.75],
      ]) {
        const t = tone(scene, at[0] + (i + u - cols / 2) * step, at[1] - (j + v - rows / 2) * step);
        if (t !== undefined) sum += (lit ? 1.08 - t * 0.98 : t) / 4;
      }
      if (sum < 0.03) continue;
      // Sixteen sizes of dot are enough, and each becomes one path of dots.
      const width = (Math.ceil(min(1, sqrt(sum) * 1.02) * 16) / 16) * pitch;
      levels.set(width, [...(levels.get(width) ?? []), [i, j]]);
    }
  const paths = [...levels].map(([width, dots]) => {
    let last = [0, 0];
    const d = dots.map(([i, j], n) => {
      const [x, y] = [i * pitch + pitch / 2, j * pitch + pitch / 2];
      const move = n ? `m${x - last[0]} ${y - last[1]}h0` : `M${x} ${y}h0`;
      last = [x, y];
      return move;
    });
    return `<path stroke-width="${+width.toFixed(1)}" d="${d.join("")}"/>`;
  });
  const [w, h] = [cols * pitch, rows * pitch];
  save(
    name,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke="${ink}" stroke-linecap="round">${paths.join("")}</svg>`,
  );
}

/** Two keys side by side, seen from above, and the letters on them. */
const stand = [0.86, -0.42, 0];
const gap = 0.68;
const keys = (at) => ({
  solid: place(at, stand, (x, y, z) => min(key(x + gap, y, z), key(x - gap, y, z))),
  letters: place(at, stand, (x, y, z) =>
    y < 0.12 ? 1 : min(LETTERS.V(x + gap, z), LETTERS.O(x - gap, z)),
  ),
});
halftone(
  "microphone",
  { solid: place([-0.12, 0.02, 0], [0.45, 0.35, -0.95], microphone) },
  {
    size: [132, 92],
    view: 4.5833,
    at: [-1.0417, -0.5556],
    ink: PINE,
  },
);
halftone("keys", keys([0, 0, 0]), { size: [76, 54], view: 2.75, ink: PINE });
{
  const below = keys([0.3, -0.52, -0.6]);
  const above = place([0.62, 0.8, 0.9], [0.5, -0.3, 2.35], microphone);
  halftone(
    "together",
    { solid: union(below.solid, above), letters: below.letters, shade: 0.55 },
    { size: [84, 90], view: 3.4, at: [0.05, 0.583], ink: WHITE, lit: true },
  );
}

/* ---------- dots that grow towards the bottom, for behind the window ---------- */

{
  const pitch = 12;
  const rows = 54;
  const dots = Array.from({ length: rows }, (_, j) => {
    const r = pitch * 0.5 * min(1, sqrt(0.02 + 0.98 * (j / rows) ** 1.5) * 1.02);
    return `<circle cx="6" cy="${j * pitch + 6}" r="${r.toFixed(2)}"/>`;
  });
  save(
    "field",
    `<svg xmlns="http://www.w3.org/2000/svg" width="${pitch}" height="${rows * pitch}" fill="${PINE}">${dots.join("")}</svg>`,
  );
}

/* ---------- glyphs: 1 is the main ink, 2 the second, . is nothing ---------- */

const GLYPHS = {
  keys: [
    ".............",
    "1111111111111",
    "1...........1",
    "1.1.1.1.1.1.1",
    "1...........1",
    "1.1.1.1.1.1.1",
    "1...........1",
    "1.22.22.111.1",
    "1.22.22.111.1",
    "1...........1",
    "1111111111111",
    ".............",
    ".............",
  ],
  slip: [
    "1111111111111",
    "1...........1",
    "1.111.11111.1",
    "1...........1",
    "1222222.111.1",
    "1...........1",
    "1.1111.1111.1",
    "1...........1",
    "1111111111111",
    "..111........",
    "..11.........",
    "..1..........",
    ".............",
  ],
  plane: [
    ".....1.......",
    ".....11......",
    "......11.....",
    "1.....111....",
    "11....1111...",
    "111111111111.",
    ".111111111111",
    "......1111...",
    "......111....",
    ".....11......",
    ".....1.......",
    ".............",
    "22.222.22222.",
  ],
  lock: [
    "....11111....",
    "...11...11...",
    "...1.....1...",
    "...1.....1...",
    ".11111111111.",
    ".11111111111.",
    ".11112221111.",
    ".11112221111.",
    ".11111211111.",
    ".11111211111.",
    ".11111111111.",
    ".11111111111.",
    ".............",
  ],
  page: [
    ".111111111...",
    ".1.......11..",
    ".1.......111.",
    ".1.22222...1.",
    ".1.........1.",
    ".1.2222222.1.",
    ".1.........1.",
    ".1.2222222.1.",
    ".1.........1.",
    ".1.2222....1.",
    ".1.........1.",
    ".11111111111.",
    ".............",
  ],
  sound: [
    ".............",
    "......1......",
    "......1......",
    "...2..1......",
    "...2..1..2...",
    "1..2..1..2..1",
    "1..2..1..2..1",
    "1..2..1..2..1",
    "...2..1..2...",
    "...2..1......",
    "......1......",
    "......1......",
    ".............",
  ],
  ask: [
    "....11111....",
    "..111111111..",
    "..11.....11..",
    "..22......11.",
    "..........11.",
    ".........11..",
    ".......111...",
    "......11.....",
    "......11.....",
    ".............",
    "......22.....",
    ".....2222....",
    "......22.....",
  ],
};
function glyph(name, one, two) {
  const path = (ink, colour) => {
    const d = GLYPHS[name].flatMap((row, y) =>
      [...row].flatMap((c, x) => (c === ink ? [`M${x + 0.5} ${y + 0.5}h0`] : [])),
    );
    return d.length ? `<path stroke="${colour}" d="${d.join("")}"/>` : "";
  };
  save(
    `glyph-${name}`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 13 13" fill="none" stroke-width=".86" stroke-linecap="round">${path("1", one)}${path("2", two)}</svg>`,
  );
}
glyph("keys", WHITE, BUTTER);
glyph("slip", INK, PINE);
glyph("plane", INK, PINE);
glyph("lock", WHITE, BUTTER);
glyph("page", INK, PINE);
glyph("sound", INK, PINE);
glyph("ask", INK, PINE);
