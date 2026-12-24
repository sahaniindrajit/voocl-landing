import { $ } from "./util";

/** On a phone there's nothing to run, so the page goes to a computer instead. */
export function shares(link: HTMLElement) {
  const label = $("span", link);
  const named = label.textContent;
  const next = document.createElement("p");
  next.className = "next";
  next.role = "status";
  link.after(next);
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const url = location.href.split("#")[0] ?? "";
    if (navigator.share) {
      navigator.share({ title: "Voocl", url }).catch(() => undefined);
      return;
    }
    navigator.clipboard.writeText(url).then(
      () => {
        label.textContent = "Link copied";
        next.textContent = "Paste it in a message to yourself, then open it on your computer.";
        setTimeout(() => (label.textContent = named), 4000);
      },
      () => (next.textContent = `Open this on your computer: ${url}`),
    );
  });
}
