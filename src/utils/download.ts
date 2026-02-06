/** Trigger a browser download from a Blob. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Trigger a browser download from an ArrayBuffer. */
export function downloadBuffer(buffer: ArrayBuffer, filename: string): void {
  downloadBlob(new Blob([buffer], { type: "application/octet-stream" }), filename);
}

/** Convert an OffscreenCanvas to a Blob (PNG). */
export async function canvasToBlob(canvas: OffscreenCanvas): Promise<Blob> {
  return await canvas.convertToBlob({ type: "image/png" });
}
