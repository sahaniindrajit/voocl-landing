/**
 * The page's one material: a row of upright bars. Centered and of all lengths they are a voice,
 * cut to pieces in the right places they are letters. Every bar has springs, so it can turn from
 * one into the other at any moment, also halfway.
 */

/** The most pieces a bar can be in: four for each of three lines of letters. */
export const PIECES = 12;
export const EDGES = PIECES * 2;

export type Rgb = readonly [number, number, number];
export const INK: Rgb = [19, 19, 18];
export const MINT: Rgb = [52, 190, 132];
export const PAPER: Rgb = [246, 246, 243];
export const BRIGHT: Rgb = [134, 227, 180];

/** Where the pieces of each bar start and end, for a drawing. An empty bar has none. */
export interface Shape {
  edges: Float32Array;
  filled: Uint8Array;
}

/** Turns anything drawn on a canvas into bars. */
export function shape(
  width: number,
  height: number,
  pitch: number,
  thick: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): Shape {
  const count = Math.floor(width / pitch);
  const edges = new Float32Array(count * EDGES).fill(height / 2);
  const filled = new Uint8Array(count);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height * 2));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { edges, filled };
  ctx.scale(1, 2);
  draw(ctx);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const half = thick / 2;
  for (let i = 0; i < count; i++) {
    const x = Math.min(canvas.width - 1, Math.round((i + 0.5) * pitch));
    const runs: [number, number][] = [];
    let start = -1;
    for (let y = 0; y <= canvas.height; y++) {
      const on = y < canvas.height && (data[(y * canvas.width + x) * 4 + 3] ?? 0) > 127;
      if (on && start < 0) start = y;
      if (!on && start >= 0) {
        // The ends are round, so the line inside is shorter than what shows.
        const middle = (start + y) / 4;
        if (y - start > 1 && runs.length < PIECES)
          runs.push([Math.min(start / 2 + half, middle), Math.max(y / 2 - half, middle)]);
        start = -1;
      }
    }
    if (!runs.length) continue;
    filled[i] = 1;
    // Every bar always has the same number of pieces: a long run is several of them in line.
    for (let p = 0; p < PIECES; p++) {
      const r = Math.floor((p * runs.length) / PIECES);
      const first = Math.ceil((r * PIECES) / runs.length);
      const next = Math.ceil(((r + 1) * PIECES) / runs.length);
      const [top, bottom] = runs[r] as [number, number];
      const step = (bottom - top) / (next - first);
      edges[i * EDGES + p * 2] = top + (p - first) * step;
      edges[i * EDGES + p * 2 + 1] = top + (p - first + 1) * step;
    }
  }
  return { edges, filled };
}

const WIDTHS = [
  "extra-condensed",
  "condensed",
  "semi-condensed",
  "normal",
  "semi-expanded",
  "expanded",
];

export interface Setting {
  draw: () => void;
  /** Where the last line ends, and how much of the box is filled. */
  end: { right: number; top: number; bottom: number };
  filled: number;
  /** How alike the lines are in height, from 0 to 1. */
  even: number;
  /** The width of a letter, on the line with the narrowest. */
  letter: number;
}

