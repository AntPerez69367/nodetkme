import { BinaryReader } from "@/utils/binary";

/**
 * A palette table (.tbl) mapping frame indices to palette indices.
 *
 * Ported from PaletteTable.cs.
 * Each entry is 2 bytes: lo, hi → paletteIndex = ((hi & 0x7F) << 8) | lo
 */
export interface PaletteTable {
  entries: number[];
}

export function parsePaletteTable(buffer: ArrayBuffer): PaletteTable {
  const reader = new BinaryReader(buffer);
  const entryCount = reader.readUint32(true);
  const entries: number[] = [];

  for (let i = 0; i < entryCount; i++) {
    const lo = reader.readUint8();
    const hi = reader.readUint8();
    entries.push(((hi & 0x7f) << 8) | lo);
  }

  return { entries };
}
