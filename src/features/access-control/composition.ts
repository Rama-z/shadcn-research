import { axiosInstance } from "@/lib/axios";

import type { FeatureCatalogGateway } from "./application/feature-catalog.gateway";
import type { RoleGateway } from "./application/role.gateway";
import type { OwnProfileGateway } from "./application/own-profile.gateway";
import type { UserAccountGateway } from "./application/user-account.gateway";
import { createAccessControlHttpGateway } from "./infrastructure/access-control.http-gateway";

const httpGateway = createAccessControlHttpGateway(axiosInstance);

export const roleGateway: RoleGateway = httpGateway;
export const featureCatalogGateway: FeatureCatalogGateway = httpGateway;
export const userAccountGateway: UserAccountGateway = httpGateway;
export const ownProfileGateway: OwnProfileGateway = httpGateway;
