import { Bars, EDGES, fit, grain, INK, MINT, PIECES, set, shape, type Shape, speech } from "./bars";
import { SLANT } from "./board";
import { calm, resized, watch } from "./util";

/** How long it takes until the voice is where it goes, in seconds. */
const ROUND = 4.4;
const ease = (from: number, to: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return x * x * x * (x * (6 * x - 15) + 10);
};

/**
 * One way your voice can go. It's heard on your computer, on the left. Then the text stays there,
 * the text leaves, or the voice itself leaves. It's shown once, and again for whoever points at it.
 */
export function flow(canvas: HTMLCanvasElement) {
  const mode = canvas.dataset.flow;
  let surface: ReturnType<typeof fit>;
  let pitch = 5;
  let thick = 3;
  let letters: Shape;
  let right = 0;
  let border = 0;
  let inset = 0;
  /** Where the row ends, short of the edge of the page. */
  let last = 0;
  /** Above the middle, where there's a label below. */
  let middle = 0;
  let visible = false;
  let running = false;
  let since = -Infinity;

  const size = () => {
    surface = fit(canvas);
    const { width, height } = surface;
    const style = getComputedStyle(canvas);
    middle = height * (mode === "local" ? 0.5 : 0.42);
    border = width * parseFloat(style.getPropertyValue("--border"));
    inset = parseFloat(style.getPropertyValue("--inset")) || 0;
    last = width + parseFloat(getComputedStyle(canvas.parentElement ?? canvas).marginRight);
    pitch = Math.min(6, Math.max(2.4, width / 190));
    thick = new Bars(1, 1, pitch, pitch * 0.6).thick;
    const wide = Math.floor((Math.min(border - inset, last - border) - 24) / pitch) * pitch;
    letters = shape(wide, height, pitch, thick, (ctx) => {
      const tall = height * 0.64;
      const words = set(
        ctx,
        [wide < 200 ? "ship" : "ship it"],
        wide,
        tall,
        (t) => t * SLANT + pitch * 3,
      );
      right = words.end.right;
      ctx.translate(0, middle - tall / 2);
      words.draw();
    });
    draw();
  };

  /** One round's bars: how far they are text, at which place, and how much of them is left. */
  const row = (time: number, text: number, left: number, there: number, clear = 1) => {
    const { ctx, height } = surface;
    ctx.globalAlpha = clear;
    const voice = new Path2D();
    const written = new Path2D();
    const count = letters.filled.length;
    const edge = height * SLANT * 0.5;
    const wide = count * pitch;
    const sweep = -edge + text * (wide + 2 * edge + 46);
    for (let i = 0; i < count; i++) {
      const x = left + (i + 0.5) * pitch;
      const loud = 0.1 + 0.9 * speech(time * 0.9 + Math.abs(i - count / 2) * 0.06);
      const long = grain(i) * loud * (height - thick) * 0.82 * there;
      const filled = letters.filled[i];
      for (let p = 0; p < PIECES; p++) {
        const top = letters.edges[i * EDGES + p * 2] ?? middle;
        const bottom = letters.edges[i * EDGES + p * 2 + 1] ?? middle;
        const mid = (top + bottom) / 2;
        const mixed = text ? ease(0, 46, sweep - (i + 0.5) * pitch - (mid - middle) * SLANT) : 0;
        if (!filled && mixed > 0.95) continue;
        const from = middle + long * (p / PIECES - 0.5);
        const to = middle + long * ((p + 1) / PIECES - 0.5);
        const goal = middle + (top - middle) * there;
        const end = middle + (bottom - middle) * there;
        const path = mixed < 0.5 ? voice : written;
        path.moveTo(x, from + (goal - from) * mixed);
        path.lineTo(x, to + (end - to) * mixed + 0.01);
      }
    }
    ctx.lineCap = "round";
    ctx.lineWidth = thick;
    ctx.strokeStyle = `rgb(${MINT.join(" ")})`;
    ctx.stroke(voice);
    ctx.strokeStyle = `rgb(${INK.join(" ")})`;
    ctx.stroke(written);
    // The cursor writes, and stays where the text is typed.
    const shown = ease(0, 0.05, text) * (mode === "local" ? 1 : 1 - ease(0.94, 1, text));
    const tall = height * 0.32;
    const lean = tall * SLANT;
    const at = left + Math.min(Math.max(lean, sweep), right + lean + pitch * 3);
    ctx.globalAlpha = clear * shown;
    ctx.lineWidth = pitch * 2.4;
    ctx.beginPath();
    ctx.moveTo(at + lean, middle - tall);
    ctx.lineTo(at - lean, middle + tall);
    ctx.strokeStyle = `rgb(${MINT.join(" ")})`;
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  const draw = () => {
    surface.clear();
    const t = Math.min(ROUND, (performance.now() - since) / 1000);
    const text = mode === "openai" ? 0 : ease(1.4, 2.5, t);
    const go = ease(2.6, 3.9, t);
    const there = ease(0, 0.4, t);
    const beyond = border + 22;
    // What leaves is a copy. A trace of it stays here.
    row(t, text, inset, there, mode === "local" ? 1 : 1 - 0.84 * go);
    if (mode !== "local" && go > 0) row(t, text, inset + (beyond - inset) * go, there);
  };

  const frame = () => {
    draw();
    running = visible && performance.now() - since < ROUND * 1000;
    if (running) requestAnimationFrame(frame);
  };
  const play = () => {
    if (running || calm()) return;
    since = performance.now();
    running = true;
    requestAnimationFrame(frame);
  };
  resized(canvas, size);
  watch(
    canvas,
    (on) => {
      visible = on;
      if (on) play();
    },
    0.5,
  );
  canvas.closest("li")?.addEventListener("pointerenter", play);
}
