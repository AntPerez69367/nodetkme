import { Lock, LockOpen, ZoomIn } from "lucide-react";
import { useEditorStore } from "@/state/EditorStore";
import styles from "./StatusBar.module.css";

export function StatusBar() {
  const map = useEditorStore((s) => s.map);
  const focusedTile = useEditorStore((s) => s.focusedTile);
  const toolMode = useEditorStore((s) => s.toolMode);
  const sizeModifier = useEditorStore((s) => s.sizeModifier);
  const isEditable = useEditorStore((s) => s.isEditable);
  const statusMessage = useEditorStore((s) => s.statusMessage);

  const toolModeLabels: Record<typeof toolMode, string> = {
    paintTile: "Paint Tile",
    paintObject: "Paint Object",
    togglePass: "Toggle Pass",
    copyTile: "Copy Tile",
    copyObject: "Copy Object",
    copyBoth: "Copy Both",
    floodFill: "Flood Fill",
    fillAll: "Fill All",
  };

  return (
    <div className={styles.statusBar}>
      <div className={styles.section}>
        <div className={styles.item}>
          <span>{toolModeLabels[toolMode]}</span>
        </div>
        <div className={`${styles.item} ${styles.monospace}`}>
          <span>X: {focusedTile.x}</span>
          <span>Y: {focusedTile.y}</span>
        </div>
      </div>

      <div className={styles.section}>
        {statusMessage && <span className={styles.status}>{statusMessage}</span>}
        <div className={`${styles.item} ${styles.monospace}`}>
          <span>{map.size.width} × {map.size.height}</span>
        </div>
      </div>

      <div className={styles.section}>
        <div className={`${styles.item} ${styles.monospace}`}>
          <ZoomIn className={styles.icon} />
          <span>{sizeModifier}x</span>
        </div>
        <div className={`${styles.item} ${isEditable ? styles.active : ""}`}>
          {isEditable ? (
            <>
              <LockOpen className={styles.icon} />
              <span>Editable</span>
            </>
          ) : (
            <>
              <Lock className={styles.icon} />
              <span>Locked</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
