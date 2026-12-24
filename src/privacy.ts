import claude from "./assets/apps/claude.svg";
import openai from "./assets/apps/openai.svg";
import { $, $$, calm, watch } from "./util";

type Mode = "openai" | "claude" | "local";
type Point = { x: number; y: number };

const modes: Record<
  Mode,
  { what: string; price: string; need: string; out: [boolean, boolean]; alt: string }
> = {
  openai: {
    what: "OpenAI writes it down and cleans it up.",
    price: "Under $1 a month",
    need: "Typical use, paid straight to OpenAI. You need an API key: a password for apps that you create on OpenAI’s site.",
    out: [true, true],
    alt: "Your audio goes to OpenAI, and clean text comes back.",
  },
  claude: {
    what: "Your voice stays here. Claude only sees the text.",
    price: "Under $1 a month",
    need: "Typical use, paid straight to Anthropic, with an API key from their site. Downloads a 670 MB speech model once.",
    out: [false, true],
    alt: "Audio becomes text on your computer. The text goes to Claude, and clean text comes back.",
  },
  local: {
    what: "Your words never leave. It even works offline.",
    price: "Free",
    need: "No key. Downloads a 670 MB speech model once. Cleanup follows fixed rules instead of AI, so no rewriting.",
    out: [false, false],
    alt: "Audio becomes clean text on your computer, and nothing leaves it.",
  },
};

/**
 * What travels: bars of voice until it's text, then the words, with the noise
 * crossed out on its way to cleanup and gone after it.
 */
const heard = ["~um,", "running", "late,", "~uh,", "start", "without", "~like,", "me"];
const kept = heard.filter((word) => !word.startsWith("~"));
const most = { bars: 64, raw: 9, clean: 16 };

