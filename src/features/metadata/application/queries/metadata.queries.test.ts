import { describe, expect, it, vi } from "vitest";

import type { MetadataRepository } from "../../domain/repositories/metadata.repository";
import { MetadataFailure } from "../errors/metadata.failure";
import { createMetadataQueries, metadataKeys } from "./metadata.queries";

describe("Metadata application queries", () => {
  it("uses the injected catalogue interface and a stable key", async () => {
    const listCatalog = vi.fn().mockResolvedValue([]);
    const repository: MetadataRepository = {
      listCatalog,
      getFormOptions: vi.fn(),
      createMetadata: vi.fn(),
      updateMetadata: vi.fn(),
      deleteMetadata: vi.fn(),
    };
    const query = { search: "huawei" };
    const options = createMetadataQueries(repository).catalog(query);

    expect(options.queryKey).toEqual(metadataKeys.catalog(query));
    await expect(options.queryFn?.({} as never)).resolves.toEqual([]);
    expect(listCatalog).toHaveBeenCalledWith(query);
  });

  it("retries only the first transient failure", () => {
    const repository: MetadataRepository = {
      listCatalog: vi.fn(),
      getFormOptions: vi.fn(),
      createMetadata: vi.fn(),
      updateMetadata: vi.fn(),
      deleteMetadata: vi.fn(),
    };
    const retry = createMetadataQueries(repository).catalog({ search: "" }).retry;
    if (typeof retry !== "function") throw new Error("Metadata retry policy is missing");

    expect(retry(0, new MetadataFailure("transient", "offline"))).toBe(true);
    expect(retry(1, new MetadataFailure("transient", "offline"))).toBe(false);
    expect(retry(0, new MetadataFailure("contract", "bad"))).toBe(false);
    expect(retry(0, new MetadataFailure("forbidden", "no"))).toBe(false);
  });

  it("uses a stable query for metadata form options", async () => {
    const getFormOptions = vi.fn().mockResolvedValue({ technologies: ["4G"], types: ["RAN"] });
    const repository: MetadataRepository = {
      listCatalog: vi.fn(),
      getFormOptions,
      createMetadata: vi.fn(),
      updateMetadata: vi.fn(),
      deleteMetadata: vi.fn(),
    };
    const options = createMetadataQueries(repository).formOptions();

    expect(options.queryKey).toEqual(metadataKeys.formOptions());
    await expect(options.queryFn?.({} as never)).resolves.toEqual({
      technologies: ["4G"],
      types: ["RAN"],
    });
  });
});
