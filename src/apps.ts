import { grain } from "./bars";
import { $, calm, watch } from "./util";

/** The same sentence in every app. It's heard, then it's there, in the style of that app. */
export function apps() {
  const frame = $(".apps .window");
  const tabs = [...document.querySelectorAll<HTMLButtonElement>(".apps [role=tab]")];
  const wave = document.createElement("i");
  wave.className = "wave";
  wave.ariaHidden = "true";
  let timer = 0;
  const timers: number[] = [];
  // Mail is where the difference is clearest, so that's what it ends with.
  let now = 2;
  const choose = (n: number) => {
    if (n === now) return;
    now = n;
    tabs.forEach((tab, i) => {
      tab.ariaSelected = String(i === n);
      tab.tabIndex = i === n ? 0 : -1;
      $(`#as-${i}`).inert = i !== n;
    });
    if (calm()) return;
    if (!wave.childElementCount || wave.dataset.width !== String(frame.clientWidth)) {
      wave.dataset.width = String(frame.clientWidth);
      wave.replaceChildren(
        ...Array.from({ length: Math.round(frame.clientWidth / 11) }, (_, i) => {
          const bar = document.createElement("b");
          bar.style.setProperty("--h", grain(i * 2).toFixed(2));
          return bar;
        }),
      );
    }
    frame.append(wave);
    frame.classList.add("talking");
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      wave.remove();
      frame.classList.remove("talking");
    }, 480);
  };
  // It's shown once: first as it's said, then as it's sent.
  let shown = calm();
  watch(
    frame,
    (visible) => {
      if (!visible || shown) return;
      shown = true;
      choose(0);
      timers.push(window.setTimeout(() => choose(2), 2200));
    },
    0.6,
  );
  const stop = () => {
    shown = true;
    timers.forEach(clearTimeout);
  };
  tabs.forEach((tab, n) => {
    tab.addEventListener("pointerdown", stop);
    tab.addEventListener("pointerenter", stop);
    tab.addEventListener("focus", stop);
    tab.addEventListener("click", () => choose(n));
    tab.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") choose(n);
    });
    tab.addEventListener("keydown", (e) => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = (n + step + tabs.length) % tabs.length;
      choose(next);
      tabs[next]?.focus();
    });
  });
}
