import { useState, useEffect } from "react";
import { Dialog } from "./Dialog";

export interface CopySectionResult {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  copyTiles: boolean;
  copyObjects: boolean;
  copyPass: boolean;
}

interface CopySectionDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (result: CopySectionResult) => void;
  focusedX: number;
  focusedY: number;
  mapWidth: number;
  mapHeight: number;
}

export function CopySectionDialog({
  open,
  onClose,
  onConfirm,
  focusedX,
  focusedY,
  mapWidth,
  mapHeight,
}: CopySectionDialogProps) {
  const [x1, setX1] = useState(0);
  const [y1, setY1] = useState(0);
  const [x2, setX2] = useState(0);
  const [y2, setY2] = useState(0);
  const [copyTiles, setCopyTiles] = useState(true);
  const [copyObjects, setCopyObjects] = useState(true);
  const [copyPass, setCopyPass] = useState(false);

  useEffect(() => {
    if (open) {
      const fx = Math.max(0, focusedX);
      const fy = Math.max(0, focusedY);
      setX1(fx);
      setY1(fy);
      setX2(Math.min(fx + 1, mapWidth - 1));
      setY2(Math.min(fy + 1, mapHeight - 1));
    }
  }, [open, focusedX, focusedY, mapWidth, mapHeight]);

  const valid = x2 >= x1 && y2 >= y1 && (copyTiles || copyObjects || copyPass);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onConfirm({ x1, y1, x2, y2, copyTiles, copyObjects, copyPass });
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} title="Copy Section">
      <form onSubmit={handleSubmit} className="dialog-form">
        <fieldset className="form-fieldset">
          <legend>Upper-Left</legend>
          <div className="form-row">
            <label>X</label>
            <input
              type="number"
              min={0}
              max={mapWidth - 1}
              value={x1}
              onChange={(e) => setX1(Number(e.target.value))}
            />
          </div>
          <div className="form-row">
            <label>Y</label>
            <input
              type="number"
              min={0}
              max={mapHeight - 1}
              value={y1}
              onChange={(e) => setY1(Number(e.target.value))}
            />
          </div>
        </fieldset>

        <fieldset className="form-fieldset">
          <legend>Lower-Right</legend>
          <div className="form-row">
            <label>X</label>
            <input
              type="number"
              min={0}
              max={mapWidth - 1}
              value={x2}
              onChange={(e) => setX2(Number(e.target.value))}
            />
          </div>
          <div className="form-row">
            <label>Y</label>
            <input
              type="number"
              min={0}
              max={mapHeight - 1}
              value={y2}
              onChange={(e) => setY2(Number(e.target.value))}
            />
          </div>
        </fieldset>

        <fieldset className="form-fieldset">
          <legend>Options</legend>
          <label className="form-checkbox">
            <input
              type="checkbox"
              checked={copyTiles}
              onChange={(e) => setCopyTiles(e.target.checked)}
            />
            Copy Tiles
          </label>
          <label className="form-checkbox">
            <input
              type="checkbox"
              checked={copyObjects}
              onChange={(e) => setCopyObjects(e.target.checked)}
            />
            Copy Objects
          </label>
          <label className="form-checkbox">
            <input
              type="checkbox"
              checked={copyPass}
              onChange={(e) => setCopyPass(e.target.checked)}
            />
            Copy Passability
          </label>
        </fieldset>

        {!valid && x2 < x1 && (
          <p className="dialog-error">Lower-right X must be &ge; upper-left X</p>
        )}
        {!valid && y2 < y1 && (
          <p className="dialog-error">Lower-right Y must be &ge; upper-left Y</p>
        )}

        <div className="dialog-actions">
          <button type="submit" className="btn-primary" disabled={!valid}>
            Copy
          </button>
          <button type="button" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Dialog>
  );
}
