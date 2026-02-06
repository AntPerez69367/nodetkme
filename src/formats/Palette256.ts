import { BinaryReader } from "@/utils/binary";

/** A 256-color palette. Each entry is [R, G, B]. */
export interface Palette {
  colors: [number, number, number][];
}

/** Magic int32 value that marks the start of a palette entry header. */
const PALETTE_MAGIC = 1632652356; // 0x61440044

/**
 * Parse a .pal file containing one or more 256-color palettes.
 *
 * Ported from Palette256.cs FromFile.
 * Returns null if the file starts with "DLPalette" (unsupported format).
 */
export function parsePalettes(buffer: ArrayBuffer): Palette[] | null {
  const reader = new BinaryReader(buffer);

  // Check for unsupported DLPalette format
  if (buffer.byteLength >= 9) {
    const header = new BinaryReader(buffer).readChars(9);
    if (header === "DLPalette") return null;
  }

  const count = reader.readUint16(true);
  const palettes: Palette[] = [];

  for (let x = 0; x < count; x++) {
    // Scan for magic header value (read int32, back up 3 bytes, repeat)
    let headchk: number;
    do {
      headchk = reader.readInt32(true);
      reader.skip(-3);
    } while (headchk !== PALETTE_MAGIC);

    // Skip past the rest of the header
    reader.skip(23);

    const formatByte = reader.readUint8();

    // Skip varies by format byte: base 7 + (formatByte * 2)
    if (formatByte >= 1 && formatByte <= 5) {
      reader.skip(7 + formatByte * 2);
    } else {
      reader.skip(7);
    }

    // Read 256 RGBA entries (we discard the alpha/padding byte)
    const colors: [number, number, number][] = [];
    for (let i = 0; i < 256; i++) {
      const r = reader.readUint8();
      const g = reader.readUint8();
      const b = reader.readUint8();
      reader.skip(1); // padding/alpha byte
      colors.push([r, g, b]);
    }

    palettes.push({ colors });
  }

  return palettes;
}
