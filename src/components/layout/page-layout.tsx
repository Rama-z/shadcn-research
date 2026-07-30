// Layout for page where children are used here

import { Separator } from "@/components/ui/separator";
import { RangePickers } from "@/components/composite/range-picker";
import { useTable } from "@/shared";

const PageLayout = ({
  id,
  children,
  title,
  tabs,
  dateRange,
  setDateRange,
  activeTab,
  setActiveTab,
  tableProps,
  showDateRange = true,
}: {
  id: string;
  children: React.ReactNode;
  title: string;
  dateRange: { from: number; to: number };
  tabs?: Array<{ key: string; label: string }>;
  setDateRange: (dateRange: { from: number; to: number }) => void;
  activeTab?: string;
  setActiveTab?: (activeTab: string) => void;
  tableProps: ReturnType<typeof useTable>;
  showDateRange?: boolean;
}) => {
  return (
    <>
      <div className="bg-card rounded-xl" id={id}>
        {/* ── Header: Title + Tabs + DatePicker ─────────── */}
        <div className="flex flex-col gap-4 px-6 pb-0">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-general-foreground text-xl font-semibold">{title}</h2>
            {/* Tabs */}
            <div className="border-border bg-muted/40 inline-flex items-center rounded-lg border p-1">
              {tabs?.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => {
                    setActiveTab?.(tab.key);
                    tableProps?.setCurrentPage(1);
                  }}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
                    activeTab === tab.key
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {showDateRange && (
              <RangePickers
                value={{
                  from: new Date(dateRange.from),
                  to: new Date(dateRange.to),
                }}
                onChange={(range) => {
                  setDateRange({
                    from: range.from.getTime(),
                    to: range.to.getTime(),
                  });
                }}
              />
            )}
          </div>
        </div>

        <Separator className="mt-4" />

        {children}
      </div>
    </>
  );
};

export default PageLayout;
