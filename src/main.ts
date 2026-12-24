import { apps } from "./apps";
import { BRIGHT, PAPER } from "./bars";
import { Board } from "./board";
import { flow } from "./flow";
import { hero } from "./hero";
import { sentence } from "./sentence";
import { $, calm, watch } from "./util";
import { yours } from "./yours";

// The first button downloads the file for the visitor's own computer.
// On a phone, or on Linux with its many kinds of files, it leads to all of them.
const agent = navigator.userAgent;
const phone =
  /iPhone|iPad|Android/.test(agent) || (/Mac/.test(agent) && navigator.maxTouchPoints > 1);
const system = /Windows/.test(agent) ? "Windows" : /Mac/.test(agent) && !phone ? "macOS" : "";
const mac = /Mac|iPhone|iPad/.test(agent);
const file = document.querySelector<HTMLAnchorElement>(
  `[data-system="${system.toLowerCase()}"] .button`,
);
const get = $<HTMLAnchorElement>("#get");
const also = $("#also");
if (phone) {
  // There's nothing to install here, so the page goes to a computer instead.
  get.textContent = "Send it to my computer";
  also.textContent = "All downloads";
  also.hidden = false;
  get.addEventListener("click", (e) => {
    e.preventDefault();
    const url = location.href.split("#")[0] ?? "";
    if (navigator.share) void navigator.share({ title: "Voocl", url }).catch(() => undefined);
    else
      navigator.clipboard.writeText(url).then(
        () => (get.textContent = "Link copied"),
        () => (get.textContent = "Open this page there"),
      );
  });
} else if (file) {
  get.href = file.href;
  // The computer is about to warn, and what to click then is written further down.
  get.addEventListener("click", () => setTimeout(() => $("#download").scrollIntoView(), 600));
  get.textContent = `Download for ${system}`;
  also.hidden = false;
}
if (mac) {
  $("#ctrl").textContent = "control";
  $("#alt").textContent = "option";
}

const start = () => {
  document.documentElement.classList.add("live");
  hero();
  yours();
  for (const canvas of document.querySelectorAll<HTMLCanvasElement>("[data-flow]")) flow(canvas);
  for (const canvas of document.querySelectorAll<HTMLCanvasElement>("[data-mark]")) {
    const symbol = $<SVGSymbolElement>(`#${canvas.dataset.mark}`);
    const box = symbol.viewBox.baseVal;
    const board = new Board(canvas, {
      pitch: (width) => (width < 120 ? 2.8 : 5),
      text: PAPER,
      voice: BRIGHT,
      art: (ctx, width, height) => {
        const scale = Math.min(width / box.width, height / box.height);
        ctx.scale(scale, scale);
        ctx.translate(-box.x, -box.y);
        for (const path of symbol.querySelectorAll("path"))
          ctx.fill(
            new Path2D(path.getAttribute("d") ?? ""),
            path.getAttribute("fill-rule") === "evenodd" ? "evenodd" : "nonzero",
          );
        ctx.globalCompositeOperation = "destination-out";
        for (const eye of symbol.querySelectorAll("circle")) {
          ctx.beginPath();
          ctx.arc(eye.cx.baseVal.value, eye.cy.baseVal.value, eye.r.baseVal.value * 1.5, 0, 7);
          ctx.fill();
        }
      },
    });
    if (calm()) {
      board.write();
      continue;
    }
    let seen = false;
    watch(
      canvas,
      (visible) => {
        if (!visible || seen) return;
        seen = true;
        board.write();
      },
      0.4,
    );
    const card = canvas.closest("li");
    card?.querySelector(".button")?.addEventListener("pointerenter", () => {
      board.listen();
      setTimeout(() => board.write(), 420);
    });
  }
};
// Letters are cut into bars, so they need their typeface first, unless it takes too long.
void Promise.race([
  document.fonts.load('900 100px "Archivo Variable"').catch(() => undefined),
  new Promise((done) => setTimeout(done, 3000)),
]).then(start);
sentence();
apps();

// The app's window, light on one side of the cursor and dark on the other.
const split = $("#split");
split.addEventListener("pointermove", (e) => {
  const box = split.getBoundingClientRect();
  split.style.setProperty("--at", `${(((e.clientX - box.left) / box.width) * 100).toFixed(2)}%`);
});
