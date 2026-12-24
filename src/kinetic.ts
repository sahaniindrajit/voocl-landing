/**
 * Text that changes from one sentence into another: words that go are struck
 * out and fall away, words that stay travel to their new place and size. Every
 * state is laid out by the browser as normal text, as large as fits the stage,
 * so the sentence grows as the noise leaves it.
 */

export type Word = { id: string; text: string };
export type State = {
  words: (Word | "br")[];
  /** The largest size, as a share of the stage's height. */
  max?: number;
  /** Lines only break where "br" says so. */
  keepLines?: boolean;
};

type Box = { x: number; y: number; right: number; size: number; text: string };
type Layout = { boxes: Map<string, Box>; order: string[]; last: Box };

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (t: number) => 1 - (1 - t) ** 4;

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

export class Kinetic {
  private states: State[] = [];
  private layouts: Layout[] = [];
  private words = new Map<string, HTMLSpanElement>();
  private readonly ghost = document.createElement("div");
  private readonly caret = document.createElement("i");
  private last: (() => void) | undefined;
  private base = 100;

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

  /** Shows the first words of a state, as they're said. The last one can be on its way in. */
  say(state: number, words: number) {
    this.last = () => {
      const layout = this.layouts[state];
      if (!layout) return;
      let end = layout.boxes.get(layout.order[0] ?? "");
      for (const [id, el] of this.words) {
        const box = layout.boxes.get(id);
        const shown = box ? clamp(words - layout.order.indexOf(id)) : 0;
        if (!box || shown === 0) {
          el.style.opacity = "0";
          continue;
        }
        this.place(el, box, box, 1, box.text);
        el.style.opacity = String(shown);
        el.style.setProperty("--struck", "0");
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
      let cut = 0;
      const total = a.order.filter((id) => !b.boxes.has(id)).length || 1;
      for (const [id, el] of this.words) {
        const before = a.boxes.get(id);
        const after = b.boxes.get(id);
        if (before && after) {
          const m = easeOut(clamp((t - 0.42) / 0.58));
          this.place(el, before, after, m, t < 0.5 ? before.text : after.text);
          el.style.opacity = "1";
          el.style.setProperty("--struck", "0");
        } else if (before) {
          const order = (cut++ / total) * 0.16;
          const strike = clamp((t - order) / 0.16);
          const gone = clamp((t - 0.36 - order * 0.4) / 0.14);
          this.place(
            el,
            before,
            { ...before, y: before.y + before.size * 0.35 },
            gone,
            before.text,
          );
          el.style.opacity = String((1 - 0.4 * strike) * (1 - gone));
          el.style.setProperty("--struck", String(strike));
        } else if (after) {
          const come = clamp((t - 0.72) / 0.2);
          this.place(
            el,
            { ...after, y: after.y + after.size * 0.2 },
            after,
            easeOut(come),
            after.text,
          );
          el.style.opacity = String(come);
          el.style.setProperty("--struck", "0");
        } else {
          el.style.opacity = "0";
        }
      }
      const m = easeOut(clamp((t - 0.42) / 0.58));
      this.placeCaret({
        x: 0,
        text: "",
        y: mix(a.last.y, b.last.y, m),
        right: mix(a.last.right, b.last.right, m),
        size: mix(a.last.size, b.last.size, m),
      });
    };
    this.last();
  }

  private place(el: HTMLElement, a: Box, b: Box, t: number, text: string) {
    if (el.textContent !== text) el.textContent = text;
    const scale = mix(a.size, b.size, t) / this.base;
    el.style.transform = `translate(${mix(a.x, b.x, t)}px, ${mix(a.y, b.y, t)}px) scale(${scale})`;
  }

  private placeCaret(box: Box) {
    this.caret.style.transform = `translate(${box.right}px, ${box.y}px) scale(${box.size / 100})`;
    this.caret.style.opacity = "1";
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
    let low = 12;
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
    let last: Box = { x: 0, y: 0, right: 0, size: low, text: "" };
    for (const word of words) {
      const span = spans.get(word.id);
      if (!span) continue;
      last = {
        x: span.offsetLeft,
        y: span.offsetTop,
        right: span.offsetLeft + span.offsetWidth,
        size: low,
        text: word.text,
      };
      boxes.set(word.id, last);
    }
    return { boxes, order: words.map((w) => w.id), last };
  }
}
