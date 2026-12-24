import claude from "./assets/apps/claude.svg";
import openai from "./assets/apps/openai.svg";
import { $, $$, calm, watch } from "./util";

type Mode = "openai" | "claude" | "local";

const modes: Record<
  Mode,
  { what: string; price: string; need: string; out: [boolean, boolean]; alt: string }
> = {
  openai: {
    what: "OpenAI writes it down and cleans it up.",
    price: "Under $1 a month",
    need: "Typical use, paid straight to OpenAI. You need an API key from their site, which a ChatGPT subscription doesn’t include. No key? Choose Local.",
    out: [true, true],
    alt: "Your audio goes to OpenAI, and clean text comes back.",
  },
  claude: {
    what: "Your voice stays here. Claude only sees the text.",
    price: "Under $1 a month",
    need: "Typical use, paid straight to Anthropic. You need an API key from their site, which a Claude subscription doesn’t include, and a 670 MB speech model that downloads once. When you pause, Claude may already get what you’ve said.",
    out: [false, true],
    alt: "Audio becomes text on your computer. The text goes to Claude, and clean text comes back.",
  },
  local: {
    what: "Your words never leave. It even works offline.",
    price: "Free",
    need: "No key, only a 670 MB speech model that it downloads once. Fixed rules clean up instead of AI, so words get cut but never rewritten.",
    out: [false, false],
    alt: "Audio becomes clean text on your computer, and nothing leaves it.",
  },
};

/**
 * What travels: your voice until it's text, then the words, with the noise
 * crossed out on its way to cleanup and gone after it.
 */
const heard = ["~Um,", "running", "late,", "~uh,", "start", "without", "me."];
const kept = ["Running", "late.", "Start", "without", "me."];
const levels = [0.5, 0.9, 0.35, 0.7, 1, 0.55, 0.25, 0.8, 0.45, 0.95, 0.6, 0.3];

/** What a narrow lane leaves out. */
const extra = (word: string) => /uh|start|without|me/i.test(word);
const group = (words: string[]) =>
  `<p>${words
    .map((word) => {
      const tag = word.startsWith("~") ? "s" : "span";
      return `<${tag}${extra(word) ? ' class="extra"' : ""}>${word.replace("~", "")}</${tag}>`;
    })
    .join(" ")}</p>`;
const bars = `<p>${levels.map((l) => `<i style="height:${Math.round(l * 100)}%"></i>`).join("")}</p>`;

const way = `<svg class="way" viewBox="0 0 12 20"><path d="M2 2l8 8-8 8"/></svg>`;
/** One round: you speak, the sentence goes in, and then it comes out clean. */
const round = 7800;
const part = (now: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (now - from) / (to - from)));
const slowly = (t: number) => 1 - (1 - t) ** 3;

