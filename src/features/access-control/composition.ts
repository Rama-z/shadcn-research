import { axiosInstance } from "@/lib/axios";

import { createAccessControlApi } from "./infrastructure/api/access-control.api";
import { AccessControlHttpRepository } from "./infrastructure/repositories/access-control-http.repository";

const api = createAccessControlApi(axiosInstance);
const repository = new AccessControlHttpRepository(api);

export const roleRepository = repository;
export const featureCatalogRepository = repository;
export const userAccountRepository = repository;
export const ownProfileRepository = repository;
