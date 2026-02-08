import { useState } from "react";
import {
  FileText,
  FolderOpen,
  Save,
  FileDown,
  Image,
  Scissors,
  Merge,
  Undo2,
  Redo2,
  Lock,
  LockOpen,
  Maximize2,
  Copy,
  CheckSquare,
  Eye,
  EyeOff,
  PaintBucket,
  Box,
  Hand,
  Package,
  Info,
  Loader2,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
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
import styles from "./Toolbar.module.css";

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
      <div className={styles.toolbar}>
        {/* Sidebar toggle */}
        <div className={styles.group}>
          <button
            className={styles.button}
            onClick={onToggleSidebar}
            data-tooltip={sidebarCollapsed ? "Show Sidebar" : "Hide Sidebar"}
          >
            {sidebarCollapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </button>
        </div>

        <div className={styles.separator} />

        {/* File operations */}
        <div className={styles.group}>
          <button
            className={styles.button}
            onClick={() => setShowNewMap(true)}
            data-tooltip="New Map"
          >
            <FileText />
          </button>
          <button
            className={styles.button}
            onClick={handleOpen}
            data-tooltip="Open Map"
          >
            <FolderOpen />
          </button>
          <button
            className={styles.button}
            onClick={() => handleSave(true)}
            data-tooltip="Save as .cmp"
          >
            <Save />
          </button>
          <button
            className={styles.button}
            onClick={() => handleSave(false)}
            data-tooltip="Save as .map"
          >
            <FileDown />
          </button>
          <button
            className={styles.button}
            onClick={handleSavePng}
            data-tooltip="Export as PNG"
          >
            <Image />
          </button>
          <button
            className={styles.button}
            onClick={() => setShowSplit(true)}
            data-tooltip="Split Map"
          >
            <Scissors />
          </button>
          <button
            className={styles.button}
            onClick={() => setShowJoin(true)}
            data-tooltip="Join Maps"
          >
            <Merge />
          </button>
        </div>

        <div className={styles.separator} />

        {/* Edit operations */}
        <div className={styles.group}>
          <button
            className={styles.button}
            onClick={undo}
            disabled={undoLen === 0}
            data-tooltip="Undo (Ctrl+Z)"
          >
            <Undo2 />
          </button>
          <button
            className={styles.button}
            onClick={redo}
            disabled={redoLen === 0}
            data-tooltip="Redo (Ctrl+Y)"
          >
            <Redo2 />
          </button>
          <button
            className={`${styles.button} ${isEditable ? styles.active : ""}`}
            onClick={toggleEditable}
            data-tooltip={isEditable ? "Lock Map (Ctrl+E)" : "Unlock Map (Ctrl+E)"}
          >
            {isEditable ? <LockOpen /> : <Lock />}
          </button>
          <button
            className={styles.button}
            onClick={() => setShowResize(true)}
            data-tooltip="Resize Map (Ctrl+R)"
          >
            <Maximize2 />
          </button>
          <button
            className={styles.button}
            onClick={() => setShowCopySection(true)}
            data-tooltip="Copy Section"
          >
            <Copy />
          </button>
          <button
            className={styles.button}
            onClick={() => setAllPass(true)}
            data-tooltip="Set All Passable"
          >
            <CheckSquare />
          </button>
        </div>

        <div className={styles.separator} />

        {/* View toggles */}
        <div className={styles.group}>
          <button
            className={`${styles.button} ${showGrid ? styles.active : ""}`}
            onClick={toggleGrid}
            data-tooltip="Toggle Grid"
          >
            {showGrid ? <Eye /> : <EyeOff />}
          </button>
          <button
            className={`${styles.button} ${showPass ? styles.active : ""}`}
            onClick={togglePass}
            data-tooltip="Toggle Passability"
          >
            {showPass ? <Eye /> : <EyeOff />}
          </button>
          <button
            className={`${styles.button} ${showTiles ? styles.active : ""}`}
            onClick={toggleShowTiles}
            data-tooltip="Toggle Tiles"
          >
            {showTiles ? <Eye /> : <EyeOff />}
          </button>
          <button
            className={`${styles.button} ${showObjects ? styles.active : ""}`}
            onClick={toggleShowObjects}
            data-tooltip="Toggle Objects"
          >
            {showObjects ? <Eye /> : <EyeOff />}
          </button>
        </div>

        <div className={styles.separator} />

        {/* Zoom levels */}
        <div className={styles.group}>
          {([24, 36, 48] as SizeModifier[]).map((s) => (
            <button
              key={s}
              className={`${styles.textButton} ${sizeModifier === s ? styles.active : ""}`}
              onClick={() => setSizeModifier(s)}
            >
              {s}x
            </button>
          ))}
        </div>

        <div className={styles.separator} />

        {/* Tool modes */}
        <div className={styles.group}>
          <button
            className={`${styles.button} ${toolMode === "paintTile" ? styles.active : ""}`}
            onClick={() => setToolMode("paintTile")}
            data-tooltip="Paint Tile"
          >
            <PaintBucket />
          </button>
          <button
            className={`${styles.button} ${toolMode === "paintObject" ? styles.active : ""}`}
            onClick={() => setToolMode("paintObject")}
            data-tooltip="Paint Object"
          >
            <Box />
          </button>
          <button
            className={`${styles.button} ${toolMode === "togglePass" ? styles.active : ""}`}
            onClick={() => setToolMode("togglePass")}
            data-tooltip="Toggle Passability"
          >
            <Hand />
          </button>
        </div>

        <div className={styles.separator} />

        {/* Assets & Help */}
        <div className={styles.group}>
          <button
            className={`${styles.button} ${status.state === "loading" ? styles.loadingButton : ""}`}
            onClick={handleLoadAssets}
            data-tooltip="Load Assets (EPF, PAL, TBL files)"
          >
            {status.state === "loading" ? <Loader2 /> : <Package />}
          </button>
          {status.state === "error" && (
            <span className={styles.errorText}>{status.error}</span>
          )}
          <button
            className={styles.button}
            onClick={() => setShowAbout(true)}
            data-tooltip="About"
          >
            <Info />
          </button>
        </div>

        <div className={styles.separator} />

        {/* Properties toggle */}
        <div className={styles.group}>
          <button
            className={styles.button}
            onClick={onToggleProperties}
            data-tooltip={propertiesCollapsed ? "Show Properties" : "Hide Properties"}
          >
            {propertiesCollapsed ? <ChevronUp /> : <ChevronDown />}
          </button>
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
        currentWidth={useEditorStore.getState().map.size.width}
        currentHeight={useEditorStore.getState().map.size.height}
      />
      <CopySectionDialog
        open={showCopySection}
        onClose={() => setShowCopySection(false)}
        onConfirm={handleCopySection}
        focusedX={useEditorStore.getState().focusedTile.x}
        focusedY={useEditorStore.getState().focusedTile.y}
        mapWidth={useEditorStore.getState().map.size.width}
        mapHeight={useEditorStore.getState().map.size.height}
      />
      <AboutDialog open={showAbout} onClose={() => setShowAbout(false)} />
      <SplitMapDialog open={showSplit} onClose={() => setShowSplit(false)} />
      <JoinMapDialog open={showJoin} onClose={() => setShowJoin(false)} />
    </>
  );
}
