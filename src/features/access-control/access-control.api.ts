import { axiosInstance } from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constant/apiEndpoints";

import type {
  ApiEnvelope,
  ApiPage,
  FeatureGroupResponse,
  RoleDto,
  RoleFeatureResponse,
  RoleRequest,
  TableParams,
  UserDto,
  UserProfileRequest,
  UserRequest,
} from "./access-control.types";

const stripEmpty = <T extends Record<string, unknown>>(params?: T) =>
  params
    ? Object.fromEntries(
        Object.entries(params).filter(([, value]) => value !== undefined && value !== "")
      )
    : undefined;

export async function getRoles(params?: TableParams) {
  const response = await axiosInstance.get<ApiEnvelope<ApiPage<RoleDto>>>(
    API_ENDPOINTS.ROLES.GET_LIST,
    { params: stripEmpty(params) }
  );

  return response.data;
}

export async function getRole(roleId: number | string) {
  const response = await axiosInstance.get<ApiEnvelope<RoleDto>>(`${API_ENDPOINTS.ROLES.CRUD}/${roleId}`);

  return response.data;
}

export async function createRole(payload: RoleRequest) {
  const response = await axiosInstance.post<ApiEnvelope<RoleDto>>(API_ENDPOINTS.ROLES.CRUD, payload);

  return response.data;
}

export async function updateRole(roleId: number | string, payload: RoleRequest) {
  const response = await axiosInstance.put<ApiEnvelope<RoleDto>>(
    `${API_ENDPOINTS.ROLES.CRUD}/${roleId}`,
    payload
  );

  return response.data;
}

export async function deleteRole(roleId: number | string) {
  const response = await axiosInstance.delete<ApiEnvelope<object>>(
    `${API_ENDPOINTS.ROLES.CRUD}/${roleId}`
  );

  return response.data;
}

export async function toggleRoleStatus(roleId: number | string) {
  const response = await axiosInstance.put<ApiEnvelope<object>>(
    `${API_ENDPOINTS.ROLES.CHANGE_STATUS}/${roleId}`
  );

  return response.data;
}

export async function getRoleFeatures(roleId: number | string) {
  const response = await axiosInstance.get<ApiEnvelope<Record<string, RoleFeatureResponse[]>[]>>(
    `${API_ENDPOINTS.ROLES.GET_FEATURES}/${roleId}`
  );

  return response.data;
}

export async function getRoleUsers(roleId: number | string, params?: TableParams) {
  const response = await axiosInstance.get<ApiEnvelope<ApiPage<UserDto>>>(
    `${API_ENDPOINTS.ROLES.GET_USERS}/${roleId}`,
    { params: stripEmpty(params) }
  );

  return response.data;
}

export async function getGroupedFeatures() {
  const response = await axiosInstance.get<ApiEnvelope<FeatureGroupResponse[]>>(
    API_ENDPOINTS.ROLES.GET_ALL_FEATURES
  );

  return response.data;
}

export async function getUsers(params?: TableParams) {
  const response = await axiosInstance.get<ApiEnvelope<ApiPage<UserDto>>>(
    API_ENDPOINTS.USERS.GET_LIST,
    { params: stripEmpty(params) }
  );

  return response.data;
}

export async function getUser(userId: number | string) {
  const response = await axiosInstance.get<ApiEnvelope<UserDto>>(API_ENDPOINTS.USERS.GET_ONE(userId));

  return response.data;
}

export async function createUser(payload: UserRequest) {
  const response = await axiosInstance.post<ApiEnvelope<object>>(API_ENDPOINTS.USERS.CRUD, payload);

  return response.data;
}

export async function updateUser(userId: number | string, payload: UserRequest) {
  const response = await axiosInstance.put<ApiEnvelope<object>>(
    API_ENDPOINTS.USERS.UPDATE(userId),
    payload
  );

  return response.data;
}

export async function deleteUser(userId: number | string) {
  const response = await axiosInstance.delete<ApiEnvelope<object>>(API_ENDPOINTS.USERS.DELETE(userId));

  return response.data;
}

export async function toggleUserStatus(userId: number | string) {
  const response = await axiosInstance.put<ApiEnvelope<object>>(
    `${API_ENDPOINTS.USERS.CHANGE_STATUS}/${userId}`
  );

  return response.data;
}

export async function searchLdapUsers(name: string) {
  const response = await axiosInstance.get<ApiEnvelope<Array<Pick<UserDto, "username" | "fullName" | "email">>>>(
    API_ENDPOINTS.USERS.SEARCH_USER,
    { params: { name } }
  );

  return response.data;
}

export async function getUserProfile() {
  const response = await axiosInstance.get<ApiEnvelope<UserDto>>(API_ENDPOINTS.USERS.GET_PROFILE);

  return response.data;
}

export async function updateUserProfile(payload: UserProfileRequest) {
  const response = await axiosInstance.put<ApiEnvelope<UserDto>>(
    API_ENDPOINTS.USERS.UPDATE_PROFILE,
    payload
  );

  return response.data;
}
