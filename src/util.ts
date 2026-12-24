export function $<T extends Element = HTMLElement>(
  selector: string,
  root: ParentNode = document,
): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`missing ${selector}`);
  return el;
}

const still = matchMedia("(prefers-reduced-motion: reduce)");
export const calm = () => still.matches;

/** Tells when an element comes into view and leaves it. */
export function watch(el: Element, change: (visible: boolean) => void, threshold = 0) {
  new IntersectionObserver(
    (entries) => {
      const last = entries.at(-1);
      if (last) change(last.isIntersecting);
    },
    { threshold },
  ).observe(el);
}

/** Calls back at first and when the size changes. */
export function resized(el: Element, change: () => void) {
  let size = "";
  new ResizeObserver(() => {
    const now = `${el.clientWidth} ${el.clientHeight}`;
    if (now === size || !el.clientHeight) return;
    size = now;
    change();
  }).observe(el);
}
