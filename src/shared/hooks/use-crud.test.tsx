import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getListMock,
  getOneMock,
  createMock,
  updateMock,
  deleteOneMock,
  customMock,
  dataProviderMock,
} = vi.hoisted(() => {
  const getListMock = vi.fn();
  const getOneMock = vi.fn();
  const createMock = vi.fn();
  const updateMock = vi.fn();
  const deleteOneMock = vi.fn();
  const customMock = vi.fn();

  const dataProviderMock: {
    getList: typeof getListMock;
    getOne: typeof getOneMock;
    create: typeof createMock;
    update: typeof updateMock;
    deleteOne: typeof deleteOneMock;
    custom?: typeof customMock;
  } = {
    getList: getListMock,
    getOne: getOneMock,
    create: createMock,
    update: updateMock,
    deleteOne: deleteOneMock,
    custom: customMock,
  };

  return {
    getListMock,
    getOneMock,
    createMock,
    updateMock,
    deleteOneMock,
    customMock,
    dataProviderMock,
  };
});

vi.mock("@/provider/dataProvider", () => ({
  useDataProvider: () => dataProviderMock,
}));

import { useCreate, useCustomMutation, useDelete, useList, useOne, useUpdate } from "./use-crud";

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

function createWrapper(queryClient: QueryClient) {
  return ({ children }: { children?: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

describe("shared CRUD hooks", () => {
  beforeEach(() => {
    for (const mock of [
      getListMock,
      getOneMock,
      createMock,
      updateMock,
      deleteOneMock,
      customMock,
    ]) {
      mock.mockReset();
    }

    dataProviderMock.custom = customMock;
    getListMock.mockResolvedValue({ data: [], total: 0 });
    getOneMock.mockResolvedValue({ data: { id: 1 }, status: "success", message: "" });
    createMock.mockResolvedValue({ data: { id: 2 }, status: "success", message: "" });
    updateMock.mockResolvedValue({ data: { id: 1 }, status: "success", message: "" });
    deleteOneMock.mockResolvedValue({ data: { id: 1 }, status: "success", message: "" });
    customMock.mockResolvedValue({ data: { ok: true }, status: "success", message: "" });
  });

  it("fetches lists and details through the data provider", async () => {
    const queryClient = createQueryClient();
    const wrapper = createWrapper(queryClient);
    const listParams = {
      resource: "users",
      pagination: { currentPage: 2, pageSize: 20 },
      filters: [{ field: "status", operator: "eq" as const, value: "ACTIVE" }],
      sorters: [{ field: "name", order: "asc" as const }],
      meta: { tenant: "acme" },
    };

    const list = renderHook(() => useList(listParams), { wrapper });
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true));
    expect(getListMock).toHaveBeenCalledWith(listParams);

    const detail = renderHook(
      () => useOne({ resource: "users", id: 7, meta: { include: "role" } }),
      {
        wrapper,
      }
    );
    await waitFor(() => expect(detail.result.current.isSuccess).toBe(true));
    expect(getOneMock).toHaveBeenCalledWith({
      resource: "users",
      id: 7,
      meta: { include: "role" },
    });
  });

  it("creates a resource and invalidates its query family", async () => {
    const queryClient = createQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const { result } = renderHook(() => useCreate(), { wrapper: createWrapper(queryClient) });

    await result.current.mutateAsync({
      resource: "users",
      variables: { name: "Alice" },
      meta: { source: "test" },
    });

    expect(createMock).toHaveBeenCalledWith({
      resource: "users",
      variables: { name: "Alice" },
      meta: { source: "test" },
    });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["users"] });
  });

  it("updates and deletes records while invalidating list and detail caches", async () => {
    const queryClient = createQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const wrapper = createWrapper(queryClient);
    const update = renderHook(() => useUpdate(), { wrapper });
    const remove = renderHook(() => useDelete(), { wrapper });

    await update.result.current.mutateAsync({
      resource: "users",
      id: "u-1",
      variables: { active: false },
      meta: { audit: true },
    });
    await remove.result.current.mutateAsync({ resource: "users", id: "u-1" });

    expect(updateMock).toHaveBeenCalledWith({
      resource: "users",
      id: "u-1",
      variables: { active: false },
      meta: { audit: true },
    });
    expect(deleteOneMock).toHaveBeenCalledWith({ resource: "users", id: "u-1", meta: undefined });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["users", "list"] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["users", "detail", "u-1"] });
  });

  it("delegates custom mutations and reports missing custom support", async () => {
    const queryClient = createQueryClient();
    const { result } = renderHook(() => useCustomMutation(), {
      wrapper: createWrapper(queryClient),
    });

    await result.current.mutateAsync({
      url: "/reports",
      method: "post",
      payload: { status: "ACTIVE" },
      query: { page: 1 },
      headers: { "x-client": "test" },
      meta: { tenant: "acme" },
    });
    expect(customMock).toHaveBeenCalledWith({
      url: "/reports",
      method: "post",
      payload: { status: "ACTIVE" },
      query: { page: 1 },
      headers: { "x-client": "test" },
      responseType: undefined,
      meta: { tenant: "acme" },
    });

    dataProviderMock.custom = undefined;
    const missing = renderHook(() => useCustomMutation(), {
      wrapper: createWrapper(createQueryClient()),
    });
    await expect(
      missing.result.current.mutateAsync({ url: "/reports", method: "get" })
    ).rejects.toThrow("Custom method not implemented in DataProvider");
  });
});
