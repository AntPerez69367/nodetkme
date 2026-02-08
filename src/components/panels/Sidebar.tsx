import { useState, useMemo } from "react";
import { ChevronDown, Search } from "lucide-react";
import { AssetGrid } from "./AssetGrid";
import { useEditorStore } from "@/state/EditorStore";
import { useAssets } from "@/state/useAssets";
import styles from "./Sidebar.module.css";

type ThumbnailSize = 32 | 48 | 64;

export function Sidebar() {
  const [searchQuery, setSearchQuery] = useState("");
  const [thumbnailSize, setThumbnailSize] = useState<ThumbnailSize>(48);
  const [tilesExpanded, setTilesExpanded] = useState(true);
  const [objectsExpanded, setObjectsExpanded] = useState(true);

  const { tilesets, objectInfo } = useAssets();
  const selectedTile = useEditorStore((s) => s.selectedTile);
  const selectedObject = useEditorStore((s) => s.selectedObject);
  const setSelectedTile = useEditorStore((s) => s.setSelectedTile);
  const setSelectedObject = useEditorStore((s) => s.setSelectedObject);

  // Build tile items from tilesets
  const tileItems = useMemo(() => {
    const items: Array<{ id: number; thumbnail: string }> = [];
    // This is simplified - in reality you'd render tiles from loaded assets
    // For now, just create placeholder items
    for (let i = 0; i < 100; i++) {
      items.push({ id: i, thumbnail: "" });
    }
    return items;
  }, [tilesets]);

  // Build object items
  const objectItems = useMemo(() => {
    const items: Array<{ id: number; thumbnail: string }> = [];
    // This is simplified - in reality you'd render objects from loaded assets
    for (let i = 0; i < 50; i++) {
      items.push({ id: i, thumbnail: "" });
    }
    return items;
  }, [objectInfo]);

  // Filter by search query
  const filteredTiles = useMemo(() => {
    if (!searchQuery) return tileItems;
    const query = searchQuery.toLowerCase();
    return tileItems.filter((item) =>
      item.id.toString().includes(query)
    );
  }, [tileItems, searchQuery]);

  const filteredObjects = useMemo(() => {
    if (!searchQuery) return objectItems;
    const query = searchQuery.toLowerCase();
    return objectItems.filter((item) =>
      item.id.toString().includes(query)
    );
  }, [objectItems, searchQuery]);

  const handleLoadAssets = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.onchange = () => {
      if (input.files) {
        const { loadFromFiles } = useAssets.getState();
        loadFromFiles(input.files);
      }
    };
    input.click();
  };

  return (
    <div className={styles.sidebar}>
      <div className={styles.header}>
        <div className={styles.title}>
          <span>Assets</span>
        </div>

        <div style={{ position: "relative" }}>
          <Search
            style={{
              position: "absolute",
              left: "8px",
              top: "50%",
              transform: "translateY(-50%)",
              width: "16px",
              height: "16px",
              color: "var(--text-secondary)",
              pointerEvents: "none",
            }}
          />
          <input
            type="text"
            className={styles.search}
            placeholder="Search tiles and objects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: "32px" }}
          />
        </div>

        <div className={styles.viewSizeToggle}>
          {([32, 48, 64] as ThumbnailSize[]).map((size) => (
            <button
              key={size}
              className={`${styles.sizeButton} ${thumbnailSize === size ? styles.active : ""}`}
              onClick={() => setThumbnailSize(size)}
            >
              {size === 32 ? "S" : size === 48 ? "M" : "L"}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.content}>
        {/* Tiles section */}
        <div className={styles.section}>
          <div
            className={styles.sectionHeader}
            onClick={() => setTilesExpanded(!tilesExpanded)}
          >
            <div className={styles.sectionTitle}>
              <span>Tiles</span>
              <span className={styles.badge}>{filteredTiles.length}</span>
            </div>
            <ChevronDown
              className={`${styles.chevron} ${!tilesExpanded ? styles.collapsed : ""}`}
            />
          </div>
          <div
            className={`${styles.sectionContent} ${!tilesExpanded ? styles.collapsed : ""}`}
          >
            <AssetGrid
              items={filteredTiles}
              selectedId={selectedTile}
              onSelect={setSelectedTile}
              thumbnailSize={thumbnailSize}
              emptyMessage="Load assets to see tiles"
              onLoadAssets={handleLoadAssets}
            />
          </div>
        </div>

        {/* Objects section */}
        <div className={styles.section}>
          <div
            className={styles.sectionHeader}
            onClick={() => setObjectsExpanded(!objectsExpanded)}
          >
            <div className={styles.sectionTitle}>
              <span>Objects</span>
              <span className={styles.badge}>{filteredObjects.length}</span>
            </div>
            <ChevronDown
              className={`${styles.chevron} ${!objectsExpanded ? styles.collapsed : ""}`}
            />
          </div>
          <div
            className={`${styles.sectionContent} ${!objectsExpanded ? styles.collapsed : ""}`}
          >
            <AssetGrid
              items={filteredObjects}
              selectedId={selectedObject}
              onSelect={setSelectedObject}
              thumbnailSize={thumbnailSize}
              emptyMessage="Load assets to see objects"
              onLoadAssets={handleLoadAssets}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