/** Sets lines of text so that they fill a box, in the width of the typeface that suits it best. */
export function set(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  width: number,
  height: number,
  /** Kept free after the last line, for the cursor, for how tall that line is. */
  after: (tall: number) => number = () => 0,
): Setting {
  const gap = lines.length > 1 ? height * 0.045 : 0;
  // Short lines get more of the height, so that all of them reach the edge.
  const shares = lines.map((line) => 1 / Math.max(4, line.length) ** 0.75);
  const share = (height - gap * (lines.length - 1)) / shares.reduce((a, b) => a + b, 0);
  const end = { right: 0, top: 0, bottom: height };
  const drawn: (() => void)[] = [];
  let used = -gap;
  let filled = 0;
  let letter = Infinity;
  const heights: number[] = [];
  ctx.textBaseline = "alphabetic";
  lines.forEach((line, n) => {
    const tall = share * (shares[n] ?? 1);
    const last = n === lines.length - 1;
    const room = width - (last ? after(tall) : 0);
    let best = { font: "", x: 1, y: 1, left: 0, up: 0, high: 0, ink: 0, area: -1 };
    for (const stretch of WIDTHS) {
      const font = `${stretch} 900 200px "Archivo Variable", sans-serif`;
      ctx.font = font;
      const m = ctx.measureText(line);
      const ink = Math.max(1, m.actualBoundingBoxRight + m.actualBoundingBoxLeft);
      const high = Math.max(1, m.actualBoundingBoxAscent + Math.max(0, m.actualBoundingBoxDescent));
      const even = Math.min(room / ink, tall / high);
      // Letters may be drawn out a little, or they'd leave holes, but not so much that it hurts them.
      const x = Math.min(room / ink, even * 1.3);
      const y = Math.min(tall / high, even * 1.5);
      const area = x * ink * y * high;
      if (area > best.area)
        best = {
          font,
          x,
          y,
          left: m.actualBoundingBoxLeft,
          up: m.actualBoundingBoxAscent,
          high,
          ink,
          area,
        };
    }
    const top = used + gap;
    used = top + best.high * best.y;
    filled += best.area;
    heights.push(best.y);
    letter = Math.min(letter, (best.ink * best.x) / line.length);
    drawn.push(() => {
      ctx.save();
      ctx.font = best.font;
      ctx.translate(0, top);
      ctx.scale(best.x, best.y);
      ctx.fillText(line, best.left, best.up);
      ctx.restore();
    });
    if (last) {
      end.right = best.ink * best.x;
      end.top = top;
      end.bottom = top + best.up * best.y;
    }
  });
  // In the middle, where a voice is too.
  const rest = Math.max(0, height - used) / 2;
  end.top += rest;
  end.bottom += rest;
  return {
    draw: () => {
      ctx.save();
      ctx.translate(0, rest);
      for (const line of drawn) line();
      ctx.restore();
    },
    end,
    filled,
    even: Math.min(...heights) / Math.max(...heights),
    letter,
  };
}

/** Breaks words over up to three lines, whichever way fills the box best. */
export function wrap(
  ctx: CanvasRenderingContext2D,
  words: string,
  ...box: [number, number, ((tall: number) => number)?]
) {
  const parts = words.split(/\s+/).flatMap((word) => {
    // Very long words are broken too, or they'd be too small to read.
    const letters = [...word];
    const pieces = Math.ceil(letters.length / 12);
    const size = Math.ceil(letters.length / pieces);
    return Array.from({ length: pieces }, (_, i) =>
      letters.slice(i * size, (i + 1) * size).join(""),
    );
  });
  const ways: string[][] = [[parts.join(" ")]];
  for (let i = 1; i < parts.length; i++) {
    ways.push([parts.slice(0, i).join(" "), parts.slice(i).join(" ")]);
    for (let j = i + 1; j < parts.length; j++)
      ways.push([
        parts.slice(0, i).join(" "),
        parts.slice(i, j).join(" "),
        parts.slice(j).join(" "),
      ]);
  }
  return ways
    .map((lines) => set(ctx, lines, ...box))
    .reduce((a, b) => (b.filled * b.even ** 0.5 > a.filled * a.even ** 0.5 * 1.03 ? b : a));
}

