import { type ReactNode } from "react";
import styles from "./AssetGrid.module.css";

interface AssetGridProps {
  items: Array<{
    id: number;
    thumbnail: string | ReactNode;
  }>;
  selectedId?: number | null;
  onSelect: (id: number) => void;
  thumbnailSize: number;
  emptyMessage?: string;
  onLoadAssets?: () => void;
}

export function AssetGrid({
  items,
  selectedId,
  onSelect,
  thumbnailSize,
  emptyMessage = "No assets loaded",
  onLoadAssets,
}: AssetGridProps) {
  if (items.length === 0) {
    return (
      <div className={styles.empty}>
        <p>{emptyMessage}</p>
        {onLoadAssets && (
          <button className={styles.emptyButton} onClick={onLoadAssets}>
            Load Assets
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={styles.grid}
      style={{ "--thumbnail-size": `${thumbnailSize}px` } as any}
    >
      {items.map((item) => (
        <div
          key={item.id}
          className={`${styles.item} ${selectedId === item.id ? styles.selected : ""}`}
          onClick={() => onSelect(item.id)}
        >
          {typeof item.thumbnail === "string" ? (
            <img
              src={item.thumbnail}
              alt={`Asset ${item.id}`}
              className={styles.thumbnail}
            />
          ) : (
            item.thumbnail
          )}
        </div>
      ))}
    </div>
  );
}
