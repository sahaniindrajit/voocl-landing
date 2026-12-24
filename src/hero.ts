import { grain, MINT } from "./bars";
import { Board, SLANT } from "./board";
import { keep } from "./picture";
import { $, calm, watch } from "./util";

/** What the headline says next, each time someone speaks, and what's meant by it. */
const LINES = [
  ["Just talk", "Hold the keys, speak, let go."],
  ["It’s typed", "Right where your cursor is, in any app."],
  ["No ums", "Fillers, repeats and slips are left out."],
  ["No cloud needed", "Local mode works offline, without an account."],
  ["No monthly bill", "Free and open source. No subscription."],
  ["Now you try", "Switch on your mic and say something."],
] as const;

export function hero() {
  const board = new Board($<HTMLCanvasElement>("#stage"), {
    pitch: (width) => Math.min(9, Math.max(3.5, width / 178)),
  });
  const button = $<HTMLButtonElement>("#hold");
  const status = $("#status");
  const mic = $<HTMLButtonElement>("#mic");
  const mine = $<HTMLButtonElement>("#mine");
  let line = 0;
  let held = false;
  let from = 0;
  let timer = 0;
  /** Someone is speaking into the microphone, or did while the keys were held. */
  let hearing = false;
  let said: number[] | undefined;

  const press = () => {
    if (held) return;
    clearTimeout(timer);
    held = true;
    said = undefined;
    from = performance.now();
    button.classList.add("held");
    if (!calm()) board.listen(voice?.level);
  };
  const release = () => {
    if (!held) return;
    held = false;
    button.classList.remove("held");
    // A quick tap still gets to be heard.
    const wait = calm() ? 0 : Math.max(0, 520 - (performance.now() - from));
    timer = window.setTimeout(() => {
      if (said) heard(said);
      // Still talking: what's said ends with a pause.
      else if (!hearing) next();
    }, wait);
  };
  /** Goes back to the words that were there. */
  const back = () => {
    clearTimeout(timer);
    held = false;
    button.classList.remove("held");
    if (board.listening) board.write((LINES[line] ?? LINES[0])[0]);
  };
  const next = () => {
    line = (line + 1) % LINES.length;
    const [words, meaning] = LINES[line] ?? LINES[0];
    board.write(words);
    status.textContent = meaning;
  };

  button.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    button.setPointerCapture(e.pointerId);
    press();
  });
  for (const end of ["pointerup", "pointercancel", "lostpointercapture", "blur"] as const)
    button.addEventListener(end, release);
  button.addEventListener("contextmenu", (e) => e.preventDefault());
  button.addEventListener("keydown", (e) => {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    press();
  });
  button.addEventListener("keyup", release);
  // Screen readers click without pressing.
  button.addEventListener("click", (e) => {
    if (e.detail === 0 && !held) {
      press();
      release();
    }
  });
  // The real shortcut works too, as long as it isn't meant for something else.
  let near = true;
  let keys = false;
  watch(button, (visible) => (near = visible));
  addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const both = (e.key === "Control" && e.altKey) || (e.key === "Alt" && e.ctrlKey);
    if (both && near && !e.shiftKey && !e.getModifierState("AltGraph")) {
      keys = true;
      press();
    } else if (keys && held) {
      keys = false;
      back();
    }
  });
  addEventListener("keyup", (e) => {
    if (!keys || (e.key !== "Control" && e.key !== "Alt")) return;
    keys = false;
    release();
  });
  addEventListener("blur", release);

  /** The visitor's microphone. Its sound is measured here and goes nowhere. */
  let voice: { level: () => number; stop: () => void } | undefined;
  // What they said comes back as a picture that only they could have made.
  let print: number[] = [];

  const heard = (loudness: number[]) => {
    said = undefined;
    const most = Math.max(...loudness, 0.01);
    print = loudness.map((loud) => (loud / most) ** 0.8);
    // First what was said, all of it, then that it was heard.
    if (!calm()) board.show(print);
    timer = window.setTimeout(() => board.write("Heard you"), calm() ? 0 : 1300);
    const seconds = Math.max(0.1, (loudness.length * TICK) / 1000).toFixed(1);
    status.textContent = `That was you, for ${seconds} seconds. Nobody else heard it.`;
    mine.hidden = false;
  };
  mine.addEventListener("click", () => {
    void keep("my-voice.png", 2400, 1260, (ctx) => {
      const pitch = 14;
      const count = 144;
      ctx.lineCap = "round";
      ctx.lineWidth = pitch * 0.6;
      ctx.strokeStyle = `rgb(${MINT.join(" ")})`;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const loud = print[Math.floor((i / count) * print.length)] ?? 0;
        const long = (0.03 + 0.97 * loud) * grain(i) * 880;
        ctx.moveTo(130 + i * pitch, 570 - long / 2);
        ctx.lineTo(130 + i * pitch, 570 + long / 2);
      }
      ctx.stroke();
      ctx.lineWidth = 36;
      ctx.beginPath();
      ctx.moveTo(2215 + 120 * SLANT, 450);
      ctx.lineTo(2215 - 120 * SLANT, 690);
      ctx.stroke();
    });
  });
  const off = (why: string) => {
    voice?.stop();
    voice = undefined;
    hearing = false;
    mic.setAttribute("aria-pressed", "false");
    back();
    status.textContent = why;
  };
  let asking = false;
  mic.addEventListener("click", async () => {
    if (asking) return;
    if (voice) return off("Microphone off.");
    asking = true;
    try {
      const now = await microphone(
        (speaking, loudness) => {
          hearing = speaking;
          if (speaking) {
            clearTimeout(timer);
            if (!calm()) board.listen(voice?.level);
          } else if (held) said = loudness;
          else heard(loudness);
        },
        () => off("The microphone is gone."),
      );
      if (document.hidden) return now.stop();
      voice = now;
      mic.setAttribute("aria-pressed", "true");
      status.textContent = "Say something. This page only measures how loud you are.";
    } catch (e) {
      status.textContent =
        e instanceof DOMException && e.name === "NotAllowedError"
          ? "Your browser blocked the microphone. Holding the keys still works."
          : "No microphone here, but holding the keys still works.";
    } finally {
      asking = false;
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && voice) off("Microphone off.");
  });

  if (matchMedia("(pointer: coarse)").matches) status.textContent = "Hold, speak, let go.";
  // It arrives as a voice, and writes its first words.
  if (calm()) board.write(LINES[0][0]);
  else {
    board.listen();
    timer = window.setTimeout(() => {
      if (!held) board.write(LINES[0][0]);
    }, 750);
  }
}

