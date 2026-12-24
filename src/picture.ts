import { $ } from "./util";

/** The logo as an image, in its own colors. */
async function logo() {
  const symbol = $<SVGSymbolElement>("#lockup");
  const style =
    "path,circle{fill:none;stroke-linecap:round;stroke-linejoin:round;stroke:#131312;stroke-width:11}" +
    ".quote{fill:#0e5a46;stroke:none}.cursor{stroke:#23a873;stroke-width:9}";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1262" height="296" viewBox="${symbol.getAttribute("viewBox")}"><style>${style}</style>${symbol.innerHTML}</svg>`;
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  await image.decode();
  return image;
}

/** Draws a picture on white, signs it and hands it over as a file. */
export async function keep(
  name: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const picture = document.createElement("canvas");
  picture.width = Math.round(width);
  picture.height = Math.round(height);
  const ctx = picture.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, picture.width, picture.height);
  ctx.save();
  draw(ctx);
  ctx.restore();
  const mark = await logo().catch(() => undefined);
  if (mark) ctx.drawImage(mark, picture.width - 130 - 256, picture.height - 130, 256, 60);
  picture.toBlob((blob) => {
    if (!blob) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  });
}
