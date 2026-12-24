import { $ } from "./util";

/** The two themes, on both sides of the logo's slanted cursor. */
export function compare() {
  const box = $("#compare");
  const range = $<HTMLInputElement>("input", box);
  const show = () => box.style.setProperty("--at", `${range.value}%`);
  range.addEventListener("input", show);
  show();
}
