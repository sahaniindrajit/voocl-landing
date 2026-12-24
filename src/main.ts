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

declare global {
  interface Window {
    vooclReady?: boolean;
  }
}

download();
compare();
// The moving text is measured, so it needs its font.
void document.fonts.load('640 100px "Funnel Display Variable"').finally(() => {
  window.vooclReady = true;
  document.documentElement.classList.add("js");
  hero();
  styles();
  apps();
  privacy();
});