export function privacy() {
  const map = $("#map");
  map.setAttribute("role", "img");
  map.innerHTML = `
    <div class="home"><span>Your computer</span></div>
    <span class="world">The internet</span>
    <svg class="paths"><path/></svg>
    <div class="bits">${"<i></i>".repeat(most.bars)}${"<b></b>".repeat(most.raw + most.clean)}</div>
    <div class="node" data-node="mic"><i><svg class="icon"><use href="#mic"/></svg></i><span>You</span></div>
    <div class="node" data-node="write"><i></i><span>Speech to text</span></div>
    <div class="node" data-node="tidy"><i></i><span>Cleanup</span></div>
    <div class="node" data-node="app"><i><svg class="icon"><use href="#text"/></svg></i><span>Your app</span></div>`;
  const path = $<SVGPathElement>(".paths path", map);
  const bars = $$(".bits i", map);
  const chips = $$(".bits b", map);
  const raw = chips.slice(0, most.raw);
  const clean = chips.slice(most.raw);
  const nodes = {
    mic: $('[data-node="mic"]', map),
    write: $('[data-node="write"]', map),
    tidy: $('[data-node="tidy"]', map),
    app: $('[data-node="app"]', map),
  };
  const logo = (src: string) => `<img src="${src}" alt="">`;
  const icon = (id: string) => `<svg class="icon"><use href="#${id}"/></svg>`;

  let mode: Mode = "claude";
  const at: Record<keyof typeof nodes, Point> = {
    mic: { x: 0, y: 0 },
    write: { x: 0, y: 0 },
    tidy: { x: 0, y: 0 },
    app: { x: 0, y: 0 },
  };
  const spots = (): typeof at => {
    const w = map.clientWidth;
    const h = map.clientHeight;
    const [write, tidy] = modes[mode].out;
    const narrow = w < 640;
    const start = narrow ? 0.13 : 0.1;
    const inside = narrow ? 0.45 : 0.42;
    const outside = narrow ? 0.85 : 0.84;
    return {
      mic: { x: w * start, y: h * 0.36 },
      write: { x: w * (write ? outside : inside), y: h * 0.36 },
      tidy: { x: w * (tidy ? outside : inside), y: h * 0.77 },
      app: { x: w * start, y: h * 0.77 },
    };
  };

  let length = 0;
  let written = 0;
  let tidied = 0;
  let upright = false;
  /** Grows with the reader's text size, so words never touch. */
  let unit = 1;
  const draw = () => {
    for (const [name, el] of Object.entries(nodes) as [keyof typeof nodes, HTMLElement][]) {
      el.style.transform = `translate(${at[name].x}px, ${at[name].y}px)`;
    }
    const { mic, write, tidy, app } = at;
    unit = Math.max(1, parseFloat(getComputedStyle(document.documentElement).fontSize) / 17);
    const middle = (write.y + tidy.y) / 2;
    path.setAttribute(
      "d",
      `M${mic.x} ${mic.y}H${write.x}C${write.x} ${middle} ${tidy.x} ${middle} ${tidy.x} ${tidy.y}H${app.x}`,
    );
    length = path.getTotalLength();
    written = write.x - mic.x;
    tidied = length - (tidy.x - app.x);
    upright = Math.abs(write.x - tidy.x) < 60;
  };

  let travelled = 0;
  /** Puts pieces on one part of the way, a fixed distance apart, all moving. */
  const stream = (
    pieces: HTMLElement[],
    from: number,
    to: number,
    gap: number,
    dress: (el: HTMLElement, index: number, part: number) => string,
  ) => {
    const first = Math.floor(travelled / gap);
    pieces.forEach((el, n) => {
      const at = from + (travelled % gap) + n * gap;
      if (at >= to) {
        el.style.opacity = "0";
        return;
      }
      const p = path.getPointAtLength(at);
      const near = Math.min(at - from, to - at);
      el.style.opacity = String(Math.min(1, Math.max(0, (near - 8) / 20)));
      el.style.transform = `translate(${p.x}px, ${p.y}px) ${dress(el, first - n, (at - from) / (to - from))}`;
    });
  };
  const wordAt = (words: string[], index: number) =>
    words[((index % words.length) + words.length) % words.length] ?? "";
  const flow = () => {
    stream(
      bars,
      0,
      written,
      Math.max(17, written / 60),
      (_, i) => `scaleY(${0.16 + 0.84 * Math.abs(Math.sin(i * 2.3) * Math.cos(i * 0.7))})`,
    );
    stream(raw, written, tidied, (upright ? 40 : 92) * unit, (el, i, part) => {
      const word = wordAt(heard, i);
      const noise = word.startsWith("~");
      const text = noise ? word.slice(1) : word;
      if (el.textContent !== text) el.textContent = text;
      el.style.setProperty(
        "--struck",
        noise ? String(Math.min(1, Math.max(0, part * 3 - 0.9))) : "0",
      );
      return "translate(-50%, -50%)";
    });
    stream(clean, tidied, length, 92 * unit, (el, i) => {
      const text = wordAt(kept, i);
      if (el.textContent !== text) el.textContent = text;
      return "translate(-50%, -50%)";
    });
  };

  const pause = $("#still");
  let paused = calm();
  let visible = false;
  let running = false;
  let before = 0;
  const tick = (now: number) => {
    if (!visible) {
      running = false;
      return;
    }
    const step = Math.min(50, now - before);
    before = now;
    if (!paused) travelled += step * 0.075;
    const goal = spots();
    let moved = false;
    for (const name of Object.keys(at) as (keyof typeof at)[]) {
      for (const axis of ["x", "y"] as const) {
        const rest = goal[name][axis] - at[name][axis];
        if (Math.abs(rest) < 0.1) continue;
        at[name][axis] += rest * (1 - Math.exp(-step / 130));
        moved = true;
      }
    }
    if (moved) draw();
    flow();
    requestAnimationFrame(tick);
  };
  const settle = () => {
    Object.assign(at, spots());
    draw();
    flow();
  };

  pause.hidden = calm();
  pause.addEventListener("click", () => {
    paused = !paused;
    pause.textContent = paused ? "Play" : "Pause";
  });

  const radios = $$("[data-mode]");
  const selector = $(".modes");
  const answer = $(".mode-text");
  let timer = 0;
  const choose = (next: Mode) => {
    mode = next;
    const { what, price, need, alt, out } = modes[mode];
    map.dataset.mode = mode;
    map.setAttribute("aria-label", alt);
    // The picture changes first, and then the words that say what it means.
    const write = () => {
      $("#mode-what").textContent = what;
      $("#mode-price").textContent = price;
      $("#mode-need").textContent = need;
      answer.classList.remove("changing");
    };
    clearTimeout(timer);
    if (running) {
      answer.classList.add("changing");
      timer = window.setTimeout(write, 260);
    } else write();
    $("i", nodes.write).innerHTML = out[0] ? logo(openai) : icon("wave");
    $("i", nodes.tidy).innerHTML = out[1]
      ? logo(mode === "openai" ? openai : claude)
      : icon("sparkle");
    nodes.write.classList.toggle("out", out[0]);
    nodes.tidy.classList.toggle("out", out[1]);
    selector.style.setProperty(
      "--chosen",
      String(radios.findIndex((r) => r.dataset.mode === mode)),
    );
    for (const radio of radios) {
      const on = radio.dataset.mode === mode;
      radio.setAttribute("aria-checked", String(on));
      radio.tabIndex = on ? 0 : -1;
    }
    if (calm() || !running) settle();
  };
  radios.forEach((radio, i) => {
    radio.addEventListener("click", () => choose(radio.dataset.mode as Mode));
    radio.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = radios[(i + step + radios.length) % radios.length];
      next?.focus();
      next?.click();
    });
  });

  new ResizeObserver(settle).observe(map);
  watch(map, (now) => {
    visible = now;
    if (visible && !running && !calm()) {
      running = true;
      before = performance.now();
      requestAnimationFrame(tick);
    }
  });
  choose("claude");
}
