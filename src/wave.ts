import { calm, watch } from "./util";

const pitch = 13;
const width = 5;

/**
 * The voice as Voocl draws it: round bars around a middle line, across the
 * whole page. Quiet, they're dots. They rise with the voice, and a little under
 * the pointer.
 */
export class Wave {
  private loud = 0;
  private heights: number[] = [];
  private pointer = -1000;
  private visible = false;
  private shown = 0;
  /** How much it moves without a voice. It goes to nothing before the wave stops. */
  private swell = 1;
  /** Whether the bars make room for the floating bar in the middle. */
  parted = false;
  private gap = 0;
  private running = false;
  /** When it was last used. Left alone, the wave comes to rest. */
  private stirred = performance.now();
  private readonly context: CanvasRenderingContext2D;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no canvas");
    this.context = context;
    new ResizeObserver(() => {
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = canvas.clientWidth * ratio;
      canvas.height = canvas.clientHeight * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      this.heights = Array.from({ length: Math.floor(canvas.clientWidth / pitch) + 1 }, () => 0);
      this.draw(performance.now());
    }).observe(canvas);
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const box = canvas.getBoundingClientRect();
      const near = Math.abs(e.clientY - (box.top + box.height / 2)) < box.height * 1.6;
      this.pointer = near ? e.clientX - box.left : -1000;
      if (near) this.wake();
    });
    watch(canvas, (visible) => {
      this.visible = visible;
      if (visible) this.wake();
      else this.running = false;
    });
  }

  wake() {
    this.stirred = performance.now();
    if (this.running || calm() || !this.visible) return;
    this.running = true;
    requestAnimationFrame(this.tick);
  }

  /** How loud the voice is, 0 to 1. */
  get level() {
    return this.loud;
  }
  set level(level: number) {
    this.loud = level;
    if (level > 0) this.wake();
  }

  private readonly tick = (now: number) => {
    if (this.level > 0) this.stirred = now;
    const idle = now - this.stirred;
    this.swell += ((idle > 3000 ? 0 : 1) - this.swell) * 0.05;
    if (idle > 5000) this.running = false;
    if (!this.running) return;
    this.draw(now);
    requestAnimationFrame(this.tick);
  };

  private draw(now: number) {
    const { context, canvas, heights } = this;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const time = now / 1000;
    this.shown += (this.level - this.shown) * 0.12;
    this.gap += ((this.parted ? 1 : 0) - this.gap) * 0.14;
    context.clearRect(0, 0, w, h);
    context.lineCap = "round";
    context.lineWidth = width;
    const offset = (w - (heights.length - 1) * pitch) / 2;
    for (let i = 0; i < heights.length; i++) {
      const x = offset + i * pitch;
      const place = i / heights.length;
      // Three sines that never line up look like syllables.
      const voice =
        Math.abs(
          Math.sin(i * 0.31 - time * 5.1) * 0.5 +
            Math.sin(i * 0.13 + time * 3.3) * 0.32 +
            Math.sin(i * 0.83 - time * 8.7) * 0.26,
        ) *
        Math.sin(place * Math.PI) ** 0.6;
      const near = Math.exp(-(((x - this.pointer) / 90) ** 2)) * 0.42;
      const rest =
        0.07 +
        0.3 *
          this.swell *
          Math.max(0, Math.sin(i * 0.11 - time * 0.9) * Math.sin(i * 0.037 + time * 0.4));
      const target = Math.max(
        rest,
        voice * this.shown,
        near * (0.75 + 0.25 * Math.sin(i * 1.7 + time * 4)),
      );
      const room = 1 - this.gap * Math.exp(-(((x - w / 2) / 105) ** 6));
      const goal = 0.07 + (target - 0.07) * room;
      const height = (heights[i] ?? 0) + (goal - (heights[i] ?? 0)) * 0.24;
      heights[i] = height;
      const half = Math.max(0.01, (height * (h - width * 2)) / 2);
      const alpha = 0.28 + Math.min(0.72, height * 2.4);
      // Quiet dots are gray, and the voice gives them its color.
      const live = Math.min(1, Math.max(0, height - 0.09) * 22);
      context.strokeStyle = `rgb(${255 - 121 * live} ${255 - 28 * live} ${255 - 75 * live} / ${alpha})`;
      context.beginPath();
      context.moveTo(x, h / 2 - half);
      context.lineTo(x, h / 2 + half);
      context.stroke();
    }
  }
}
