import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { listMock, filterMock, useTableMock, refetch, tableCapture } = vi.hoisted(() => ({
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
  refetch: vi.fn(),
  tableCapture: {
    current: null as null | { data: unknown[]; filterOptions: Record<string, unknown> },
  },
}));

vi.mock("../reference.hooks", () => ({
  useCmZteList: listMock,
  useCmZteInfiniteFilterOptions: filterMock,
}));
vi.mock("@/shared/hooks/use-table", () => ({ default: useTableMock }));
vi.mock("@/components", () => ({
  EstablishedTable: (props: {
    data: unknown[];
    filterOptions: Record<string, unknown>;
    onRefresh: () => void;
  }) => {
    tableCapture.current = props;
    return (
      <>
        <span data-testid="rows">{props.data.length}</span>
        <button onClick={props.onRefresh}>Refresh configuration</button>
      </>
    );
  },
}));

import { ConfigurationManagement } from "./configuration-management";

describe("ConfigurationManagement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useTableMock.mockReturnValue({
      queryParams: { page: 0, size: 10, smartSearch: "", sortBy: "", sortDir: "" },
    });
    listMock.mockReturnValue({
      data: { entries: [{ id: 1 }], totalPages: 1, totalEntries: 1 },
      error: null,
      isFetching: false,
      refetch,
    });
  });

  it("renders mapped rows and wires its four server-backed filters", () => {
    render(<ConfigurationManagement />);
    expect(screen.getByTestId("rows")).toHaveTextContent("1");
    expect(filterMock).toHaveBeenCalledWith({ key: "cellIdentity" });
    expect(filterMock).toHaveBeenCalledWith({ key: "ggsmCell" });
    expect(Object.keys(tableCapture.current?.filterOptions ?? {})).toHaveLength(4);
    fireEvent.click(screen.getByRole("button", { name: "Refresh configuration" }));
    expect(refetch).toHaveBeenCalledOnce();
  });
});
