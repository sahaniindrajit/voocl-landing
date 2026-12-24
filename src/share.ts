import { $ } from "./util";

/** On a phone there's nothing to run, so the page goes to a computer instead. */
export function shares(link: HTMLElement, sorry: HTMLElement) {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const url = location.href.split("#")[0] ?? "";
    if (navigator.share) {
      navigator.share({ title: "Voocl", url }).catch(() => undefined);
      return;
    }
    navigator.clipboard.writeText(url).then(
      () => ($("span", link).textContent = "Link copied"),
      () => (sorry.textContent = `Open this on your computer: ${url}`),
    );
  });
}
