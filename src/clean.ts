import { Kinetic, type State } from "./kinetic";
import { $, $$, calm, ignoreStop, tween } from "./util";

/** One dictation in the three styles. Words with the same id travel from one to the next. */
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
  spokenText.textContent = text(spoken);

  buttons.forEach((button, i) => {
    $("data", button).textContent = `${sources[i]?.split(" ").length ?? 0} words`;
  });

  let now = -1;
  const choose = (index: number, position: number) => {
    buttons.forEach((b, i) =>
      b.style.setProperty("--on", String(Math.max(0, 1 - Math.abs(position - i) * 1.6))),
    );
    if (index === now) return;
    now = index;
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === index)));
    spokenText.textContent = text(sources[index] ?? "");
  };

  /** 0 is Raw, 1 is Clean and 2 is Formal, with everything in between. */
  const show = (position: number) => {
    const from = Math.min(1, Math.floor(position));
    kinetic.morph(from, from + 1, position - from);
    choose(Math.round(position), position);
  };

  // With room for it, scrolling moves through the styles. Each one rests for a while.
  const room = () => section.offsetHeight - innerHeight;
  const pinned = () => !calm() && room() > innerHeight * 0.5;
  const rest = 0.16;
  const onScroll = () => {
    if (!pinned()) return;
    const at = Math.min(1, Math.max(0, -section.getBoundingClientRect().top / room()));
    const half = (part: number) => Math.min(1, Math.max(0, (part - rest) / (0.5 - rest * 1.25)));
    show(at < 0.5 ? half(at) : 1 + half(at - 0.5 + rest * 0.35));
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);

  let moving = new AbortController();
  buttons.forEach((button, i) => {
    button.addEventListener("click", () => {
      if (pinned()) {
        const part = [0.02, 0.5, 0.99][i] ?? 0;
        scrollTo({ top: section.offsetTop + room() * part, behavior: "smooth" });
        return;
      }
      moving.abort();
      moving = new AbortController();
      const from = Math.max(0, now);
      if (calm() || from === i) show(i);
      else {
        tween(700, (t) => kinetic.morph(from, i, t), moving.signal).catch(ignoreStop);
        choose(i, i);
      }
    });
  });

  show(calm() ? 1 : 0);
  onScroll();
}
