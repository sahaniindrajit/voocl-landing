import { Bars, fit, grain, INK, MINT, type Rgb, shape, type Shape, speech, wrap } from "./bars";
import { calm, resized, watch } from "./util";

/** The slant of the cursor in Voocl's logo. */
export const SLANT = 0.364;

interface Options {
  pitch: (width: number) => number;
  text?: Rgb;
  voice?: Rgb;
  /** Draws something else than words. */
  art?: (ctx: CanvasRenderingContext2D, width: number, height: number) => void;
}

type Mode = "voice" | "writing" | "rest";

/** A canvas of bars that listens, writes, and gives way to the pointer. */
export class Board {
  private surface!: ReturnType<typeof fit>;
  private bars!: Bars;
  private letters: Shape | undefined;
  private mode: Mode = "voice";
  private words = "";
  private since = 0;
  private sweep = 0;
  private running = false;
  private visible = true;
  private before = 0;
  private time = 0;
  /** The newest loudness first: it spreads from the middle. */
  private readonly heard = new Float32Array(512);
  private volume: (() => number) | undefined;
  private pointer = { x: 0, energy: 0, last: 0 };
  /** The cursor, and where the last line of the letters is. */
  private cursor = { x: 0, top: 0, bottom: 0 };
  private end = { right: 0, top: 0, bottom: 0 };
  private ready = false;

  constructor(
    readonly canvas: HTMLCanvasElement,
    private readonly options: Options,
  ) {
    resized(canvas, () => {
      this.size();
      this.wake();
    });
    watch(canvas, (visible) => {
      this.visible = visible;
      if (visible) this.wake();
    });
    const move = (e: PointerEvent) => {
      if (calm()) return;
      const box = canvas.getBoundingClientRect();
      const x = e.clientX - box.left;
      const far = e.timeStamp - this.pointer.last > 150 ? 0 : Math.abs(x - this.pointer.x);
      this.pointer.energy = Math.min(1, this.pointer.energy + 0.12 + far / 90);
      this.pointer.x = x;
      this.pointer.last = e.timeStamp;
      this.wake();
    };
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerdown", move);
  }

  private size() {
    this.surface = fit(this.canvas);
    this.ready = true;
    this.compose();
    if (this.mode === "rest") this.settle();
  }

  /** Cuts the words into bars, finer ones if the letters are narrow. */
  private compose() {
    const { width, height } = this.surface;
    const { art, text = INK, voice = MINT } = this.options;
    let pitch = this.options.pitch(width);
    let draw: (ctx: CanvasRenderingContext2D) => void = () => undefined;
    const ctx = document.createElement("canvas").getContext("2d");
    if (art) {
      draw = (to) => art(to, width, height);
      this.end = { right: width, top: 0, bottom: height };
    } else if (this.words && ctx) {
      const room = (tall: number) => tall * SLANT + pitch * 5;
      const setting = wrap(ctx, this.words, width, height, room);
      pitch = Math.max(2, Math.min(pitch, setting.letter / 7));
      this.end = setting.end;
      draw = (to) => wrap(to, this.words, width, height, room).draw();
    }
    if (this.bars?.pitch !== pitch || this.bars.width !== width || this.bars.height !== height)
      this.bars = new Bars(width, height, pitch, pitch * 0.6, text, voice, this.bars);
    this.letters = shape(width, height, pitch, this.bars.thick, draw);
  }

  private silent = false;
  private print: number[] | undefined;

  private settle() {
    if (this.letters) this.bars.set(this.letters);
    const { top, bottom } = this.end;
    this.cursor = { x: this.stand(bottom - top), top, bottom };
  }

  /** Listens: every bar becomes voice. */
  listen(volume?: () => number) {
    this.volume = volume;
    this.silent = false;
    this.print = undefined;
    this.mode = "voice";
    this.wake();
  }

  /** Shows a whole recording at once, from left to right. */
  show(loudness: number[]) {
    this.listen();
    this.print = loudness;
  }

  /** Turns the voice into words, from left to right behind the cursor. */
  write(words = this.words) {
    this.words = words;
    this.canvas.dataset.words = words;
    if (this.ready) this.compose();
    else this.size();
    if (calm()) {
      this.mode = "rest";
      this.settle();
      this.sweep = Infinity;
    } else {
      this.mode = "writing";
      this.since = this.time;
      this.sweep = -this.bars.height * SLANT * 0.5;
    }
    this.wake();
  }

  /** Changes the words where they stand, for text that's being typed. No words are a silent line. */
  change(words: string) {
    if (!words) {
      this.words = this.canvas.dataset.words = "";
      this.listen(() => 0);
      this.silent = true;
      return;
    }
    this.words = words;
    this.canvas.dataset.words = words;
    if (this.ready) this.compose();
    else this.size();
    this.mode = "rest";
    if (calm()) this.settle();
    this.wake();
  }

