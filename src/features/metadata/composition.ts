import { axiosInstance } from "@/lib/axios";

import { createMetadataHttpGateway } from "./infrastructure/metadata.http-gateway";

export const metadataGateway = createMetadataHttpGateway(axiosInstance);
