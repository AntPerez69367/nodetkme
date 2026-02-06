import type { ReactNode } from "react";
import { Toolbar } from "./Toolbar";
import { StatusBar } from "./StatusBar";

interface AppShellProps {
  leftPanel?: ReactNode;
  rightPanel?: ReactNode;
  children: ReactNode;
}

export function AppShell({ leftPanel, rightPanel, children }: AppShellProps) {
  return (
    <div className="app-shell">
      <Toolbar />
      <div className="app-body">
        {leftPanel && <div className="app-left-panel">{leftPanel}</div>}
        <div className="app-canvas-area">{children}</div>
        {rightPanel && <div className="app-right-panel">{rightPanel}</div>}
      </div>
      <StatusBar />
    </div>
  );
}
