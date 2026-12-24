/**
 * Text that changes from one sentence into another. Words that go are struck
 * out and fall away. Words that stay on their line close the gaps, and those
 * that change lines go along, unless they'd run into another word: those fade.
 * Every state is laid out by the browser as normal text, as large as fits the
 * stage, so the sentence grows as the noise leaves it.
 */

export type Word = { id: string; text: string };
export type State = {
  /** "br" breaks the line, and "narrow" only does on a narrow stage. */
  words: (Word | "br" | "narrow")[];
  /** The largest size, as a share of the stage's height. */
  max?: number;
  /** Whether "br" is kept: always, or only on a stage that is wide enough for it. */
  lines?: "always" | "wide";
};

type Box = {
  wide: number;
  x: number;
  y: number;
  right: number;
  size: number;
  row: number;
  text: string;
};
type Layout = { boxes: Map<string, Box>; order: string[]; last: Box };

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const between = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/** The parts of a change, from 0 to 1. The struck words rest before they fall. */
const phase = {
  struck: 0.24,
  fall: 0.42,
  fallen: 0.54,
  slide: 0.48,
  slid: 0.84,
  arrive: 0.6,
};
/** When the struck words start to go. */
export const cutAt = phase.fall;

/**
 * Reads a sentence written for one step of cleanup: "~um," is cut, "just>Just"
 * is changed, "|" breaks the line, and "/" does so on a narrow stage. The rows stay the same in both, so the
 * sentence closes up in place.
 */
export function sentence(source: string, max = 0.3, cleanMax = 0.6): [State, State] {
  const raw: State = { words: [], max, lines: "wide" };
  const clean: State = { words: [], max: cleanMax, lines: "always" };
  source.split(" ").forEach((part, i) => {
    if (part === "/") {
      raw.words.push("narrow");
      return;
    }
    if (part === "|") {
      raw.words.push("br");
      clean.words.push("br");
      return;
    }
    const id = `w${i}`;
    if (part.startsWith("~")) {
      raw.words.push({ id, text: part.slice(1) });
      return;
    }
    const [before = "", after = before] = part.split(">");
    raw.words.push({ id, text: before });
    clean.words.push({ id, text: after });
  });
  return [raw, clean];
}

const down = (box: Box, by: number): Box => ({ ...box, y: box.y + box.size * by });

export class Kinetic {
  private states: State[] = [];
  private layouts: Layout[] = [];
  private words = new Map<string, HTMLSpanElement>();
  /** For each change, the words that would run into another one on their way. */
  private readonly crossing = new Map<string, Set<string>>();
  private readonly ghost = document.createElement("div");
  private readonly caret = document.createElement("i");
  private last: (() => void) | undefined;
  private base = 100;
  private readonly ruler = document.createElement("canvas").getContext("2d");

  constructor(private readonly stage: HTMLElement) {
    stage.classList.add("kinetic");
    this.ghost.className = "ghost";
    this.caret.className = "caret";
    stage.append(this.ghost, this.caret);
    let width = 0;
    let height = 0;
    new ResizeObserver(() => {
      if (stage.clientWidth === width && stage.clientHeight === height) return;
      width = stage.clientWidth;
      height = stage.clientHeight;
      this.measure();
      this.last?.();
    }).observe(stage);
  }

  load(states: State[]) {
    this.states = states;
    for (const el of this.words.values()) el.remove();
    this.words.clear();
    for (const state of states) {
      for (const word of state.words) {
        if (typeof word === "string" || this.words.has(word.id)) continue;
        const el = document.createElement("span");
        el.className = "word";
        this.words.set(word.id, el);
        this.stage.append(el);
      }
    }
    this.measure();
  }

  count(state: number) {
    return this.layouts[state]?.order.length ?? 0;
  }

  /** Whether text is on its way. The caret only blinks when it isn't. */
  busy(on: boolean) {
    this.stage.classList.toggle("busy", on);
  }

