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
// A section comes in along the logo's slant, whatever its height.
const lean = new ResizeObserver((entries) => {
  for (const { target } of entries)
    (target as HTMLElement).style.setProperty("--lean", `${target.clientHeight * 0.368}px`);
});
for (const section of $$(".join > section")) lean.observe(section);

// The moving text is measured, so it needs its font.
void document.fonts.load('640 100px "Funnel Display Variable"').finally(() => {
  window.vooclReady = true;
  document.documentElement.classList.add("js");
  hero();
  styles();
  apps();
  privacy();
});
