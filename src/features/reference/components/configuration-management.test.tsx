import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  useCmZteFetcherMock,
  useCmZteInfiniteFilterOptionsMock,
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
    useCmZteFetcherMock: vi.fn(),
    useCmZteInfiniteFilterOptionsMock: vi.fn(() => filterState),
    useTableMock: vi.fn(),
    filterState,
    refetchMock,
    tableCapture,
  };
});

vi.mock("../reference.hooks", () => ({
  useCmZteFetcher: useCmZteFetcherMock,
  useCmZteInfiniteFilterOptions: useCmZteInfiniteFilterOptionsMock,
}));

vi.mock("@/shared/hooks/use-table", () => ({
  default: useTableMock,
}));

vi.mock("@/components", () => ({
  EstablishedTable: (props: {
    data: unknown[];
    filterOptions: Record<string, { onSearch?: (value: string) => void; onLoadMore?: () => void }>;
    onRefresh?: () => void;
  }) => {
    tableCapture.current = props;

    return (
      <section data-testid="configuration-table">
        <span data-testid="configuration-row-count">{props.data.length}</span>
        <span data-testid="configuration-filter-count">
          {Object.keys(props.filterOptions).length}
        </span>
        <button type="button" onClick={props.onRefresh}>
          Refresh configuration
        </button>
      </section>
    );
  },
}));

import { ConfigurationManagement } from "./ConfigurationManagement";

function resetMocks() {
  filterState.setSearch.mockReset();
  filterState.fetchNextPage.mockReset();
  refetchMock.mockReset();
  tableCapture.current = null;
  useCmZteFetcherMock.mockReset().mockReturnValue({
    data: { data: { content: [{ cellIdentity: "CELL-001" }], totalPages: 1, totalElements: 1 } },
    isFetching: false,
    refetch: refetchMock,
  });
  useCmZteInfiniteFilterOptionsMock.mockClear();
  useTableMock.mockReset().mockReturnValue({
    queryParams: { page: 0, size: 10, smartSearch: "", sortBy: "", sortDir: "" },
  });
}

describe("ConfigurationManagement", () => {
  beforeEach(resetMocks);

  it("renders CM-ZTE rows and wires refresh and async filters", () => {
    render(<ConfigurationManagement />);

    expect(screen.getByTestId("configuration-row-count")).toHaveTextContent("1");
    expect(screen.getByTestId("configuration-filter-count")).toHaveTextContent("4");
    expect(useCmZteFetcherMock).toHaveBeenCalledWith(
      expect.objectContaining({ params: expect.any(Object) })
    );
    expect(useCmZteInfiniteFilterOptionsMock).toHaveBeenCalledWith({ key: "cellIdentity" });
    expect(useCmZteInfiniteFilterOptionsMock).toHaveBeenCalledWith({ key: "ggsmCell" });

    const cellIdentityFilter = tableCapture.current?.filterOptions?.cellIdentity;
    cellIdentityFilter?.onSearch?.("CELL");
    cellIdentityFilter?.onLoadMore?.();
    expect(filterState.setSearch).toHaveBeenCalledWith("CELL");
    expect(filterState.fetchNextPage).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Refresh configuration" }));
    expect(refetchMock).toHaveBeenCalledOnce();
  });
});