  /** Shows the first words of a state, as they're said. The last one can be on its way in. */
  say(state: number, words: number) {
    this.last = () => {
      const layout = this.layouts[state];
      if (!layout) return;
      let end = layout.boxes.get(layout.order[0] ?? "");
      for (const [id, el] of this.words) {
        const box = layout.boxes.get(id);
        const shown = box ? clamp(words - layout.order.indexOf(id)) : 0;
        this.look(el, shown);
        if (!box || shown === 0) continue;
        this.place(el, box, box, 1, box.text);
        end = box;
      }
      if (end) this.placeCaret(words < 0.5 ? { ...end, right: end.x - end.size * 0.1 } : end);
    };
    this.last();
  }

  /** Shows a moment, from 0 to 1, of one state becoming another. */
  morph(from: number, to: number, t: number) {
    this.last = () => {
      const a = this.layouts[from];
      const b = this.layouts[to];
      if (!a || !b) return;
      const fades = this.crossings(from, to, a, b);
      const cuts = a.order.filter((id) => !b.boxes.has(id));
      const slide = easeInOut(between(t, phase.slide, phase.slid));
      const leave = between(t, phase.fall, phase.fallen);
      for (const [id, el] of this.words) {
        const before = a.boxes.get(id);
        const after = b.boxes.get(id);
        if (before && after && !fades.has(id)) {
          const changed = t >= phase.fallen;
          this.look(el, 1);
          this.place(el, before, after, slide, changed ? after.text : before.text);
          // A capital is wider. Until the word has moved it grows into the gap on its left.
          if (changed) this.shift(el, (before.wide - after.wide) * before.size * (1 - slide));
        } else if (before && t < phase.fallen) {
          const order = (cuts.indexOf(id) / cuts.length) * (phase.struck - 0.1);
          this.look(el, 1 - leave, after ? 0 : between(t, order, order + 0.1));
          this.place(el, before, down(before, after ? 0 : 0.3), leave, before.text);
        } else if (after) {
          const order = (b.order.indexOf(id) / b.order.length) * 0.1;
          const come = between(t, phase.arrive + order, phase.arrive + order + 0.14);
          this.look(el, come);
          this.place(el, down(after, 0.18), after, easeOut(come), after.text);
        } else {
          this.look(el, 0);
        }
      }
      const end = a.order.at(-1) ?? "";
      const sameEnd = end === b.order.at(-1) && !fades.has(end);
      if (sameEnd) {
        this.placeCaret({
          ...b.last,
          y: mix(a.last.y, b.last.y, slide),
          right: mix(a.last.right, b.last.right, slide),
          size: mix(a.last.size, b.last.size, slide),
        });
      } else {
        const there = t > phase.fallen;
        this.placeCaret(there ? b.last : a.last, there ? between(t, 0.9, 1) : 1 - leave);
      }
    };
    this.last();
  }

  /** Tries the way that every word would take, and picks out the ones that collide. */
  private crossings(from: number, to: number, a: Layout, b: Layout) {
    const key = `${from}-${to}`;
    const known = this.crossing.get(key);
    if (known) return known;
    const both = a.order.flatMap((id) => {
      const [p, q] = [a.boxes.get(id), b.boxes.get(id)];
      return p && q ? [{ id, p, q }] : [];
    });
    // A word that becomes another one can't slide there.
    const other = ({ p, q }: { p: Box; q: Box }) => p.text.toLowerCase() !== q.text.toLowerCase();
    const fades = new Set(both.filter(other).map(({ id }) => id));
    for (let i = 0; i <= 12; i++) {
      const at = both.map(({ id, p, q }) => ({
        id,
        left: mix(p.x, q.x, i / 12),
        right: mix(p.right, q.right, i / 12),
        y: mix(p.y, q.y, i / 12),
        size: mix(p.size, q.size, i / 12),
        rows: Math.abs(p.row - q.row),
      }));
      at.forEach((one, n) => {
        for (const two of at.slice(n + 1)) {
          if (fades.has(one.id) || fades.has(two.id)) continue;
          const wide = Math.min(one.right, two.right) - Math.max(one.left, two.left);
          const apart = Math.abs(one.y - two.y);
          if (wide < one.size * 0.04 || apart > one.size * 0.62) continue;
          fades.add(one.rows > two.rows ? one.id : two.id);
        }
      });
    }
    this.crossing.set(key, fades);
    return fades;
  }

