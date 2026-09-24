import { mutationOptions } from "@tanstack/react-query";

import type {
  CreateMetadataInput,
  MetadataRepository,
  UpdateMetadataInput,
} from "../../domain/repositories/metadata.repository";
import { metadataKeys } from "./metadata.queries";

export function createMetadataMutations(repository: MetadataRepository) {
  return {
    create: () =>
      mutationOptions({
        mutationKey: [...metadataKeys.all, "create"] as const,
        mutationFn: (input: CreateMetadataInput) => repository.createMetadata(input),
      }),
    update: () =>
      mutationOptions({
        mutationKey: [...metadataKeys.all, "update"] as const,
        mutationFn: ({ id, values }: UpdateMetadataInput) => repository.updateMetadata(id, values),
      }),
    delete: () =>
      mutationOptions({
        mutationKey: [...metadataKeys.all, "delete"] as const,
        mutationFn: (id: string) => repository.deleteMetadata(id),
      }),
  };
}
