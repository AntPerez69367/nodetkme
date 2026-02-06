/**
 * Minimal PNG encoder for RGBA pixel buffers.
 * Uses Node.js zlib for deflate compression.
 * No external dependencies.
 */
import { deflateSync } from "node:zlib";

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function crc32Table(): Uint32Array {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c;
  }
  return table;
}

const CRC_TABLE = crc32Table();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);

  const typeAndData = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData));

  return Buffer.concat([len, typeAndData, crc]);
}

/**
 * Encode RGBA pixel data to a PNG buffer.
 * @param rgba - RGBA pixel data (width * height * 4 bytes)
 * @param width - Image width in pixels
 * @param height - Image height in pixels
 */
export function encodePNG(
  rgba: Uint8Array,
  width: number,
  height: number,
): Buffer {
  // IHDR: width(4) + height(4) + bitDepth(1) + colorType(1) + compression(1) + filter(1) + interlace(1)
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter method
  ihdr[12] = 0; // interlace

  // Raw scanlines: each row prefixed with filter byte (0 = None)
  const rawSize = height * (1 + width * 4);
  const raw = Buffer.alloc(rawSize);
  for (let y = 0; y < height; y++) {
    const rowOffset = y * (1 + width * 4);
    raw[rowOffset] = 0; // filter: None
    rgba.copyWithin(0, 0); // noop, just for types
    const srcStart = y * width * 4;
    const srcEnd = srcStart + width * 4;
    raw.set(rgba.subarray(srcStart, srcEnd), rowOffset + 1);
  }

  const compressed = deflateSync(raw);
  const idat = makeChunk("IDAT", compressed);
  const ihdrChunk = makeChunk("IHDR", ihdr);
  const iend = makeChunk("IEND", Buffer.alloc(0));

  return Buffer.concat([PNG_SIGNATURE, ihdrChunk, idat, iend]);
}
