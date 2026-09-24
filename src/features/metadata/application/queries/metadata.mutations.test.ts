import { describe, expect, it, vi } from "vitest";

import type { MetadataRepository } from "../../domain/repositories/metadata.repository";
import { createMetadataMutations } from "./metadata.mutations";

describe("Metadata application mutations", () => {
  it("uses the injected repository to create metadata", async () => {
    const createMetadata = vi.fn().mockResolvedValue(undefined);
    const updateMetadata = vi.fn().mockResolvedValue(undefined);
    const deleteMetadata = vi.fn().mockResolvedValue(undefined);
    const repository: MetadataRepository = {
      listCatalog: vi.fn(),
      getFormOptions: vi.fn(),
      createMetadata,
      updateMetadata,
      deleteMetadata,
    };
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
    const mutation = createMetadataMutations(repository).create();

    await expect(mutation.mutationFn?.(input, {} as never)).resolves.toBeUndefined();
    expect(createMetadata).toHaveBeenCalledWith(input);

    await createMetadataMutations(repository)
      .update()
      .mutationFn?.({ id: "31", values: input }, {} as never);
    await createMetadataMutations(repository)
      .delete()
      .mutationFn?.("31", {} as never);
    expect(updateMetadata).toHaveBeenCalledWith("31", input);
    expect(deleteMetadata).toHaveBeenCalledWith("31");
  });
});
