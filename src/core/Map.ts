import { type Tile, type Size, createDefaultTile } from "./types";

/**
 * 2D tile grid representing a NexusTK map.
 * Tiles are stored in a flat array indexed as [y * width + x].
 */
export class TileMap {
  name: string;
  size: Size;
  isModified: boolean;
  isEditable: boolean;

  private tiles: (Tile | null)[];
  private _totalPassable = 0;
  private _totalNotPassable = 0;

  constructor(width: number, height: number, name = "Untitled") {
    this.name = name;
    this.isModified = false;
    this.isEditable = true;
    this.size = { width, height };
    this.tiles = new Array<Tile | null>(width * height).fill(null);
    this._totalPassable = 0;
    this._totalNotPassable = width * height;
  }

  /** Get the tile at (x, y), or null if empty. */
  getTile(x: number, y: number): Tile | null {
    if (x < 0 || x >= this.size.width || y < 0 || y >= this.size.height)
      return null;
    return this.tiles[y * this.size.width + x] ?? null;
  }

  /** Set the tile at (x, y). Respects the edit guard. */
  setTile(x: number, y: number, tile: Tile | null): void {
    if (!this.isEditable) return;
    if (x < 0 || x >= this.size.width || y < 0 || y >= this.size.height)
      return;
    this.tiles[y * this.size.width + x] = tile;
    this.isModified = true;
  }

  /** Ensure the tile at (x, y) exists, creating a default if null. */
  ensureTile(x: number, y: number): Tile {
    let tile = this.getTile(x, y);
    if (!tile) {
      tile = createDefaultTile();
      // Bypass edit guard for internal use
      this.tiles[y * this.size.width + x] = tile;
    }
    return tile;
  }

  /** Resize the map, preserving tiles that fit within the new bounds. */
  resize(newSize: Size): void {
    const oldSize = this.size;
    const oldTiles = this.tiles;

    this.size = newSize;
    this.tiles = new Array<Tile | null>(newSize.width * newSize.height).fill(
      null,
    );

    const copyWidth = Math.min(oldSize.width, newSize.width);
    const copyHeight = Math.min(oldSize.height, newSize.height);

    for (let y = 0; y < copyHeight; y++) {
      for (let x = 0; x < copyWidth; x++) {
        this.tiles[y * newSize.width + x] =
          oldTiles[y * oldSize.width + x] ?? null;
      }
    }

    this.isModified = true;
    this.recalculatePassability();
  }

  /** Set passability for every tile. */
  setAllPass(enabled: boolean): void {
    const total = this.size.width * this.size.height;
    for (let i = 0; i < total; i++) {
      const tile = this.tiles[i];
      if (tile) {
        tile.passable = enabled;
      }
    }
    this._totalPassable = enabled ? total : 0;
    this._totalNotPassable = enabled ? 0 : total;
    this.isModified = true;
  }

  /** Returns true if more tiles are passable than not. */
  isMorePassable(): boolean {
    return this._totalPassable > this._totalNotPassable;
  }

  get totalPassable(): number {
    return this._totalPassable;
  }

  get totalNotPassable(): number {
    return this._totalNotPassable;
  }

  private recalculatePassability(): void {
    this._totalPassable = 0;
    this._totalNotPassable = 0;
    for (const tile of this.tiles) {
      if (tile) {
        if (tile.passable) this._totalPassable++;
        else this._totalNotPassable++;
      }
    }
  }

  /** Load tile data from parsed binary data. */
  static fromTileData(
    width: number,
    height: number,
    tileData: Tile[],
    name: string,
  ): TileMap {
    const map = new TileMap(width, height, name);
    map.isEditable = false;
    map.isModified = false;

    let passable = 0;
    let notPassable = 0;

    for (let i = 0; i < tileData.length && i < width * height; i++) {
      map.tiles[i] = tileData[i]!;
      if (tileData[i]!.passable) passable++;
      else notPassable++;
    }

    map._totalPassable = passable;
    map._totalNotPassable = notPassable;
    return map;
  }

  /** Get the raw tiles array (for serialization). */
  getRawTiles(): ReadonlyArray<Tile | null> {
    return this.tiles;
  }
}
