import { useState, useEffect } from "react";
import { Dialog } from "./Dialog";

interface ResizeMapDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (width: number, height: number) => void;
  currentWidth: number;
  currentHeight: number;
}

export function ResizeMapDialog({
  open,
  onClose,
  onConfirm,
  currentWidth,
  currentHeight,
}: ResizeMapDialogProps) {
  const [width, setWidth] = useState(currentWidth);
  const [height, setHeight] = useState(currentHeight);

  useEffect(() => {
    if (open) {
      setWidth(currentWidth);
      setHeight(currentHeight);
    }
  }, [open, currentWidth, currentHeight]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (width >= 1 && width <= 400 && height >= 1 && height <= 400) {
      onConfirm(width, height);
      onClose();
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title="Resize Map">
      <form onSubmit={handleSubmit} className="dialog-form">
        <div className="form-row">
          <label>Width</label>
          <input
            type="number"
            min={1}
            max={400}
            value={width}
            onChange={(e) => setWidth(Number(e.target.value))}
            autoFocus
          />
        </div>
        <div className="form-row">
          <label>Height</label>
          <input
            type="number"
            min={1}
            max={400}
            value={height}
            onChange={(e) => setHeight(Number(e.target.value))}
          />
        </div>
        <p className="dialog-hint">
          Current: {currentWidth} x {currentHeight}
        </p>
        <div className="dialog-actions">
          <button type="submit" className="btn-primary">Resize</button>
          <button type="button" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Dialog>
  );
}
