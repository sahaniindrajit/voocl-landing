import claude from "./assets/apps/claude.svg";
import openai from "./assets/apps/openai.svg";
import { $, $$, calm, watch } from "./util";

type Mode = "openai" | "claude" | "local";
type Point = { x: number; y: number };

const modes: Record<Mode, { what: string; need: string; out: [boolean, boolean]; alt: string }> = {
  openai: {
    what: "OpenAI writes it down and cleans it up.",
    need: "Needs your OpenAI key. You pay OpenAI directly, typically under $1 a month.",
    out: [true, true],
    alt: "Your audio goes to OpenAI, and clean text comes back.",
  },
  claude: {
    what: "Your voice stays here. Claude only sees the text.",
    need: "Needs your Anthropic key, typically under $1 a month, and a 670 MB speech model, once.",
    out: [false, true],
    alt: "Audio becomes text on your computer. The text goes to Claude, and clean text comes back.",
  },
  local: {
    what: "Nothing leaves. It even works offline.",
    need: "Free, with no key and a 670 MB speech model, once. Cleanup follows fixed rules instead of AI.",
    out: [false, false],
    alt: "Audio becomes clean text on your computer, and nothing leaves it.",
  },
};

/** A bar of voice or a piece of text on its way. */
const count = 22;

export function privacy() {
  const map = $("#map");
  map.setAttribute("role", "img");
  map.innerHTML = `
    <div class="home"><span>Your computer</span></div>
    <span class="world">The internet</span>
    <svg class="paths"><path/></svg>
    <div class="bits">${"<i></i>".repeat(count)}</div>
    <div class="node" data-node="mic"><i><svg class="icon"><use href="#mic"/></svg></i><span>You</span></div>
    <div class="node" data-node="write"><i></i><span>Speech to text</span></div>
    <div class="node" data-node="tidy"><i></i><span>Cleanup</span></div>
    <div class="node" data-node="app"><i><svg class="icon"><use href="#text"/></svg></i><span>Your app</span></div>`;
  const path = $<SVGPathElement>(".paths path", map);
  const bits = $$(".bits i", map);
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
      mic: { x: w * start, y: h * 0.3 },
      write: { x: w * (write ? outside : inside), y: h * 0.3 },
      tidy: { x: w * (tidy ? outside : inside), y: h * 0.72 },
      app: { x: w * start, y: h * 0.72 },
    };
  };

  let length = 0;
  let turnAt = 0.5;
  const draw = () => {
    for (const [name, el] of Object.entries(nodes) as [keyof typeof nodes, HTMLElement][]) {
      el.style.transform = `translate(${at[name].x}px, ${at[name].y}px)`;
    }
    const { mic, write, tidy, app } = at;
    const middle = (write.y + tidy.y) / 2;
    path.setAttribute(
      "d",
      `M${mic.x} ${mic.y}H${write.x}C${write.x} ${middle} ${tidy.x} ${middle} ${tidy.x} ${tidy.y}H${app.x}`,
    );
    length = path.getTotalLength();
    turnAt = (write.x - mic.x) / length;
  };

  let offset = 0;
  const flow = () => {
    bits.forEach((bit, i) => {
      const t = (i / count + offset) % 1;
      const p = path.getPointAtLength(t * length);
      const voice = t < turnAt;
      const size = voice ? 0.35 + 0.65 * Math.abs(Math.sin(i * 2.3 + offset * 40)) : 1;
      const edge = Math.min(1, t * 14, (1 - t) * 14);
      bit.className = voice ? "sound" : "letters";
      bit.style.transform = `translate(${p.x}px, ${p.y}px) scaleY(${size})`;
      bit.style.opacity = String(edge);
    });
  };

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
    offset = (offset + (step * 0.085) / Math.max(length, 1)) % 1;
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

  const radios = $$("[data-mode]");
  const choose = (next: Mode) => {
    mode = next;
    const { what, need, alt, out } = modes[mode];
    map.dataset.mode = mode;
    map.setAttribute("aria-label", alt);
    $("#mode-what").textContent = what;
    $("#mode-need").textContent = need;
    $("i", nodes.write).innerHTML = out[0] ? logo(openai) : icon("wave");
    $("i", nodes.tidy).innerHTML = out[1]
      ? logo(mode === "openai" ? openai : claude)
      : icon("sparkle");
    nodes.write.classList.toggle("out", out[0]);
    nodes.tidy.classList.toggle("out", out[1]);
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
