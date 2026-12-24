import type { Kinetic, State } from "./kinetic";
import { calm } from "./util";

type Group = { text: string; count: number; first: string };

/** The words that a cleanup takes out, together where they were said together. */
export function cut(raw: State, clean: State): Group[] {
  const stays = new Set(clean.words.flatMap((w) => (typeof w === "string" ? [] : [w.id])));
  const groups: Group[] = [];
  let open = false;
  for (const word of raw.words) {
    if (typeof word === "string") {
      open = false;
      continue;
    }
    const gone = !stays.has(word.id);
    const last = groups.at(-1);
    if (gone && open && last) {
      last.text += ` ${word.text}`;
      last.count++;
    } else if (gone) groups.push({ text: word.text, count: 1, first: word.id });
    open = gone;
  }
  return groups;
}

/**
 * What was cut stays in a line of its own, struck out, as the app's history
 * keeps it. The words fly there from their place in the sentence, and can't be
 * seen while they pass through the rest of it.
 */
export function keep(
  line: HTMLElement,
  groups: Group[],
  kinetic: Kinetic,
  fly: boolean,
  through = false,
) {
  const words = groups.map(({ text }) => {
    const el = document.createElement("s");
    el.textContent = text.replace(/,$/, "");
    return el;
  });
  line.replaceChildren(...words);
  line.classList.add("on");
  if (!fly || calm()) return;
  const size = parseFloat(getComputedStyle(line).fontSize);
  const top = kinetic.placeOf(0, groups[0]?.first ?? "")?.top ?? 0;
  words.forEach((el, i) => {
    const from = kinetic.placeOf(0, groups[i]?.first ?? "");
    if (!from) return;
    const to = el.getBoundingClientRect();
    const scale = from.size / size;
    const x = from.left - to.left;
    const y = from.top + from.size * 0.5 - to.top - (to.height * scale) / 2;
    const start = `translate(${x}px, ${y}px) scale(${scale})`;
    // The first line has nothing above it. What comes from below it can't be seen on the way.
    const free = !through && Math.abs(from.top - top) < from.size * 0.5;
    el.animate(
      free
        ? [
            { transform: start, opacity: 0.72 },
            { transform: `translate(${x}px, 0) scale(${1 + (scale - 1) * 0.35})`, offset: 0.4 },
            { transform: "none", opacity: 1 },
          ]
        : [
            { transform: start, opacity: through ? 0 : 0.72 },
            { opacity: 0, offset: through ? 0.86 : 0.2 },
            { opacity: 0, offset: through ? 0.86 : 0.6 },
            { transform: "none", opacity: 1 },
          ],
      {
        duration: 560,
        delay: through ? i * 70 : 0,
        easing: "cubic-bezier(0.3, 0, 0.1, 1)",
        fill: "backwards",
      },
    );
  });
}
