/** Draws a picture on white and hands it over as a file. */
export function keep(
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
  draw(ctx);
  picture.toBlob((blob) => {
    if (!blob) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  });
}
