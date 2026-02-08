import { AppShell } from "@/components/layout/AppShell";
import { Sidebar } from "@/components/panels/Sidebar";
import { PropertiesPanel } from "@/components/panels/PropertiesPanel";
import { MapCanvas } from "@/components/editor/MapCanvas";

export function App() {
  return (
    <AppShell
      leftPanel={<Sidebar />}
      rightPanel={<PropertiesPanel />}
    >
      <MapCanvas />
    </AppShell>
  );
}
