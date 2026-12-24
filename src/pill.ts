import { calm } from "./util";

export type Phase = "idle" | "listening" | "processing" | "done";

/** The floating bar, in the sizes and colors of the app's own (internal/overlay). */
export class Pill {
  private readonly bars: HTMLElement[];
  private timer = 0;

  constructor(private readonly el: HTMLElement) {
    el.className = "pill";
    el.innerHTML = `<b></b><span>${"<i></i>".repeat(9)}</span><em></em><svg viewBox="0 0 16 16"><path d="M3.5 8.4 6.8 11.5 12.6 4.9"/></svg>`;
    this.bars = [...el.querySelectorAll("i")];
    this.show("idle");
  }

  show(phase: Phase) {
    // It leaves the way it is. What it showed last goes with it.
    this.el.classList.toggle("gone", phase === "idle");
    if (phase !== "idle") this.el.dataset.phase = phase;
    clearInterval(this.timer);
    if (phase !== "listening" || calm()) return;
    const levels = this.bars.map(() => 0);
    this.timer = window.setInterval(() => {
      levels.shift();
      levels.push(Math.random() ** 1.4);
      this.bars.forEach((bar, i) => {
        bar.style.height = `${3 + 13 * (levels[i] ?? 0)}px`;
      });
    }, 60);
  }
}
