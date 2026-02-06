#!/usr/bin/env tsx
/**
 * Asset Conversion CLI Tool
 *
 * Reads NexusTK game asset files (EPF, PAL, TBL, SObj) from a directory
 * and exports individual tile/object PNGs plus a metadata JSON.
 *
 * Usage:
 *   npx tsx scripts/convert-assets.ts <assets-dir> [output-dir]
 *
 * Expected files in assets-dir:
 *   tile.epf (or tile0.epf..tileN.epf, or tile.dat archive)
 *   tilec.epf (or tilec0.epf..tilecN.epf, or tilec.dat archive)
 *   tile.pal
 *   tilec.pal
 *   tile.tbl
 *   tilec.tbl
 *   SObj.tbl
 */

import * as fs from "node:fs";
import * as path from "node:path";
import {
  type EPFData,
  type EPFFrame,
  getFramePixel,
  countEPFFrames,
  loadEPF,
  createEPFData,
} from "@/formats/EPFFile";
import { parsePalettes, type Palette } from "@/formats/Palette256";
import { parsePaletteTable } from "@/formats/PaletteTable";
import { parseObjectInfos, type ObjectInfoEntry } from "@/formats/ObjectInfo";
import { parseArchive, extractArchiveFile } from "@/formats/ArchiveInfo";
import { encodePNG } from "./png-encode";

const BASE_TILE_SIZE = 48;

// ---- File loading helpers ----

