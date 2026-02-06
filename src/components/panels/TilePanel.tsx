import { useRef, useEffect, useState, useCallback } from "react";
import { useEditorStore } from "@/state/EditorStore";
import { SelectionType } from "@/core/types";

export function TilePanel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [findValue, setFindValue] = useState("");

  const renderer = useEditorStore((s) => s.renderer);
  const sizeModifier = useEditorStore((s) => s.sizeModifier);
  const assetsLoaded = useEditorStore((s) => s.assetsLoaded);
  const selection = useEditorStore((s) => s.selection);

  const tileMax = renderer.assets?.tileEpf.max ?? 0;

  // Compute layout
  const [panelSize, setPanelSize] = useState({ w: 280, h: 400 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const obs = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setPanelSize({
          w: entry.contentRect.width,
          h: entry.contentRect.height - 32, // subtract search bar height
        });
      }
    });
    obs.observe(container);
    return () => obs.disconnect();
  }, []);

  const cols = Math.max(1, Math.floor(panelSize.w / sizeModifier));
  const visibleRows = Math.floor(panelSize.h / sizeModifier);
  const totalRows = Math.ceil(tileMax / cols);
  const maxScroll = Math.max(0, totalRows - visibleRows);

  // Render tiles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !assetsLoaded) return;

    canvas.width = cols * sizeModifier;
    canvas.height = visibleRows * sizeModifier;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#006400";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let row = 0; row < visibleRows; row++) {
      for (let col = 0; col < cols; col++) {
        const tileNumber = (scrollOffset + row) * cols + col;
        if (tileNumber >= tileMax) continue;
        const bitmap = renderer.getTileBitmap(tileNumber);
        if (bitmap) {
          ctx.drawImage(bitmap, col * sizeModifier, row * sizeModifier);
        }
      }
    }

    // Draw selection highlights
    const selectedSet = new Set<number>();
    selection.tileSelection.forEach((tileNum) => selectedSet.add(tileNum));

    for (let row = 0; row < visibleRows; row++) {
      for (let col = 0; col < cols; col++) {
        const tileNumber = (scrollOffset + row) * cols + col;
        if (selectedSet.has(tileNumber)) {
          ctx.strokeStyle = "#ff0000";
          ctx.lineWidth = 2;
          ctx.strokeRect(
            col * sizeModifier + 1,
            row * sizeModifier + 1,
            sizeModifier - 2,
            sizeModifier - 2,
          );
        }
      }
    }
  }, [scrollOffset, cols, visibleRows, sizeModifier, tileMax, renderer, assetsLoaded, selection]);

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.stopPropagation();
      const delta = e.deltaY > 0 ? 1 : -1;
      setScrollOffset((prev) => Math.max(0, Math.min(maxScroll, prev + delta)));
    },
    [maxScroll],
  );

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const col = Math.floor((e.clientX - rect.left) / sizeModifier);
      const row = Math.floor((e.clientY - rect.top) / sizeModifier);
      const tileNumber = (scrollOffset + row) * cols + col;
      if (tileNumber >= tileMax || tileNumber < 0) return;

      if (!e.ctrlKey) {
        selection.clear();
      }
      selection.setTile(0, 0, tileNumber);
      selection.lastSelection = SelectionType.Tile;

      // Trigger re-render by bumping renderVersion (selection changed)
      useEditorStore.getState().mapChanged();
    },
    [scrollOffset, cols, sizeModifier, tileMax, selection],
  );

  const handleFind = () => {
    const num = parseInt(findValue, 10);
    if (isNaN(num) || num < 0 || num >= tileMax) return;
    const targetRow = Math.floor(num / cols);
    setScrollOffset(Math.min(targetRow, maxScroll));

    selection.clear();
    selection.setTile(0, 0, num);
    selection.lastSelection = SelectionType.Tile;
    useEditorStore.getState().mapChanged();
  };

  if (!assetsLoaded) {
    return (
      <div className="panel-empty">Load assets to browse tiles</div>
    );
  }

  return (
    <div ref={containerRef} className="tile-panel">
      <div className="panel-search">
        <input
          type="number"
          placeholder="Find tile #"
          value={findValue}
          onChange={(e) => setFindValue(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleFind()}
        />
        <button onClick={handleFind}>Go</button>
      </div>
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        onWheel={handleWheel}
        style={{ cursor: "pointer", display: "block" }}
      />
      <div className="panel-scroll-info">
        {scrollOffset}/{totalRows} rows | {tileMax} tiles
      </div>
    </div>
  );
}
