/** A single map cell with ground tile, passability, and optional object. */
export interface Tile {
  tileNumber: number;
  passable: boolean;
  objectNumber: number;
}

export function createDefaultTile(): Tile {
  return { tileNumber: 0, passable: false, objectNumber: 0 };
}

export function tilesEqual(a: Tile, b: Tile): boolean {
  return (
    a.tileNumber === b.tileNumber &&
    a.passable === b.passable &&
    a.objectNumber === b.objectNumber
  );
}

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

/** Tool modes available in the editor. */
export type ToolMode =
  | "paintTile"
  | "paintObject"
  | "togglePass"
  | "copyTile"
  | "copyObject"
  | "copyBoth"
  | "floodFill"
  | "fillAll";

/** Bitfield flags for what was last selected/copied. */
export const SelectionType = {
  None: 0,
  Object: 0x1,
  Tile: 0x2,
  Pass: 0x4,
} as const;

export type SelectionTypeValue =
  (typeof SelectionType)[keyof typeof SelectionType];

/** Tile size options matching original 24/36/48 zoom levels. */
export type SizeModifier = 24 | 36 | 48;
