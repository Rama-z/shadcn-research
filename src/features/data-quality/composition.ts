import { axiosInstance } from "@/lib/axios";

import { createDataQualityHttpGateway } from "./infrastructure/data-quality.http-gateway";

export const dataQualityGateway = createDataQualityHttpGateway(axiosInstance);
