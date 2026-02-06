import { useRef, useEffect, useCallback } from "react";
import { useEditorStore } from "@/state/EditorStore";
import { useMapEditor } from "@/state/useMapEditor";
import type { Tile } from "@/core/types";

export interface MapCanvasHandle {
  scrollTo: (x: number, y: number) => void;
  getScrollInfo: () => {
    scrollLeft: number;
    scrollTop: number;
    clientWidth: number;
    clientHeight: number;
  };
}

interface Props {
  onScroll?: () => void;
  canvasRef?: React.RefObject<MapCanvasHandle | null>;
}

export function MapCanvas({ onScroll, canvasRef }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const isMouseDown = useRef(false);
  const isCopying = useRef(false);
  const copyStart = useRef({ x: -1, y: -1 });
  const lastPassToggled = useRef({ x: -1, y: -1 });

  const renderVersion = useEditorStore((s) => s.renderVersion);
  const map = useEditorStore((s) => s.map);
  const renderer = useEditorStore((s) => s.renderer);
  const sizeModifier = useEditorStore((s) => s.sizeModifier);
  const showTiles = useEditorStore((s) => s.showTiles);
  const showObjects = useEditorStore((s) => s.showObjects);
  const showGrid = useEditorStore((s) => s.showGrid);
  const showPass = useEditorStore((s) => s.showPass);
  const toolMode = useEditorStore((s) => s.toolMode);
  const isEditable = useEditorStore((s) => s.isEditable);
  const focusedTile = useEditorStore((s) => s.focusedTile);
  const setFocusedTile = useEditorStore((s) => s.setFocusedTile);

  const { paintTile, paintObject, togglePass, floodFill, fillAll, copyRegion } =
    useMapEditor();

  // Expose scroll control to parent
  useEffect(() => {
    if (!canvasRef) return;
    (canvasRef as React.MutableRefObject<MapCanvasHandle | null>).current = {
      scrollTo: (x, y) => {
        const c = containerRef.current;
        if (c) {
          c.scrollLeft = x;
          c.scrollTop = y;
        }
      },
      getScrollInfo: () => {
        const c = containerRef.current;
        return {
          scrollLeft: c?.scrollLeft ?? 0,
          scrollTop: c?.scrollTop ?? 0,
          clientWidth: c?.clientWidth ?? 0,
          clientHeight: c?.clientHeight ?? 0,
        };
      },
    };
  }, [canvasRef]);

  // Full map render
  useEffect(() => {
    const canvas = cvRef.current;
    if (!canvas) return;
    const { width, height } = map.size;
    const sz = sizeModifier;

    canvas.width = width * sz;
    canvas.height = height * sz;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Dark green background
    ctx.fillStyle = "#006400";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!showTiles && !showObjects) return;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const tile = map.getTile(x, y);
        const tileBitmap =
          tile && tile.tileNumber > 0
            ? renderer.getTileBitmap(tile.tileNumber)
            : null;

        // Gather tiles below for object rendering
        const tilesBelow: (Tile | null)[] = [];
        for (let i = 0; i < 12; i++) {
          tilesBelow.push(y + i < height ? map.getTile(x, y + i) : null);
        }
        const objectBitmap = renderer.renderObjects(tilesBelow);

        const rendered = renderer.renderFullTile(
          tileBitmap,
          objectBitmap,
          showTiles,
          showObjects,
        );
        if (rendered) {
          ctx.drawImage(rendered, x * sz, y * sz);
        }
      }
    }
  }, [renderVersion, map, renderer, sizeModifier, showTiles, showObjects]);

  // Overlay render (grid, pass, focused tile, copy rect)
  useEffect(() => {
    const canvas = cvRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // We need to re-render overlays on top of tiles.
    // To avoid a full re-render, we'd need a second canvas.
    // For now, the overlays are drawn as part of the main render cycle.
    // This effect just handles the overlay-only state changes.
  }, [showGrid, showPass, focusedTile]);

  // Combined overlay drawing after main render
  const drawOverlays = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      const { width, height } = map.size;
      const sz = sizeModifier;

      if (showGrid) {
        ctx.strokeStyle = "rgba(224, 255, 255, 0.3)";
        ctx.lineWidth = 1;
        for (let x = 0; x <= width; x++) {
          ctx.beginPath();
          ctx.moveTo(x * sz, 0);
          ctx.lineTo(x * sz, height * sz);
          ctx.stroke();
        }
        for (let y = 0; y <= height; y++) {
          ctx.beginPath();
          ctx.moveTo(0, y * sz);
          ctx.lineTo(width * sz, y * sz);
          ctx.stroke();
        }
      }

      if (showPass) {
        const inset = Math.floor((sz * 5) / 12);
        const dotSize = Math.max(1, Math.floor(sz / 6));
        for (let x = 0; x < width; x++) {
          for (let y = 0; y < height; y++) {
            const tile = map.getTile(x, y);
            const passable = tile?.passable ?? false;
            ctx.strokeStyle = passable ? "#00ff00" : "#ff0000";
            ctx.lineWidth = 2;
            ctx.strokeRect(x * sz + inset, y * sz + inset, dotSize, dotSize);
          }
        }
      }

      // Copy selection rectangle
      if (
        isCopying.current &&
        copyStart.current.x >= 0 &&
        focusedTile.x >= 0
      ) {
        ctx.strokeStyle = "#ffff00";
        ctx.lineWidth = 2;
        const x1 = Math.min(copyStart.current.x, focusedTile.x);
        const y1 = Math.min(copyStart.current.y, focusedTile.y);
        const x2 = Math.max(copyStart.current.x, focusedTile.x);
        const y2 = Math.max(copyStart.current.y, focusedTile.y);
        ctx.strokeRect(x1 * sz, y1 * sz, (x2 - x1 + 1) * sz, (y2 - y1 + 1) * sz);
      }
      // Focused tile highlight
      else if (
        focusedTile.x >= 0 &&
        focusedTile.y >= 0 &&
        focusedTile.x < width &&
        focusedTile.y < height
      ) {
        ctx.strokeStyle = "#00ff00";
        ctx.lineWidth = 2;
        ctx.strokeRect(
          focusedTile.x * sz,
          focusedTile.y * sz,
          sz,
          sz,
        );
      }
    },
    [map, sizeModifier, showGrid, showPass, focusedTile],
  );

  // Second pass: draw overlays using a separate canvas layered on top
  const overlayRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = overlayRef.current;
    if (!canvas) return;
    const { width, height } = map.size;
    const sz = sizeModifier;
    canvas.width = width * sz;
    canvas.height = height * sz;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawOverlays(ctx);
  }, [
    renderVersion,
    map,
    sizeModifier,
    showGrid,
    showPass,
    focusedTile,
    drawOverlays,
  ]);

  const getTileCoords = (e: React.MouseEvent): { x: number; y: number } | null => {
    const canvas = cvRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / sizeModifier);
    const y = Math.floor((e.clientY - rect.top) / sizeModifier);
    if (x < 0 || x >= map.size.width || y < 0 || y >= map.size.height)
      return null;
    return { x, y };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const coords = getTileCoords(e);
    if (!coords) return;

    // Copy mode with modifier keys
    if (e.ctrlKey || e.altKey || e.shiftKey) {
      copyStart.current = coords;
      isCopying.current = true;
      return;
    }

    if (!isEditable) return;
    isMouseDown.current = true;
    lastPassToggled.current = { x: -1, y: -1 };
    applyTool(coords.x, coords.y);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const coords = getTileCoords(e);
    if (!coords) return;

    if (coords.x !== focusedTile.x || coords.y !== focusedTile.y) {
      setFocusedTile(coords);
    }

    if (isMouseDown.current) {
      applyTool(coords.x, coords.y);
    }
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    isMouseDown.current = false;

    if (isCopying.current && copyStart.current.x >= 0 && focusedTile.x >= 0) {
      const copyObjects = e.altKey || e.shiftKey;
      const copyTiles = e.ctrlKey || e.shiftKey;
      copyRegion(
        copyStart.current.x,
        copyStart.current.y,
        focusedTile.x,
        focusedTile.y,
        copyTiles,
        copyObjects,
      );
    }

    isCopying.current = false;
    copyStart.current = { x: -1, y: -1 };
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    const coords = getTileCoords(e);
    if (!coords || !isEditable) return;

    const { selection } = useEditorStore.getState();
    if (selection.tileSelection.size !== 1) return;
    const replaceTile = selection.getTile(0, 0);
    if (replaceTile === undefined) return;

    if (e.ctrlKey) {
      fillAll(replaceTile);
    } else {
      floodFill(coords.x, coords.y, replaceTile);
    }
  };

  const applyTool = (x: number, y: number) => {
    if (showPass || toolMode === "togglePass") {
      if (lastPassToggled.current.x === x && lastPassToggled.current.y === y)
        return;
      lastPassToggled.current = { x, y };
      togglePass(x, y);
    } else if (toolMode === "paintTile") {
      paintTile(x, y);
    } else if (toolMode === "paintObject") {
      paintObject(x, y);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === "z") {
        e.preventDefault();
        useEditorStore.getState().undo();
      } else if (e.ctrlKey && e.key === "y") {
        e.preventDefault();
        useEditorStore.getState().redo();
      } else if (e.ctrlKey && e.key === "e") {
        e.preventDefault();
        useEditorStore.getState().toggleEditable();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // Scroll handling
  const handleWheel = (e: React.WheelEvent) => {
    const container = containerRef.current;
    if (!container) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? 45 : -45;
    if (e.ctrlKey) {
      container.scrollTop += delta;
    } else {
      container.scrollLeft += delta;
    }
    onScroll?.();
  };

  const handleScroll = () => {
    onScroll?.();
  };

  return (
    <div
      ref={containerRef}
      className="map-canvas-container"
      onScroll={handleScroll}
      onWheel={handleWheel}
    >
      <div className="map-canvas-wrapper" style={{ position: "relative" }}>
        <canvas ref={cvRef} style={{ display: "block" }} />
        <canvas
          ref={overlayRef}
          className="map-overlay-canvas"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => {
            isMouseDown.current = false;
            isCopying.current = false;
          }}
          onContextMenu={handleContextMenu}
        />
      </div>
    </div>
  );
}
