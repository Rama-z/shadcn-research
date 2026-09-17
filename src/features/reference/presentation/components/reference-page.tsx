import { useMemo, useState } from "react";

import { RangePickers } from "@/components/composite/range-picker";
import { Separator } from "@/components/ui/separator";

import { ConfigurationManagement } from "./configuration-management";
import { IntegratedCam } from "./integrated-cam";

type TabKey = "integratedCam" | "configurationManagement";

export default function ReferencePage() {
  const [activeTab, setActiveTab] = useState<TabKey>("integratedCam");
  const content = useMemo(
    () => (activeTab === "integratedCam" ? <IntegratedCam /> : <ConfigurationManagement />),
    [activeTab]
  );

  return (
    <div className="bg-card rounded-xl" id="reference-table">
      <div className="flex flex-col gap-4 pb-0">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-general-foreground text-xl font-semibold">Reference</h2>
          <div className="border-border bg-muted/40 inline-flex items-center rounded-lg border p-1">
            <button
              onClick={() => setActiveTab("integratedCam")}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-all ${activeTab === "integratedCam" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
            >
              Integrated Cam
            </button>
            <button
              onClick={() => setActiveTab("configurationManagement")}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-all ${activeTab === "configurationManagement" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
            >
              Configuration Management
            </button>
          </div>
          <RangePickers
            enable={false}
            value={{ from: new Date(), to: new Date() }}
            onChange={() => undefined}
            className="opacity-0"
          />
        </div>
      </div>
      <Separator className="mt-4" />
      {content}
    </div>
  );
}
