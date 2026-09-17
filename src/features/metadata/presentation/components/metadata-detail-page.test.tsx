import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { MetadataDetailView } from "./metadata-detail-page";

describe("MetadataDetailView", () => {
  it("renders the selected metadata detail and handles back navigation", () => {
    const onBack = vi.fn();

    render(<MetadataDetailView metadataId="pm-ran--huawei-4g" onBack={onBack} />);

    expect(screen.getByRole("heading", { name: "Huawei 4G" })).toBeInTheDocument();
    expect(screen.getByText("PM RAN")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add New Metadata" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Filter" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Description" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Field" })).toBeInTheDocument();
    expect(screen.getByText("Cell Availability")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit Cell Availability" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete Cell Availability" })).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent(
      "Local draft: add, edit, and delete changes last only until this page is reloaded."
    );

    fireEvent.click(screen.getByRole("button", { name: "Back to metadata" }));

    expect(onBack).toHaveBeenCalledOnce();
  });

  it("opens the add metadata dialog from the detail page", () => {
    render(<MetadataDetailView metadataId="pm-ran--huawei-4g" onBack={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Add New Metadata" }));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Add New Metadata" })).toBeInTheDocument();
    expect(screen.getByLabelText("Metadata Name")).toBeInTheDocument();
    expect(screen.getByLabelText("Source")).toBeInTheDocument();
    expect(screen.getByLabelText("Field")).toBeInTheDocument();
    expect(screen.getByLabelText("Type")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("e.g metadata, timezone")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("e.g timezonename")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens the source and type filter drawer", () => {
    render(<MetadataDetailView metadataId="pm-ran--huawei-4g" onBack={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Filter" }));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Filters" })).toBeInTheDocument();
    expect(screen.getByText("Filter the data based on your preferences")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Source" })).toHaveTextContent("All");
    expect(screen.getByRole("combobox", { name: "Type" })).toHaveTextContent("All");

    fireEvent.click(screen.getByRole("combobox", { name: "Source" }));
    expect(screen.getByRole("option", { name: "RAW File" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("option", { name: "RAW File" }));

    fireEvent.click(screen.getByRole("combobox", { name: "Type" }));
    expect(screen.getByRole("option", { name: "String" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Int" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("option", { name: "String" }));

    expect(screen.getByRole("combobox", { name: "Source" })).toHaveTextContent("RAW File");
    expect(screen.getByRole("combobox", { name: "Type" })).toHaveTextContent("String");

    fireEvent.click(screen.getByRole("button", { name: "Reset Filters" }));

    expect(screen.getByRole("combobox", { name: "Source" })).toHaveTextContent("All");
    expect(screen.getByRole("combobox", { name: "Type" })).toHaveTextContent("All");

    fireEvent.click(screen.getByRole("button", { name: "Apply Filters" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Cell Availability")).toBeInTheDocument();
  });

  it("asks for confirmation before adding metadata", () => {
    render(<MetadataDetailView metadataId="pm-ran--huawei-4g" onBack={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Add New Metadata" }));
    fireEvent.change(screen.getByLabelText("Metadata Name"), {
      target: { value: "Timezone Metadata" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Add$/ }));

    expect(screen.getByRole("heading", { name: "Save Metadata?" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Save these changes in the current local draft. They are not sent to the backend."
      )
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Add New Metadata" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByText("Timezone Metadata")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Save Metadata?" })).not.toBeInTheDocument();
  });

  it("opens the selected row in edit mode and saves after confirmation", () => {
    render(<MetadataDetailView metadataId="pm-ran--huawei-4g" onBack={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Edit Cell Availability" }));

    expect(screen.getByRole("heading", { name: "Edit Metadata" })).toBeInTheDocument();
    expect(screen.getByDisplayValue("Cell Availability")).toBeInTheDocument();
    expect(screen.getByDisplayValue("4G")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Metadata Name"), {
      target: { value: "Edited Metadata" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Save$/ }));

    expect(screen.getByRole("heading", { name: "Save Metadata?" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Edit Metadata" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByText("Edited Metadata")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Save Metadata?" })).not.toBeInTheDocument();
  });

  it("asks for confirmation before deleting metadata", () => {
    render(<MetadataDetailView metadataId="pm-ran--huawei-4g" onBack={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Delete Cell Availability" }));

    expect(screen.getByRole("heading", { name: "Delete Metadata?" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Remove the selected metadata from the current local draft. Backend data is unchanged."
      )
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Delete$/ })).toBeInTheDocument();
    expect(screen.getByText("Cell Availability")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("heading", { name: "Delete Metadata?" })).not.toBeInTheDocument();
    expect(screen.getByText("Cell Availability")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete Cell Availability" }));
    fireEvent.click(screen.getByRole("button", { name: /^Delete$/ }));

    expect(screen.queryByRole("heading", { name: "Delete Metadata?" })).not.toBeInTheDocument();
    expect(screen.queryByText("Cell Availability")).not.toBeInTheDocument();
  });
});
