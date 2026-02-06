import { BinaryReader } from "@/utils/binary";

/** Object definition: height in tiles and frame indices (reversed). */
export interface ObjectInfoEntry {
  height: number;
  indices: number[];
}

/**
 * Parse SObj.tbl — object info collection.
 *
 * Ported from ObjectInfo.cs ReadCollection.
 * Each entry: uint8 height, then uint16[] indices (reversed), then skip 6 bytes.
 * Index 0 is special: only reads 1 byte for its single index.
 */
export function parseObjectInfos(buffer: ArrayBuffer): ObjectInfoEntry[] {
  const reader = new BinaryReader(buffer);
  const count = reader.readUint32(true);
  const infos: ObjectInfoEntry[] = [];

  for (let i = 0; i < count; i++) {
    const height = reader.readUint8();
    const indices: number[] = [];

    if (i === 0) {
      // First entry only reads a single byte index
      indices.push(reader.readUint8());
    } else {
      for (let s = 0; s < height; s++) {
        indices.push(reader.readUint16(true));
      }
      indices.reverse();
    }

    reader.skip(6);
    infos.push({ height, indices });
  }

  return infos;
}
