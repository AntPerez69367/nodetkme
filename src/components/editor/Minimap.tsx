import { useRef, useEffect, useCallback } from "react";
import { useEditorStore } from "@/state/EditorStore";
import type { MapCanvasHandle } from "./MapCanvas";

const MINIMAP_SIZE = 200;

interface Props {
  mapCanvasRef: React.RefObject<MapCanvasHandle | null>;
}

export function Minimap({ mapCanvasRef }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isMouseDown = useRef(false);

  const map = useEditorStore((s) => s.map);
  const renderer = useEditorStore((s) => s.renderer);
  const sizeModifier = useEditorStore((s) => s.sizeModifier);
  const renderVersion = useEditorStore((s) => s.renderVersion);
  const showTiles = useEditorStore((s) => s.showTiles);
  const showObjects = useEditorStore((s) => s.showObjects);

  // Compute minimap dimensions maintaining aspect ratio
  const mapPixelW = map.size.width * sizeModifier;
  const mapPixelH = map.size.height * sizeModifier;
  const aspect = mapPixelW / mapPixelH;
  let mmWidth: number;
  let mmHeight: number;
  if (aspect > 1) {
    mmWidth = MINIMAP_SIZE;
    mmHeight = Math.round(MINIMAP_SIZE / aspect);
  } else {
    mmHeight = MINIMAP_SIZE;
    mmWidth = Math.round(MINIMAP_SIZE * aspect);
  }

  // Render minimap
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = mmWidth;
    canvas.height = mmHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#006400";
    ctx.fillRect(0, 0, mmWidth, mmHeight);

    if (!showTiles && !showObjects) return;

    const scaleX = mmWidth / map.size.width;
    const scaleY = mmHeight / map.size.height;

    for (let y = 0; y < map.size.height; y++) {
      for (let x = 0; x < map.size.width; x++) {
        const tile = map.getTile(x, y);
        if (!tile) continue;
        const tileBitmap =
          showTiles && tile.tileNumber > 0
            ? renderer.getTileBitmap(tile.tileNumber)
            : null;
        if (tileBitmap) {
          ctx.drawImage(
            tileBitmap,
            Math.floor(x * scaleX),
            Math.floor(y * scaleY),
            Math.ceil(scaleX),
            Math.ceil(scaleY),
          );
        }
      }
    }
  }, [renderVersion, map, renderer, mmWidth, mmHeight, showTiles, showObjects, sizeModifier]);

  // Draw viewport rectangle
  const drawViewport = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const handle = mapCanvasRef.current;
    if (!handle) return;
    const { scrollLeft, scrollTop, clientWidth, clientHeight } =
      handle.getScrollInfo();

    const scaleX = mmWidth / mapPixelW;
    const scaleY = mmHeight / mapPixelH;

    const rx = scrollLeft * scaleX;
    const ry = scrollTop * scaleY;
    const rw = clientWidth * scaleX;
    const rh = clientHeight * scaleY;

    // Re-render the minimap then draw the rect on top
    // For performance we just draw the rect overlay
    ctx.strokeStyle = "#00ff00";
    ctx.lineWidth = 2;
    ctx.strokeRect(rx, ry, Math.min(rw, mmWidth - rx), Math.min(rh, mmHeight - ry));
  }, [mapCanvasRef, mmWidth, mmHeight, mapPixelW, mapPixelH]);

  // Refresh viewport rect periodically or on scroll
  useEffect(() => {
    drawViewport();
  });

  const navigateTo = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    const handle = mapCanvasRef.current;
    if (!canvas || !handle) return;

    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const { clientWidth, clientHeight } = handle.getScrollInfo();

    const mapX = (mx / mmWidth) * mapPixelW;
    const mapY = (my / mmHeight) * mapPixelH;

    handle.scrollTo(
      mapX - clientWidth / 2,
      mapY - clientHeight / 2,
    );
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    isMouseDown.current = true;
    navigateTo(e);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isMouseDown.current) navigateTo(e);
  };

  const handleMouseUp = () => {
    isMouseDown.current = false;
  };

  return (
    <div className="minimap">
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{ cursor: "crosshair", display: "block" }}
      />
    </div>
  );
}
