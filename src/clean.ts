import { cut, keep } from "./cuts";
import { cutAt, Kinetic, type State } from "./kinetic";
import { $, $$, calm } from "./util";

/** One dictation in the three styles. Words with the same id stay from one to the next. */
const spoken =
  "a:Um, b:hey c:Sam, d:so, e:can f:we g:move | h:the i:launch j:to k:Tuesday, l:no m:wait, | n:Thursday? o:I’ll, p:uh, | q:I’ll r:tell s:the t:team.";
const clean =
  "b:Hey c:Sam, e:can f:we g:move | h:the i:launch j:to n:Thursday? | q:I’ll r:tell s:the t:team.";
const formal =
  "b:Hi c:Sam, e:could f:we g:move | h:the i:launch j:to n:Thursday? | u:I\u00a0will v:inform s:the t:team.";

/** On a phone a shorter one, so its words are large and the change is easy to follow. */
const short = [
  "a:Um, e:can f:we g:move h:the i:launch j:to k:Tuesday, l:no m:wait, n:Thursday?",
  "e:Can f:we g:move h:the i:launch j:to n:Thursday?",
  "e:Could f:we u:please g:move h:the i:launch j:to n:Thursday?",
];

const read = (source: string): State => ({
  max: 0.3,
  lines: "wide",
  words: source.split(" ").map((word) => {
    const [id = "", text = ""] = word.split(":");
    return word === "|" ? "br" : { id, text };
  }),
});
const said = (source: string) => source.replace(/\b\w:/g, "").replace(/\| /g, "");

export function styles() {
  const phone = matchMedia("(max-width: 37.5em)");
  const long = [spoken, clean, formal];
  let sources = phone.matches ? short : long;
  const kinetic = new Kinetic($("#morph"));
  kinetic.load(sources.map(read));
  const section = $("#clean");
  const buttons = $$("[data-style]");
  const spokenText = $("#morph-text");

  buttons.forEach((button, i) => {
    $("data", button).textContent = `${said(long[i] ?? "").split(/\s/).length} words`;
  });

  /** 0 is Raw, 1 is Clean and 2 is Formal, with everything in between while it changes. */
  let at = calm() ? 1 : 0;
  let goal = -1;
  let moving = false;
  let chosen = false;
  const line = $("#dropped");
  let dropped = false;
  const nothing = () => {
    line.innerHTML = "<span>0 words cut</span>";
    line.classList.add("on");
  };
  const draw = () => {
    const from = Math.min(1, Math.floor(at));
    kinetic.morph(from, from + 1, at - from);
    // What goes drops below the sentence, and stays there.
    const now = at >= cutAt;
    if (now === dropped) return;
    dropped = now;
    if (!now) {
      nothing();
      return;
    }
    const [raw, tidy] = sources.map(read);
    if (!raw || !tidy) return;
    const gone = cut(raw, tidy);
    keep(line, gone, kinetic, moving, true);
    const count = document.createElement("span");
    count.textContent = `${gone.reduce((sum, { count }) => sum + count, 0)} words cut`;
    line.prepend(count);
  };

  phone.addEventListener("change", () => {
    sources = phone.matches ? short : long;
    kinetic.load(sources.map(read));
    dropped = false;
    nothing();
    draw();
  });

  const mark = (style: number) =>
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === style)));

  /** Plays the way to a style. It can turn around at any point. */
  const go = (next: number, asked = false) => {
    if (next === goal) return;
    goal = next;
    // On the way to Formal it's Clean first, and the label says what the sentence is.
    if (asked || calm() || !moving || Math.abs(goal - at) <= 1) mark(goal);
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
      const move = ((now - before) / (at < 1 ? 1000 : 750)) * Math.max(1, Math.abs(far));
      before = now;
      const was = at;
      at = Math.abs(far) <= move ? goal : at + Math.sign(far) * move;
      if ((was < 1 && at > 1) || (was > 1 && at < 1)) at = 1;
      if (at === 1 || at === goal) mark(goal);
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
  const pinned = () =>
    !calm() && !section.classList.contains("loose") && room() > innerHeight * 0.4;
  // Someone who stops at the sentence sees it cleaned up without scrolling on.
  let early = false;
  let raw = false;
  let waits = 0;
  const onScroll = () => {
    clearTimeout(waits);
    if (!pinned()) {
      // Without room to scroll through, it cleans itself up once it's in view.
      const { top } = $(".clean-grid", section).getBoundingClientRect();
      if (!calm() && goal === 0 && !chosen && top < innerHeight * 0.4) go(1);
      return;
    }
    const part = -section.getBoundingClientRect().top / room();
    if (part > 1 + innerHeight / room() && at !== 2) at = 2; // it has left, so nobody is watching
    if (part < -0.3 || part >= 0.14) early = raw = false;
    if (part > -0.02 && part < 0.14 && !early && !raw)
      waits = window.setTimeout(() => {
        early = true;
        go(1);
      }, 900);
    go(part < 0.14 ? (early ? 1 : 0) : part < 0.56 ? 1 : 2);
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);

  buttons.forEach((button, i) => {
    button.addEventListener("click", () => {
      raw = i === 0;
      early = false;
      if (pinned()) {
        const part = [0.04, 0.35, 0.85][i] ?? 0;
        scrollTo({ top: section.offsetTop + room() * part, behavior: "smooth" });
      }
      chosen = true;
      go(i, true);
      spokenText.textContent = said(sources[i] ?? "");
    });
  });

  const pin = $(".pin", section);
  new ResizeObserver(() =>
    section.classList.toggle("loose", pin.offsetHeight > innerHeight + 2),
  ).observe(pin);

  nothing();
  draw();
  go(calm() ? 1 : 0);
  onScroll();
}
