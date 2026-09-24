import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { toastSuccessMock } = vi.hoisted(() => ({ toastSuccessMock: vi.fn() }));

vi.mock("sonner", () => ({ toast: { success: toastSuccessMock } }));

import type { MetadataGroup } from "../../domain/entities/metadata-catalog";
import { MetadataFailure } from "../../application/errors/metadata.failure";
import { MetadataDetailView as MetadataDetailViewComponent } from "./metadata-detail-page";

const allPermissions = { create: true, update: true, remove: true };

function MetadataDetailView(
  props: Omit<ComponentProps<typeof MetadataDetailViewComponent>, "permissions">
) {
  return <MetadataDetailViewComponent {...props} permissions={allPermissions} />;
}

const backendGroups: MetadataGroup[] = [
  {
    id: "pm-ran",
    name: "PM RAN",
    categories: [],
    rows: [
      {
        id: "pm-ran--huawei-4g",
        vendor: "Huawei",
        metric: "Huawei 4G",
        identifier: "huawei_4g",
        technology: "4G",
        references: [
          {
            id: "31",
            description: "Cell Availability",
            source: "XML",
            field: "cellId",
            type: "RAN",
            neName: "eNodeB",
            remarks: "Initial configuration",
          },
        ],
      },
      {
        id: "pm-ran--huawei-5g",
        vendor: "Huawei",
        metric: "Huawei 5G",
        identifier: "huawei_5g",
        technology: "5G",
        references: [],
      },
    ],
  },
];

const coreGroups: MetadataGroup[] = [
  {
    id: "core",
    name: "CORE",
    categories: [],
    rows: [
      {
        id: "core--ericsson-test1",
        vendor: "Ericsson",
        metric: "Ericsson test1",
        identifier: "ericsson_test1",
        technology: "-",
        neType: "test1",
        references: [
          {
            id: "41",
            description: "eNodeB Name",
            source: "XML",
            field: "eNodeB",
            type: "CORE",
            neName: "test1",
          },
        ],
      },
    ],
  },
];

