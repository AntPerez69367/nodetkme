/** Create a new OffscreenCanvas with the given dimensions. */
export function createCanvas(width: number, height: number): OffscreenCanvas {
  return new OffscreenCanvas(width, height);
}

/** Get the 2D rendering context from an OffscreenCanvas, throwing if unavailable. */
export function getCtx(
  canvas: OffscreenCanvas,
): OffscreenCanvasRenderingContext2D {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Failed to get 2d context from OffscreenCanvas");
  return ctx;
}

/** Clear an OffscreenCanvas to a solid color. */
export function clearCanvas(
  canvas: OffscreenCanvas,
  color = "#006400",
): void {
  const ctx = getCtx(canvas);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

/**
 * Resize a source canvas to target dimensions using a temporary canvas.
 * Returns a new OffscreenCanvas at the target size.
 */
export function resizeCanvas(
  source: OffscreenCanvas,
  targetWidth: number,
  targetHeight: number,
): OffscreenCanvas {
  const dest = createCanvas(targetWidth, targetHeight);
  const ctx = getCtx(dest);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, 0, 0, targetWidth, targetHeight);
  return dest;
}
