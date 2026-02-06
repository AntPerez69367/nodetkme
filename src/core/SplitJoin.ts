import { TileMap } from "./Map";
import { parseMap, serializeMap } from "@/formats/MapFile";

export interface SplitManifest {
  segmentSize: number;
  mapWidth: number;
  mapHeight: number;
  mapName: string;
}

export interface SplitResult {
  manifest: SplitManifest;
  manifestText: string;
  segments: { name: string; data: ArrayBuffer }[];
  xSegments: number;
  ySegments: number;
}

/** Split a map into grid segments. */
export function splitMap(
  map: TileMap,
  segmentSize: number,
  compressed: boolean,
): SplitResult {
  const { width, height } = map.size;
  let xSegments = Math.floor(width / segmentSize);
  let ySegments = Math.floor(height / segmentSize);
  if (xSegments * segmentSize < width) xSegments++;
  if (ySegments * segmentSize < height) ySegments++;

  const ext = compressed ? ".cmp" : ".map";
  const mapName = map.name || "map";

  const manifest: SplitManifest = {
    segmentSize,
    mapWidth: width,
    mapHeight: height,
    mapName,
  };

  const manifestText = [segmentSize, width, height, mapName].join("\n");

  const segments: { name: string; data: ArrayBuffer }[] = [];

  for (let xSeg = 0; xSeg < xSegments; xSeg++) {
    for (let ySeg = 0; ySeg < ySegments; ySeg++) {
      const segMap = new TileMap(segmentSize, segmentSize);

      for (let i = 0; i < segmentSize; i++) {
        for (let j = 0; j < segmentSize; j++) {
          const srcX = xSeg * segmentSize + i;
          const srcY = ySeg * segmentSize + j;

          if (srcX < width && srcY < height) {
            const tile = map.getTile(srcX, srcY);
            if (tile) {
              const dst = segMap.ensureTile(i, j);
              dst.tileNumber = tile.tileNumber;
              dst.objectNumber = tile.objectNumber;
              dst.passable = tile.passable;
            }
          }
        }
      }

      const name = `${mapName}_${xSeg}_${ySeg}${ext}`;
      const data = serializeMap(segMap, compressed);
      segments.push({ name, data });
    }
  }

  return { manifest, manifestText, segments, xSegments, ySegments };
}

/** Parse a .maps manifest from text content. */
export function parseManifest(text: string): SplitManifest {
  const lines = text.trim().split("\n");
  if (lines.length < 4) throw new Error("Invalid manifest: expected 4 lines");

  const segmentSize = parseInt(lines[0]!, 10);
  const mapWidth = parseInt(lines[1]!, 10);
  const mapHeight = parseInt(lines[2]!, 10);
  const mapName = lines[3]!.trim();

  if (isNaN(segmentSize) || isNaN(mapWidth) || isNaN(mapHeight)) {
    throw new Error("Invalid manifest: non-numeric dimensions");
  }

  return { segmentSize, mapWidth, mapHeight, mapName };
}

/** Join segment files using a manifest. Returns the reconstructed map. */
export function joinMap(
  manifest: SplitManifest,
  segmentFiles: Map<string, ArrayBuffer>,
): TileMap {
  const { segmentSize, mapWidth, mapHeight, mapName } = manifest;

  let xSegments = Math.floor(mapWidth / segmentSize);
  let ySegments = Math.floor(mapHeight / segmentSize);
  if (xSegments * segmentSize < mapWidth) xSegments++;
  if (ySegments * segmentSize < mapHeight) ySegments++;

  const map = new TileMap(mapWidth, mapHeight);
  map.name = mapName;

  for (let xSeg = 0; xSeg < xSegments; xSeg++) {
    for (let ySeg = 0; ySeg < ySegments; ySeg++) {
      // Try both .map and .cmp extensions
      const baseName = `${mapName}_${xSeg}_${ySeg}`;
      const buffer =
        segmentFiles.get(baseName + ".map") ??
        segmentFiles.get(baseName + ".cmp");

      if (!buffer) continue;

      const segMap = parseMap(buffer, baseName + ".map");

      for (let i = 0; i < segmentSize; i++) {
        for (let j = 0; j < segmentSize; j++) {
          const dstX = xSeg * segmentSize + i;
          const dstY = ySeg * segmentSize + j;

          if (dstX >= mapWidth || dstY >= mapHeight) continue;
          if (i >= segMap.size.width || j >= segMap.size.height) continue;

          const tile = segMap.getTile(i, j);
          if (tile) {
            const dst = map.ensureTile(dstX, dstY);
            dst.tileNumber = tile.tileNumber;
            dst.objectNumber = tile.objectNumber;
            dst.passable = tile.passable;
          }
        }
      }
    }
  }

  return map;
}
