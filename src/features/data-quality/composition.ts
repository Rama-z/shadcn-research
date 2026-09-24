import { axiosInstance } from "@/lib/axios";

import { createDataQualityHooks } from "./application/queries/data-quality.hooks";
import { createDataQualityApi } from "./infrastructure/api/data-quality.api";
import { DataQualityHttpRepository } from "./infrastructure/repositories/data-quality-http.repository";

const dataQualityApi = createDataQualityApi(axiosInstance);
const dataQualityRepository = new DataQualityHttpRepository(dataQualityApi);

export const { useDataQualityList, useDataQualityRegions } =
  createDataQualityHooks(dataQualityRepository);