describe("MetadataDetailView", () => {
  beforeEach(() => {
    toastSuccessMock.mockReset();
  });

  it("renders the selected metadata detail and handles back navigation", () => {
    const onBack = vi.fn();

    render(<MetadataDetailView metadataId="pm-ran--huawei-4g" onBack={onBack} />);

    expect(screen.getByRole("heading", { name: "PM RAN Huawei 4G" })).toBeInTheDocument();
    expect(screen.getByText("21 Metadata")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add New Metadata" })).toHaveClass("cursor-pointer");
    expect(screen.queryByRole("button", { name: "Filter" })).not.toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Metadata" })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Output Field" })).not.toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Source" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Field" })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Type" })).not.toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Remarks" })).not.toBeInTheDocument();
    expect(
      screen
        .getAllByRole("cell")
        .slice(0, 3)
        .map((cell) => cell.textContent)
    ).toEqual(["Cell Availability", "Huawei", "4G"]);
    expect(screen.getByText("Cell Availability")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit Cell Availability" })).toHaveClass(
      "cursor-pointer"
    );
    expect(screen.getByRole("button", { name: "Delete Cell Availability" })).toHaveClass(
      "cursor-pointer"
    );
    expect(screen.queryByRole("note")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Back to metadata" }));

    expect(onBack).toHaveBeenCalledOnce();
  });

  it("opens the add metadata dialog from the detail page", () => {
    render(
      <MetadataDetailView
        metadataId="pm-ran--huawei-4g"
        onBack={vi.fn()}
        technologyOptions={["2G", "4G", "5G"]}
        typeOptions={["RAN", "CORE"]}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Add New Metadata" }));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Add New Metadata" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveClass("cursor-pointer");
    expect(screen.getByRole("button", { name: "Add" })).toHaveClass("cursor-pointer");
    expect(screen.getByRole("combobox", { name: "Technology" })).toHaveTextContent("4G");
    expect(screen.getByRole("combobox", { name: "Type" })).toHaveTextContent("RAN");
    expect(screen.getByLabelText("Vendor")).toHaveValue("Huawei");
    expect(screen.getByLabelText("Metadata")).toBeInTheDocument();
    expect(screen.getByLabelText("Source")).toBeInTheDocument();
    expect(screen.getByLabelText("Field")).toBeInTheDocument();
    expect(screen.getByLabelText("NE Name")).toBeInTheDocument();
    expect(screen.queryByLabelText("Remarks")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Data Type")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Type")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("e.g cell_id")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("e.g XML")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("e.g cellId")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("e.g eNodeB")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("combobox", { name: "Technology" }));
    fireEvent.click(screen.getByRole("option", { name: "2G" }));
    expect(screen.getByRole("combobox", { name: "Technology" })).toHaveTextContent("2G");

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows only backend search rows for the selected technology", () => {
    const onSearchChange = vi.fn();
    render(
      <MetadataDetailView
        groups={backendGroups}
        metadataId="pm-ran--huawei-4g"
        onBack={vi.fn()}
        onSearchChange={onSearchChange}
        searchValue="timezone"
        searchedRows={[
          {
            id: "42",
            description: "timezone",
            source: "Service Input",
            field: "beginTime",
            type: "RAN",
          },
        ]}
      />
    );

    expect(screen.getByText("timezone")).toBeInTheDocument();
    expect(screen.queryByText("Cell Availability")).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Search metadata details" }), {
      target: { value: "file" },
    });
    expect(onSearchChange).toHaveBeenCalledWith("file");
  });

  it("asks for confirmation and creates metadata in the backend", async () => {
    const onCreateMetadata = vi.fn().mockResolvedValue(undefined);
    render(
      <MetadataDetailView
        metadataId="pm-ran--huawei-4g"
        onBack={vi.fn()}
        onCreateMetadata={onCreateMetadata}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Add New Metadata" }));
    fireEvent.change(screen.getByLabelText("Metadata"), {
      target: { value: "Timezone Metadata" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Add$/ }));

    expect(screen.getByRole("heading", { name: "Save Metadata?" })).toBeInTheDocument();
    expect(
      screen.getByText("Save your changes to make this metadata available for use")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveClass("cursor-pointer");
    expect(screen.getByRole("button", { name: "Save" })).toHaveClass("cursor-pointer");
    expect(screen.queryByRole("heading", { name: "Add New Metadata" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(onCreateMetadata).toHaveBeenCalledWith({
        technology: "4G",
        type: "RAN",
        vendor: "Huawei",
        outputField: "Timezone Metadata",
        sourceType: "",
        sourceField: "",
        neName: "",
        remarks: "",
      })
    );
    expect(screen.getByText("Timezone Metadata")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Save Metadata?" })).not.toBeInTheDocument();
    expect(toastSuccessMock).toHaveBeenCalledWith("Timezone Metadata added successfully", {
      className: "metadata-success-toast",
      description: "Timezone Metadata was added to RAN Huawei 4G",
      duration: 5_000,
      icon: expect.anything(),
      position: "top-center",
    });
  });

  it("keeps the confirmation open when backend creation fails", async () => {
    const onCreateMetadata = vi
      .fn()
      .mockRejectedValue(new MetadataFailure("transient", "Create failed on the backend."));
    render(
      <MetadataDetailView
        metadataId="pm-ran--huawei-4g"
        onBack={vi.fn()}
        onCreateMetadata={onCreateMetadata}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Add New Metadata" }));
    fireEvent.change(screen.getByLabelText("Metadata"), { target: { value: "Failed Metadata" } });
    fireEvent.click(screen.getByRole("button", { name: /^Add$/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Create failed on the backend. Please try again."
    );
    expect(screen.getByRole("heading", { name: "Save Metadata?" })).toBeInTheDocument();
    expect(screen.queryByText("Failed Metadata")).not.toBeInTheDocument();
    expect(toastSuccessMock).not.toHaveBeenCalled();
  });

  it("offers a view action when a RAN create moves to another technology group", async () => {
    const onCreateMetadata = vi.fn().mockResolvedValue(undefined);
    const onViewMetadata = vi.fn();
    render(
      <MetadataDetailView
        groups={backendGroups}
        metadataId="pm-ran--huawei-4g"
        onBack={vi.fn()}
        onCreateMetadata={onCreateMetadata}
        onViewMetadata={onViewMetadata}
        technologyOptions={["4G", "5G"]}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Add New Metadata" }));
    fireEvent.click(screen.getByRole("combobox", { name: "Technology" }));
    fireEvent.click(screen.getByRole("option", { name: "5G" }));
    fireEvent.change(screen.getByLabelText("Metadata"), {
      target: { value: "Five G Metadata" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Add$/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onCreateMetadata).toHaveBeenCalled());

    const [title, options] = toastSuccessMock.mock.calls[0] as [
      string,
      { action?: { label: string; onClick: () => void }; description: string },
    ];
    expect(title).toBe("Five G Metadata added successfully");
    expect(options.description).toBe("Five G Metadata was added to RAN Huawei 5G");
    expect(options.action?.label).toBe("View Metadata");

    options.action?.onClick();
    expect(onViewMetadata).toHaveBeenCalledWith("pm-ran--huawei-5g");
  });

  it("uses the CORE NE Name when an edit moves to another CORE group", async () => {
    const onUpdateMetadata = vi.fn().mockResolvedValue(undefined);
    const onViewMetadata = vi.fn();
    render(
      <MetadataDetailView
        groups={coreGroups}
        metadataId="core--ericsson-test1"
        onBack={vi.fn()}
        onUpdateMetadata={onUpdateMetadata}
        onViewMetadata={onViewMetadata}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit eNodeB Name" }));
    fireEvent.change(screen.getByLabelText("NE Name"), { target: { value: "test2" } });
    fireEvent.click(screen.getByRole("button", { name: /^Save$/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onUpdateMetadata).toHaveBeenCalled());

    const [title, options] = toastSuccessMock.mock.calls[0] as [
      string,
      { action?: { label: string; onClick: () => void }; description: string },
    ];
    expect(title).toBe("eNodeB Name updated successfully");
    expect(options.description).toBe("eNodeB Name was updated in CORE Ericsson test2");
    expect(options.action?.label).toBe("View Metadata");

    options.action?.onClick();
    expect(onViewMetadata).toHaveBeenCalledWith("core--ericsson-test2");
  });

  it("updates the selected backend reference only after PUT succeeds", async () => {
    const onUpdateMetadata = vi.fn().mockResolvedValue(undefined);
    render(
      <MetadataDetailView
        groups={backendGroups}
        metadataId="pm-ran--huawei-4g"
        onBack={vi.fn()}
        onUpdateMetadata={onUpdateMetadata}
      />
    );

    expect(screen.queryByRole("columnheader", { name: "Type" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit Cell Availability" }));

    expect(screen.getByRole("heading", { name: "Edit Metadata" })).toBeInTheDocument();
    expect(screen.getByDisplayValue("Cell Availability")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Technology" })).toHaveTextContent("4G");
    expect(screen.getByLabelText("Field")).toHaveValue("cellId");
    expect(screen.getByRole("combobox", { name: "Type" })).toHaveTextContent("RAN");
    expect(screen.queryByLabelText("Data Type")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Metadata"), {
      target: { value: "Edited Metadata" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Save$/ }));

    expect(screen.getByRole("heading", { name: "Save Metadata?" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Edit Metadata" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(onUpdateMetadata).toHaveBeenCalledWith("31", {
        technology: "4G",
        type: "RAN",
        vendor: "Huawei",
        outputField: "Edited Metadata",
        sourceType: "XML",
        sourceField: "cellId",
        neName: "eNodeB",
        remarks: "",
      })
    );
    expect(await screen.findByText("Edited Metadata")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Save Metadata?" })).not.toBeInTheDocument();
    expect(toastSuccessMock).toHaveBeenCalledWith("Edited Metadata updated successfully", {
      className: "metadata-success-toast",
      description: "Edited Metadata was updated in RAN Huawei 4G",
      duration: 5_000,
      icon: expect.anything(),
      position: "top-center",
    });
  });

  it("keeps the original row and confirmation when PUT fails", async () => {
    const onUpdateMetadata = vi
      .fn()
      .mockRejectedValue(new MetadataFailure("transient", "Update failed on the backend."));
    render(
      <MetadataDetailView
        groups={backendGroups}
        metadataId="pm-ran--huawei-4g"
        onBack={vi.fn()}
        onUpdateMetadata={onUpdateMetadata}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit Cell Availability" }));
    fireEvent.change(screen.getByLabelText("Metadata"), {
      target: { value: "Failed Update" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Save$/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Update failed on the backend. Please try again."
    );
    expect(screen.getByRole("heading", { name: "Save Metadata?" })).toBeInTheDocument();
    expect(screen.getByText("Cell Availability")).toBeInTheDocument();
    expect(screen.queryByText("Failed Update")).not.toBeInTheDocument();
    expect(toastSuccessMock).not.toHaveBeenCalled();
  });

  it("deletes the selected backend reference only after DELETE succeeds", async () => {
    const onDeleteMetadata = vi.fn().mockResolvedValue(undefined);
    render(
      <MetadataDetailView
        groups={backendGroups}
        metadataId="pm-ran--huawei-4g"
        onBack={vi.fn()}
        onDeleteMetadata={onDeleteMetadata}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Delete Cell Availability" }));

    expect(screen.getByRole("heading", { name: "Delete Metadata?" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "This action cannot be undone. The selected metadata will be permanently removed."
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

    await waitFor(() => expect(onDeleteMetadata).toHaveBeenCalledWith("31"));
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "Delete Metadata?" })).not.toBeInTheDocument()
    );
    expect(screen.queryByText("Cell Availability")).not.toBeInTheDocument();
    expect(toastSuccessMock).toHaveBeenCalledWith("Cell Availability deleted successfully", {
      className: "metadata-success-toast",
      description: "Cell Availability was deleted from RAN Huawei 4G",
      duration: 5_000,
      icon: expect.anything(),
      position: "top-center",
    });
  });

  it("keeps the row and confirmation when DELETE fails", async () => {
    const onDeleteMetadata = vi
      .fn()
      .mockRejectedValue(new MetadataFailure("transient", "Delete failed on the backend."));
    render(
      <MetadataDetailView
        groups={backendGroups}
        metadataId="pm-ran--huawei-4g"
        onBack={vi.fn()}
        onDeleteMetadata={onDeleteMetadata}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Delete Cell Availability" }));
    fireEvent.click(screen.getByRole("button", { name: /^Delete$/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Delete failed on the backend. Please try again."
    );
    expect(screen.getByRole("heading", { name: "Delete Metadata?" })).toBeInTheDocument();
    expect(screen.getByText("Cell Availability")).toBeInTheDocument();
    expect(toastSuccessMock).not.toHaveBeenCalled();
  });
});
