function $<T extends Element = HTMLElement>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`missing ${selector}`);
  return el;
}

const agent = navigator.userAgent;
const phone =
  /iPhone|iPad|Android/.test(agent) || (/Mac/.test(agent) && navigator.maxTouchPoints > 1);
const system = phone ? undefined : ["Windows", "macOS", "Linux"].find(is);
function is(name: string) {
  return agent.includes(name === "macOS" ? "Mac" : name);
}

const get = $<HTMLAnchorElement>("#get");
const also = $("#also");
const card = system && document.querySelector<HTMLElement>(`[data-system="${system}"]`);

if (card) {
  // The visitor's own system comes first.
  card.classList.add("own");
  card.parentElement?.prepend(card);
}
if (phone) {
  // There's nothing to install here, so the page goes to a computer instead.
  get.textContent = "Send it to my computer";
  also.textContent = "or see all downloads";
  get.addEventListener("click", (e) => {
    e.preventDefault();
    const url = location.href.split("#")[0] ?? "";
    if (navigator.share) void navigator.share({ title: "Voocl", url }).catch(() => undefined);
    else
      Promise.resolve()
        .then(() => navigator.clipboard.writeText(url))
        .then(
          () => (get.textContent = "Link copied"),
          () => (get.textContent = "Open this page there"),
        );
  });
} else if (card && system !== "Linux") {
  // Linux has many kinds of files, so there the button leads to all of them.
  get.href = card.querySelector<HTMLAnchorElement>(".button")?.href ?? get.href;
  get.textContent = `Download for ${system}`;
  also.textContent = system === "macOS" ? "or Windows and Linux" : "or macOS and Linux";
  // The computer is about to warn, and what to click then is written further down.
  get.addEventListener("click", () => setTimeout(() => $("#download").scrollIntoView(), 600));
}
if (system === "macOS") {
  $("#ctrl").textContent = "control";
  $("#alt").textContent = "option";
}

// The slips are struck out once the sentence is in view.
const said = $("#said");
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  said.classList.add("waiting");
  new IntersectionObserver(
    (entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      said.classList.remove("waiting");
      observer.disconnect();
    },
    { threshold: 0.6 },
  ).observe(said);
}
