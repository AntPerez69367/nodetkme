import { useState } from "react";
import { useEditorStore } from "@/state/EditorStore";
import { useMapEditor } from "@/state/useMapEditor";
import { useAssets } from "@/state/useAssets";
import { downloadBlob } from "@/utils/download";
import { NewMapDialog } from "@/components/dialogs/NewMapDialog";
import { ResizeMapDialog } from "@/components/dialogs/ResizeMapDialog";
import {
  CopySectionDialog,
  type CopySectionResult,
} from "@/components/dialogs/CopySectionDialog";
import { AboutDialog } from "@/components/dialogs/AboutDialog";
import { SplitMapDialog } from "@/components/dialogs/SplitMapDialog";
import { JoinMapDialog } from "@/components/dialogs/JoinMapDialog";
import type { SizeModifier, ToolMode } from "@/core/types";

interface ToolbarProps {
  onToggleSidebar?: () => void;
  onToggleProperties?: () => void;
  sidebarCollapsed?: boolean;
  propertiesCollapsed?: boolean;
}

export function Toolbar({
  onToggleSidebar,
  onToggleProperties,
  sidebarCollapsed,
  propertiesCollapsed,
}: ToolbarProps = {}) {
  const toolMode = useEditorStore((s) => s.toolMode);
  const sizeModifier = useEditorStore((s) => s.sizeModifier);
  const showGrid = useEditorStore((s) => s.showGrid);
  const showPass = useEditorStore((s) => s.showPass);
  const showTiles = useEditorStore((s) => s.showTiles);
  const showObjects = useEditorStore((s) => s.showObjects);
  const isEditable = useEditorStore((s) => s.isEditable);
  const undoLen = useEditorStore((s) => s.undoStack.length);
  const redoLen = useEditorStore((s) => s.redoStack.length);
  const mapName = useEditorStore((s) => s.map.name);
  const mapWidth = useEditorStore((s) => s.map.size.width);
  const mapHeight = useEditorStore((s) => s.map.size.height);
  const focusedTile = useEditorStore((s) => s.focusedTile);

  const setToolMode = useEditorStore((s) => s.setToolMode);
  const setSizeModifier = useEditorStore((s) => s.setSizeModifier);
  const toggleGrid = useEditorStore((s) => s.toggleGrid);
  const togglePass = useEditorStore((s) => s.togglePass);
  const toggleShowTiles = useEditorStore((s) => s.toggleShowTiles);
  const toggleShowObjects = useEditorStore((s) => s.toggleShowObjects);
  const toggleEditable = useEditorStore((s) => s.toggleEditable);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);

  const {
    newMap,
    openMap,
    saveMap,
    resizeMap,
    copySectionToSelection,
    setAllPass,
    renderMapToPng,
  } = useMapEditor();
  const { status, loadFromFiles } = useAssets();

  const [showNewMap, setShowNewMap] = useState(false);
  const [showResize, setShowResize] = useState(false);
  const [showCopySection, setShowCopySection] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showSplit, setShowSplit] = useState(false);
  const [showJoin, setShowJoin] = useState(false);

  const handleOpen = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".map,.cmp";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (file) await openMap(file);
    };
    input.click();
  };

  const handleSave = (compressed: boolean) => {
    const blob = saveMap(compressed);
    const ext = compressed ? ".cmp" : ".map";
    const name = (mapName || "map") + ext;
    downloadBlob(blob, name);
  };

  const handleSavePng = async () => {
    const blob = await renderMapToPng();
    const name = (mapName || "map") + ".png";
    downloadBlob(blob, name);
  };

  const handleLoadAssets = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.onchange = () => {
      if (input.files) loadFromFiles(input.files);
    };
    input.click();
  };

  const handleCopySection = (result: CopySectionResult) => {
    copySectionToSelection(
      result.x1,
      result.y1,
      result.x2,
      result.y2,
      result.copyTiles,
      result.copyObjects,
      result.copyPass,
    );
    useEditorStore.getState().setStatus(
      `Copied section (${result.x1},${result.y1})-(${result.x2},${result.y2})`,
    );
  };

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-group">
          <button onClick={() => setShowNewMap(true)} title="New Map">New</button>
          <button onClick={handleOpen} title="Open Map">Open</button>
          <button onClick={() => handleSave(true)} title="Save as .cmp">Save</button>
          <button onClick={() => handleSave(false)} title="Save as .map">Save .map</button>
          <button onClick={handleSavePng} title="Save as PNG">PNG</button>
          <button onClick={() => setShowSplit(true)} title="Split Map">Split</button>
          <button onClick={() => setShowJoin(true)} title="Join Map">Join</button>
        </div>

        <div className="toolbar-separator" />

        <div className="toolbar-group">
          <button onClick={handleLoadAssets} title="Load game assets (EPF, PAL, TBL files)">
            {status.state === "loading" ? status.message : "Load Assets"}
          </button>
          {status.state === "error" && (
            <span className="toolbar-error">{status.error}</span>
          )}
        </div>

        <div className="toolbar-separator" />

        <div className="toolbar-group">
          <button onClick={undo} disabled={undoLen === 0} title="Undo (Ctrl+Z)">
            Undo
          </button>
          <button onClick={redo} disabled={redoLen === 0} title="Redo (Ctrl+Y)">
            Redo
          </button>
        </div>

        <div className="toolbar-separator" />

        <div className="toolbar-group">
          <button
            onClick={toggleEditable}
            className={isEditable ? "active" : ""}
            title="Toggle Editable (Ctrl+E)"
          >
            {isEditable ? "Editable" : "Locked"}
          </button>
          <button onClick={() => setShowResize(true)} title="Resize Map (Ctrl+R)">
            Resize
          </button>
          <button onClick={() => setShowCopySection(true)} title="Copy Section">
            Copy Section
          </button>
          <button onClick={() => setAllPass(true)} title="Enable All Passable">
            All Pass
          </button>
        </div>

        <div className="toolbar-separator" />

        <div className="toolbar-group">
          <button onClick={toggleGrid} className={showGrid ? "active" : ""}>Grid</button>
          <button onClick={togglePass} className={showPass ? "active" : ""}>Pass</button>
          <button onClick={toggleShowTiles} className={showTiles ? "active" : ""}>Tiles</button>
          <button onClick={toggleShowObjects} className={showObjects ? "active" : ""}>Objects</button>
        </div>

        <div className="toolbar-separator" />

        <div className="toolbar-group">
          {([24, 36, 48] as SizeModifier[]).map((s) => (
            <button
              key={s}
              onClick={() => setSizeModifier(s)}
              className={sizeModifier === s ? "active" : ""}
            >
              {s}x
            </button>
          ))}
        </div>

        <div className="toolbar-separator" />

        <div className="toolbar-group">
          {(
            [
              ["paintTile", "Tile"],
              ["paintObject", "Object"],
              ["togglePass", "Pass"],
            ] as [ToolMode, string][]
          ).map(([mode, label]) => (
            <button
              key={mode}
              onClick={() => setToolMode(mode)}
              className={toolMode === mode ? "active" : ""}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="toolbar-separator" />

        <div className="toolbar-group">
          <button onClick={() => setShowAbout(true)}>About</button>
        </div>
      </div>

      <NewMapDialog
        open={showNewMap}
        onClose={() => setShowNewMap(false)}
        onConfirm={(w, h) => newMap(w, h)}
      />
      <ResizeMapDialog
        open={showResize}
        onClose={() => setShowResize(false)}
        onConfirm={(w, h) => resizeMap({ width: w, height: h })}
        currentWidth={mapWidth}
        currentHeight={mapHeight}
      />
      <CopySectionDialog
        open={showCopySection}
        onClose={() => setShowCopySection(false)}
        onConfirm={handleCopySection}
        focusedX={focusedTile.x}
        focusedY={focusedTile.y}
        mapWidth={mapWidth}
        mapHeight={mapHeight}
      />
      <AboutDialog open={showAbout} onClose={() => setShowAbout(false)} />
      <SplitMapDialog open={showSplit} onClose={() => setShowSplit(false)} />
      <JoinMapDialog open={showJoin} onClose={() => setShowJoin(false)} />
    </>
  );
}
