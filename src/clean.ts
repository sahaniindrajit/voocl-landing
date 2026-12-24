import { Kinetic, type State } from "./kinetic";
import { $, $$, calm } from "./util";

/** One dictation in the three styles. Words with the same id stay from one to the next. */
const spoken =
  "a:Um, b:hey c:Sam, d:so, e:can f:we g:move h:the i:launch j:to k:Tuesday, l:no m:wait, n:Thursday? o:I’ll, p:uh, q:I’ll r:tell s:the t:team.";
const clean =
  "b:Hey c:Sam, e:can f:we g:move h:the i:launch j:to n:Thursday? q:I’ll r:tell s:the t:team.";
const formal =
  "b:Hi c:Sam, e:could f:we g:move h:the i:launch j:to n:Thursday? q:I u:will v:inform s:the t:team.";

const read = (source: string, max: number): State => ({
  max,
  words: source.split(" ").map((word) => {
    const [id = "", text = ""] = word.split(":");
    return { id, text };
  }),
});
const text = (source: string) => source.replace(/\b\w:/g, "");

export function styles() {
  const sources = [spoken, clean, formal];
  const kinetic = new Kinetic($("#morph"));
  kinetic.load(sources.map((s) => read(s, 0.3)));
  const section = $("#clean");
  const buttons = $$("[data-style]");
  const spokenText = $("#morph-text");

  buttons.forEach((button, i) => {
    $("data", button).textContent = `${sources[i]?.split(" ").length ?? 0} words`;
  });

  /** 0 is Raw, 1 is Clean and 2 is Formal, with everything in between while it changes. */
  let at = calm() ? 1 : 0;
  let goal = -1;
  let moving = false;
  const draw = () => {
    const from = Math.min(1, Math.floor(at));
    kinetic.morph(from, from + 1, at - from);
  };

  /** Plays the way to a style. It can turn around at any point. */
  const go = (next: number) => {
    if (next === goal) return;
    goal = next;
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === goal)));
    spokenText.textContent = text(sources[goal] ?? "");
    if (calm()) {
      at = goal;
      draw();
      return;
    }
    if (moving) return;
    moving = true;
    kinetic.busy(true);
    let before = performance.now();
    const step = (now: number) => {
      const far = goal - at;
      const move = ((now - before) / 1500) * Math.max(1, Math.abs(far) * 1.3);
      before = now;
      at = Math.abs(far) <= move ? goal : at + Math.sign(far) * move;
      draw();
      if (at !== goal) {
        requestAnimationFrame(step);
        return;
      }
      moving = false;
      kinetic.busy(false);
    };
    requestAnimationFrame(step);
  };

  // With room for it, scrolling chooses the style, and the change plays by itself.
  const room = () => section.offsetHeight - innerHeight;
  const pinned = () => !calm() && room() > innerHeight * 0.4;
  const onScroll = () => {
    if (!pinned()) return;
    const part = -section.getBoundingClientRect().top / room();
    go(part < 0.18 ? 0 : part < 0.62 ? 1 : 2);
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);

  buttons.forEach((button, i) => {
    button.addEventListener("click", () => {
      if (pinned()) {
        const part = [0.02, 0.4, 0.98][i] ?? 0;
        scrollTo({ top: section.offsetTop + room() * part, behavior: "smooth" });
      }
      go(i);
    });
  });

  draw();
  go(calm() ? 1 : 0);
  onScroll();
}
