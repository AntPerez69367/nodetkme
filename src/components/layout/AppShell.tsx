import { type ReactNode, useState, useRef, useEffect } from "react";
import { Toolbar } from "./Toolbar";
import { StatusBar } from "./StatusBar";
import styles from "./AppShell.module.css";

interface AppShellProps {
  leftPanel?: ReactNode;
  rightPanel?: ReactNode;
  children: ReactNode;
}

export function AppShell({ leftPanel, rightPanel, children }: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [propertiesCollapsed, setPropertiesCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(280);
  const [propertiesHeight, setPropertiesHeight] = useState(200);

  const sidebarRef = useRef<HTMLDivElement>(null);
  const propertiesRef = useRef<HTMLDivElement>(null);

  // Load persisted sizes from localStorage
  useEffect(() => {
    const savedSidebarWidth = localStorage.getItem('sidebar-width');
    const savedPropertiesHeight = localStorage.getItem('properties-height');
    const savedSidebarCollapsed = localStorage.getItem('sidebar-collapsed');
    const savedPropertiesCollapsed = localStorage.getItem('properties-collapsed');

    if (savedSidebarWidth) setSidebarWidth(Number(savedSidebarWidth));
    if (savedPropertiesHeight) setPropertiesHeight(Number(savedPropertiesHeight));
    if (savedSidebarCollapsed) setSidebarCollapsed(savedSidebarCollapsed === 'true');
    if (savedPropertiesCollapsed) setPropertiesCollapsed(savedPropertiesCollapsed === 'true');
  }, []);

  // Save to localStorage when changed
  useEffect(() => {
    localStorage.setItem('sidebar-width', String(sidebarWidth));
  }, [sidebarWidth]);

  useEffect(() => {
    localStorage.setItem('properties-height', String(propertiesHeight));
  }, [propertiesHeight]);

  useEffect(() => {
    localStorage.setItem('sidebar-collapsed', String(sidebarCollapsed));
  }, [sidebarCollapsed]);

  useEffect(() => {
    localStorage.setItem('properties-collapsed', String(propertiesCollapsed));
  }, [propertiesCollapsed]);

  return (
    <div className={`${styles.appShell} scanlines`}>
      <div className={styles.toolbar}>
        <Toolbar
          onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)}
          onToggleProperties={() => setPropertiesCollapsed(!propertiesCollapsed)}
          sidebarCollapsed={sidebarCollapsed}
          propertiesCollapsed={propertiesCollapsed}
        />
      </div>

      {leftPanel && (
        <div
          ref={sidebarRef}
          className={`${styles.sidebar} ${sidebarCollapsed ? styles.collapsed : ''}`}
          style={{ width: sidebarCollapsed ? 0 : sidebarWidth }}
        >
          {leftPanel}
        </div>
      )}

      <div className={styles.canvasContainer}>
        <div className={styles.canvasArea}>
          {children}
        </div>

        {rightPanel && (
          <div
            ref={propertiesRef}
            className={`${styles.propertiesPanel} ${propertiesCollapsed ? styles.collapsed : ''}`}
            style={{ height: propertiesCollapsed ? 0 : propertiesHeight }}
          >
            <div
              className={`${styles.resizeHandle} ${styles.resizeHandleHorizontal}`}
              onMouseDown={(e) => {
                e.preventDefault();
                const startY = e.clientY;
                const startHeight = propertiesHeight;

                const handleMouseMove = (e: MouseEvent) => {
                  const delta = startY - e.clientY;
                  const newHeight = Math.max(100, Math.min(500, startHeight + delta));
                  setPropertiesHeight(newHeight);
                };

                const handleMouseUp = () => {
                  document.removeEventListener('mousemove', handleMouseMove);
                  document.removeEventListener('mouseup', handleMouseUp);
                };

                document.addEventListener('mousemove', handleMouseMove);
                document.addEventListener('mouseup', handleMouseUp);
              }}
            />
            {rightPanel}
          </div>
        )}
      </div>

      <div className={styles.statusBar}>
        <StatusBar />
      </div>
    </div>
  );
}
