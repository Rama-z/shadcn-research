import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { navigateMock, detailSearchMock, hasFeatureMock } = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  detailSearchMock: vi.fn(),
  hasFeatureMock: vi.fn(),
}));

vi.mock("@/app/auth", () => ({
  useAuth: () => ({ hasFeature: hasFeatureMock }),
}));

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigateMock,
  useParams: () => ({ metadataId: "ran--ericsson-2g" }),
}));

vi.mock("../../composition", () => ({
  useMetadataCatalog: () => ({
    data: [
      {
        id: "ran",
        name: "RAN",
        categories: [],
        rows: [
          {
            id: "ran--ericsson-2g",
            vendor: "Ericsson",
            metric: "Ericsson 2G",
            identifier: "ericsson_2g",
            technology: "2G",
            references: [
              { id: "1", description: "Original", source: "XML", field: "old", type: "RAN" },
            ],
          },
        ],
      },
    ],
    dataUpdatedAt: 1,
    isLoading: false,
    error: null,
  }),
  useMetadataDetailSearch: detailSearchMock,
  useMetadataFormOptions: () => ({
    data: { technologies: ["2G"], types: ["RAN"] },
    isLoading: false,
  }),
  useCreateMetadata: () => ({ mutateAsync: vi.fn() }),
  useUpdateMetadata: () => ({ mutateAsync: vi.fn() }),
  useDeleteMetadata: () => ({ mutateAsync: vi.fn() }),
}));

import { MetadataDetailPage } from "./metadata-detail-page";

describe("Metadata detail backend search", () => {
  beforeEach(() => {
    hasFeatureMock.mockReset().mockReturnValue(true);
    detailSearchMock.mockReset();
    detailSearchMock.mockReturnValue({
      data: [
        {
          id: "ran",
          name: "RAN",
          categories: [],
          rows: [
            {
              id: "ran--ericsson-4g",
              vendor: "Ericsson",
              metric: "Ericsson 4G",
              identifier: "ericsson_4g",
              technology: "4G",
              references: [
                {
                  id: "2",
                  description: "Other technology",
                  source: "XML",
                  field: "other",
                  type: "RAN",
                },
              ],
            },
            {
              id: "ran--ericsson-2g",
              vendor: "Ericsson",
              metric: "Ericsson 2G",
              identifier: "ericsson_2g",
              technology: "2G",
              references: [
                {
                  id: "3",
                  description: "Matching field",
                  source: "XML",
                  field: "match",
                  type: "RAN",
                },
              ],
            },
          ],
        },
      ],
      isPending: false,
      isDebouncing: false,
      isError: false,
      refetch: vi.fn(),
    });
  });

  it("searches with selected type and vendor, then displays only selected technology", async () => {
    render(<MetadataDetailPage />);

    fireEvent.change(screen.getByRole("textbox", { name: "Search metadata details" }), {
      target: { value: "field" },
    });

    await waitFor(() =>
      expect(detailSearchMock).toHaveBeenLastCalledWith("field", "RAN", "Ericsson")
    );
    expect(screen.getByText("Matching field")).toBeInTheDocument();
    expect(screen.queryByText("Other technology")).not.toBeInTheDocument();
    expect(screen.queryByText("Original")).not.toBeInTheDocument();
  });

  it("hides mutation buttons when the principal only has READ_METADATA", () => {
    hasFeatureMock.mockImplementation((key: string) => key === "READ_METADATA");

    render(<MetadataDetailPage />);

    expect(screen.getByText("Original")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add New Metadata" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Original" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete Original" })).not.toBeInTheDocument();
    expect(hasFeatureMock).toHaveBeenCalledWith("CREATE_METADATA");
    expect(hasFeatureMock).toHaveBeenCalledWith("UPDATE_METADATA");
    expect(hasFeatureMock).toHaveBeenCalledWith("DELETE_METADATA");
  });
});
