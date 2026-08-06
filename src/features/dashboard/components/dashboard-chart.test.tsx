import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { TDashboardChartProps } from "../dashboard.types";

type TooltipProps = {
  active?: boolean;
  label?: string;
  payload?: Array<{ color: string; name: string; value: number }>;
};

vi.mock("recharts", async () => {
  const React = await import("react");

  const MockResponsiveContainer = ({
    children,
    onResize,
  }: {
    children?: ReactNode;
    onResize?: (width: number) => void;
  }) => (
    <div data-testid="responsive-container">
      <button type="button" data-testid="resize-chart" onClick={() => onResize?.(640)}>
        Resize
      </button>
      {children}
    </div>
  );

  const MockXAxis = ({
    tick,
  }: {
    tick?: (props: { x: number; y: number; payload: { value: string } }) => ReactNode;
  }) => (
    <svg data-testid="x-axis">
      {tick?.({ x: 10, y: 20, payload: { value: "23 Apr 08:00" } })}
      {tick?.({ x: 20, y: 20, payload: { value: "24 Apr 10:00" } })}
    </svg>
  );

  const MockTooltip = ({ content }: { content?: ReactNode }) => {
    if (!React.isValidElement(content)) return <div data-testid="tooltip" />;

    return (
      <div data-testid="tooltip">
        {React.cloneElement(content as ReactElement<TooltipProps>, {
          active: true,
          label: "23 Apr 08:00",
          payload: [
            { color: "#3B82F6", name: "Completeness", value: 12 },
            { color: "#10B981", name: "Validity", value: 36 },
          ],
        })}
      </div>
    );
  };

  const MockLine = ({ dataKey }: { dataKey?: string }) => (
    <div data-testid="line" data-series={dataKey} />
  );

  const MockGrid = ({ stroke }: { stroke?: string }) => (
    <div data-testid="grid" data-stroke={stroke} />
  );

  const MockChart = ({ children }: { children?: ReactNode }) => (
    <div data-testid="line-chart">{children}</div>
  );

  const MockAxis = () => <div data-testid="y-axis" />;

  return {
    CartesianGrid: MockGrid,
    Line: MockLine,
    LineChart: MockChart,
    ResponsiveContainer: MockResponsiveContainer,
    Tooltip: MockTooltip,
    XAxis: MockXAxis,
    YAxis: MockAxis,
  };
});

vi.mock("@/components/composite/drop-checkbox", () => ({
  default: ({ onChange }: { onChange: (value: string[]) => void }) => (
    <button
      type="button"
      data-testid="series-control"
      onClick={() => onChange(["validity", "unknown"])}
    >
      Chart Option
    </button>
  ),
}));

vi.mock("@/components/composite/select-dropdown", () => ({
  default: ({ onChange }: { onChange: (value: string) => void }) => (
    <button type="button" data-testid="category-control" onClick={() => onChange("QUARTERLY")}>
      Hourly
    </button>
  ),
}));

vi.mock("@/components/composite/range-picker", () => ({
  RangePickers: ({ onChange }: { onChange: (range: { from: Date; to: Date }) => void }) => (
    <button
      type="button"
      data-testid="range-control"
      onClick={() => onChange({ from: new Date(10), to: new Date(20) })}
    >
      Date range
    </button>
  ),
}));

import DashboardChart from "./dashboard-chart";

const chartData = [
  {
    time: "23 Apr 08:00",
    dateKey: "2026-04-23",
    dateLabel: "23 Apr",
    completeness: 12,
    timeliness: 24,
    validity: 36,
  },
];

function createProps(overrides: Partial<TDashboardChartProps> = {}): TDashboardChartProps {
  return {
    theme: "dark",
    selectedSeries: [],
    onSelectedSeriesChange: vi.fn(),
    category: "HOURLY",
    onCategoryChange: vi.fn(),
    dateRange: { from: 1, to: 2 },
    onDateRangeChange: vi.fn(),
    visibleGraphData: chartData,
    xAxisTicks: ["23 Apr 08:00"],
    dailyDateLabelsByTime: new Map([["23 Apr 08:00", "23 Apr"]]),
    isLoading: false,
    isChartZoomed: true,
    isDraggingChart: false,
    onChartResize: vi.fn(),
    onChartWheel: vi.fn(),
    onChartPointerDown: vi.fn(),
    onChartPointerMove: vi.fn(),
    onChartPointerEnd: vi.fn(),
    ...overrides,
  };
}

describe("DashboardChart", () => {
  it("renders all series, axes, tooltip, and filter controls", () => {
    const props = createProps();

    render(<DashboardChart {...props} />);

    expect(screen.getByRole("heading", { name: "Data Quality Parameter" })).toBeInTheDocument();
    expect(screen.getAllByTestId("line")).toHaveLength(3);
    expect(screen.getByTestId("grid")).toHaveAttribute("data-stroke", "#E5E7EB");
    expect(screen.getByText("08:00")).toBeInTheDocument();
    expect(screen.getByText("23 Apr")).toBeInTheDocument();
    expect(screen.getByText("10:00")).toBeInTheDocument();
    expect(screen.getAllByText("Completeness")).toHaveLength(2);
    expect(screen.getByText("12%")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("series-control"));
    fireEvent.click(screen.getByTestId("category-control"));
    fireEvent.click(screen.getByTestId("range-control"));
    fireEvent.click(screen.getByTestId("resize-chart"));

    expect(props.onSelectedSeriesChange).toHaveBeenCalledWith(["validity", "unknown"]);
    expect(props.onCategoryChange).toHaveBeenCalledWith("QUARTERLY");
    expect(props.onDateRangeChange).toHaveBeenCalledWith({
      from: new Date(10),
      to: new Date(20),
    });
    expect(props.onChartResize).toHaveBeenCalledWith(640);
  });

  it("renders only selected series with the light theme and no date label", () => {
    render(
      <DashboardChart
        {...createProps({
          theme: "light",
          selectedSeries: ["validity"],
          isDraggingChart: true,
          dailyDateLabelsByTime: new Map(),
        })}
      />
    );

    expect(screen.getAllByTestId("line")).toHaveLength(1);
    expect(screen.getByTestId("line")).toHaveAttribute("data-series", "validity");
    expect(screen.getByTestId("grid")).toHaveAttribute("data-stroke", "#1f2937");
    expect(screen.getAllByText("Validity")).toHaveLength(2);
  });

  it("shows a skeleton instead of the chart while loading", () => {
    const { container } = render(<DashboardChart {...createProps({ isLoading: true })} />);

    expect(screen.queryByTestId("responsive-container")).not.toBeInTheDocument();
    expect(container.querySelector(".animate-pulse")).toBeInTheDocument();
    expect(screen.getByText("Completeness")).toBeInTheDocument();
  });
});
