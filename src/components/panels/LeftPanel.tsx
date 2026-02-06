import { useState } from "react";
import { TilePanel } from "./TilePanel";
import { ObjectPanel } from "./ObjectPanel";

type Tab = "tiles" | "objects";

export function LeftPanel() {
  const [activeTab, setActiveTab] = useState<Tab>("tiles");

  return (
    <div className="left-panel-inner">
      <div className="panel-tabs">
        <button
          className={activeTab === "tiles" ? "active" : ""}
          onClick={() => setActiveTab("tiles")}
        >
          Tiles
        </button>
        <button
          className={activeTab === "objects" ? "active" : ""}
          onClick={() => setActiveTab("objects")}
        >
          Objects
        </button>
      </div>
      <div className="panel-content">
        {activeTab === "tiles" ? <TilePanel /> : <ObjectPanel />}
      </div>
    </div>
  );
}
