import { grain } from "./bars";
import { $, calm } from "./util";

/** The sentence cleans itself up as far as the page is scrolled, and back. */
export function sentence() {
  const section = $("#clean");
  const text = $("#sentence");
  const words = [...text.querySelectorAll<HTMLElement>("s")];
  // What's cut turns back into voice before it's gone.
  for (const word of words) {
    const wave = document.createElement("i");
    const width = word.offsetWidth;
    const bars = Math.max(
      3,
      Math.round(width / parseFloat(getComputedStyle(text).fontSize) / 0.13),
    );
    wave.style.setProperty("--bars", String(bars));
    for (let i = 0; i < bars; i++) {
      const bar = document.createElement("b");
      bar.style.setProperty("--h", String(grain(i * 3 + bars)));
      wave.append(bar);
    }
    word.append(wave);
  }
  if (calm()) return;

  // Some words are only a slip together, and go together.
  let cuts = 0;
  const turns = words.map((word) => ("with" in word.dataset ? cuts - 1 : cuts++));
  const widths = new Map<HTMLElement, number>();
  let scrubbed = false;
  const measure = () => {
    for (const word of words) word.removeAttribute("style");
    // On a screen that's too low for the whole sentence, the slips are just crossed out.
    section.classList.add("scrubbed");
    scrubbed = (section.firstElementChild?.clientHeight ?? 0) <= innerHeight + 1;
    section.classList.toggle("scrubbed", scrubbed);
    if (!scrubbed) return;
    for (const word of words) widths.set(word, word.getBoundingClientRect().width);
    update();
  };
  let waiting = false;
  const update = () => {
    waiting = false;
    if (!scrubbed) return;
    const box = section.getBoundingClientRect();
    const t = Math.min(1, Math.max(0, (-box.top / (box.height - innerHeight)) * 1.12 - 0.04));
    words.forEach((word, i) => {
      const own = Math.min(1, Math.max(0, t * (cuts + 0.8) - (turns[i] ?? 0)));
      const wave = Math.min(1, own / 0.45);
      const shut = Math.min(1, Math.max(0, (own - 0.45) / 0.55));
      const eased = shut * shut * (3 - 2 * shut);
      word.style.setProperty("--wave", wave.toFixed(3));
      word.style.setProperty("--open", (1 - eased).toFixed(3));
      word.style.width = own ? `${((widths.get(word) ?? 0) * (1 - eased)).toFixed(1)}px` : "";
      word.classList.toggle("gone", own > 0.6);
    });
    section.classList.toggle("done", t > 0.985);
  };
  const ask = () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(update);
  };
  addEventListener("scroll", ask, { passive: true });
  let width = 0;
  addEventListener("resize", () => {
    // Phones change the height all the time, as their bars come and go.
    if (innerWidth === width && matchMedia("(pointer: coarse)").matches) return;
    width = innerWidth;
    measure();
  });
  measure();
  void document.fonts.ready.then(measure);
}
