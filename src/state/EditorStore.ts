import { create } from "zustand";
import { TileMap } from "@/core/Map";
import { TileSelection } from "@/core/TileManager";
import { ImageRenderer, type RenderAssets } from "@/core/ImageRenderer";
import type { MapAction } from "@/core/MapActions";
import type { SizeModifier, ToolMode, Point } from "@/core/types";

const MAX_UNDO = 1000;
const PRUNE_COUNT = 100;

export interface EditorState {
  // Core state
  map: TileMap;
  mapPath: string | null;
  renderer: ImageRenderer;
  selection: TileSelection;

  // UI state
  toolMode: ToolMode;
  sizeModifier: SizeModifier;
  showGrid: boolean;
  showPass: boolean;
  showTiles: boolean;
  showObjects: boolean;
  isEditable: boolean;
  focusedTile: Point;
  statusText: string;
  statusMessage: string; // Alias for statusText for UI consistency
  assetsLoaded: boolean;
  renderVersion: number;
  selectedTile: number | null;
  selectedObject: number | null;

  // Undo/redo
  undoStack: MapAction[];
  redoStack: MapAction[];

  // Actions
  setMap: (map: TileMap, path?: string) => void;
  setToolMode: (mode: ToolMode) => void;
  setSizeModifier: (size: SizeModifier) => void;
  toggleGrid: () => void;
  togglePass: () => void;
  toggleShowTiles: () => void;
  toggleShowObjects: () => void;
  toggleEditable: () => void;
  setFocusedTile: (tile: Point) => void;
  setStatus: (text: string) => void;
  setAssets: (assets: RenderAssets) => void;
  setSelectedTile: (id: number | null) => void;
  setSelectedObject: (id: number | null) => void;
  setMapName: (name: string) => void;
  addUndoAction: (action: MapAction) => void;
  undo: () => void;
  redo: () => void;
  mapChanged: () => void;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  map: new TileMap(30, 20),
  mapPath: null,
  renderer: new ImageRenderer(),
  selection: new TileSelection(),
  toolMode: "paintTile",
  sizeModifier: 36,
  showGrid: false,
  showPass: false,
  showTiles: true,
  showObjects: true,
  isEditable: true,
  focusedTile: { x: -1, y: -1 },
  statusText: "",
  statusMessage: "",
  assetsLoaded: false,
  renderVersion: 0,
  selectedTile: null,
  selectedObject: null,
  undoStack: [],
  redoStack: [],

  setMap: (map, path) =>
    set({
      map,
      mapPath: path ?? null,
      isEditable: map.isEditable,
      undoStack: [],
      redoStack: [],
      renderVersion: get().renderVersion + 1,
    }),

  setToolMode: (mode) => set({ toolMode: mode }),

  setSizeModifier: (size) => {
    get().renderer.setSizeModifier(size);
    set((s) => ({
      sizeModifier: size,
      renderVersion: s.renderVersion + 1,
    }));
  },

  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
  togglePass: () => set((s) => ({ showPass: !s.showPass })),

  toggleShowTiles: () =>
    set((s) => ({
      showTiles: !s.showTiles,
      renderVersion: s.renderVersion + 1,
    })),

  toggleShowObjects: () =>
    set((s) => ({
      showObjects: !s.showObjects,
      renderVersion: s.renderVersion + 1,
    })),

  toggleEditable: () => {
    const newEditable = !get().isEditable;
    get().map.isEditable = newEditable;
    set({ isEditable: newEditable });
  },

  setFocusedTile: (tile) => set({ focusedTile: tile }),
  setStatus: (text) => set({ statusText: text, statusMessage: text }),

  setAssets: (assets) => {
    get().renderer.setAssets(assets);
    set((s) => ({
      assetsLoaded: true,
      renderVersion: s.renderVersion + 1,
    }));
  },

  setSelectedTile: (id) => set({ selectedTile: id }),
  setSelectedObject: (id) => set({ selectedObject: id }),
  setMapName: (name) => {
    get().map.name = name;
    set({ renderVersion: get().renderVersion + 1 });
  },

  addUndoAction: (action) =>
    set((s) => {
      let stack = [...s.undoStack, action];
      if (stack.length > MAX_UNDO) {
        stack = stack.slice(PRUNE_COUNT);
      }
      return { undoStack: stack, redoStack: [] };
    }),

  undo: () => {
    const { undoStack, map } = get();
    if (undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1]!;
    last.undo(map);
    map.isModified = true;
    set((s) => ({
      undoStack: s.undoStack.slice(0, -1),
      redoStack: [...s.redoStack, last],
      renderVersion: s.renderVersion + 1,
    }));
  },

  redo: () => {
    const { redoStack, map } = get();
    if (redoStack.length === 0) return;
    const last = redoStack[redoStack.length - 1]!;
    last.redo(map);
    map.isModified = true;
    set((s) => ({
      redoStack: s.redoStack.slice(0, -1),
      undoStack: [...s.undoStack, last],
      renderVersion: s.renderVersion + 1,
    }));
  },

  mapChanged: () => set((s) => ({ renderVersion: s.renderVersion + 1 })),
}));
