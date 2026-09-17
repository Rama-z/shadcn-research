import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDynamicBreadcrumbStore } from "@/shared/presentation/dynamic-breadcrumb-store";

const { navigateMock, queryState, useMetadataCatalogMock } = vi.hoisted(() => {
  const queryState = {
    data: [
      {
        id: "pm-ran",
        name: "PM RAN",
        categories: [],
        rows: [
          {
            id: "pm-ran--huawei-4g",
            metric: "Huawei 4G",
            identifier: "huawei_4g",
            technology: "4G",
          },
        ],
      },
    ],
    error: null as Error | null,
    isLoading: false,
    refetch: vi.fn(),
  };
  return {
    navigateMock: vi.fn(),
    queryState,
    useMetadataCatalogMock: vi.fn(() => queryState),
  };
});

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigateMock }));
vi.mock("../use-metadata-catalog", () => ({
  useMetadataCatalog: useMetadataCatalogMock,
}));

import MetadataPage from "./metadata-page";

describe("MetadataPage", () => {
  beforeEach(() => {
    queryState.error = null;
    queryState.refetch.mockReset();
    navigateMock.mockReset();
    useDynamicBreadcrumbStore.getState().clear();
  });

  it("opens a stable catalogue row and publishes a generic breadcrumb", () => {
    render(<MetadataPage />);

    fireEvent.click(screen.getByRole("button", { name: /PM RAN/ }));
    fireEvent.click(screen.getByTestId("metadata-row-pm-ran--huawei-4g"));

    expect(navigateMock).toHaveBeenCalledWith({
      to: "/metadata/$metadataId",
      params: { metadataId: "pm-ran--huawei-4g" },
    });
    expect(useDynamicBreadcrumbStore.getState()).toMatchObject({
      path: "/metadata/pm-ran--huawei-4g",
      label: "Huawei 4G",
    });
  });

  it("distinguishes request failure from an empty catalogue and retries", () => {
    queryState.error = new Error("offline");
    render(<MetadataPage />);

    expect(screen.getByRole("alert")).toHaveTextContent("Metadata catalogue could not be loaded.");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(queryState.refetch).toHaveBeenCalledOnce();
  });
});
