import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { useSidebarStore } from "@/store/sidebar-store";

import useEstablishedTable from "./hooks";

const baseProps = {
  filterOptions: {},
  emptyFilter: {},
};

afterEach(() => {
  useSidebarStore.setState({ isCollapsed: false });
});

describe("useEstablishedTable", () => {
  it("builds compact page numbers and exposes table options state", () => {
    const { result } = renderHook(() =>
      useEstablishedTable({ ...baseProps, totalPages: 3, currentPage: 2 })
    );

    expect(result.current.isCollapsed).toBe(false);
    expect(result.current.getPageNumbers()).toEqual([1, 2, 3]);

    act(() => result.current.setTableOptionsOpen(true));
    expect(result.current.tableOptionsOpen).toBe(true);
  });

  it("adds ellipses for long page ranges based on the current page", () => {
    const { result, rerender } = renderHook(
      ({ totalPages, currentPage }) =>
        useEstablishedTable({ ...baseProps, totalPages, currentPage }),
      { initialProps: { totalPages: 10, currentPage: 1 } }
    );

    expect(result.current.getPageNumbers()).toEqual([1, 2, "ellipsis", 10]);

    rerender({ totalPages: 10, currentPage: 5 });
    expect(result.current.getPageNumbers()).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 10]);

    useSidebarStore.setState({ isCollapsed: true });
    rerender({ totalPages: 10, currentPage: 9 });
    expect(result.current.isCollapsed).toBe(true);
    expect(result.current.getPageNumbers()).toEqual([1, "ellipsis", 8, 9, 10]);
  });
});
