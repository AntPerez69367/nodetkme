import { inflate, deflate } from "pako";
import { BinaryReader, BinaryWriter } from "@/utils/binary";
import { TileMap } from "@/core/Map";
import type { Tile } from "@/core/types";

/**
 * Parse and serialize NexusTK map files.
 *
 * Two formats:
 * - `.map`: big-endian uint16 width/height, then per-tile 3x uint16 (tile, pass, object) big-endian
 * - `.cmp`: "CMAP" header, little-endian uint16 width/height, deflate-compressed tile data (int16 LE per field)
 */
export function parseMap(
  buffer: ArrayBuffer,
  fileName: string,
): TileMap {
  const isCompressed = fileName.toLowerCase().endsWith(".cmp");
  const reader = new BinaryReader(buffer);

  if (isCompressed) {
    const header = reader.readChars(4);
    if (header !== "CMAP") {
      throw new Error("CMAP header missing, cannot parse cmp file");
    }
  }

  let width: number;
  let height: number;

  if (isCompressed) {
    width = reader.readUint16(true);
    height = reader.readUint16(true);
  } else {
    // .map uses big-endian
    width = reader.readUint16(false);
    height = reader.readUint16(false);
  }

  let tileReader: BinaryReader;
  if (isCompressed) {
    // Decompress the rest of the file
    const compressedData = new Uint8Array(
      buffer,
      reader.offset,
      buffer.byteLength - reader.offset,
    );
    const decompressed = inflate(compressedData);
    tileReader = new BinaryReader(decompressed.buffer);
  } else {
    tileReader = reader;
  }

  const tiles: Tile[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let tileNumber: number;
      let passableVal: number;
      let objectNumber: number;

      if (isCompressed) {
        tileNumber = tileReader.readUint16(true);
        passableVal = tileReader.readUint16(true);
        objectNumber = tileReader.readUint16(true);
      } else {
        tileNumber = tileReader.readUint16(false);
        passableVal = tileReader.readUint16(false);
        objectNumber = tileReader.readUint16(false);
      }

      // Passable is true when value == 0
      const passable = passableVal === 0;
      tiles.push({ tileNumber, passable, objectNumber });
    }
  }

  const name = fileName.replace(/\.(map|cmp)$/i, "");
  return TileMap.fromTileData(width, height, tiles, name);
}

export function serializeMap(
  map: TileMap,
  compressed: boolean,
): ArrayBuffer {
  const { width, height } = map.size;
  const rawTiles = map.getRawTiles();

  if (compressed) {
    // Build uncompressed tile data first
    const tileWriter = new BinaryWriter(width * height * 6);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const tile = rawTiles[y * width + x];
        tileWriter.writeInt16(tile ? tile.tileNumber : 0, true);
        // Passable is true when == 0 in the data
        tileWriter.writeInt16(tile && tile.passable ? 0 : 1, true);
        tileWriter.writeInt16(tile ? tile.objectNumber : 0, true);
      }
    }

    const compressed = deflate(tileWriter.toUint8Array());

    // Header: "CMAP" + LE width + LE height + compressed data
    const writer = new BinaryWriter(4 + 4 + compressed.length);
    writer.writeChars("CMAP");
    writer.writeInt16(width, true);
    writer.writeInt16(height, true);
    writer.writeBytes(compressed);
    return writer.toArrayBuffer();
  } else {
    // .map format: big-endian
    const writer = new BinaryWriter(4 + width * height * 6);
    writer.writeUint16BE(width);
    writer.writeUint16BE(height);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const tile = rawTiles[y * width + x];
        writer.writeUint16BE(tile ? tile.tileNumber : 0);
        // Passable is true when == 0 in the data
        writer.writeInt16BE(tile && tile.passable ? 0 : 1);
        writer.writeUint16BE(tile ? tile.objectNumber : 0);
      }
    }

    return writer.toArrayBuffer();
  }
}