/** How often the loudness is measured, in milliseconds. */
const TICK = 30;

async function microphone(
  change: (speaking: boolean, loudness: number[]) => void,
  gone: () => void,
) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  for (const track of stream.getTracks()) track.addEventListener("ended", gone);
  const audio = new AudioContext();
  const meter = audio.createAnalyser();
  meter.fftSize = 1024;
  audio.createMediaStreamSource(stream).connect(meter);
  const wave = new Float32Array(meter.fftSize);
  let loud = 0;
  let floor = 0.01;
  let speaking = false;
  let quiet = 0;
  let loudness: number[] = [];
  const timer = setInterval(() => {
    meter.getFloatTimeDomainData(wave);
    const now = Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length);
    // Rooms differ, so speech is what's louder than the room.
    floor += (now - floor) * (now < floor ? 0.2 : 0.002);
    const above = Math.max(0, now - floor * 1.6);
    loud = Math.max(Math.min(1, above * 7), loud * 0.8);
    quiet = loud > 0.12 ? 0 : quiet + 1;
    if (speaking) loudness.push(loud);
    if (loud > 0.16 && !speaking) {
      loudness = [loud];
      change((speaking = true), loudness);
    } else if (speaking && quiet > 22) change((speaking = false), loudness.slice(0, -22));
  }, TICK);
  return {
    level: () => loud ** 0.7,
    stop: () => {
      clearInterval(timer);
      for (const track of stream.getTracks()) track.stop();
      void audio.close();
    },
  };
}
