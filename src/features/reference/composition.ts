import { axiosInstance } from "@/lib/axios";

import { createReferenceHttpGateway } from "./infrastructure/reference.http-gateway";

export const referenceGateway = createReferenceHttpGateway(axiosInstance);
