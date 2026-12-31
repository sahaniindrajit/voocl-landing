function $<T extends Element = HTMLElement>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`missing ${selector}`);
  return el;
}
function $$<T extends Element = HTMLElement>(selector: string): T[] {
  return [...document.querySelectorAll<T>(selector)];
}

const agent = navigator.userAgent;
const phone =
  /iPhone|iPad|Android/.test(agent) || (/Mac/.test(agent) && navigator.maxTouchPoints > 1);
const system = phone ? undefined : ["Windows", "macOS", "Linux"].find(is);
function is(name: string) {
  return agent.includes(name === "macOS" ? "Mac" : name);
}

// The first button of the page, and the same one again at its end.
const gets = $$<HTMLAnchorElement>("[data-get]");
const also = $(".also");
const card = system && document.querySelector<HTMLElement>(`[data-system="${system}"]`);
function say(text: string) {
  for (const label of $$("[data-get] span")) label.textContent = text;
}

if (card) {
  // The visitor's own system comes first, in the ink of the page.
  card.classList.replace("ds-ground", "ds-field");
  card.parentElement?.prepend(card);
}
if (phone) {
  // There's nothing to install here, so the page goes to a computer instead.
  say("Send to my computer");
  also.textContent = "Or see all downloads";
  const send = (e: Event) => {
    e.preventDefault();
    const url = location.href.split("#")[0] ?? "";
    if (navigator.share) void navigator.share({ title: "Voocl", url }).catch(() => undefined);
    else
      Promise.resolve()
        .then(() => navigator.clipboard.writeText(url))
        .then(
          () => say("Link copied"),
          () => say("Open this page there"),
        );
  };
  for (const get of gets) get.addEventListener("click", send);
} else if (card && system !== "Linux") {
  // Linux has many kinds of files, so there the button leads to all of them.
  say(`Download for ${system}`);
  also.textContent = system === "macOS" ? "Also for Windows and Linux" : "Also for macOS and Linux";
  const file = card.querySelector<HTMLAnchorElement>(".ds-btn")?.href;
  for (const get of gets) {
    if (file) get.href = file;
    // The computer is about to warn, and what to click then is written in that section.
    get.addEventListener("click", () => setTimeout(() => $("#download").scrollIntoView(), 600));
  }
}
if (system === "macOS") {
  $('[data-key="ctrl"]').textContent = "control";
  $('[data-key="alt"]').textContent = "option";
}

// The window, in light or dark.
const tabs = $$<HTMLButtonElement>('[role="tab"]');
function choose(tab: HTMLButtonElement) {
  for (const each of tabs) {
    const chosen = each === tab;
    each.setAttribute("aria-selected", String(chosen));
    each.tabIndex = chosen ? 0 : -1;
    $(`#${each.getAttribute("aria-controls")}`).hidden = !chosen;
  }
}
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => choose(tab));
  tab.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    const next = step && tabs[(i + step + tabs.length) % tabs.length];
    if (!next) return;
    e.preventDefault();
    choose(next);
    next.focus();
  });
});
$('[role="tablist"]').hidden = false;

// The menu of small screens closes once it has done its job.
const menu = $<HTMLDetailsElement>(".menu");
menu.addEventListener("click", (e) => {
  if ((e.target as Element).closest("a")) menu.open = false;
});
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target as Node)) menu.open = false;
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || !menu.open) return;
  menu.open = false;
  $(".menu summary").focus();
});
