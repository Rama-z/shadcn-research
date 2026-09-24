import { axiosInstance } from "@/lib/axios";

import { createMetadataHooks } from "./application/queries/metadata.hooks";
import { createMetadataApi } from "./infrastructure/api/metadata.api";
import { MetadataHttpRepository } from "./infrastructure/repositories/metadata-http.repository";

const metadataApi = createMetadataApi(axiosInstance);
const metadataRepository = new MetadataHttpRepository(metadataApi);

export const {
  useMetadataCatalog,
  useMetadataDetailSearch,
  useMetadataFormOptions,
  useCreateMetadata,
  useUpdateMetadata,
  useDeleteMetadata,
} = createMetadataHooks(metadataRepository);