  private look(el: HTMLElement, opacity: number, struck = 0) {
    el.style.opacity = String(opacity);
    el.style.setProperty("--struck", String(struck));
  }

  private place(el: HTMLElement, a: Box, b: Box, t: number, text: string) {
    if (el.textContent !== text) el.textContent = text;
    const scale = mix(a.size, b.size, t) / this.base;
    el.style.transform = `translate(${mix(a.x, b.x, t)}px, ${mix(a.y, b.y, t)}px) scale(${scale})`;
  }

  private shift(el: HTMLElement, by: number) {
    if (Math.abs(by) > 0.1) el.style.transform = `translateX(${by}px) ${el.style.transform}`;
  }

  private placeCaret(box: Box, opacity = 1) {
    this.caret.style.transform = `translate(${box.right}px, ${box.y}px) scale(${box.size / 100})`;
    this.caret.style.opacity = String(opacity);
  }

  private measure() {
    const width = this.stage.clientWidth;
    const height = this.stage.clientHeight;
    if (width === 0 || height === 0) return;
    this.crossing.clear();
    this.layouts = this.states.map((state) => this.layout(state, width, height));
    this.base = Math.max(...this.layouts.map((l) => l.last.size), 1);
    this.stage.style.setProperty("--base", `${this.base}px`);
  }

  private layout(state: State, width: number, height: number): Layout {
    const spans = new Map<string, HTMLSpanElement>();
    const words: Word[] = [];
    const wide = state.lines === "always" || width > Math.max(600, height * 1.5);
    const breaks = state.words.includes("narrow");
    this.ghost.replaceChildren();
    for (const word of state.words) {
      if (typeof word === "string") {
        if (wide ? word === "br" : breaks) this.ghost.append(document.createElement("br"));
        continue;
      }
      const span = document.createElement("span");
      span.textContent = word.text;
      spans.set(word.id, span);
      words.push(word);
      this.ghost.append(span, " ");
    }
    this.ghost.style.whiteSpace = wide || breaks ? "nowrap" : "normal";

    // The largest size that fits, with room for the caret after the last word.
    let low = 14;
    const fits = (size: number) => {
      this.ghost.style.fontSize = `${size}px`;
      if (this.ghost.offsetHeight > height) return false;
      const end = spans.get(words.at(-1)?.id ?? "");
      if (end && end.offsetLeft + end.offsetWidth + size * 0.4 > width) return false;
      return [...spans.values()].every((span) => span.offsetLeft + span.offsetWidth <= width);
    };
    // Line breaks make this jump around, so it goes down from the top.
    for (let size = Math.max(low, height * (state.max ?? 1)); size > low; size *= 0.98) {
      if (!fits(size)) continue;
      low = size;
      break;
    }
    fits(low);

    const boxes = new Map<string, Box>();
    let last: Box = { wide: 0, x: 0, y: 0, right: 0, size: low, row: -1, text: "" };
    let bearing = 0;
    for (const word of words) {
      const span = spans.get(word.id);
      if (!span) continue;
      const starts = last.row < 0 || span.offsetTop > last.y + low * 0.4;
      // Letters such as "I" have room on their left. At this size it shows, so
      // every line starts at the ink instead.
      if (starts) bearing = this.bearing(word.text, low);
      last = {
        wide: span.offsetWidth / low,
        x: span.offsetLeft - bearing,
        y: span.offsetTop,
        right: span.offsetLeft + span.offsetWidth - bearing,
        size: low,
        row: last.row + (starts ? 1 : 0),
        text: word.text,
      };
      boxes.set(word.id, last);
    }
    return { boxes, order: words.map((w) => w.id), last };
  }

  private bearing(text: string, size: number) {
    const context = this.ruler;
    if (!context) return 0;
    context.font = `640 100px ${getComputedStyle(this.stage).fontFamily}`;
    return (-context.measureText(text).actualBoundingBoxLeft * size) / 100;
  }
}
