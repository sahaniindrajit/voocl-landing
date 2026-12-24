import { cutAt, Kinetic, sentence, type State } from "./kinetic";
import { Pill } from "./pill";
import { handheld, system, systems, file } from "./platform";
import { shares } from "./share";
import { $, $$, calm, ignoreStop, sleep, tween, watch } from "./util";
import { Wave } from "./wave";

/** The words of a state, as they read. */
const text = (state: State) =>
  state.words.flatMap((w) => (typeof w === "string" ? [] : [w.text])).join(" ");

const phrases: [State, State][] = [
  sentence("~So, ~um, / just>Just talk. | ~And, ~like, / it’s>It’s ~uh, typed.", 0.42, 0.62),
  sentence("~Um, / no>No subscription. | ~And, ~uh, / no>No word limits.", 0.42, 0.5),
  sentence("~Uh, let’s>Let’s meet on | ~Tuesday, ~no ~wait, / Thursday.", 0.42, 0.5),
  sentence("~Like, / it’s>It’s ~uh, all | ~you ~know, / open source.", 0.42, 0.56),
];

export function hero() {
  const stage = $("#headline");
  const kinetic = new Kinetic(stage);
  const wave = new Wave($<HTMLCanvasElement>("#voice"));
  const pill = new Pill($("#hero-pill"));
  const button = $("#hold");
  const hint = $("#try-text");
  const mac = system === "macos";
  const keys = mac ? "Control + Option" : "Ctrl + Alt";
  $('[data-key="ctrl"]').textContent = mac ? "Control" : "Ctrl";
  $('[data-key="alt"]').textContent = mac ? "Option" : "Alt";
  if (handheld)
    button.innerHTML = `<kbd><svg class="icon" aria-hidden="true"><use href="#mic"/></svg>Hold to talk</kbd>`;
  // Its name starts with what can be read on it, for people who control the page by voice.
  button.setAttribute(
    "aria-label",
    handheld ? "Hold to talk, a demo" : `${keys.replace(" + ", " ")}, hold to try a dictation`,
  );
  const atRest = handheld ? "Let go to see it cleaned up" : `Hold ${keys}, or press here`;
  hint.textContent = atRest;

  const get = $<HTMLAnchorElement>("#get");
  const others = $("#others");
  if (handheld) {
    // There's nothing to run here, so the link can go to a computer instead.
    $("span", get).textContent = "Share the link";
    $("use", get).setAttribute("href", "#send");
    others.textContent = "See all downloads";
    $("#why span").textContent = "It isn’t signed, so expect a warning.";
    shares(get, $("#why span"));
  } else {
    const { name, warns } = systems[system];
    get.href = file(systems[system].file);
    get.dataset.start = system;
    // Which package is right depends on the Linux, so the button says which one it is.
    const linux = system === "linux";
    $("span", get).textContent = linux ? "Download .deb" : `Download for ${name}`;
    const rest = Object.entries(systems).filter(([id]) => id !== system);
    others.textContent = linux
      ? ".rpm, AppImage and other systems"
      : `Also for ${rest.map(([, s]) => s.name).join(" and ")}`;
    $("#why span").textContent = warns;
  }

  let turn = 0;
  let held = false;
  let ends: (() => void) | undefined;
  let run = new AbortController();

  /** Says a phrase until the keys are let go, then cleans it up. */
  async function dictate(index: number, pace: number) {
    run.abort();
    run = new AbortController();
    const { signal } = run;
    const phrase = phrases[index] ?? phrases[0];
    if (!phrase) return;
    stage.style.opacity = "1";
    if (index > 0 && !calm()) {
      pill.show("listening");
      kinetic.busy(true);
      await tween(220, (t) => kinetic.erase(t), signal);
    }
    kinetic.load(phrase);
    if (calm()) {
      // Without motion: what you said while you hold, the clean text when you let go.
      if (index > 0) kinetic.say(0, kinetic.count(0));
      while (held) await sleep(50, signal);
      kinetic.morph(0, 1, 1);
      if (index === 0) return;
      await sleep(6000, signal);
      kinetic.load(phrases[0] ?? phrase);
      kinetic.morph(0, 1, 1);
      return;
    }
    kinetic.busy(true);
    kinetic.say(0, 0);
    if (index === 0) {
      // The first time the keys go down by themselves, to show what makes it type.
      await sleep(120, signal);
      button.classList.add("down");
      await sleep(100, signal);
    }
    pill.show("listening");
    wave.parted = true;
    wave.level = 1;
    const words = kinetic.count(0);
    await talk(words, pace, index > 0, signal);
    if (index === 0) button.classList.remove("down");
    wave.level = 0;
    pill.show("processing");
    let shown = false;
    await tween(
      1450,
      (t) => {
        kinetic.morph(0, 1, t);
        if (shown || t < cutAt) return;
        shown = true;
        pill.show("done");
      },
      signal,
    );
    kinetic.busy(false);
    await sleep(700, signal);
    pill.show("idle");
    wave.parted = false;
    if (index === 0) return;
    await sleep(6000, signal);
    await tween(260, (t) => (stage.style.opacity = String(1 - t)), signal);
    kinetic.load(phrases[0] ?? phrase);
    kinetic.morph(0, 1, 1);
    await tween(260, (t) => (stage.style.opacity = String(t)), signal);
  }

  /** Words arrive at the pace of speech. Letting go brings the rest at once. */
  const talk = (words: number, pace: number, untilLetGo: boolean, signal: AbortSignal) =>
    new Promise<void>((resolve, reject) => {
      let said = 0;
      let before = performance.now();
      const step = (now: number) => {
        if (signal.aborted) {
          reject(new DOMException("stopped", "AbortError"));
          return;
        }
        const letGo = untilLetGo && !held;
        said = Math.min(words, said + (now - before) / (letGo ? 18 : pace));
        before = now;
        kinetic.say(0, said);
        wave.level = letGo ? 0 : said < words ? 1 : 0.25;
        if (said >= words && (letGo || !untilLetGo)) resolve();
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });

  /** Tells a screen reader how a phrase ended. */
  const spoken = $("#hold-text");
  const start = (onButton = false) => {
    if (held) return;
    held = true;
    spoken.textContent = "";
    turn = (turn % (phrases.length - 1)) + 1;
    button.classList.add("down");
    hint.textContent = "A demo: let go to clean it up";
    const phrase = phrases[turn];
    dictate(turn, 190).catch(ignoreStop);
    if (onButton && phrase) ends = () => (spoken.textContent = `Voocl writes: ${text(phrase[1])}`);
  };
  const stop = () => {
    if (!held) return;
    held = false;
    ends?.();
    ends = undefined;
    button.classList.remove("down");
    hint.textContent = atRest;
  };

  button.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    button.setPointerCapture(e.pointerId);
    start(true);
  });
  for (const end of ["pointerup", "pointercancel", "lostpointercapture"])
    button.addEventListener(end, stop);
  button.addEventListener("contextmenu", (e) => e.preventDefault());

  // The same shortcut as in the app. Space and Enter work on the button.
  const lit = (key: string, on: boolean) =>
    $$(`[data-key="${key}"]`).forEach((k) => k.classList.toggle("lit", on));
  let inView = true;
  let chord = 0;
  watch($(".hero"), (now) => (inView = now), 0.3);
  addEventListener("keydown", (e) => {
    if (!inView) return;
    lit("ctrl", e.ctrlKey);
    lit("alt", e.altKey);
    const onButton = document.activeElement === button && (e.key === " " || e.key === "Enter");
    if (onButton) {
      e.preventDefault();
      if (!e.repeat) start(true);
    } else if (e.key !== "Control" && e.key !== "Alt") {
      clearTimeout(chord);
    } else if (e.ctrlKey && e.altKey && !e.repeat) {
      // A third key makes it another shortcut, a screen reader's for example.
      e.preventDefault();
      clearTimeout(chord);
      chord = window.setTimeout(start, 180);
    }
  });
  addEventListener("keyup", (e) => {
    lit("ctrl", e.ctrlKey);
    lit("alt", e.altKey);
    clearTimeout(chord);
    if (held && e.key === "Alt") e.preventDefault(); // it would open the browser's menu
    stop();
  });
  addEventListener("blur", () => {
    lit("ctrl", false);
    lit("alt", false);
    stop();
  });

  dictate(0, 115).catch(ignoreStop);
}
