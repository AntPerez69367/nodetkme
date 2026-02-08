import { useState } from "react";
import { FileText } from "lucide-react";
import { Dialog, DialogButtonPrimary, DialogButtonSecondary } from "./Dialog";
import styles from "./Dialog.module.css";

interface NewMapDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (width: number, height: number) => void;
}

export function NewMapDialog({ open, onClose, onConfirm }: NewMapDialogProps) {
  const [width, setWidth] = useState(256);
  const [height, setHeight] = useState(256);
  const [error, setError] = useState("");

  const handleConfirm = () => {
    if (width < 1 || width > 1024) {
      setError("Width must be between 1 and 1024");
      return;
    }
    if (height < 1 || height > 1024) {
      setError("Height must be between 1 and 1024");
      return;
    }
    onConfirm(width, height);
    onClose();
    setError("");
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="New Map"
      icon={<FileText />}
      footer={
        <>
          <DialogButtonSecondary onClick={onClose}>Cancel</DialogButtonSecondary>
          <DialogButtonPrimary onClick={handleConfirm}>Create</DialogButtonPrimary>
        </>
      }
    >
      <div className={styles.formGroup}>
        <label className={styles.formLabel}>Width (cells)</label>
        <input
          type="number"
          className={styles.formInput}
          value={width}
          onChange={(e) => setWidth(Number(e.target.value))}
          min={1}
          max={1024}
        />
      </div>

      <div className={styles.formGroup}>
        <label className={styles.formLabel}>Height (cells)</label>
        <input
          type="number"
          className={styles.formInput}
          value={height}
          onChange={(e) => setHeight(Number(e.target.value))}
          min={1}
          max={1024}
        />
      </div>

      {error && <div className={styles.formError}>{error}</div>}
    </Dialog>
  );
}
