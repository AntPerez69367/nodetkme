import { useState } from "react";
import { Dialog } from "./Dialog";
import { useEditorStore } from "@/state/EditorStore";
import { splitMap } from "@/core/SplitJoin";
import { downloadBlob } from "@/utils/download";

interface SplitMapDialogProps {
  open: boolean;
  onClose: () => void;
}

export function SplitMapDialog({ open, onClose }: SplitMapDialogProps) {
  const [segmentSize, setSegmentSize] = useState(10);
  const [compressed, setCompressed] = useState(true);
  const [result, setResult] = useState<string | null>(null);

  const handleSplit = (e: React.FormEvent) => {
    e.preventDefault();
    if (segmentSize < 1 || segmentSize > 400) return;

    const map = useEditorStore.getState().map;
    const { manifestText, segments, xSegments, ySegments, manifest } =
      splitMap(map, segmentSize, compressed);

    const mapName = manifest.mapName;
    const ext = compressed ? ".cmps" : ".maps";

    // Download manifest
    downloadBlob(
      new Blob([manifestText], { type: "text/plain" }),
      mapName + ext,
    );

    // Download each segment
    for (const seg of segments) {
      downloadBlob(
        new Blob([seg.data], { type: "application/octet-stream" }),
        seg.name,
      );
    }

    setResult(
      `Split into ${xSegments}x${ySegments} segments (${segments.length} files). ` +
        `Each segment is ${segmentSize}x${segmentSize} tiles.`,
    );
  };

  const handleClose = () => {
    setResult(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} title="Split Map">
      {result ? (
        <div className="dialog-form">
          <p style={{ fontSize: 12 }}>{result}</p>
          <div className="dialog-actions">
            <button type="button" className="btn-primary" onClick={handleClose}>
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSplit} className="dialog-form">
          <div className="form-row">
            <label>Segment Size</label>
            <input
              type="number"
              min={1}
              max={400}
              value={segmentSize}
              onChange={(e) => setSegmentSize(Number(e.target.value))}
              autoFocus
            />
          </div>
          <label className="form-checkbox">
            <input
              type="checkbox"
              checked={compressed}
              onChange={(e) => setCompressed(e.target.checked)}
            />
            Compressed (.cmp)
          </label>
          <p className="dialog-hint">
            Downloads a manifest file and one map file per segment.
          </p>
          <div className="dialog-actions">
            <button type="submit" className="btn-primary">
              Split
            </button>
            <button type="button" onClick={handleClose}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
