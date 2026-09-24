import { axiosInstance } from "@/lib/axios";

import { createReferenceHooks } from "./application/queries/reference.hooks";
import { createReferenceApi } from "./infrastructure/api/reference.api";
import { ReferenceHttpRepository } from "./infrastructure/repositories/reference-http.repository";

const referenceApi = createReferenceApi(axiosInstance);
const referenceRepository = new ReferenceHttpRepository(referenceApi);

export const {
  useCmZteInfiniteFilterOptions,
  useCmZteList,
  useReferenceInfiniteFilterOptions,
  useReferenceNetworkList,
} = createReferenceHooks(referenceRepository);
