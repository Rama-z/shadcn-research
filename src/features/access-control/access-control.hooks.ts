import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  createRole,
  createUser,
  deleteRole,
  deleteUser,
  getGroupedFeatures,
  getRole,
  getRoleFeatures,
  getRoles,
  getUserProfile,
  getUsers,
  toggleRoleStatus,
  toggleUserStatus,
  updateRole,
  updateUserProfile,
  updateUser,
} from "./access-control.api";
import { getStoredAuth, setStoredAuth } from "@/lib/auth";
import { useAuthStore } from "@/store/auth-store";
import type { RoleRequest, TableParams, UserProfileRequest, UserRequest } from "./access-control.types";

export const accessControlKeys = {
  all: ["access-control"] as const,
  features: () => [...accessControlKeys.all, "features"] as const,
  roles: (params?: TableParams) => [...accessControlKeys.all, "roles", params] as const,
  role: (id?: number | string) => [...accessControlKeys.all, "role", id] as const,
  roleFeatures: (id?: number | string) => [...accessControlKeys.all, "role-features", id] as const,
  users: (params?: TableParams) => [...accessControlKeys.all, "users", params] as const,
  profile: () => [...accessControlKeys.all, "profile"] as const,
};

function getErrorMessage(error: unknown, fallback: string) {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string" &&
    error.message.trim()
  ) {
    return error.message;
  }

  return fallback;
}

export function useGroupedFeatures() {
  return useQuery({
    queryKey: accessControlKeys.features(),
    queryFn: getGroupedFeatures,
    staleTime: 5 * 60 * 1000,
  });
}

export function useRoles(params?: TableParams) {
  return useQuery({
    queryKey: accessControlKeys.roles(params),
    queryFn: () => getRoles(params),
  });
}

export function useRole(roleId?: number | string) {
  return useQuery({
    queryKey: accessControlKeys.role(roleId),
    queryFn: () => getRole(roleId as number | string),
    enabled: Boolean(roleId),
  });
}

export function useRoleFeatures(roleId?: number | string) {
  return useQuery({
    queryKey: accessControlKeys.roleFeatures(roleId),
    queryFn: () => getRoleFeatures(roleId as number | string),
    enabled: Boolean(roleId),
  });
}

export function useRoleMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: accessControlKeys.all });

  const create = useMutation({
    mutationFn: (payload: RoleRequest) => createRole(payload),
    onSuccess: () => {
      toast.success("Role created");
      invalidate();
    },
  });

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload: RoleRequest }) =>
      updateRole(id, payload),
    onSuccess: () => {
      toast.success("Role updated");
      invalidate();
    },
  });

  const remove = useMutation({
    mutationFn: (id: number | string) => deleteRole(id),
    onSuccess: () => {
      toast.success("Role deleted");
      invalidate();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to delete role"));
    },
  });

  const toggleStatus = useMutation({
    mutationFn: (id: number | string) => toggleRoleStatus(id),
    onSuccess: () => {
      toast.success("Role status updated");
      invalidate();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to update role status"));
    },
  });

  return { create, update, remove, toggleStatus };
}

export function useUsers(params?: TableParams) {
  return useQuery({
    queryKey: accessControlKeys.users(params),
    queryFn: () => getUsers(params),
  });
}

export function useUserProfile() {
  return useQuery({
    queryKey: accessControlKeys.profile(),
    queryFn: getUserProfile,
  });
}

export function useUserMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: accessControlKeys.all });

  const create = useMutation({
    mutationFn: (payload: UserRequest) => createUser(payload),
    onSuccess: () => {
      toast.success("User created");
      invalidate();
    },
  });

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload: UserRequest }) =>
      updateUser(id, payload),
    onSuccess: () => {
      toast.success("User updated");
      invalidate();
    },
  });

  const toggleStatus = useMutation({
    mutationFn: (id: number | string) => toggleUserStatus(id),
    onSuccess: () => {
      toast.success("User status updated");
      invalidate();
    },
  });

  const remove = useMutation({
    mutationFn: (id: number | string) => deleteUser(id),
    onSuccess: () => {
      toast.success("User deleted");
      invalidate();
    },
  });

  return { create, update, toggleStatus, remove };
}

export function useUserProfileMutations() {
  const queryClient = useQueryClient();

  const update = useMutation({
    mutationFn: (payload: UserProfileRequest) => updateUserProfile(payload),
    onSuccess: (response) => {
      const profile = response.data;
      const currentUser = useAuthStore.getState().user;

      if (currentUser && profile) {
        const nextUser = {
          ...currentUser,
          ...profile,
          fullname: profile.fullName ?? currentUser.fullname,
          fullName: profile.fullName ?? currentUser.fullName,
          username: profile.username ?? currentUser.username,
          email: profile.email ?? currentUser.email,
          role: profile.role ?? currentUser.role,
          loginMethod: profile.loginMethod ?? currentUser.loginMethod,
        };
        const storedAuth = getStoredAuth();

        if (storedAuth) {
          setStoredAuth({
            ...storedAuth,
            user: nextUser,
          });
        }

        useAuthStore.getState().login(nextUser);
      }

      queryClient.setQueryData(accessControlKeys.profile(), response);
      queryClient.invalidateQueries({ queryKey: accessControlKeys.users() });
      toast.success("Profile updated");
    },
  });

  return { update };
}
