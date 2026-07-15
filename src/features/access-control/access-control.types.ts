export type FeatureAction = "CREATE" | "READ" | "UPDATE" | "DELETE" | "ACCESS";

export type LocalFeature = {
  id: number;
  description: string | null;
  featureKey: string;
  featureName: string;
  category: string;
  action: FeatureAction;
  frontendUrl?: string;
};

export type ApiPage<T> = {
  content: T[];
  page?: number;
  size?: number;
  totalElements?: number;
  totalPages?: number;
  number?: number;
};

export type ApiEnvelope<T> = {
  status?: number | string;
  data: T;
  message?: string;
};

export type RoleDto = {
  id: number;
  name: string;
  description?: string;
  assignedUsers?: number;
  featureCount?: number;
  status?: boolean;
  isActive?: boolean;
  createdDate?: string;
  lastModifiedDate?: string;
};

export type RoleRequest = {
  name: string;
  description?: string;
  featuresId: number[];
  isActive?: boolean;
  companyType?: string;
};

export type UserDto = {
  id: string;
  fullName?: string;
  username: string;
  email?: string;
  organization?: string;
  department?: string;
  position?: string;
  role?: string;
  phone?: string;
  lastLoggedIn?: string;
  status?: "ACTIVE" | "INACTIVE" | "PENDING" | string;
  loginMethod?: "LDAP" | "LOCAL" | string;
  enabled?: boolean;
  pictUrl?: string;
  createdDate?: string;
  lastUpdatedDate?: string;
};

export type UserRequest = {
  fullName: string;
  username: string;
  password?: string;
  role: number;
  email?: string;
  phone?: string;
  loginMethod: "LDAP" | "LOCAL";
  organization?: string;
  department?: string;
  position?: string;
};

export type UserProfileRequest = {
  fullName: string;
  username?: string;
  password?: string;
  role?: number;
  email?: string;
  phone?: string;
  loginMethod?: "LDAP" | "LOCAL" | string;
  organization?: string;
  department?: string;
  position?: string;
};

export type RoleFeatureResponse = {
  featureId: string;
  featureName: string;
  isGranted: boolean;
};

export type FeatureResponse = {
  id: number;
  featureName: string;
  description?: string;
  category?: string;
};

export type FeatureGroupResponse = {
  category: string;
  features: FeatureResponse[];
};

export type TableParams = {
  smartSearch?: string;
  status?: string;
  role?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: "ASC" | "DESC";
  isAssignedToUser?: boolean;
};
