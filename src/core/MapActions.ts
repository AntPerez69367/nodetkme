import type { TileMap } from "./Map";
import type { Point, Size } from "./types";

/** Command pattern interface for undoable map operations. */
export interface MapAction {
  tile: Point;
  undo(map: TileMap): void;
  redo(map: TileMap): void;
}

export class PasteTileAction implements MapAction {
  tile: Point;
  private oldTileNumber: number;
  private newTileNumber: number;

  constructor(tile: Point, oldTileNumber: number, newTileNumber: number) {
    this.tile = tile;
    this.oldTileNumber = oldTileNumber;
    this.newTileNumber = newTileNumber;
  }

  undo(map: TileMap): void {
    const t = map.ensureTile(this.tile.x, this.tile.y);
    t.tileNumber = this.oldTileNumber;
  }

  redo(map: TileMap): void {
    const t = map.ensureTile(this.tile.x, this.tile.y);
    t.tileNumber = this.newTileNumber;
  }
}

export class PasteObjectAction implements MapAction {
  tile: Point;
  private oldObjectNumber: number;
  private newObjectNumber: number;

  constructor(tile: Point, oldObjectNumber: number, newObjectNumber: number) {
    this.tile = tile;
    this.oldObjectNumber = oldObjectNumber;
    this.newObjectNumber = newObjectNumber;
  }

  undo(map: TileMap): void {
    const t = map.ensureTile(this.tile.x, this.tile.y);
    t.objectNumber = this.oldObjectNumber;
    // Invalidate tiles above (objects can span up to 12 tiles vertically)
    for (let i = 0; i < 12; i++) {
      if (this.tile.y - i >= 0) {
        map.ensureTile(this.tile.x, this.tile.y - i);
      }
    }
  }

  redo(map: TileMap): void {
    const t = map.ensureTile(this.tile.x, this.tile.y);
    t.objectNumber = this.newObjectNumber;
    for (let i = 0; i < 12; i++) {
      if (this.tile.y - i >= 0) {
        map.ensureTile(this.tile.x, this.tile.y - i);
      }
    }
  }
}

export class PastePassAction implements MapAction {
  tile: Point;
  private newPass: boolean;

  constructor(tile: Point, newPass: boolean) {
    this.tile = tile;
    this.newPass = newPass;
  }

  undo(map: TileMap): void {
    const t = map.ensureTile(this.tile.x, this.tile.y);
    t.passable = !this.newPass;
  }

  redo(map: TileMap): void {
    const t = map.ensureTile(this.tile.x, this.tile.y);
    t.passable = this.newPass;
  }
}

export class ResizeAction implements MapAction {
  tile: Point = { x: 0, y: 0 };
  private oldSize: Size;
  private newSize: Size;

  constructor(oldSize: Size, newSize: Size) {
    this.oldSize = oldSize;
    this.newSize = newSize;
  }

  undo(map: TileMap): void {
    map.resize(this.oldSize);
  }

  redo(map: TileMap): void {
    map.resize(this.newSize);
  }
}
