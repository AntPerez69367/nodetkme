import { useState } from "react";
import { Dialog } from "./Dialog";

interface NewMapDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (width: number, height: number) => void;
}

export function NewMapDialog({ open, onClose, onConfirm }: NewMapDialogProps) {
  const [width, setWidth] = useState(30);
  const [height, setHeight] = useState(20);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (width >= 1 && width <= 400 && height >= 1 && height <= 400) {
      onConfirm(width, height);
      onClose();
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title="New Map">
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
        <div className="dialog-actions">
          <button type="submit" className="btn-primary">Create</button>
          <button type="button" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Dialog>
  );
}
