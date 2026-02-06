import { useRef, useEffect, useState, useCallback } from "react";
import { useEditorStore } from "@/state/EditorStore";
import { SelectionType } from "@/core/types";

const GRID_COLS = 12;
const GRID_ROWS = 12;

export function ObjectPanel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [findValue, setFindValue] = useState("");

  const renderer = useEditorStore((s) => s.renderer);
  const sizeModifier = useEditorStore((s) => s.sizeModifier);
  const assetsLoaded = useEditorStore((s) => s.assetsLoaded);
  const selection = useEditorStore((s) => s.selection);

  const objectInfos = renderer.assets?.objectInfos;
  const objectMax = objectInfos?.length ?? 0;
  const maxScroll = Math.max(0, Math.floor(objectMax / GRID_COLS) - 1);

  const getObjectNumber = (col: number) => scrollOffset * GRID_COLS + col;

  // Render objects
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !assetsLoaded || !objectInfos) return;

    const sz = sizeModifier;
    canvas.width = GRID_COLS * sz;
    canvas.height = GRID_ROWS * sz;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#006400";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let col = 0; col < GRID_COLS; col++) {
      const objIdx = getObjectNumber(col);
      if (objIdx <= 0 || objIdx >= objectMax) continue;

      const info = objectInfos[objIdx]!;
      const objHeight = info.indices.length;

      for (let row = 0; row < GRID_ROWS; row++) {
        if (GRID_ROWS - 1 - row >= objHeight) continue;
        const frameIdx = info.indices[(row + objHeight) % GRID_ROWS];
        if (frameIdx === undefined) continue;
        const bitmap = renderer.getObjectBitmap(frameIdx);
        if (bitmap) {
          ctx.drawImage(bitmap, col * sz, row * sz);
        }
      }
    }

    // Draw selection highlights
    const selectedSet = new Set<number>();
    selection.objectSelection.forEach((objNum) => selectedSet.add(objNum));

    for (let col = 0; col < GRID_COLS; col++) {
      const objIdx = getObjectNumber(col);
      if (selectedSet.has(objIdx) && objIdx < objectMax) {
        const info = objectInfos[objIdx]!;
        const objHeight = Math.max(1, info.indices.length);
        ctx.strokeStyle = "#ff0000";
        ctx.lineWidth = 2;
        ctx.strokeRect(
          col * sz + 1,
          (GRID_ROWS - objHeight) * sz + 1,
          sz - 2,
          objHeight * sz - 2,
        );
      }
    }
  }, [scrollOffset, sizeModifier, objectMax, renderer, assetsLoaded, objectInfos, selection]);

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
      if (col < 0 || col >= GRID_COLS) return;
      const objIdx = getObjectNumber(col);
      if (objIdx <= 0 || objIdx >= objectMax) return;

      if (!e.ctrlKey) {
        selection.clear();
      }
      selection.setObject(0, 0, objIdx);
      selection.lastSelection = SelectionType.Object;
      useEditorStore.getState().mapChanged();
    },
    [scrollOffset, sizeModifier, objectMax, selection],
  );

  const handleFind = () => {
    const num = parseInt(findValue, 10);
    if (isNaN(num) || num < 0 || num >= objectMax) return;
    const targetScroll = Math.floor(num / GRID_COLS);
    setScrollOffset(Math.min(targetScroll, maxScroll));

    selection.clear();
    selection.setObject(0, 0, num);
    selection.lastSelection = SelectionType.Object;
    useEditorStore.getState().mapChanged();
  };

  if (!assetsLoaded) {
    return (
      <div className="panel-empty">Load assets to browse objects</div>
    );
  }

  return (
    <div className="object-panel">
      <div className="panel-search">
        <input
          type="number"
          placeholder="Find object #"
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
        {scrollOffset * GRID_COLS}-{scrollOffset * GRID_COLS + GRID_COLS - 1} | {objectMax} objects
      </div>
    </div>
  );
}
