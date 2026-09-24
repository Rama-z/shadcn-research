import { describe, expect, it, vi } from "vitest";

import { createMetadataApi } from "./metadata.api";

describe("Metadata API", () => {
  it("maps a catalogue page request to the backend wire contract", async () => {
    const payload = { data: { content: [], totalPages: 1 } };
    const get = vi.fn().mockResolvedValue({ data: payload });
    const api = createMetadataApi({ get, post: vi.fn(), put: vi.fn(), delete: vi.fn() });

    await expect(api.getCatalogPage({ search: "huawei" }, 2)).resolves.toBe(payload);
    expect(get).toHaveBeenCalledWith("/reference/api/v1/metadata-reference/search", {
      params: { page: 2, size: 10, keyword: "huawei" },
    });
  });

  it("omits an empty keyword", async () => {
    const get = vi.fn().mockResolvedValue({ data: {} });
    const api = createMetadataApi({ get, post: vi.fn(), put: vi.fn(), delete: vi.fn() });

    await api.getCatalogPage({ search: "" }, 0);
    expect(get).toHaveBeenCalledWith("/reference/api/v1/metadata-reference/search", {
      params: { page: 0, size: 10 },
    });
  });

  it("sends the selected type and vendor without a technology parameter", async () => {
    const get = vi.fn().mockResolvedValue({ data: {} });
    const api = createMetadataApi({ get, post: vi.fn(), put: vi.fn(), delete: vi.fn() });

    await api.getCatalogPage({ search: "file", type: "RAN", vendor: "Ericsson" }, 1);

    expect(get).toHaveBeenCalledWith("/reference/api/v1/metadata-reference/search", {
      params: { page: 1, size: 10, keyword: "file", type: "RAN", vendor: "Ericsson" },
    });
  });

  it("loads technology and type options from their reference endpoints", async () => {
    const get = vi
      .fn()
      .mockResolvedValueOnce({ data: { data: ["2G", "4G", "5G"] } })
      .mockResolvedValueOnce({ data: { data: ["RAN", "CORE"] } });
    const api = createMetadataApi({ get, post: vi.fn(), put: vi.fn(), delete: vi.fn() });

    await expect(api.getTechnologyOptions()).resolves.toEqual({ data: ["2G", "4G", "5G"] });
    await expect(api.getTypeOptions()).resolves.toEqual({ data: ["RAN", "CORE"] });
    expect(get).toHaveBeenNthCalledWith(1, "/reference/api/v1/metadata-reference/technology", {
      params: {},
    });
    expect(get).toHaveBeenNthCalledWith(2, "/reference/api/v1/metadata-reference/type", {
      params: {},
    });
  });

  it("posts a new metadata reference using the backend payload", async () => {
    const post = vi.fn().mockResolvedValue({ data: { id: 31 } });
    const api = createMetadataApi({ get: vi.fn(), post, put: vi.fn(), delete: vi.fn() });
    const input = {
      technology: "4G",
      type: "RAN",
      vendor: "Ericsson",
      outputField: "cell_id",
      sourceType: "XML",
      sourceField: "cellId",
      neName: "eNodeB",
      remarks: "Initial configuration",
    };

    await expect(api.createMetadata(input)).resolves.toEqual({ id: 31 });
    expect(post).toHaveBeenCalledWith("/reference/api/v1/metadata-reference", input);
  });

  it("updates and deletes a reference by backend ID", async () => {
    const put = vi.fn().mockResolvedValue({ data: { id: 31 } });
    const deleteRequest = vi.fn().mockResolvedValue({ data: undefined });
    const api = createMetadataApi({
      get: vi.fn(),
      post: vi.fn(),
      put,
      delete: deleteRequest,
    });
    const input = {
      technology: "4G",
      type: "RAN",
      vendor: "Ericsson",
      outputField: "cell_id",
      sourceType: "XML",
      sourceField: "cellId",
      neName: "eNodeB",
      remarks: "Initial configuration",
    };

    await api.updateMetadata("31", input);
    await api.deleteMetadata("31");

    expect(put).toHaveBeenCalledWith("/reference/api/v1/metadata-reference/31", input);
    expect(deleteRequest).toHaveBeenCalledWith("/reference/api/v1/metadata-reference/31");
  });
});
