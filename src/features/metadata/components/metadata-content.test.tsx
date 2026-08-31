import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { MetadataContent } from "./metadata-content";

describe("MetadataContent", () => {
  it("renders the metadata groups from the design", () => {
    render(<MetadataContent />);

    expect(screen.getByRole("heading", { name: "Metadata" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /PM RAN 9 Categories/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /PM CORE 29 Categories/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Syslog Core 3 Categories/ })).toBeInTheDocument();
    expect(screen.queryByTestId("metadata-category-list")).not.toBeInTheDocument();
  });

  it("expands a group and filters the catalogue from the search field", () => {
    render(<MetadataContent />);

    const pmRanButton = screen.getByRole("button", { name: /PM RAN 9 Categories/ });
    fireEvent.click(pmRanButton);

    expect(pmRanButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByTestId("metadata-table-pm-ran")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /Metric/ })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /Technology/ })).toBeInTheDocument();
    expect(screen.getByText("Huawei 4G")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open Huawei 4G" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Huawei 4G" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete Huawei 4G" })).not.toBeInTheDocument();
    expect(screen.getByText("Rows per page")).toBeInTheDocument();
    expect(screen.queryByTestId("metadata-category-list")).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole("textbox", { name: "Search metadata" }), {
      target: { value: "syslog" },
    });

    expect(screen.getByRole("button", { name: /Syslog Core 3 Categories/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /PM RAN 9 Categories/ })).not.toBeInTheDocument();
  });

  it("renders the empty preview when a search has no results", () => {
    render(<MetadataContent />);

    const searchInput = screen.getByRole("textbox", { name: "Search metadata" });
    fireEvent.change(searchInput, { target: { value: "newmetadata" } });

    expect(screen.getByTestId("metadata-empty-state")).toBeInTheDocument();
    expect(screen.getByText("It's a bit empty here")).toBeInTheDocument();
    expect(
      screen.getByText("There's currently no data associated with this workspace.")
    ).toBeInTheDocument();
    expect(searchInput).toHaveAttribute("aria-invalid", "true");
    expect(searchInput).toHaveClass("border-general-destructive");
  });

  it("notifies the page when a metadata row is opened", () => {
    const onRowOpen = vi.fn();
    render(<MetadataContent onRowOpen={onRowOpen} />);

    fireEvent.click(screen.getByRole("button", { name: /PM RAN 9 Categories/ }));
    fireEvent.click(screen.getByTestId("metadata-row-pm-ran-row-1"));

    expect(onRowOpen).toHaveBeenCalledWith(
      expect.objectContaining({ id: "pm-ran-row-1", metric: "Huawei 4G" })
    );
  });
});