export function privacy() {
  const map = $("#map");
  map.classList.toggle("still", calm());
  map.setAttribute("role", "img");
  map.innerHTML = `
    <div class="home"></div><div class="edge"></div>
    <i class="band"></i><i class="band"></i>
    <span class="here">Your computer</span><span class="world">The internet</span>
    <div class="lane voice-lane"><div>${bars.repeat(9)}</div></div>
    <div class="lane heard"><div>${group(heard)}</div></div>
    <div class="lane kept"><div>${group(kept)}</div></div>
    ${way}${way}${way}
    <p class="typed">Running late. Start without me.</p>
    <div class="node" data-node="mic"><i><svg class="icon"><use href="#mic"/></svg></i><span>You</span></div>
    <div class="node" data-node="write"><i></i><span>Speech to text</span></div>
    <div class="node" data-node="tidy"><i></i><span>Cleanup</span></div>
    <div class="node" data-node="app"><i><svg class="icon"><use href="#text"/></svg></i><span>Your app</span></div>`;
  const nodes = {
    write: $('[data-node="write"]', map),
    tidy: $('[data-node="tidy"]', map),
    app: $('[data-node="app"]', map),
  };
  const logo = (src: string) => `<img src="${src}" alt="">`;
  const icon = (id: string) => `<svg class="icon"><use href="#${id}"/></svg>`;

  /** The voice never ends: its lane repeats one group, and moves by a group's width. */
  const voice = { el: $(".voice-lane > div", map), period: 1 };
  /** The words go one sentence at a time, and slow down in the middle to be read. */
  const lanes = [
    { el: $(".heard > div", map), way: 1, comes: [0.15, 0.28], goes: [0.47, 0.56] },
    { el: $(".kept > div", map), way: -1, comes: [0.57, 0.68], goes: [0.85, 0.92] },
  ].map((lane) => ({ ...lane, box: lane.el.parentElement ?? map, width: 1, room: 1, scale: 1 }));
  const noise = $$(".heard s", map);

  let mode: Mode = "claude";
  let travelled = round * 0.3;
  const measure = () => {
    voice.period = (voice.el.firstElementChild as HTMLElement).offsetWidth || 1;
    // It rests in the middle of its lane, and all of it can be read there.
    const room = Math.min(...lanes.map(({ box }) => box.clientWidth)) - 48;
    map.classList.remove("short");
    if (Math.max(...lanes.map(({ el }) => el.offsetWidth)) * 0.72 > room)
      map.classList.add("short");
    for (const lane of lanes) {
      lane.width = lane.el.offsetWidth;
      lane.room = lane.box.clientWidth;
      lane.scale = Math.min(1, room / lane.width);
    }
  };
  const flow = () => {
    const now = calm() ? 0.44 : (travelled / round) % 1;
    const loud = calm() ? 1 : 1 - part(now, 0.17, 0.24) + part(now, 0.96, 1);
    voice.el.style.transform = `translateX(${((travelled * 0.09) % voice.period) - voice.period}px) scaleY(${0.12 + 0.88 * loud})`;
    noise.forEach((el, i) =>
      el.style.setProperty("--struck", String(slowly(part(now, 0.34 + i * 0.04, 0.38 + i * 0.04)))),
    );
    nodes.tidy.classList.toggle("works", now > 0.54 && now < 0.62);
    nodes.app.classList.toggle("works", now > 0.9 && now < 0.98);
    map.classList.toggle("landed", calm() || now > 0.91);
    for (const { el, box, way, comes, goes, width, room, scale } of lanes) {
      const wide = width * scale;
      const middle = (room - wide) / 2;
      const come = calm() ? 1 : slowly(part(now, comes[0] ?? 0, comes[1] ?? 0));
      const go = calm() ? 0 : part(now, goes[0] ?? 0, goes[1] ?? 0) ** 2;
      const [from, to] = way > 0 ? [-wide, room] : [room, -wide];
      const x = go > 0 ? middle + (to - middle) * go : from + (middle - from) * come;
      el.style.transform = `translateX(${x}px) scale(${scale})`;
      box.classList.toggle("empty", come === 0 || go === 1);
    }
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
    if (!paused) travelled += Math.min(50, now - before);
    before = now;
    flow();
    requestAnimationFrame(tick);
  };

  pause.hidden = calm();
  pause.addEventListener("click", () => {
    paused = !paused;
    pause.setAttribute("aria-label", paused ? "Play the picture" : "Pause the picture");
    $("use", pause).setAttribute("href", paused ? "#play-icon" : "#pause-icon");
  });

  const radios = $$("[data-mode]");
  const selector = $(".modes");
  const answer = $(".mode-text");
  let timer = 0;
  let restart = 0;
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
      timer = window.setTimeout(write, 110);
    } else write();
    const looks: [HTMLElement, boolean, string][] = [
      [nodes.write, out[0], out[0] ? logo(openai) : icon("wave")],
      [nodes.tidy, out[1], out[1] ? logo(mode === "openai" ? openai : claude) : icon("strike")],
    ];
    for (const [node, away, look] of looks) {
      const tile = $("i", node);
      if (tile.innerHTML !== look) tile.innerHTML = look;
      node.classList.toggle("out", away);
    }
    selector.style.setProperty(
      "--chosen",
      String(radios.findIndex((r) => r.dataset.mode === mode)),
    );
    for (const radio of radios) {
      const on = radio.dataset.mode === mode;
      radio.setAttribute("aria-checked", String(on));
      radio.tabIndex = on ? 0 : -1;
    }
  };
  radios.forEach((radio, i) => {
    radio.addEventListener("click", () => {
      choose(radio.dataset.mode as Mode);
      // The story starts over, so the choice is seen from the first word.
      clearTimeout(restart);
      if (!paused) restart = window.setTimeout(() => (travelled = 0), 350);
    });
    radio.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = radios[(i + step + radios.length) % radios.length];
      next?.focus();
      next?.click();
    });
  });

  // The longest answer decides the height, so that nothing moves when it changes.
  const settle = () => {
    const shown = modes[mode];
    answer.style.minHeight = "0";
    const heights = Object.values(modes).map(({ what, price, need }) => {
      $("#mode-what").textContent = what;
      $("#mode-price").textContent = price;
      $("#mode-need").textContent = need;
      return answer.offsetHeight;
    });
    $("#mode-what").textContent = shown.what;
    $("#mode-price").textContent = shown.price;
    $("#mode-need").textContent = shown.need;
    answer.style.minHeight = `${Math.max(...heights)}px`;
  };
  new ResizeObserver(() => {
    measure();
    flow();
    settle();
  }).observe(map);
  // Everything is yours until it's seen. Then the line comes in to where Claude starts.
  if (!calm()) {
    map.classList.add("waiting");
    watch(map, (seen) => seen && map.classList.remove("waiting"), 0.6);
  }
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
