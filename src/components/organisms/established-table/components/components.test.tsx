import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CompletionBar } from "./completion-bar";
import { Pagination } from "./pagination";
import { SortableHeader } from "./sortable-header";

describe("established table child components", () => {
  it("renders a completion bar percentage", () => {
    render(<CompletionBar value={87} />);

    expect(screen.getByText("87%")).toBeInTheDocument();
    expect(document.querySelector('div[style="width: 87%;"]')).toBeInTheDocument();
  });

  it("cycles sortable header callback only when sorting is enabled", () => {
    const onSort = vi.fn();
    const { rerender } = render(
      <SortableHeader
        label="Name"
        sortKey="name"
        currentSort={{ key: "name", dir: "asc" }}
        onSort={onSort}
      />
    );

    expect(screen.getByRole("button", { name: "Name" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(onSort).toHaveBeenCalledWith("name");

    rerender(
      <SortableHeader
        label="Name"
        sortKey="name"
        currentSort={{ key: "name", dir: null }}
        onSort={onSort}
        sortable={false}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(onSort).toHaveBeenCalledOnce();
  });

  it("renders page controls and forwards pagination changes", () => {
    const setRowsPerPage = vi.fn();
    const setCurrentPage = vi.fn();

    render(
      <Pagination
        rowsPerPage={10}
        setRowsPerPage={setRowsPerPage}
        setCurrentPage={setCurrentPage}
        currentPage={2}
        getPageNumbers={() => [1, 2, "ellipsis", 5]}
        totalPages={5}
        totalData={42}
      />
    );

    expect(screen.getByText("Showing 11 to 20 of 42 entries")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(setCurrentPage).toHaveBeenCalledWith(1);
    fireEvent.click(screen.getByRole("button", { name: "5" }));
    expect(setCurrentPage).toHaveBeenCalledWith(5);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(setCurrentPage).toHaveBeenCalledWith(3);
  });

  it("handles empty data, page boundaries, and rows-per-page changes", () => {
    const setRowsPerPage = vi.fn();
    const setCurrentPage = vi.fn();

    render(
      <Pagination
        rowsPerPage={10}
        setRowsPerPage={setRowsPerPage}
        setCurrentPage={setCurrentPage}
        currentPage={1}
        getPageNumbers={() => [1]}
        totalPages={1}
        totalData={0}
      />
    );

    expect(screen.getByText("Showing 0 to 0 of 0 entries")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();

    fireEvent.click(screen.getByRole("combobox"));
    fireEvent.click(screen.getByRole("option", { name: "20" }));
    expect(setRowsPerPage).toHaveBeenCalledWith(20);
    expect(setCurrentPage).toHaveBeenCalledWith(1);
  });
});
