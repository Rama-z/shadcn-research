import axios, { AxiosError } from "axios";
import { describe, expect, it, vi } from "vitest";

import type { MetadataApi } from "../api/metadata.api";
import { MetadataHttpRepository } from "./metadata-http.repository";

function page(pageIndex: number, totalPages: number, content: Record<string, unknown>[]) {
  return {
    data: {
      content,
      page: pageIndex,
      size: 10,
      totalElements: content.length,
      totalPages,
      last: pageIndex === totalPages - 1,
    },
  };
}

describe("Metadata HTTP repository", () => {
  const getTechnologyOptions = vi.fn().mockResolvedValue({ data: [] });
  const getTypeOptions = vi.fn().mockResolvedValue({ data: [] });
  const createMetadata = vi.fn().mockResolvedValue(undefined);
  const updateMetadata = vi.fn().mockResolvedValue(undefined);
  const deleteMetadata = vi.fn().mockResolvedValue(undefined);

  it("loads every backend page and returns one grouped catalogue", async () => {
    const getCatalogPage = vi
      .fn()
      .mockResolvedValueOnce(
        page(0, 2, [
          { id: 1, group: "PM RAN", vendor: "Huawei", technology: "4G", outputField: "A" },
        ])
      )
      .mockResolvedValueOnce(
        page(1, 2, [
          { id: 2, group: "PM RAN", vendor: "Huawei", technology: "4G", outputField: "B" },
        ])
      );
    const repository = new MetadataHttpRepository({
      getCatalogPage,
      getTechnologyOptions,
      getTypeOptions,
      createMetadata,
      updateMetadata,
      deleteMetadata,
    });

    const groups = await repository.listCatalog({ search: "huawei" });

    expect(getCatalogPage).toHaveBeenNthCalledWith(1, { search: "huawei" }, 0);
    expect(getCatalogPage).toHaveBeenNthCalledWith(2, { search: "huawei" }, 1);
    expect(groups[0].rows[0]).toMatchObject({
      id: "pm-ran--huawei-4g",
      references: [{ id: "1" }, { id: "2" }],
    });
  });

  it("collects every page of a type and vendor search so technology filtering stays complete", async () => {
    const getCatalogPage = vi
      .fn()
      .mockResolvedValueOnce(
        page(0, 3, [
          { id: 1, type: "RAN", vendor: "Ericsson", technology: "2G", outputField: "file-a" },
        ])
      )
      .mockResolvedValueOnce(
        page(1, 3, [
          { id: 2, type: "RAN", vendor: "Ericsson", technology: "4G", outputField: "file-b" },
        ])
      )
      .mockResolvedValueOnce(
        page(2, 3, [
          { id: 3, type: "RAN", vendor: "Ericsson", technology: "2G", outputField: "file-c" },
        ])
      );
    const repository = new MetadataHttpRepository({
      getCatalogPage,
      getTechnologyOptions,
      getTypeOptions,
      createMetadata,
      updateMetadata,
      deleteMetadata,
    });
    const query = { search: "file", type: "RAN", vendor: "Ericsson" };

    const groups = await repository.listCatalog(query);
    const selected = groups[0].rows.find((row) => row.technology === "2G");

    expect(getCatalogPage).toHaveBeenCalledTimes(3);
    expect(getCatalogPage).toHaveBeenNthCalledWith(3, query, 2);
    expect(selected?.references?.map((reference) => reference.id)).toEqual(["1", "3"]);
  });

  it("loads and normalizes metadata form options", async () => {
    const repository = new MetadataHttpRepository({
      getCatalogPage: vi.fn(),
      getTechnologyOptions: vi.fn().mockResolvedValue({ data: ["2G", "4G"] }),
      getTypeOptions: vi.fn().mockResolvedValue({ data: [{ type: "RAN" }, { type: "CORE" }] }),
      createMetadata,
      updateMetadata,
      deleteMetadata,
    });

    await expect(repository.getFormOptions()).resolves.toEqual({
      technologies: ["2G", "4G"],
      types: ["RAN", "CORE"],
    });
  });

  it("persists a new metadata reference", async () => {
    const createMetadata = vi.fn().mockResolvedValue({ id: 31 });
    const repository = new MetadataHttpRepository({
      getCatalogPage: vi.fn(),
      getTechnologyOptions,
      getTypeOptions,
      createMetadata,
      updateMetadata,
      deleteMetadata,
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

    await expect(repository.createMetadata(input)).resolves.toBeUndefined();
    expect(createMetadata).toHaveBeenCalledWith(input);
  });

  it("preserves the backend error message for mutation failures", async () => {
    const createMetadata = vi.fn().mockRejectedValue(
      new AxiosError("Request failed", "400", undefined, undefined, {
        data: {
          error: { message: "Failed to record activity log. Operation has been rolled back." },
        },
        status: 400,
        statusText: "Bad Request",
        headers: {},
        config: { headers: new axios.AxiosHeaders() },
      })
    );
    const repository = new MetadataHttpRepository({
      getCatalogPage: vi.fn(),
      getTechnologyOptions,
      getTypeOptions,
      createMetadata,
      updateMetadata,
      deleteMetadata,
    });

    await expect(
      repository.createMetadata({
        technology: "4G",
        type: "RAN",
        vendor: "Ericsson",
        outputField: "cell_id",
        sourceType: "",
        sourceField: "",
        neName: "",
        remarks: "",
      })
    ).rejects.toMatchObject({
      message: "Failed to record activity log. Operation has been rolled back.",
    });
  });

  it("updates and deletes using the backend reference ID", async () => {
    const repository = new MetadataHttpRepository({
      getCatalogPage: vi.fn(),
      getTechnologyOptions,
      getTypeOptions,
      createMetadata,
      updateMetadata,
      deleteMetadata,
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

    await repository.updateMetadata("31", input);
    await repository.deleteMetadata("31");

    expect(updateMetadata).toHaveBeenCalledWith("31", input);
    expect(deleteMetadata).toHaveBeenCalledWith("31");
  });

  it("translates forbidden and transport failures", async () => {
    const forbiddenApi: MetadataApi = {
      getCatalogPage: vi.fn().mockRejectedValue(
        new AxiosError("forbidden", "403", undefined, undefined, {
          data: undefined,
          status: 403,
          statusText: "Forbidden",
          headers: {},
          config: { headers: new axios.AxiosHeaders() },
        })
      ),
      getTechnologyOptions,
      getTypeOptions,
      createMetadata,
      updateMetadata,
      deleteMetadata,
    };
    await expect(
      new MetadataHttpRepository(forbiddenApi).listCatalog({ search: "" })
    ).rejects.toMatchObject({ kind: "forbidden" });

    const offlineApi: MetadataApi = {
      getCatalogPage: vi.fn().mockRejectedValue(new Error("offline")),
      getTechnologyOptions,
      getTypeOptions,
      createMetadata,
      updateMetadata,
      deleteMetadata,
    };
    await expect(
      new MetadataHttpRepository(offlineApi).listCatalog({ search: "" })
    ).rejects.toMatchObject({ kind: "transient" });
  });
});