  /** The words as they'll be once nothing moves anymore. */
  finish() {
    if (!this.words) return;
    this.mode = "rest";
    this.settle();
    this.wake();
  }

  get listening() {
    return this.mode === "voice";
  }

  wake() {
    if (this.running || !this.visible || !this.ready) return;
    this.running = true;
    this.before = performance.now();
    requestAnimationFrame(this.frame);
  }

  private readonly frame = (now: number) => {
    const dt = Math.min(0.034, Math.max(0.001, (now - this.before) / 1000));
    this.before = now;
    this.time += dt;
    const moving = this.advance(dt);
    this.draw();
    this.running = moving && this.visible;
    if (this.running) requestAnimationFrame(this.frame);
  };

  private advance(dt: number) {
    const { bars, letters, time, heard, pointer, cursor, end } = this;
    const { width, height } = bars;
    const loud = this.mode === "voice" ? (this.volume?.() ?? speech(time)) : 0;
    // Two steps through the bars per frame, however wide the page is.
    const shift = Math.max(1, Math.round((dt * bars.count) / 1.1));
    heard.copyWithin(shift, 0);
    const newest = heard[shift] ?? 0;
    for (let i = 0; i < shift; i++) heard[i] = loud + ((newest - loud) * i) / shift;

    if (this.mode === "writing") {
      const t = Math.min(1, (time - this.since) / 1.05);
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const edge = height * SLANT * 0.5;
      this.sweep = -edge + eased * (width + 2 * edge);
      if (t === 1) this.mode = "rest";
    }
    pointer.energy *= Math.exp(-dt * 2.4);
    const reach = Math.max(46, width * 0.055);
    const touched = pointer.energy > 0.01;
    const writing = this.mode === "writing";
    const rest = this.mode === "rest";
    const middle = (bars.count - 1) / 2;
    let moving = false;
    for (let pass = 0; pass < 2; pass++) {
      moving = bars.step(
        dt / 2,
        this.mode === "voice" ? undefined : letters,
        (x, y) => {
          if (writing && x + (y - height / 2) * SLANT > this.sweep) return 1;
          if (!touched) return 0;
          const d = (x - pointer.x) / reach;
          return Math.min(1, pointer.energy * 1.25 * Math.exp(-d * d));
        },
        (i) => {
          const g = grain(i);
          if (rest)
            return (
              g * (0.35 + 0.3 * Math.sin(time * 11 + i * 0.6)) * Math.min(1, pointer.energy * 2)
            );
          if (this.print)
            return (
              g *
              (0.04 + 0.96 * (this.print[Math.floor((i / bars.count) * this.print.length)] ?? 0))
            );
          return g * (0.05 + 0.95 * (heard[Math.min(511, Math.round(Math.abs(i - middle)))] ?? 0));
        },
      );
    }
    // The cursor writes, then stands behind the last letter.
    const goal = writing
      ? { x: Math.min(this.sweep, width), top: 0, bottom: height }
      : this.mode === "voice"
        ? { x: 0, top: height * 0.5, bottom: height * 0.5 }
        : { x: end.right, top: end.top, bottom: end.bottom };
    const long = goal.bottom - goal.top;
    const ease = 1 - Math.exp(-dt * (writing ? 40 : 11));
    if (writing) cursor.x = goal.x;
    else if (rest) cursor.x += (this.stand(long) - cursor.x) * ease;
    cursor.top += (goal.top - cursor.top) * ease;
    cursor.bottom += (goal.bottom - cursor.bottom) * ease;
    if (Math.abs(goal.top - cursor.top) + Math.abs(goal.bottom - cursor.bottom) > 0.4)
      moving = true;
    return moving || writing || touched || (this.mode === "voice" && !this.silent);
  }

  private heavy(long: number) {
    return Math.min(this.bars.pitch * 3.4, long * 0.13);
  }

  /** Where the cursor stands so that its foot is just behind the last letter. */
  private stand(long: number) {
    const heavy = this.heavy(long);
    return this.end.right + ((long - heavy) * SLANT) / 2 + heavy / 2 + this.bars.pitch * 1.6;
  }

  draw(ctx = this.surface.ctx, clear = true) {
    if (clear) this.surface.clear();
    this.bars.draw(ctx, this.mode === "voice" ? undefined : this.letters);
    const { x, top, bottom } = this.cursor;
    const { thick } = this.bars;
    const heavy = this.heavy(bottom - top);
    if (this.mode === "voice" || this.options.art || heavy < thick || !this.words) return;
    const lean = ((bottom - top - heavy) * SLANT) / 2;
    ctx.lineWidth = heavy;
    ctx.strokeStyle = `rgb(${(this.options.voice ?? MINT).join(" ")})`;
    ctx.beginPath();
    ctx.moveTo(x + lean, top + heavy / 2);
    ctx.lineTo(x - lean, bottom - heavy / 2);
    ctx.stroke();
  }
}
