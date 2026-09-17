import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { listMock, filterMock, useTableMock, resetTableState, refetch, tableCapture } = vi.hoisted(
  () => ({
    listMock: vi.fn(),
    filterMock: vi.fn(() => ({
      options: ["option"],
      search: "",
      isLoading: false,
      isFetchingNextPage: false,
      hasNextPage: true,
      setSearch: vi.fn(),
      fetchNextPage: vi.fn(),
    })),
    useTableMock: vi.fn(),
    resetTableState: vi.fn(),
    refetch: vi.fn(),
    tableCapture: {
      current: null as null | { data: unknown[]; filterOptions: Record<string, unknown> },
    },
  })
);

vi.mock("../reference.hooks", () => ({
  useReferenceNetworkList: listMock,
  useReferenceInfiniteFilterOptions: filterMock,
}));
vi.mock("@/shared", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared")>()),
  useTable: useTableMock,
}));
vi.mock("@/components", () => ({
  Tabs: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  TabsList: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  TabsTrigger: ({ children, onClick }: { children?: ReactNode; onClick?: () => void }) => (
    <button onClick={onClick}>{children}</button>
  ),
  EstablishedTable: (props: {
    data: unknown[];
    filterOptions: Record<string, unknown>;
    onRefresh: () => void;
  }) => {
    tableCapture.current = props;
    return (
      <>
        <span data-testid="rows">{props.data.length}</span>
        <button onClick={props.onRefresh}>Refresh reference</button>
      </>
    );
  },
}));

import { IntegratedCam } from "./integrated-cam";

describe("IntegratedCam", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useTableMock.mockReturnValue({
      queryParams: { page: 0, size: 10, smartSearch: "", sortBy: "", sortDir: "" },
      resetTableState,
    });
    listMock.mockReturnValue({
      data: { network: "2g", entries: [{ id: 1 }], totalPages: 1, totalEntries: 1 },
      error: null,
      isFetching: false,
      refetch,
    });
  });

  it("renders mapped rows, wires async filters, and refreshes", () => {
    render(<IntegratedCam />);
    expect(screen.getByTestId("rows")).toHaveTextContent("1");
    expect(listMock).toHaveBeenCalledWith(expect.objectContaining({ network: "2g" }));
    expect(filterMock).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: true, key: "siteId", network: "2g" })
    );
    expect(Object.keys(tableCapture.current?.filterOptions ?? {})).toHaveLength(5);
    fireEvent.click(screen.getByRole("button", { name: "Refresh reference" }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it("clears incompatible rows while switching network", () => {
    render(<IntegratedCam />);
    fireEvent.click(screen.getByRole("button", { name: "4G Network" }));
    expect(resetTableState).toHaveBeenCalledOnce();
    expect(listMock).toHaveBeenLastCalledWith(expect.objectContaining({ network: "4g" }));
    expect(screen.getByTestId("rows")).toHaveTextContent("0");
  });
});
