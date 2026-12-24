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
  words.forEach((el, i) => {
    const from = kinetic.placeOf(0, groups[i]?.first ?? "");
    if (!from) return;
    const to = el.getBoundingClientRect();
    const scale = from.size / size;
    const x = from.left - to.left;
    const y = from.top + from.size * 0.5 - to.top - (to.height * scale) / 2;
    el.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: 0.5 },
        ...(through
          ? [
              { opacity: 0, offset: 0.12 },
              { opacity: 0, offset: 0.5 },
            ]
          : []),
        { transform: "none", opacity: 1 },
      ],
      { duration: 620, delay: i * 40, easing: "cubic-bezier(0.5, 0, 0.1, 1)", fill: "backwards" },
    );
  });
}
