import { Dialog } from "./Dialog";

interface AboutDialogProps {
  open: boolean;
  onClose: () => void;
}

export function AboutDialog({ open, onClose }: AboutDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} title="About">
      <div className="about-content">
        <h2>NexusTK Map Editor</h2>
        <p className="about-version">v2.0 (Web)</p>
        <p>Browser-based map editor for NexusTK.</p>
        <p className="about-note">
          Based on Mithia Map Editor by{" "}
          <a
            href="https://github.com/mithia/mithiamapeditor"
            target="_blank"
            rel="noopener noreferrer"
          >
            Mithia
          </a>
        </p>
        <div className="about-shortcuts">
          <h3>Keyboard Shortcuts</h3>
          <div className="shortcut-row"><kbd>Ctrl+Z</kbd> Undo</div>
          <div className="shortcut-row"><kbd>Ctrl+Y</kbd> Redo</div>
          <div className="shortcut-row"><kbd>Ctrl+E</kbd> Toggle Editable</div>
          <div className="shortcut-row"><kbd>Right-click</kbd> Flood Fill</div>
          <div className="shortcut-row"><kbd>Ctrl+Right-click</kbd> Fill All</div>
          <div className="shortcut-row"><kbd>Ctrl+Drag</kbd> Copy Region</div>
        </div>
        <div className="dialog-actions">
          <button type="button" className="btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </Dialog>
  );
}
