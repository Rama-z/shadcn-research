import { ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CDCConnectorPage() {
  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">CDC Connector</h1>
        <Button>
          <ScrollText className="mr-2 h-4 w-4" />
          Import
        </Button>
      </div>
    </>
  );
}
