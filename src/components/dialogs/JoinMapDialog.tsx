import { useState } from "react";
import { Dialog } from "./Dialog";
import { parseManifest, joinMap } from "@/core/SplitJoin";
import { useEditorStore } from "@/state/EditorStore";

interface JoinMapDialogProps {
  open: boolean;
  onClose: () => void;
}

export function JoinMapDialog({ open, onClose }: JoinMapDialogProps) {
  const [status, setStatus] = useState("");

  const handleSelectFiles = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.accept = ".maps,.cmps,.map,.cmp";
    input.onchange = async () => {
      if (!input.files || input.files.length === 0) return;
      try {
        await processFiles(input.files);
      } catch (err) {
        setStatus(`Error: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
    input.click();
  };

  const processFiles = async (files: FileList) => {
    // Find the manifest file (.maps or .cmps)
    let manifestFile: File | null = null;
    const segmentFiles = new Map<string, ArrayBuffer>();

    for (const file of files) {
      const lower = file.name.toLowerCase();
      if (lower.endsWith(".maps") || lower.endsWith(".cmps")) {
        manifestFile = file;
      } else {
        const buffer = await file.arrayBuffer();
        segmentFiles.set(file.name, buffer);
      }
    }

    if (!manifestFile) {
      setStatus("No manifest file (.maps/.cmps) found in selection.");
      return;
    }

    const manifestText = await manifestFile.text();
    const manifest = parseManifest(manifestText);

    if (segmentFiles.size === 0) {
      setStatus("No segment files (.map/.cmp) found in selection.");
      return;
    }

    const map = joinMap(manifest, segmentFiles);

    useEditorStore.getState().setMap(map, manifest.mapName);
    setStatus(
      `Joined "${manifest.mapName}" (${manifest.mapWidth}x${manifest.mapHeight}) ` +
        `from ${segmentFiles.size} segments.`,
    );
  };

  const handleClose = () => {
    setStatus("");
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} title="Join Map">
      <div className="dialog-form">
        <p style={{ fontSize: 12 }}>
          Select the manifest file (.maps/.cmps) and all segment files at once.
        </p>
        <div className="dialog-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={handleSelectFiles}
          >
            Select Files
          </button>
          <button type="button" onClick={handleClose}>
            Cancel
          </button>
        </div>
        {status && (
          <p
            style={{ fontSize: 12 }}
            className={status.startsWith("Error") ? "dialog-error" : "dialog-hint"}
          >
            {status}
          </p>
        )}
      </div>
    </Dialog>
  );
}
