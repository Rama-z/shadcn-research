import { act, renderHook, waitFor } from "@testing-library/react";
import type { UseMutationResult } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  useOneMock,
  useCreateMock,
  useUpdateMock,
  useRouterMock,
  useParsedMock,
  createMutation,
  updateMutation,
  oneResult,
  parsedState,
  navigateMock,
} = vi.hoisted(() => {
  const navigateMock = vi.fn();
  const createMutation = {
    mutateAsync: vi.fn(),
    isPending: false,
    isError: false,
  };
  const updateMutation = {
    mutateAsync: vi.fn(),
    isPending: false,
    isError: false,
  };
  const oneResult = {
    data: undefined as { data?: Record<string, unknown> } | undefined,
    isLoading: false,
  };
  const parsedState = {
    resource: "users",
    action: "create",
    id: undefined as string | undefined,
  };

  return {
    useOneMock: vi.fn(() => oneResult),
    useCreateMock: vi.fn(() => createMutation),
    useUpdateMock: vi.fn(() => updateMutation),
    useRouterMock: vi.fn(() => ({ navigate: navigateMock })),
    useParsedMock: vi.fn(() => parsedState),
    createMutation,
    updateMutation,
    oneResult,
    parsedState,
    navigateMock,
  };
});

vi.mock("@/shared/hooks/use-crud", () => ({
  useOne: useOneMock,
  useCreate: useCreateMock,
  useUpdate: useUpdateMock,
}));

vi.mock("@/shared/hooks/use-router", () => ({
  useRouter: useRouterMock,
  useParsed: useParsedMock,
}));

import { useForm } from "./use-form";

const response = {
  status: "success",
  message: "Saved",
  data: { id: 7, name: "Alice" },
};

describe("useForm", () => {
  beforeEach(() => {
    navigateMock.mockReset();
    useOneMock.mockClear();
    useCreateMock.mockClear();
    useUpdateMock.mockClear();
    useRouterMock.mockClear();
    useParsedMock.mockClear();
    parsedState.resource = "users";
    parsedState.action = "create";
    parsedState.id = undefined;
    oneResult.data = undefined;
    oneResult.isLoading = false;
    createMutation.isPending = false;
    createMutation.isError = false;
    updateMutation.isPending = false;
    updateMutation.isError = false;
    createMutation.mutateAsync.mockReset();
    updateMutation.mutateAsync.mockReset();
  });

  it("maps create values, calls the mutation, notifies success, and redirects", async () => {
    const onSuccess = vi.fn();
    const mapVariables = vi.fn((values: { name: string }) => ({
      name: values.name.trim(),
      normalized: true,
    }));
    createMutation.mutateAsync.mockImplementation(async (variables, options) => {
      await options?.onSuccess?.(response, variables, undefined);
      return response;
    });

    const { result } = renderHook(() =>
      useForm<{ name: string }>({
        resource: "users",
        action: "create",
        defaultValues: { name: "" },
        mapVariables,
        onSuccess,
        redirect: "/users?created=true",
      })
    );

    act(() => {
      result.current.setValue("name", " Alice ");
    });
    await act(async () => {
      await result.current.onFinish();
    });

    expect(mapVariables).toHaveBeenCalledWith({ name: " Alice " });
    expect(createMutation.mutateAsync).toHaveBeenCalledWith(
      {
        resource: "users",
        id: "",
        variables: { name: "Alice", normalized: true },
        meta: undefined,
      },
      expect.objectContaining({ onSuccess: expect.any(Function), onError: expect.any(Function) })
    );
    expect(onSuccess).toHaveBeenCalledWith(
      response,
      { name: "Alice", normalized: true },
      undefined
    );
    expect(navigateMock).toHaveBeenCalledWith({ to: "/users?created=true" });
  });

  it("resets edit forms from loaded data and disables loading only after the query settles", async () => {
    parsedState.action = "edit";
    parsedState.id = "7";
    oneResult.data = { data: { name: "Existing", active: true } };

    const { result } = renderHook(() =>
      useForm<{ name: string; active: boolean }>({
        defaultValues: { name: "Initial", active: false },
        id: "7",
        initData: true,
      })
    );

    await waitFor(() =>
      expect(result.current.getValues()).toEqual({ name: "Existing", active: true })
    );
    expect(useOneMock).toHaveBeenCalledWith(
      expect.objectContaining({
        resource: "users",
        id: "7",
        queryOptions: expect.objectContaining({ enabled: true }),
      })
    );
    expect(result.current.formLoading).toBe(false);
  });

  it("supports a caller-provided mutation and can suppress redirect", async () => {
    const customMutationMock = vi.fn();
    const customMutation = {
      mutateAsync: customMutationMock,
      isPending: false,
      isError: false,
    } as unknown as UseMutationResult<typeof response, Error, { name: string }, unknown>;
    customMutationMock.mockImplementation(async (variables, options) => {
      await options?.onSuccess?.(response, variables, "context");
      return response;
    });

    const onSuccess = vi.fn();
    const { result } = renderHook(() =>
      useForm<{ name: string }, Record<string, unknown>, Error, typeof response, { name: string }>({
        resource: "users",
        action: "create",
        defaultValues: { name: "Alice" },
        mutation: customMutation,
        redirect: false,
        onSuccess,
      })
    );

    await act(async () => {
      await result.current.onFinish();
    });

    expect(customMutationMock).toHaveBeenCalledWith(
      { name: "Alice" },
      expect.objectContaining({ onSuccess: expect.any(Function) })
    );
    expect(onSuccess).toHaveBeenCalledWith(response, { name: "Alice" }, "context");
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it("maps server validation errors to fields when no custom error handler is supplied", async () => {
    const error = {
      errors: {
        name: ["Name is already used"],
        code: "Invalid code",
      },
    };
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    createMutation.mutateAsync.mockImplementation(async (_variables, options) => {
      options?.onError?.(error);
      throw error;
    });

    const { result } = renderHook(() =>
      useForm<{ name: string; code: string }>({
        resource: "users",
        action: "create",
        defaultValues: { name: "Alice", code: "bad" },
      })
    );

    await act(async () => {
      await expect(result.current.onFinish()).rejects.toBe(error);
    });

    expect(result.current.getFieldState("name").error?.message).toBe("Name is already used");
    expect(result.current.getFieldState("code").error?.message).toBe("Invalid code");
    expect(consoleError).toHaveBeenCalledWith("Mutation failed:", error);
    consoleError.mockRestore();
  });
});
