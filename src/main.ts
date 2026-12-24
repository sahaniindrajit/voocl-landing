import "@fontsource-variable/funnel-display/index.css";
import "@fontsource-variable/hanken-grotesk/index.css";
import "./styles/base.css";
import "./styles/sections.css";
import "./styles/windows.css";
import { apps } from "./apps";
import { styles } from "./clean";
import { compare } from "./compare";
import { download } from "./download";
import { hero } from "./hero";
import { privacy } from "./privacy";
import { $, $$, calm, watch } from "./util";

declare global {
  interface Window {
    vooclReady?: boolean;
  }
}

download();
compare();
// The logo at the end is written, once, when it comes into view.
const big = $("#big");
if (!calm()) {
  big.classList.add("unwritten");
  watch(big, (visible) => visible && big.classList.replace("unwritten", "written"), 0.4);
}
// The bar leaves with the headline, and comes back when the reader turns around.
const top = $(".top");
let last = scrollY;
// A link or the Tab key can scroll up too, and then the bar would cover what they lead to.
let led = false;
const lead = (e: Event) => {
  if (top.classList.contains("away") && !top.contains(e.target as Node))
    top.classList.remove("back");
  led = true;
};
addEventListener("focusin", lead);
addEventListener("click", (e) => (e.target as Element).closest('a[href^="#"]') && lead(e));
for (const own of ["wheel", "touchmove"])
  addEventListener(own, () => (led = false), { passive: true });
addEventListener("keydown", (e) => {
  if (/Arrow|Page|Home|End/.test(e.key)) led = false;
});
addEventListener(
  "scroll",
  () => {
    const past = scrollY > (top.classList.contains("away") ? 4 : innerHeight);
    if (Math.abs(scrollY - last) < 6 && past) return;
    top.classList.toggle("away", past);
    top.classList.toggle("back", past && scrollY < last && !led);
    // Only once it's out of sight, or it would be seen leaving.
    requestAnimationFrame(() => top.classList.toggle("moves", past));
    last = scrollY;
  },
  { passive: true },
);
// A section comes in along the logo's slant, whatever its height.
const lean = new ResizeObserver((entries) => {
  for (const { target } of entries)
    (target as HTMLElement).style.setProperty("--lean", `${target.clientHeight * 0.368}px`);
});
for (const section of $$(".join > *")) lean.observe(section);

// The moving text is measured, so it needs its font.
void document.fonts.load('640 100px "Funnel Display Variable"').finally(() => {
  window.vooclReady = true;
  document.documentElement.classList.add("js");
  hero();
  styles();
  apps();
  privacy();
  document.documentElement.classList.add("started");
});
