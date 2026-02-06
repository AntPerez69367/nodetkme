import { useEditorStore } from "@/state/EditorStore";

export function PropertiesPanel() {
  const focusedTile = useEditorStore((s) => s.focusedTile);
  const map = useEditorStore((s) => s.map);

  const tile =
    focusedTile.x >= 0 && focusedTile.y >= 0
      ? map.getTile(focusedTile.x, focusedTile.y)
      : null;

  return (
    <div className="properties-panel">
      <h3>Properties</h3>
      <div className="properties-section">
        <h4>Map</h4>
        <div className="prop-row">
          <span>Name</span>
          <span>{map.name}</span>
        </div>
        <div className="prop-row">
          <span>Size</span>
          <span>{map.size.width} x {map.size.height}</span>
        </div>
        <div className="prop-row">
          <span>Passable</span>
          <span>{map.totalPassable}</span>
        </div>
        <div className="prop-row">
          <span>Not Passable</span>
          <span>{map.totalNotPassable}</span>
        </div>
      </div>
      {tile && (
        <div className="properties-section">
          <h4>Tile ({focusedTile.x}, {focusedTile.y})</h4>
          <div className="prop-row">
            <span>Tile #</span>
            <span>{tile.tileNumber}</span>
          </div>
          <div className="prop-row">
            <span>Object #</span>
            <span>{tile.objectNumber}</span>
          </div>
          <div className="prop-row">
            <span>Passable</span>
            <span>{tile.passable ? "Yes" : "No"}</span>
          </div>
        </div>
      )}
    </div>
  );
}
