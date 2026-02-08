import { useState } from "react";
import { useEditorStore } from "@/state/EditorStore";
import styles from "./PropertiesPanel.module.css";

type Tab = "cell" | "selection" | "map";

export function PropertiesPanel() {
  const [activeTab, setActiveTab] = useState<Tab>("cell");

  const map = useEditorStore((s) => s.map);
  const focusedTile = useEditorStore((s) => s.focusedTile);
  const selectedTile = useEditorStore((s) => s.selectedTile);
  const selectedObject = useEditorStore((s) => s.selectedObject);
  const setMapName = useEditorStore((s) => s.setMapName);

  // Get cell data at focused position
  const cellData = map.getTile(focusedTile.x, focusedTile.y);

  return (
    <div className={styles.panel}>
      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === "cell" ? styles.active : ""}`}
          onClick={() => setActiveTab("cell")}
        >
          Cell Info
        </button>
        <button
          className={`${styles.tab} ${activeTab === "selection" ? styles.active : ""}`}
          onClick={() => setActiveTab("selection")}
        >
          Selection
        </button>
        <button
          className={`${styles.tab} ${activeTab === "map" ? styles.active : ""}`}
          onClick={() => setActiveTab("map")}
        >
          Map Info
        </button>
      </div>

      <div className={styles.content}>
        {activeTab === "cell" && (
          <div className={styles.grid}>
            <span className={styles.label}>Position:</span>
            <span className={styles.value}>
              ({focusedTile.x}, {focusedTile.y})
            </span>

            <span className={styles.label}>Tile ID:</span>
            <span className={styles.value}>
              {cellData?.tileNumber ?? "—"}
            </span>

            <span className={styles.label}>Object ID:</span>
            <span className={styles.value}>
              {cellData?.objectNumber ?? "—"}
            </span>

            <span className={styles.label}>Passable:</span>
            <span className={styles.value}>
              {cellData?.passable ? "Yes" : "No"}
            </span>
          </div>
        )}

        {activeTab === "selection" && (
          <div className={styles.grid}>
            {selectedTile !== null ? (
              <>
                <span className={styles.label}>Type:</span>
                <span className={styles.value}>Tile</span>

                <span className={styles.label}>ID:</span>
                <span className={styles.value}>{selectedTile}</span>

                <span className={styles.label}>Preview:</span>
                <div className={styles.thumbnail}>
                  {/* Tile thumbnail would render here */}
                </div>
              </>
            ) : selectedObject !== null ? (
              <>
                <span className={styles.label}>Type:</span>
                <span className={styles.value}>Object</span>

                <span className={styles.label}>ID:</span>
                <span className={styles.value}>{selectedObject}</span>

                <span className={styles.label}>Preview:</span>
                <div className={styles.thumbnail}>
                  {/* Object thumbnail would render here */}
                </div>
              </>
            ) : (
              <span className={styles.label}>No selection</span>
            )}
          </div>
        )}

        {activeTab === "map" && (
          <div className={styles.grid}>
            <span className={styles.label}>Name:</span>
            <input
              type="text"
              className={styles.editableValue}
              value={map.name}
              onChange={(e) => setMapName(e.target.value)}
            />

            <span className={styles.label}>Dimensions:</span>
            <span className={styles.value}>
              {map.size.width} × {map.size.height}
            </span>

            <span className={styles.label}>Total Cells:</span>
            <span className={styles.value}>
              {map.size.width * map.size.height}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
