/**
 * Text that changes from one sentence into another. Words that go are struck
 * out and fall away. Words that stay on their line close the gaps, and those
 * that change lines leave and arrive again, so no word ever crosses another.
 * Every state is laid out by the browser as normal text, as large as fits the
 * stage, so the sentence grows as the noise leaves it.
 */

export type Word = { id: string; text: string };
export type State = {
  words: (Word | "br")[];
  /** The largest size, as a share of the stage's height. */
  max?: number;
  /** Lines only break where "br" says so. */
  keepLines?: boolean;
};

type Box = { x: number; y: number; right: number; size: number; row: number; text: string };
type Layout = { boxes: Map<string, Box>; order: string[]; last: Box };

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const between = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/** The parts of a change, from 0 to 1. The struck words rest before they fall. */
const phase = { struck: 0.22, fall: 0.4, fallen: 0.52, slide: 0.48, slid: 0.8, arrive: 0.74 };
/** When the struck words start to go. */
export const cutAt = phase.fall;

/**
 * Reads a sentence written for one step of cleanup: "~um," is cut, "just>Just"
 * is changed, and "|" breaks the line in the clean text.
 */
export function sentence(source: string, max = 0.3, cleanMax = 0.6): [State, State] {
  const raw: State = { words: [], max };
  const clean: State = { words: [], max: cleanMax, keepLines: source.includes("|") };
  source.split(" ").forEach((part, i) => {
    if (part === "|") {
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
        if (word === "br" || this.words.has(word.id)) continue;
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
      const cuts = a.order.filter((id) => !b.boxes.has(id));
      const slide = easeInOut(between(t, phase.slide, phase.slid));
      const leave = between(t, phase.fall, phase.fallen);
      for (const [id, el] of this.words) {
        const before = a.boxes.get(id);
        const after = b.boxes.get(id);
        const same = before?.text.toLowerCase() === after?.text.toLowerCase();
        if (before && after && same && before.row === after.row) {
          this.look(el, 1);
          this.place(el, before, after, slide, t < phase.fallen ? before.text : after.text);
        } else if (before && t < phase.fallen) {
          const order = after ? 0 : (cuts.indexOf(id) / cuts.length) * (phase.struck - 0.1);
          this.look(el, 1 - leave, after ? 0 : between(t, order, order + 0.1));
          this.place(el, before, down(before, after ? 0.08 : 0.3), leave, before.text);
        } else if (after) {
          const order = (b.order.indexOf(id) / b.order.length) * 0.1;
          const come = between(t, phase.arrive + order, phase.arrive + order + 0.16);
          this.look(el, come);
          this.place(el, down(after, 0.18), after, easeOut(come), after.text);
        } else {
          this.look(el, 0);
        }
      }
      const sameEnd = a.order.at(-1) === b.order.at(-1) && a.last.row === b.last.row;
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

  private look(el: HTMLElement, opacity: number, struck = 0) {
    el.style.opacity = String(opacity);
    el.style.setProperty("--struck", String(struck));
  }

  private place(el: HTMLElement, a: Box, b: Box, t: number, text: string) {
    if (el.textContent !== text) el.textContent = text;
    const scale = mix(a.size, b.size, t) / this.base;
    el.style.transform = `translate(${mix(a.x, b.x, t)}px, ${mix(a.y, b.y, t)}px) scale(${scale})`;
  }

  private placeCaret(box: Box, opacity = 1) {
    this.caret.style.transform = `translate(${box.right}px, ${box.y}px) scale(${box.size / 100})`;
    this.caret.style.opacity = String(opacity);
  }

  private measure() {
    const width = this.stage.clientWidth;
    const height = this.stage.clientHeight;
    if (width === 0 || height === 0) return;
    this.layouts = this.states.map((state) => this.layout(state, width, height));
    this.base = Math.max(...this.layouts.map((l) => l.last.size), 1);
    this.stage.style.setProperty("--base", `${this.base}px`);
  }

  private layout(state: State, width: number, height: number): Layout {
    const spans = new Map<string, HTMLSpanElement>();
    const words: Word[] = [];
    this.ghost.replaceChildren();
    for (const word of state.words) {
      if (word === "br") {
        this.ghost.append(document.createElement("br"));
        continue;
      }
      const span = document.createElement("span");
      span.textContent = word.text;
      spans.set(word.id, span);
      words.push(word);
      this.ghost.append(span, " ");
    }
    this.ghost.style.whiteSpace = state.keepLines ? "nowrap" : "normal";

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
    let last: Box = { x: 0, y: 0, right: 0, size: low, row: -1, text: "" };
    let bearing = 0;
    for (const word of words) {
      const span = spans.get(word.id);
      if (!span) continue;
      const starts = last.row < 0 || span.offsetTop > last.y + low * 0.4;
      // Letters such as "I" have room on their left. At this size it shows, so
      // every line starts at the ink instead.
      if (starts) bearing = this.bearing(word.text, low);
      last = {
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
