import { $, calm, ignoreStop, tween, watch } from "./util";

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
  // The window and what it leaves behind share one screen, if everything fits there.
  const root = document.documentElement;
  const fit = () => {
    root.classList.add("pinned");
    const needs = $(".spare").offsetHeight + $(".app dd").offsetHeight + 12;
    const pin = $(".app-pin");
    // The numeral's line is taller than its digits, so scrollHeight would count too much.
    const ends = [...pin.querySelectorAll<HTMLElement>("dl, .compare, .tray")].map(
      (el) => el.offsetTop + el.offsetHeight,
    );
    if (
      calm() ||
      innerHeight < 500 ||
      box.offsetHeight < needs ||
      Math.max(...ends) > pin.offsetHeight + 2
    )
      root.classList.remove("pinned");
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
  let pressed = false;
  range.addEventListener("pointerdown", () => (pressed = true));
  range.addEventListener("input", () => {
    const value = Number(range.value);
    range.setAttribute("aria-valuetext", `${value}% light, ${100 - value}% dark`);
    if (pressed && !calm()) glide(value, 300);
    else {
      moving.abort();
      show(value);
    }
    pressed = false;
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
