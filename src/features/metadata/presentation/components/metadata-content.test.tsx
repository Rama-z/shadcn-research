import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { MetadataContent } from "./metadata-content";

function openMetadataSearch() {
  fireEvent.click(screen.getByRole("button", { name: /Open metadata search/ }));

  return screen.getByRole("textbox", { name: "Search metadata" });
}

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
    expect(pmRanButton).toHaveClass("cursor-pointer");
    fireEvent.click(pmRanButton);

    expect(pmRanButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByTestId("metadata-table-pm-ran")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /Vendor/ })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /Technology/ })).toBeInTheDocument();
    expect(screen.getAllByText("Huawei")).toHaveLength(2);
    expect(screen.getAllByText("0 Metadata")).toHaveLength(9);
    expect(screen.getByRole("button", { name: "Open Huawei 4G" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Huawei 4G" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete Huawei 4G" })).not.toBeInTheDocument();
    expect(screen.getByText("Rows per page")).toBeInTheDocument();
    expect(screen.queryByTestId("metadata-category-list")).not.toBeInTheDocument();

    fireEvent.change(openMetadataSearch(), {
      target: { value: "syslog" },
    });

    expect(screen.getByRole("button", { name: /Syslog Core 3 Categories/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /PM RAN 9 Categories/ })).not.toBeInTheDocument();
  });

  it("renders the empty preview when a search has no results", () => {
    render(<MetadataContent />);

    const searchInput = openMetadataSearch();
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

    const row = screen.getByTestId("metadata-row-pm-ran--huawei-4g");

    expect(row).toHaveClass("hover:shadow-sm", "active:shadow-inner");
    fireEvent.click(row);

    expect(onRowOpen).toHaveBeenCalledWith(
      expect.objectContaining({ id: "pm-ran--huawei-4g", metric: "Huawei 4G" })
    );
  });

  it("sorts metadata rows by metric and technology", () => {
    render(<MetadataContent />);

    fireEvent.click(screen.getByRole("button", { name: /PM RAN 9 Categories/ }));

    expect(screen.getByRole("button", { name: "Sort Vendor descending" })).toHaveClass(
      "cursor-pointer"
    );
    expect(screen.getByRole("button", { name: "Sort Technology ascending" })).toHaveClass(
      "cursor-pointer"
    );

    expect(screen.getAllByTestId(/^metadata-row-/)[0]).toHaveAttribute(
      "data-testid",
      "metadata-row-pm-ran--ericsson-4g"
    );
    expect(screen.getByRole("columnheader", { name: /Vendor/ })).toHaveAttribute(
      "aria-sort",
      "ascending"
    );

    fireEvent.click(screen.getByRole("button", { name: "Sort Vendor descending" }));
    expect(screen.getAllByTestId(/^metadata-row-/)[0]).toHaveAttribute(
      "data-testid",
      "metadata-row-pm-ran--zte-5g"
    );

    fireEvent.click(screen.getByRole("button", { name: "Sort Technology ascending" }));
    expect(screen.getAllByTestId(/^metadata-row-/)[0]).toHaveAttribute(
      "data-testid",
      "metadata-row-pm-ran--ericsson-4g"
    );
    expect(screen.getByRole("columnheader", { name: /Technology/ })).toHaveAttribute(
      "aria-sort",
      "ascending"
    );
  });

  it("offers 5, 10, 15, and 20 rows per page with the requested menu background", () => {
    render(<MetadataContent />);

    fireEvent.click(screen.getByRole("button", { name: /PM RAN 9 Categories/ }));
    fireEvent.click(screen.getByRole("combobox", { name: "Rows per page for PM RAN" }));

    expect(screen.getByRole("listbox")).toHaveClass("bg-general-background");
    expect(screen.getAllByRole("option").map((option) => option.textContent?.trim())).toEqual([
      "5",
      "10",
      "15",
      "20",
    ]);

    fireEvent.click(screen.getByRole("option", { name: "5" }));

    expect(screen.getAllByTestId(/^metadata-row-/)).toHaveLength(5);
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  });

  it("shows and sorts CORE rows by NE Type", () => {
    render(
      <MetadataContent
        groups={[
          {
            id: "core",
            name: "CORE",
            categories: [],
            rows: [
              {
                id: "core--ericsson-udm",
                vendor: "Ericsson",
                metric: "Ericsson UDM",
                identifier: "ericsson_udm",
                technology: "5G",
                neType: "UDM",
              },
              {
                id: "core--huawei-amf",
                vendor: "Huawei",
                metric: "Huawei AMF",
                identifier: "huawei_amf",
                technology: "5G",
                neType: "AMF",
              },
            ],
          },
        ]}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /CORE 0 Categories/ }));

    expect(screen.getByRole("columnheader", { name: /NE Type/ })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: /Technology/ })).not.toBeInTheDocument();
    expect(screen.getByText("UDM")).toBeInTheDocument();
    expect(screen.getByText("AMF")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Sort NE Type ascending" }));
    expect(screen.getAllByTestId(/^metadata-row-/)[0]).toHaveAttribute(
      "data-testid",
      "metadata-row-core--huawei-amf"
    );
  });

  it("expands on hover, pins on click, and collapses with Escape", () => {
    render(<MetadataContent />);

    const search = screen.getByTestId("metadata-expandable-search");
    const trigger = screen.getByRole("button", { name: "Open metadata search" });

    expect(screen.queryByRole("textbox", { name: "Search metadata" })).not.toBeInTheDocument();

    fireEvent.mouseEnter(search);
    expect(screen.getByRole("textbox", { name: "Search metadata" })).toBeInTheDocument();

    fireEvent.mouseLeave(search);
    expect(screen.queryByRole("textbox", { name: "Search metadata" })).not.toBeInTheDocument();

    fireEvent.click(trigger);
    const input = screen.getByRole("textbox", { name: "Search metadata" });

    expect(input).toHaveFocus();
    fireEvent.mouseLeave(search);
    expect(screen.getByRole("textbox", { name: "Search metadata" })).toBeInTheDocument();

    fireEvent.blur(input, { relatedTarget: document.body });
    expect(screen.queryByRole("textbox", { name: "Search metadata" })).not.toBeInTheDocument();

    fireEvent.click(trigger);
    const reopenedInput = screen.getByRole("textbox", { name: "Search metadata" });
    fireEvent.keyDown(reopenedInput, { key: "Escape" });
    expect(screen.queryByRole("textbox", { name: "Search metadata" })).not.toBeInTheDocument();
  });
});
