export function $<T extends Element = HTMLElement>(
  selector: string,
  root: ParentNode = document,
): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`missing ${selector}`);
  return el;
}

export const $$ = <T extends Element = HTMLElement>(
  selector: string,
  root: ParentNode = document,
) => [...root.querySelectorAll<T>(selector)];

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export const calm = () => reduced.matches;

export const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("stopped", "AbortError"));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("stopped", "AbortError"));
    });
  });

/** Calls draw with 0 to 1 over a time. */
export const tween = (ms: number, draw: (t: number) => void, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    let start: number | undefined;
    const step = (now: number) => {
      if (signal?.aborted) {
        reject(new DOMException("stopped", "AbortError"));
        return;
      }
      start ??= now;
      const t = Math.min(1, (now - start) / ms);
      draw(t);
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });

/** Runs something that a newer run, or the visitor, may stop. */
export function ignoreStop(error: unknown) {
  if (!(error instanceof DOMException && error.name === "AbortError")) throw error;
}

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
