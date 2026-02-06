import { useRef, useCallback } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { MapCanvas, type MapCanvasHandle } from "@/components/editor/MapCanvas";
import { Minimap } from "@/components/editor/Minimap";
import { LeftPanel } from "@/components/panels/LeftPanel";
import { PropertiesPanel } from "@/components/panels/PropertiesPanel";
import "./App.css";

export function App() {
  const mapCanvasRef = useRef<MapCanvasHandle | null>(null);
  const minimapKey = useRef(0);

  const handleScroll = useCallback(() => {
    minimapKey.current++;
  }, []);

  return (
    <AppShell
      leftPanel={<LeftPanel />}
      rightPanel={
        <>
          <Minimap mapCanvasRef={mapCanvasRef} />
          <PropertiesPanel />
        </>
      }
    >
      <MapCanvas canvasRef={mapCanvasRef} onScroll={handleScroll} />
    </AppShell>
  );
}
