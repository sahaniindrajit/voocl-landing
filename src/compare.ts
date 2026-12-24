import { system } from "./platform";
import { $, $$, calm, ignoreStop, tween, watch } from "./util";

/** The app's window in five shapes. In the widest two its page is scrolled a little. */
const pictures = import.meta.glob<string>("./assets/{home,foot}-*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
const shapes = [
  { name: "tall", foot: "tall", wide: 2080, high: 1440, upTo: 2.06 },
  { name: "mid", foot: "mid", wide: 2268, high: 1080, upTo: 2.22 },
  { name: "wide", foot: "wide", wide: 2400, high: 1080, upTo: 2.42 },
  { name: "scrolled", foot: "wide", wide: 2400, high: 1080, upTo: 2.95 },
  { name: "widest", foot: "widest", wide: 3240, high: 1080, upTo: Infinity },
];

/** The two themes, on both sides of the logo's slanted cursor. */
export function compare() {
  const box = $("#compare");
  const range = $<HTMLInputElement>("input", box);
  const rest = Number(range.value);
  // The window leaves for Voocl's icon, wherever the system keeps it.
  const tray = $(".tray");
  const aim = () => {
    const [icon, around] = [$(".tray-voocl", tray), tray].map((el) => el.getBoundingClientRect());
    if (!icon?.width || !around) return;
    const x = tray.offsetLeft + icon.x + icon.width / 2 - around.x - box.offsetLeft;
    const y = tray.offsetTop + tray.offsetHeight / 2 - box.offsetTop;
    box.style.transformOrigin = `${x}px ${y}px`;
  };
  // Whatever the window's shape, the sentence with the struck words is in it.
  let shape = "";
  const themes = ["light", "dark"].map((theme, i) => {
    const layer = $$(".compare > div")[i];
    const [home, foot] = $$<HTMLImageElement>("img", layer);
    if (!layer || !home || !foot) throw new Error("missing a picture");
    // On a Mac its keys have other names.
    const keys = system === "macos" ? new Image() : undefined;
    if (keys) {
      keys.className = "foot";
      keys.alt = "";
      keys.loading = "lazy";
      keys.src = pictures[`./assets/foot-mac-${theme}.webp`] ?? "";
      layer.append(keys);
    }
    return { theme, home, foot, keys };
  });
  const picture = () => {
    const ratio = box.offsetWidth / box.offsetHeight;
    const next = shapes.find((s) => ratio < s.upTo);
    if (!next || next.name === shape) return;
    shape = next.name;
    // The clock in the tray goes with the times in the picture.
    $(".tray span").textContent = shape === "widest" ? "6:22 PM" : "6:13 PM";
    for (const { theme, home, foot, keys } of themes) {
      home.width = foot.width = next.wide;
      home.height = next.high;
      home.src = pictures[`./assets/home-${next.name}-${theme}.webp`] ?? "";
      foot.src = pictures[`./assets/foot-${next.foot}-${theme}.webp`] ?? "";
      if (keys) keys.style.width = `${(456 / next.wide) * 100}%`;
    }
  };
  // The window and what it leaves behind share one screen, if everything fits there.
  const root = document.documentElement;
  const fit = () => {
    root.classList.add("pinned");
    // The number is as wide as the page, or as high as the window's place allows.
    const air = Math.min(44, Math.max(20, innerHeight * 0.044));
    const room = (box.offsetHeight - $(".spare").offsetHeight - air) / 0.7;
    root.style.setProperty("--room", `${room}px`);
    const pin = $(".app-pin");
    // The numeral's line is taller than its digits, so scrollHeight would count too much.
    const ends = [...pin.querySelectorAll<HTMLElement>("dl, .compare, .tray")].map(
      (el) => el.offsetTop + el.offsetHeight,
    );
    if (
      calm() ||
      innerHeight < 500 ||
      room < box.offsetWidth / 4.4 ||
      Math.max(...ends) > pin.offsetHeight + 2
    )
      root.classList.remove("pinned");
    picture();
    aim();
  };
  addEventListener("resize", fit);
  // The reader can also make the text larger.
  let size = "";
  new ResizeObserver(() => {
    const now = getComputedStyle(root).fontSize;
    if (now !== size) fit();
    size = now;
  }).observe(root);
  void document.fonts.ready.then(fit);
  fit();

  let at = rest;
  let moving = new AbortController();
  const show = (value: number) => {
    at = value;
    box.style.setProperty("--at", `${value}%`);
  };
  const glide = (to: number, ms: number) => {
    moving.abort();
    moving = new AbortController();
    const from = at;
    tween(ms, (t) => show(from + (to - from) * (1 - (1 - t) ** 3)), moving.signal).catch(
      ignoreStop,
    );
  };

  // A click glides there, dragging follows the pointer.
  let pressed = "";
  let begun = rest;
  let waits = 0;
  range.addEventListener("pointerdown", (e) => {
    pressed = e.pointerType;
    begun = at;
  });
  // A finger that goes on to scroll the page leaves everything as it was.
  range.addEventListener("pointercancel", () => {
    clearTimeout(waits);
    range.value = String(begun);
    glide(begun, 200);
  });
  range.addEventListener("input", () => {
    const value = Number(range.value);
    range.setAttribute("aria-valuetext", `${value}% light, ${100 - value}% dark`);
    clearTimeout(waits);
    if (pressed === "touch") waits = window.setTimeout(() => glide(value, 300), 90);
    else if (pressed && !calm()) glide(value, 300);
    else {
      moving.abort();
      show(value);
    }
    pressed = "";
  });
  range.setAttribute("aria-valuetext", `${rest}% light, ${100 - rest}% dark`);
  show(rest);

  // The first time, the cursor sweeps in to show that it moves.
  if (calm()) return;
  show(96);
  let seen = false;
  watch(
    box,
    (visible) => {
      if (!visible || seen) return;
      seen = true;
      glide(rest, 1300);
    },
    0.45,
  );
}
