import { useEditorStore } from "./EditorStore";
import {
  PasteTileAction,
  PasteObjectAction,
  PastePassAction,
  ResizeAction,
} from "@/core/MapActions";
import { TileMap } from "@/core/Map";
import type { Size, Tile } from "@/core/types";
import { parseMap, serializeMap } from "@/formats/MapFile";
import { createCanvas, getCtx } from "@/utils/canvas";

export function useMapEditor() {
  const store = useEditorStore;

  const paintTile = (x: number, y: number) => {
    const { map, selection, addUndoAction, mapChanged } = store.getState();
    if (!map.isEditable) return;
    selection.tileSelection.forEach((tileNumber, key) => {
      const [dx, dy] = key.split(",").map(Number) as [number, number];
      const mx = x + dx;
      const my = y + dy;
      if (mx >= map.size.width || my >= map.size.height) return;
      const existing = map.ensureTile(mx, my);
      if (existing.tileNumber === tileNumber) return;
      addUndoAction(
        new PasteTileAction({ x: mx, y: my }, existing.tileNumber, tileNumber),
      );
      existing.tileNumber = tileNumber;
      map.isModified = true;
    });
    mapChanged();
  };

  const paintObject = (x: number, y: number) => {
    const { map, selection, addUndoAction, mapChanged } = store.getState();
    if (!map.isEditable) return;
    selection.objectSelection.forEach((objectNumber, key) => {
      const [dx, dy] = key.split(",").map(Number) as [number, number];
      const mx = x + dx;
      const my = y + dy;
      if (mx >= map.size.width || my >= map.size.height) return;
      const existing = map.ensureTile(mx, my);
      if (existing.objectNumber === objectNumber) return;
      addUndoAction(
        new PasteObjectAction(
          { x: mx, y: my },
          existing.objectNumber,
          objectNumber,
        ),
      );
      existing.objectNumber = objectNumber;
      map.isModified = true;
    });
    mapChanged();
  };

  const togglePass = (x: number, y: number) => {
    const { map, addUndoAction, mapChanged } = store.getState();
    if (!map.isEditable) return;
    const tile = map.ensureTile(x, y);
    tile.passable = !tile.passable;
    map.isModified = true;
    addUndoAction(new PastePassAction({ x, y }, tile.passable));
    mapChanged();
  };

  const pasteSelection = (x: number, y: number) => {
    const { map, selection, addUndoAction, mapChanged } = store.getState();
    if (!map.isEditable) return;
    if (selection.hasTiles()) paintTile(x, y);
    if (selection.hasObjects()) paintObject(x, y);
    if (selection.hasPass()) {
      selection.passSelection.forEach((passable, key) => {
        const [dx, dy] = key.split(",").map(Number) as [number, number];
        const mx = x + dx;
        const my = y + dy;
        if (mx >= map.size.width || my >= map.size.height) return;
        const existing = map.ensureTile(mx, my);
        if (existing.passable === passable) return;
        addUndoAction(new PastePassAction({ x: mx, y: my }, passable));
        existing.passable = passable;
        map.isModified = true;
      });
      mapChanged();
    }
  };

  const floodFill = (
    startX: number,
    startY: number,
    replaceTile: number,
  ) => {
    const { map, addUndoAction, mapChanged } = store.getState();
    if (!map.isEditable) return;
    const existing = map.ensureTile(startX, startY);
    const findTile = existing.tileNumber;
    if (findTile === replaceTile) return;

    const xMin = Math.max(0, startX - 25);
    const xMax = Math.min(map.size.width, startX + 25);
    const yMin = Math.max(0, startY - 25);
    const yMax = Math.min(map.size.height, startY + 25);

    const visited = new Set<string>();
    const stack: [number, number][] = [[startX, startY]];

    while (stack.length > 0) {
      const [fx, fy] = stack.pop()!;
      const key = `${fx},${fy}`;
      if (visited.has(key)) continue;
      visited.add(key);

      if (fx < xMin || fx >= xMax || fy < yMin || fy >= yMax) continue;

      const tile = map.ensureTile(fx, fy);
      if (tile.tileNumber !== findTile) continue;

      addUndoAction(
        new PasteTileAction({ x: fx, y: fy }, tile.tileNumber, replaceTile),
      );
      tile.tileNumber = replaceTile;

      stack.push([fx + 1, fy], [fx - 1, fy], [fx, fy + 1], [fx, fy - 1]);
    }

    map.isModified = true;
    mapChanged();
  };

  const fillAll = (tileNumber: number) => {
    const { map, addUndoAction, mapChanged } = store.getState();
    if (!map.isEditable) return;
    for (let y = 0; y < map.size.height; y++) {
      for (let x = 0; x < map.size.width; x++) {
        const tile = map.ensureTile(x, y);
        if (tile.tileNumber === tileNumber) continue;
        addUndoAction(
          new PasteTileAction({ x, y }, tile.tileNumber, tileNumber),
        );
        tile.tileNumber = tileNumber;
      }
    }
    map.isModified = true;
    mapChanged();
  };

  const resizeMap = (newSize: Size) => {
    const { map, addUndoAction, mapChanged } = store.getState();
    if (!map.isEditable) return;
    addUndoAction(new ResizeAction(map.size, newSize));
    map.resize(newSize);
    mapChanged();
  };

  const copyRegion = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    copyTiles: boolean,
    copyObjects: boolean,
  ) => {
    const { map, selection } = store.getState();
    selection.clear();
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);

    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        const tile = map.getTile(x, y);
        if (!tile) continue;
        const rx = x - minX;
        const ry = y - minY;
        if (copyTiles) selection.setTile(rx, ry, tile.tileNumber);
        if (copyObjects) selection.setObject(rx, ry, tile.objectNumber);
      }
    }
  };

  const setAllPass = (enabled: boolean) => {
    const { map, mapChanged } = store.getState();
    map.setAllPass(enabled);
    mapChanged();
  };

  const newMap = (width: number, height: number) => {
    const m = new TileMap(width, height);
    store.getState().setMap(m);
  };

  const openMap = async (file: File) => {
    const buffer = await file.arrayBuffer();
    const m = parseMap(buffer, file.name);
    store.getState().setMap(m, file.name);
  };

  const saveMap = (compressed: boolean): Blob => {
    const { map } = store.getState();
    const buffer = serializeMap(map, compressed);
    map.isModified = false;
    return new Blob([buffer], { type: "application/octet-stream" });
  };

  const renderMapToPng = async (): Promise<Blob> => {
    const { map, renderer } = store.getState();
    const sz = renderer.sizeModifier;
    const { width, height } = map.size;
    const canvas = createCanvas(width * sz, height * sz);
    const ctx = getCtx(canvas);

    ctx.fillStyle = "#006400";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const tile = map.getTile(x, y);
        const tileBitmap =
          tile && tile.tileNumber > 0
            ? renderer.getTileBitmap(tile.tileNumber)
            : null;

        const tilesBelow: (Tile | null)[] = [];
        for (let i = 0; i < 12; i++) {
          tilesBelow.push(y + i < height ? map.getTile(x, y + i) : null);
        }
        const objectBitmap = renderer.renderObjects(tilesBelow);

        const rendered = renderer.renderFullTile(tileBitmap, objectBitmap, true, true);
        if (rendered) {
          ctx.drawImage(rendered, x * sz, y * sz);
        }
      }
    }

    return await canvas.convertToBlob({ type: "image/png" });
  };

  const copySectionToSelection = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    copyTiles: boolean,
    copyObjects: boolean,
    copyPass: boolean,
  ) => {
    const { map, selection } = store.getState();
    selection.clear();
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);

    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        const tile = map.getTile(x, y);
        if (!tile) continue;
        const rx = x - minX;
        const ry = y - minY;
        if (copyTiles) selection.setTile(rx, ry, tile.tileNumber);
        if (copyObjects) selection.setObject(rx, ry, tile.objectNumber);
        if (copyPass) selection.setPass(rx, ry, tile.passable);
      }
    }
  };

  return {
    paintTile,
    paintObject,
    togglePass,
    pasteSelection,
    floodFill,
    fillAll,
    resizeMap,
    copyRegion,
    copySectionToSelection,
    setAllPass,
    newMap,
    openMap,
    saveMap,
    renderMapToPng,
  };
}
