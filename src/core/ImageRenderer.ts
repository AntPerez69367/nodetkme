import type { Tile, SizeModifier } from "./types";
import type { EPFData, EPFFrame } from "@/formats/EPFFile";
import { getFramePixel } from "@/formats/EPFFile";
import type { Palette } from "@/formats/Palette256";
import type { PaletteTable } from "@/formats/PaletteTable";
import type { ObjectInfoEntry } from "@/formats/ObjectInfo";
import { createCanvas, getCtx, resizeCanvas } from "@/utils/canvas";

const BASE_TILE_SIZE = 48;

/** Assets required for rendering. Loaded externally and passed in. */
export interface RenderAssets {
  tileEpf: EPFData; // Epf[0] — tile sprites
  objectEpf: EPFData; // Epf[1] — object sprites
  tilePal: Palette[]; // tile.pal palettes
  tileCPal: Palette[]; // tileC.pal palettes (objects)
  tileTBL: PaletteTable; // tile.tbl palette table
  tileCTBL: PaletteTable; // tileC.tbl palette table (objects)
  objectInfos: ObjectInfoEntry[];
}

/**
 * Canvas-based tile and object renderer with caching.
 * Ported from ImageRenderer.cs.
 */
export class ImageRenderer {
  sizeModifier: SizeModifier = 36;
  private tileCache = new Map<number, OffscreenCanvas>();
  private objectCache = new Map<number, OffscreenCanvas>();
  private _assets: RenderAssets | null = null;

  get assets(): RenderAssets | null {
    return this._assets;
  }

  setAssets(assets: RenderAssets): void {
    this._assets = assets;
    this.clearAllCaches();
  }

  setSizeModifier(size: SizeModifier): void {
    if (this.sizeModifier === size) return;
    this.sizeModifier = size;
    this.clearAllCaches();
  }

  clearAllCaches(): void {
    this.tileCache.clear();
    this.objectCache.clear();
  }

  /**
   * Render a single ground tile by index.
   * Uses Epf[0], TilePal, TileTBL.
   */
  getTileBitmap(tileNumber: number): OffscreenCanvas | null {
    if (!this.assets) return null;
    if (tileNumber <= 0 || tileNumber >= this.assets.tileEpf.max) return null;

    const cached = this.tileCache.get(tileNumber);
    if (cached) return cached;

    const frame = this.assets.tileEpf.frames[tileNumber];
    if (!frame || !frame.isValid) return null;

    const paletteIndex = this.assets.tileTBL.entries[tileNumber];
    if (paletteIndex === undefined) return null;
    const palette = this.assets.tilePal[paletteIndex];
    if (!palette) return null;

    const canvas = renderFrameToCanvas(frame, palette);
    const resized = resizeCanvas(canvas, this.sizeModifier, this.sizeModifier);

    this.tileCache.set(tileNumber, resized);
    return resized;
  }

  /**
   * Render a single object sprite by index.
   * Uses Epf[1], TileCPal, TileCTBL.
   */
  getObjectBitmap(tileNumber: number): OffscreenCanvas | null {
    if (!this.assets) return null;
    if (tileNumber < 0 || tileNumber >= this.assets.objectEpf.max) return null;

    const cached = this.objectCache.get(tileNumber);
    if (cached) return cached;

    const frame = this.assets.objectEpf.frames[tileNumber];
    if (!frame || !frame.isValid) return null;

    const paletteIndex = this.assets.tileCTBL.entries[tileNumber];
    if (paletteIndex === undefined) return null;
    const palette = this.assets.tileCPal[paletteIndex];
    if (!palette) return null;

    const canvas = renderFrameToCanvas(frame, palette);
    const resized = resizeCanvas(canvas, this.sizeModifier, this.sizeModifier);

    this.objectCache.set(tileNumber, resized);
    return resized;
  }

  /**
   * Render the composite object for a tile position.
   * Objects can span up to 12 tiles vertically; we check the tiles below
   * the current position to composite visible object layers.
   *
   * Ported from ImageRenderer.cs RenderObjects.
   */
  renderObjects(tilesBelow: (Tile | null)[]): OffscreenCanvas | null {
    if (!this.assets) return null;

    const size = this.sizeModifier;
    let hasContent = false;
    const canvas = createCanvas(size, size);
    const ctx = getCtx(canvas);

    for (let i = 0; i < 12; i++) {
      const tile = tilesBelow[i];
      if (!tile || tile.objectNumber === 0) continue;

      const objectNumber = tile.objectNumber;
      if (objectNumber < 0 || objectNumber >= this.assets.objectInfos.length)
        continue;

      const info = this.assets.objectInfos[objectNumber]!;
      const objectHeight = info.indices.length;

      if (objectHeight > i) {
        const objTileNumber = info.indices[objectHeight - i - 1]!;
        const objBitmap = this.getObjectBitmap(objTileNumber);
        if (objBitmap) {
          ctx.drawImage(objBitmap, 0, 0);
          hasContent = true;
        }
      }
    }

    return hasContent ? canvas : null;
  }

  /**
   * Get a fully rendered tile+object composite for a map position.
   * Ported from Map.cs GetFullyRenderedTile.
   */
  renderFullTile(
    tileBitmap: OffscreenCanvas | null,
    objectBitmap: OffscreenCanvas | null,
    showTiles: boolean,
    showObjects: boolean,
  ): OffscreenCanvas | null {
    const hasTile = showTiles && tileBitmap !== null;
    const hasObject = showObjects && objectBitmap !== null;

    if (hasTile && !hasObject) return tileBitmap;
    if (!hasTile && hasObject) return withBackground(objectBitmap, this.sizeModifier);
    if (hasTile && hasObject)
      return compositeCanvases(tileBitmap!, objectBitmap!, this.sizeModifier);
    return null;
  }
}

/**
 * Render an EPF frame into a 48x48 OffscreenCanvas using a palette.
 * Palette index 0 = transparent.
 */
function renderFrameToCanvas(
  frame: EPFFrame,
  palette: Palette,
): OffscreenCanvas {
  const canvas = createCanvas(BASE_TILE_SIZE, BASE_TILE_SIZE);
  const ctx = getCtx(canvas);
  const imageData = ctx.createImageData(BASE_TILE_SIZE, BASE_TILE_SIZE);
  const data = imageData.data;

  for (let row = frame.top; row < frame.bottom; row++) {
    for (let col = frame.left; col < frame.right; col++) {
      const paletteIdx = getFramePixel(frame, row - frame.top, col - frame.left);
      if (paletteIdx === 0) continue; // transparent

      const color = palette.colors[paletteIdx];
      if (!color) continue;

      const pixelOffset = (row * BASE_TILE_SIZE + col) * 4;
      data[pixelOffset] = color[0]; // R
      data[pixelOffset + 1] = color[1]; // G
      data[pixelOffset + 2] = color[2]; // B
      data[pixelOffset + 3] = 255; // A
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

/** Draw an object bitmap over a dark green background. */
function withBackground(
  source: OffscreenCanvas,
  size: number,
): OffscreenCanvas {
  const canvas = createCanvas(size, size);
  const ctx = getCtx(canvas);
  ctx.fillStyle = "#006400";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(source, 0, 0);
  return canvas;
}

/** Composite a tile and object canvas together. */
function compositeCanvases(
  tile: OffscreenCanvas,
  object: OffscreenCanvas,
  size: number,
): OffscreenCanvas {
  const canvas = createCanvas(size, size);
  const ctx = getCtx(canvas);
  ctx.drawImage(tile, 0, 0);
  ctx.drawImage(object, 0, 0);
  return canvas;
}
