import { Kinetic, sentence, type State } from "./kinetic";
import { Pill } from "./pill";
import { handheld, system, systems, file } from "./platform";
import { $, $$, calm, ignoreStop, sleep, tween } from "./util";
import { Wave } from "./wave";

const phrases: [State, State][] = [
  sentence("~So, ~um, just>Just talk. ~And, ~like, | it’s>It’s ~uh, typed.", 0.36, 0.62),
  sentence("~Um, no>No subscription. ~And, ~uh, | no>No word limits.", 0.36, 0.5),
  sentence("~Uh, let’s>Let’s meet on ~Tuesday, ~no ~wait, | Thursday.", 0.36, 0.5),
  sentence("~Like, it’s>It’s all, ~uh, | ~you ~know, open source.", 0.36, 0.56),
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
  if (handheld) button.innerHTML = `<kbd>Hold to talk</kbd>`;
  const atRest = handheld ? "Let go to see it cleaned up" : `Hold ${keys}, or press here`;
  hint.textContent = atRest;

  const get = $<HTMLAnchorElement>("#get");
  if (!handheld) {
    get.href = file(systems[system].file);
    $("span", get).textContent = `Download for ${systems[system].name}`;
    const rest = Object.entries(systems).filter(([id]) => id !== system);
    $("#others").textContent = `Also for ${rest.map(([, s]) => s.name).join(" and ")}`;
  }

  let turn = 0;
  let held = false;
  let release: (() => void) | undefined;
  let run = new AbortController();

  /** Says a phrase, waits until the keys are let go, and cleans it up. */
  async function dictate(index: number, until: () => Promise<void>, pace: number) {
    run.abort();
    run = new AbortController();
    const { signal } = run;
    const phrase = phrases[index] ?? phrases[0];
    if (!phrase) return;
    kinetic.load(phrase);
    if (calm()) {
      kinetic.morph(0, 1, 1);
      return;
    }
    kinetic.say(0, 0);
    pill.show("listening");
    wave.level = 1;
    const words = kinetic.count(0);
    await Promise.all([
      tween(words * pace, (t) => kinetic.say(0, t * words), signal).then(() => {
        wave.level = 0.25;
      }),
      until(),
    ]);
    wave.level = 0;
    pill.show("processing");
    await sleep(240, signal);
    pill.show("done");
    await tween(1700, (t) => kinetic.morph(0, 1, t), signal);
    await sleep(500, signal);
    pill.show("idle");
    if (index === 0) return;
    await sleep(6000, signal);
    await tween(260, (t) => (stage.style.opacity = String(1 - t)), signal);
    kinetic.load(phrases[0] ?? phrase);
    kinetic.morph(0, 1, 1);
    await tween(260, (t) => (stage.style.opacity = String(t)), signal);
  }

  const start = () => {
    if (held) return;
    held = true;
    stage.style.opacity = "1";
    turn = (turn % (phrases.length - 1)) + 1;
    button.classList.add("down");
    hint.textContent = "Listening. Let go when you’re done";
    const letGo = new Promise<void>((resolve) => (release = resolve));
    dictate(turn, () => letGo, 125).catch(ignoreStop);
  };
  const stop = () => {
    if (!held) return;
    held = false;
    button.classList.remove("down");
    hint.textContent = atRest;
    release?.();
  };

  button.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    button.setPointerCapture(e.pointerId);
    start();
  });
  for (const end of ["pointerup", "pointercancel", "lostpointercapture"])
    button.addEventListener(end, stop);
  button.addEventListener("contextmenu", (e) => e.preventDefault());

  // The same shortcut as in the app. Space and Enter work on the button.
  const lit = (key: string, on: boolean) =>
    $$(`[data-key="${key}"]`).forEach((k) => k.classList.toggle("lit", on));
  addEventListener("keydown", (e) => {
    lit("ctrl", e.ctrlKey);
    lit("alt", e.altKey);
    const onButton = document.activeElement === button && (e.key === " " || e.key === "Enter");
    if (onButton || (e.ctrlKey && e.altKey && (e.key === "Control" || e.key === "Alt"))) {
      e.preventDefault();
      if (!e.repeat) start();
    }
  });
  addEventListener("keyup", (e) => {
    lit("ctrl", e.ctrlKey);
    lit("alt", e.altKey);
    if (held && e.key === "Alt") e.preventDefault(); // it would open the browser's menu
    stop();
  });
  addEventListener("blur", () => {
    lit("ctrl", false);
    lit("alt", false);
    stop();
  });

  dictate(0, () => Promise.resolve(), 115).catch(ignoreStop);
}