const noise = (i: number) => {
  const x = Math.sin(i * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
/** How long a bar of a voice is compared with its neighbours. */
export const grain = (i: number) =>
  0.28 +
  0.72 *
    Math.abs(Math.sin(i * 0.53) * 0.6 + Math.sin(i * 0.19 + 2) * 0.4) *
    (0.55 + 0.45 * noise(i));

/** Made-up speech: syllables, words and breaths. From 0 to 1. */
export const speech = (t: number) => {
  const word = Math.max(0, Math.sin(t * 2.1) * 0.6 + Math.sin(t * 3.7 + 1) * 0.5 + 0.35);
  return Math.min(1, word * (0.45 + 0.55 * Math.abs(Math.sin(t * 9.3 + Math.sin(t * 4)))));
};

const PALETTE = 7;

export class Bars {
  readonly count: number;
  /** 1 where a bar is voice, 0 where it's text. */
  readonly heat: Float32Array;
  private readonly at: Float32Array;
  private readonly speed: Float32Array;
  private readonly target = new Float32Array(EDGES);
  private readonly colors: string[];

  constructor(
    readonly width: number,
    readonly height: number,
    readonly pitch: number,
    readonly thick: number,
    text: Rgb = INK,
    voice: Rgb = MINT,
    /** Bars of another thickness that these take over from, where they stand. */
    before?: Bars,
  ) {
    this.count = Math.floor(width / pitch);
    this.heat = new Float32Array(this.count);
    this.at = new Float32Array(this.count * EDGES).fill(height / 2);
    this.speed = new Float32Array(this.count * EDGES);
    if (before)
      for (let i = 0; i < this.count; i++) {
        const j = Math.min(
          before.count - 1,
          Math.floor(((i + 0.5) * pitch * before.width) / width / before.pitch),
        );
        this.heat[i] = before.heat[j] ?? 0;
        for (let e = 0; e < EDGES; e++)
          this.at[i * EDGES + e] = ((before.at[j * EDGES + e] ?? 0) * height) / before.height;
      }
    this.colors = Array.from({ length: PALETTE }, (_, n) => {
      const t = n / (PALETTE - 1);
      return `rgb(${text.map((c, i) => Math.round(c + ((voice[i] ?? c) - c) * t)).join(" ")})`;
    });
  }

  /**
   * Moves the bars on. `voice` says how much of a piece is voice (0 to 1) and `level` how long the
   * bar is then. Tells whether anything still moves.
   */
  step(
    dt: number,
    letters: Shape | undefined,
    voice: (x: number, y: number, bar: number) => number,
    level: (bar: number) => number,
    pull = 260,
  ): boolean {
    const { at, speed, target, height } = this;
    const damp = 2 * Math.sqrt(pull) * 0.62;
    const middle = height / 2;
    let moving = false;
    for (let i = 0; i < this.count; i++) {
      const x = (i + 0.5) * this.pitch;
      const base = i * EDGES;
      const long = Math.max(0, level(i)) * (height - this.thick);
      let sum = 0;
      for (let p = 0; p < PIECES; p++) {
        const top = letters?.edges[base + p * 2] ?? middle;
        const bottom = letters?.edges[base + p * 2 + 1] ?? middle;
        const v = letters ? voice(x, (top + bottom) / 2, i) : 1;
        sum += v;
        target[p * 2] = top + (middle + long * (p / PIECES - 0.5) - top) * v;
        target[p * 2 + 1] = bottom + (middle + long * ((p + 1) / PIECES - 0.5) - bottom) * v;
      }
      const heat = sum / PIECES;
      const h = this.heat[i] ?? 0;
      this.heat[i] = h + (heat - h) * Math.min(1, dt * (heat > h ? 18 : 5));
      if (Math.abs(heat - h) > 0.01) moving = true;
      for (let e = 0; e < EDGES; e++) {
        const k = base + e;
        const y = at[k] ?? 0;
        const goal = target[e] ?? 0;
        const s = (speed[k] ?? 0) + ((goal - y) * pull - (speed[k] ?? 0) * damp) * dt;
        speed[k] = s;
        at[k] = y + s * dt;
        if (Math.abs(s) > 2 || Math.abs(goal - y) > 0.15) moving = true;
      }
    }
    return moving;
  }

  /** Puts every bar where the letters want it, with no movement. */
  set(letters: Shape) {
    this.at.set(letters.edges);
    this.speed.fill(0);
    this.heat.fill(0);
  }

  draw(ctx: CanvasRenderingContext2D, letters?: Shape) {
    ctx.lineCap = "round";
    ctx.lineWidth = this.thick;
    for (let n = 0; n < PALETTE; n++) {
      ctx.beginPath();
      let any = false;
      for (let i = 0; i < this.count; i++) {
        const heat = this.heat[i] ?? 0;
        if (Math.round(heat * (PALETTE - 1)) !== n) continue;
        const base = i * EDGES;
        // A bar between two letters is gone once it's no longer voice.
        if (letters && !letters.filled[i] && heat < 0.3) continue;
        const x = (i + 0.5) * this.pitch;
        let from = this.at[base] ?? 0;
        let to = this.at[base + 1] ?? 0;
        for (let p = 1; p <= PIECES; p++) {
          const top = p < PIECES ? (this.at[base + p * 2] ?? 0) : Infinity;
          const bottom = this.at[base + p * 2 + 1] ?? 0;
          if (top - to < this.thick * 0.6) {
            to = Math.max(to, bottom);
            continue;
          }
          ctx.moveTo(x, from);
          ctx.lineTo(x, Math.max(to, from + 0.01));
          any = true;
          from = top;
          to = bottom;
        }
      }
      if (!any) continue;
      ctx.strokeStyle = this.colors[n] ?? "black";
      ctx.stroke();
    }
  }
}

/** Fits a canvas to its place on the page, for sharp screens too. */
export function fit(canvas: HTMLCanvasElement) {
  const { clientWidth: width, clientHeight: height } = canvas;
  const dense = Math.min(2, Math.max(1, devicePixelRatio));
  canvas.width = Math.round(width * dense);
  canvas.height = Math.round(height * dense);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  const clear = () => {
    ctx.setTransform(dense, 0, 0, dense, 0, 0);
    ctx.clearRect(0, 0, width, height);
  };
  return { ctx, width, height, clear };
}
