import { BinaryReader } from "@/utils/binary";

/** A single EPF sprite frame with bounds and raw pixel data. */
export interface EPFFrame {
  top: number;
  left: number;
  bottom: number;
  right: number;
  rawData: Uint8Array;
  isValid: boolean;
}

/** Get a pixel byte from a frame at (x, y) within its bounds. */
export function getFramePixel(frame: EPFFrame, x: number, y: number): number {
  const idx = x * (frame.bottom - frame.top) + y;
  if (idx < 0 || idx >= frame.rawData.length) return 0;
  return frame.rawData[idx]!;
}

/** Container for all loaded EPF frames (tiles or objects). */
export interface EPFData {
  frames: (EPFFrame | null)[];
  max: number;
}

/** Count the number of frames in an EPF file (reads first 2 bytes). */
export function countEPFFrames(buffer: ArrayBuffer): number {
  const reader = new BinaryReader(buffer);
  return reader.readUint16(true);
}

/**
 * Load frames from an EPF file buffer into an existing EPFData at the given offset.
 * Returns the new offset (offset + frameCount).
 *
 * Ported from EPFFile.cs LoadEPF.
 */
export function loadEPF(
  epf: EPFData,
  buffer: ArrayBuffer,
  offset: number,
): number {
  const reader = new BinaryReader(buffer);

  const frameCount = reader.readUint16(true);
  reader.skip(6); // width (2), height (2), unknown (2) — not used
  const tocAddress = reader.readUint32(true) + 12;

  reader.seek(tocAddress);

  for (let x = 0; x < frameCount; x++) {
    const i = x + offset;

    const top = reader.readUint16(true);
    const left = reader.readUint16(true);
    const bottom = reader.readUint16(true);
    const right = reader.readUint16(true);

    let frameTop: number;
    let frameLeft: number;
    let frameBottom: number;
    let frameRight: number;

    if (left === 0 && top === 0 && right === 0 && bottom === 0) {
      frameTop = 0;
      frameLeft = 0;
      frameBottom = 48;
      frameRight = 48;
    } else {
      frameTop = top;
      frameLeft = left;
      frameBottom = bottom;
      frameRight = right;
    }

    const startAddress = reader.readUint32(true) + 12;
    let endAddress = reader.readUint32(true) + 12;
    if (endAddress === 12) {
      endAddress = tocAddress;
    }

    const count = endAddress - startAddress;
    const savedPosition = reader.offset;
    reader.seek(startAddress);
    const rawData = new Uint8Array(reader.readBytes(count));
    reader.seek(savedPosition);

    const pixelCount =
      (frameRight - frameLeft) * (frameBottom - frameTop);
    const isValid = pixelCount <= rawData.length && rawData.length >= 1;

    epf.frames[i] = {
      top: frameTop,
      left: frameLeft,
      bottom: frameBottom,
      right: frameRight,
      rawData,
      isValid,
    };
  }

  epf.max = frameCount + offset;
  return frameCount + offset;
}

/** Create an EPFData container with room for `max` frames. */
export function createEPFData(max: number): EPFData {
  return {
    frames: new Array<EPFFrame | null>(max).fill(null),
    max,
  };
}
