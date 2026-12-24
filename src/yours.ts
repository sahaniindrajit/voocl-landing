import { Board } from "./board";
import { keep } from "./picture";
import { $ } from "./util";

/** The visitor's own words in bars, to keep as a picture. */
export function yours() {
  const canvas = $<HTMLCanvasElement>("#yours");
  const input = $<HTMLInputElement>("#words");
  const board = new Board(canvas, {
    pitch: (width) => Math.min(9, Math.max(3.5, width / 178)),
  });
  const picture = $<HTMLButtonElement>("#keep");
  const words = () => input.value.trim();
  board.write(words());
  input.addEventListener("input", async () => {
    picture.disabled = !words();
    // Letters from another alphabet can be in a file that isn't here yet.
    await document.fonts.load('900 100px "Archivo Variable"', words()).catch(() => undefined);
    board.change(words());
  });
  input.addEventListener("focus", () => input.select());
  $("#speak").addEventListener("click", () => {
    if (!words()) return input.focus();
    board.listen();
    setTimeout(() => board.write(words()), 900);
  });
  picture.addEventListener("click", () => {
    board.finish();
    const { width, height } = canvas.getBoundingClientRect();
    // Edges of 130 pixels, and room for the logo below.
    const scale = (2400 - 260) / width;
    void keep("voocl.png", 2400, height * scale + 340, (ctx) => {
      ctx.setTransform(scale, 0, 0, scale, 130, 130);
      board.draw(ctx, false);
    });
  });
}