function readFile(filePath: string): ArrayBuffer {
  const buf = fs.readFileSync(filePath);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

function findFile(dir: string, name: string): string | null {
  const entries = fs.readdirSync(dir);
  const lower = name.toLowerCase();
  const match = entries.find((entry) => entry.toLowerCase() === lower);
  return match ? path.join(dir, match) : null;
}

function findFiles(dir: string, prefix: string, ext: string): string[] {
  const entries = fs.readdirSync(dir);
  const results: string[] = [];
  const lowerPrefix = prefix.toLowerCase();
  const lowerExt = ext.toLowerCase();

  for (const entry of entries) {
    const lower = entry.toLowerCase();
    if (lower.startsWith(lowerPrefix) && lower.endsWith(lowerExt)) {
      results.push(path.join(dir, entry));
    }
  }

  return results.sort((a, b) => a.localeCompare(b));
}

function loadEPFFromFiles(dir: string, prefix: string): EPFData | null {
  // Try individual EPF files first (tile0.epf, tile1.epf, ...)
  const epfFiles = findFiles(dir, prefix, ".epf");

  if (epfFiles.length > 0) {
    let totalFrames = 0;
    for (const f of epfFiles) {
      totalFrames += countEPFFrames(readFile(f));
    }

    const epf = createEPFData(totalFrames);
    let offset = 0;
    for (const f of epfFiles) {
      offset = loadEPF(epf, readFile(f), offset);
    }
    return epf;
  }

  // Try .dat archive
  const datFile = findFile(dir, prefix + ".dat");
  if (datFile) {
    const datBuffer = readFile(datFile);
    const archiveEntries = parseArchive(datBuffer);
    const epfEntries = archiveEntries.filter((e) =>
      e.name.toLowerCase().endsWith(".epf"),
    );

    let totalFrames = 0;
    for (const entry of epfEntries) {
      const buf = extractArchiveFile(datBuffer, entry);
      totalFrames += countEPFFrames(buf);
    }

    const epf = createEPFData(totalFrames);
    let offset = 0;
    for (const entry of epfEntries) {
      const buf = extractArchiveFile(datBuffer, entry);
      offset = loadEPF(epf, buf, offset);
    }
    return epf;
  }

  return null;
}

// ---- Rendering ----

function renderFrameToRGBA(
  frame: EPFFrame,
  palette: Palette,
): Uint8Array {
  const rgba = new Uint8Array(BASE_TILE_SIZE * BASE_TILE_SIZE * 4);

  for (let row = frame.top; row < frame.bottom; row++) {
    for (let col = frame.left; col < frame.right; col++) {
      const paletteIdx = getFramePixel(frame, row - frame.top, col - frame.left);
      if (paletteIdx === 0) continue;

      const color = palette.colors[paletteIdx];
      if (!color) continue;

      const off = (row * BASE_TILE_SIZE + col) * 4;
      rgba[off] = color[0];
      rgba[off + 1] = color[1];
      rgba[off + 2] = color[2];
      rgba[off + 3] = 255;
    }
  }

  return rgba;
}

// ---- Require helper (throws instead of returning null) ----

function requireFile(dir: string, name: string): string {
  const result = findFile(dir, name);
  if (!result) {
    console.error(`Missing required file: ${name}`);
    process.exit(1);
  }
  return result;
}

// ---- Main ----

function main() {
  const args = process.argv.slice(2);
  if (args.length < 1) {
    console.error(
      "Usage: npx tsx scripts/convert-assets.ts <assets-dir> [output-dir]",
    );
    process.exit(1);
  }

  const assetsDir = path.resolve(args[0]!);
  const outputDir = path.resolve(args[1] ?? path.join(assetsDir, "converted"));

  if (!fs.existsSync(assetsDir)) {
    console.error(`Assets directory not found: ${assetsDir}`);
    process.exit(1);
  }

  console.log(`Assets: ${assetsDir}`);
  console.log(`Output: ${outputDir}`);

  // Load palettes and tables
  const tilePalFile = requireFile(assetsDir, "tile.pal");
  const tileCPalFile = requireFile(assetsDir, "tilec.pal");
  const tileTblFile = requireFile(assetsDir, "tile.tbl");
  const tileCTblFile = requireFile(assetsDir, "tilec.tbl");
  const sobjFile = findFile(assetsDir, "SObj.tbl");

  console.log("Loading palettes...");
  const tilePal = parsePalettes(readFile(tilePalFile));
  const tileCPal = parsePalettes(readFile(tileCPalFile));
  if (!tilePal || !tileCPal) {
    console.error("Failed to parse palettes (DLPalette format not supported)");
    process.exit(1);
  }

  console.log("Loading palette tables...");
  const tileTbl = parsePaletteTable(readFile(tileTblFile));
  const tileCTbl = parsePaletteTable(readFile(tileCTblFile));

  console.log("Loading EPF files...");
  const tileEpf = loadEPFFromFiles(assetsDir, "tile");
  const objectEpf = loadEPFFromFiles(assetsDir, "tilec");

  if (!tileEpf) {
    console.error("No tile EPF files found (tile*.epf or tile.dat)");
    process.exit(1);
  }
  if (!objectEpf) {
    console.error("No object EPF files found (tilec*.epf or tilec.dat)");
    process.exit(1);
  }

  let objectInfos: ObjectInfoEntry[] = [];
  if (sobjFile) {
    console.log("Loading SObj.tbl...");
    objectInfos = parseObjectInfos(readFile(sobjFile));
  }

  console.log(
    `Loaded: ${tileEpf.max} tiles, ${objectEpf.max} objects, ${objectInfos.length} object infos`,
  );

  // Create output directories
  const tilesDir = path.join(outputDir, "tiles");
  const objectsDir = path.join(outputDir, "objects");
  fs.mkdirSync(tilesDir, { recursive: true });
  fs.mkdirSync(objectsDir, { recursive: true });

  // Export tiles
  console.log("Exporting tiles...");
  let tileCount = 0;
  for (let i = 1; i < tileEpf.max; i++) {
    const frame = tileEpf.frames[i];
    if (!frame || !frame.isValid) continue;

    const palIdx = tileTbl.entries[i];
    if (palIdx === undefined) continue;
    const palette = tilePal[palIdx];
    if (!palette) continue;

    const rgba = renderFrameToRGBA(frame, palette);
    const png = encodePNG(rgba, BASE_TILE_SIZE, BASE_TILE_SIZE);
    fs.writeFileSync(path.join(tilesDir, `${i}.png`), png);
    tileCount++;
  }
  console.log(`  Exported ${tileCount} tile PNGs`);

  // Export objects
  console.log("Exporting objects...");
  let objCount = 0;
  for (let i = 0; i < objectEpf.max; i++) {
    const frame = objectEpf.frames[i];
    if (!frame || !frame.isValid) continue;

    const palIdx = tileCTbl.entries[i];
    if (palIdx === undefined) continue;
    const palette = tileCPal[palIdx];
    if (!palette) continue;

    const rgba = renderFrameToRGBA(frame, palette);
    const png = encodePNG(rgba, BASE_TILE_SIZE, BASE_TILE_SIZE);
    fs.writeFileSync(path.join(objectsDir, `${i}.png`), png);
    objCount++;
  }
  console.log(`  Exported ${objCount} object PNGs`);

  // Write metadata
  const metadata = {
    tileCount: tileEpf.max,
    objectCount: objectEpf.max,
    objectInfoCount: objectInfos.length,
    palettes: {
      tile: tilePal.length,
      object: tileCPal.length,
    },
    paletteTable: {
      tile: tileTbl.entries.length,
      object: tileCTbl.entries.length,
    },
    objectInfos: objectInfos.map((info, i) => ({
      index: i,
      height: info.height,
      indices: info.indices,
    })),
  };

  fs.writeFileSync(
    path.join(outputDir, "metadata.json"),
    JSON.stringify(metadata, null, 2),
  );
  console.log(`Metadata written to ${path.join(outputDir, "metadata.json")}`);
  console.log("Done!");
}

main();
