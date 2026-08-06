import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  useICamFetcherMock,
  useReferenceInfiniteFilterOptionsMock,
  useTableMock,
  filterState,
  refetchMock,
  tableCapture,
} = vi.hoisted(() => {
  const filterState = {
    options: ["filter-value"],
    search: "",
    isLoading: false,
    isFetchingNextPage: false,
    hasNextPage: true,
    setSearch: vi.fn(),
    fetchNextPage: vi.fn(),
  };
  const refetchMock = vi.fn();
  const tableCapture: {
    current: {
      filterOptions?: Record<
        string,
        { onSearch?: (value: string) => void; onLoadMore?: () => void }
      >;
    } | null;
  } = { current: null };

  return {
    useICamFetcherMock: vi.fn(),
    useReferenceInfiniteFilterOptionsMock: vi.fn(() => filterState),
    useTableMock: vi.fn(),
    filterState,
    refetchMock,
    tableCapture,
  };
});

vi.mock("../reference.hooks", () => ({
  useICamFetcher: useICamFetcherMock,
  useReferenceInfiniteFilterOptions: useReferenceInfiniteFilterOptionsMock,
}));

vi.mock("@/components", () => ({
  Tabs: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  TabsList: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  TabsTrigger: ({ children, onClick }: { children?: ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  EstablishedTable: (props: {
    data: unknown[];
    filterOptions: Record<string, { onSearch?: (value: string) => void; onLoadMore?: () => void }>;
    onRefresh?: () => void;
  }) => {
    tableCapture.current = props;

    return (
      <section data-testid="integrated-table">
        <span data-testid="integrated-row-count">{props.data.length}</span>
        <span data-testid="integrated-filter-count">{Object.keys(props.filterOptions).length}</span>
        <button type="button" onClick={props.onRefresh}>
          Refresh reference
        </button>
      </section>
    );
  },
}));

vi.mock("@/shared", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared")>();

  return {
    ...actual,
    useTable: useTableMock,
  };
});

import { IntegratedCam } from "./IntegratedCam";

const row = { siteId: "SITE-001", region: "JAWA" };

function resetMocks() {
  filterState.setSearch.mockReset();
  filterState.fetchNextPage.mockReset();
  refetchMock.mockReset();
  tableCapture.current = null;
  useICamFetcherMock.mockReset().mockReturnValue({
    data: { data: { content: [row], totalPages: 1, totalElements: 1 } },
    isFetching: false,
    refetch: refetchMock,
  });
  useReferenceInfiniteFilterOptionsMock.mockClear();
  useTableMock.mockReset().mockReturnValue({
    queryParams: { page: 0, size: 10, smartSearch: "", sortBy: "", sortDir: "" },
    resetTableState: vi.fn(),
  });
}

describe("IntegratedCam", () => {
  beforeEach(resetMocks);

  it("renders 2G data with asynchronous filter options and refreshes", () => {
    render(<IntegratedCam />);

    expect(screen.getByTestId("integrated-row-count")).toHaveTextContent("1");
    expect(screen.getByTestId("integrated-filter-count")).toHaveTextContent("5");
    expect(useICamFetcherMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "2G", params: expect.any(Object) })
    );
    expect(useReferenceInfiniteFilterOptionsMock).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: true, key: "siteId", network: "2g" })
    );

    const siteIdFilter = tableCapture.current?.filterOptions?.siteId;
    siteIdFilter?.onSearch?.("SITE");
    siteIdFilter?.onLoadMore?.();
    expect(filterState.setSearch).toHaveBeenCalledWith("SITE");
    expect(filterState.fetchNextPage).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Refresh reference" }));
    expect(refetchMock).toHaveBeenCalledOnce();
  });

  it("resets table state and switches to the 4G network tab", () => {
    const tableState = { resetTableState: vi.fn() };
    useTableMock.mockReturnValue({
      queryParams: { page: 0, size: 10, smartSearch: "", sortBy: "", sortDir: "" },
      ...tableState,
    });
    render(<IntegratedCam />);

    fireEvent.click(screen.getByRole("button", { name: "4G Network" }));

    expect(tableState.resetTableState).toHaveBeenCalledOnce();
    expect(useICamFetcherMock).toHaveBeenLastCalledWith(expect.objectContaining({ type: "4G" }));
    expect(useReferenceInfiniteFilterOptionsMock).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: true, key: "enodebId", network: "4g" })
    );
  });
});
