import { SelectionType } from "./types";

/** Serializes a point to a string key for use in Maps. */
function pointKey(x: number, y: number): string {
  return `${x},${y}`;
}

/**
 * Manages tile/object/pass selection state for copy-paste operations.
 * Ported from TileManager.cs selection tracking (asset loading is separate).
 */
export class TileSelection {
  lastSelection: number = SelectionType.None;

  /** Copied tile numbers keyed by relative position. */
  tileSelection = new Map<string, number>();

  /** Copied object numbers keyed by relative position. */
  objectSelection = new Map<string, number>();

  /** Copied passability keyed by relative position. */
  passSelection = new Map<string, boolean>();

  clear(): void {
    this.lastSelection = SelectionType.None;
    this.tileSelection.clear();
    this.objectSelection.clear();
    this.passSelection.clear();
  }

  setTile(x: number, y: number, tileNumber: number): void {
    this.tileSelection.set(pointKey(x, y), tileNumber);
    this.lastSelection = this.lastSelection | SelectionType.Tile;
  }

  setObject(x: number, y: number, objectNumber: number): void {
    this.objectSelection.set(pointKey(x, y), objectNumber);
    this.lastSelection = this.lastSelection | SelectionType.Object;
  }

  setPass(x: number, y: number, passable: boolean): void {
    this.passSelection.set(pointKey(x, y), passable);
    this.lastSelection = this.lastSelection | SelectionType.Pass;
  }

  getTile(x: number, y: number): number | undefined {
    return this.tileSelection.get(pointKey(x, y));
  }

  getObject(x: number, y: number): number | undefined {
    return this.objectSelection.get(pointKey(x, y));
  }

  getPass(x: number, y: number): boolean | undefined {
    return this.passSelection.get(pointKey(x, y));
  }

  hasTiles(): boolean {
    return (this.lastSelection & SelectionType.Tile) !== 0;
  }

  hasObjects(): boolean {
    return (this.lastSelection & SelectionType.Object) !== 0;
  }

  hasPass(): boolean {
    return (this.lastSelection & SelectionType.Pass) !== 0;
  }
}
