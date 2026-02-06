import { useEditorStore } from "@/state/EditorStore";

export function StatusBar() {
  const focusedTile = useEditorStore((s) => s.focusedTile);
  const map = useEditorStore((s) => s.map);
  const statusText = useEditorStore((s) => s.statusText);

  let info = statusText;
  if (!info && focusedTile.x >= 0 && focusedTile.y >= 0) {
    const tile = map.getTile(focusedTile.x, focusedTile.y);
    if (tile) {
      info = `(${focusedTile.x}, ${focusedTile.y}) Tile: ${tile.tileNumber}  Object: ${tile.objectNumber}  Pass: ${tile.passable}`;
    } else {
      info = `(${focusedTile.x}, ${focusedTile.y}) Empty`;
    }
  }

  return (
    <div className="statusbar">
      <span>{info || "Ready"}</span>
      <span className="statusbar-right">
        {map.size.width}x{map.size.height}
        {map.isModified ? " [Modified]" : ""}
      </span>
    </div>
  );
}
