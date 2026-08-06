import { renderHook } from "@testing-library/react";
import type { AxiosInstance } from "axios";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { axiosInstanceMock, getApiUrlMock } = vi.hoisted(() => ({
  axiosInstanceMock: Object.assign(vi.fn(), {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  }),
  getApiUrlMock: vi.fn(() => "https://default.api"),
}));

vi.mock("@/lib/axios", () => ({
  axiosInstance: axiosInstanceMock,
}));

vi.mock("@/lib/runtime-config", () => ({
  getApiUrl: getApiUrlMock,
}));

import { DataProviders, dataProvider, defaultDataProvider, useDataProvider } from "./dataProvider";

const httpClient = axiosInstanceMock as unknown as AxiosInstance;

describe("dataProvider", () => {
  beforeEach(() => {
    axiosInstanceMock.mockReset();
    axiosInstanceMock.get.mockReset();
    axiosInstanceMock.post.mockReset();
    axiosInstanceMock.put.mockReset();
    axiosInstanceMock.delete.mockReset();
  });

  it("builds list requests and unwraps nested paginated responses", async () => {
    const rows = [{ id: 1, name: "Alice" }];
    axiosInstanceMock.get.mockResolvedValue({
      data: {
        data: { content: rows, totalElements: 42 },
        status: "success",
        message: "ok",
      },
      headers: { "x-total-count": "99" },
    });
    const provider = dataProvider("https://api.example", httpClient);

    await expect(
      provider.getList({
        resource: "users",
        pagination: { currentPage: 2, pageSize: 25 },
        sorters: [{ field: "name", order: "desc" }],
        filters: [
          { field: "status", operator: "eq", value: "ACTIVE" },
          { field: "age", operator: "gte", value: 18 },
        ],
      })
    ).resolves.toEqual({
      data: rows,
      total: 42,
      status: "success",
      message: "ok",
    });

    expect(axiosInstanceMock.get).toHaveBeenCalledWith("https://api.example/users", {
      params: {
        page: 1,
        size: 25,
        sortBy: "name",
        sortOrder: "DESC",
        status: "ACTIVE",
        age_gte: 18,
      },
    });
  });

  it("supports alternate list response shapes and header totals", async () => {
    const provider = dataProvider("https://api.example", httpClient);

    axiosInstanceMock.get.mockResolvedValueOnce({
      data: { content: [{ id: 1 }], totalElements: 3 },
      headers: { "x-total-count": "8" },
    });
    await expect(provider.getList({ resource: "flat" })).resolves.toMatchObject({
      data: [{ id: 1 }],
      total: 3,
    });

    axiosInstanceMock.get.mockResolvedValueOnce({
      data: { data: [{ id: 2 }], total: 4 },
      headers: {},
    });
    await expect(provider.getList({ resource: "array" })).resolves.toMatchObject({
      data: [{ id: 2 }],
      total: 4,
    });

    axiosInstanceMock.get.mockResolvedValueOnce({ data: [{ id: 3 }], headers: {} });
    await expect(provider.getList({ resource: "raw" })).resolves.toMatchObject({
      data: [{ id: 3 }],
      total: 1,
    });
  });

  it("supports the remaining CRUD operations and resource ids", async () => {
    const provider = dataProvider("https://api.example", httpClient);
    const response = { status: "success", data: { id: 7 } };
    axiosInstanceMock.get.mockResolvedValue({ data: response });
    axiosInstanceMock.post.mockResolvedValue({ data: response });
    axiosInstanceMock.put.mockResolvedValue({ data: response });
    axiosInstanceMock.delete.mockResolvedValue({ data: response });

    await expect(provider.getMany?.({ resource: "users", ids: [1, 2] })).resolves.toBe(response);
    await expect(provider.getOne({ resource: "users", id: 7 })).resolves.toBe(response);
    await expect(provider.getOne({ resource: "users", id: "" })).resolves.toBe(response);
    await expect(
      provider.create({ resource: "users", variables: { name: "Alice" } })
    ).resolves.toBe(response);
    await expect(
      provider.update({ resource: "users", id: 7, variables: { name: "Updated" } })
    ).resolves.toBe(response);
    await expect(provider.deleteOne({ resource: "users", id: 7 })).resolves.toBe(response);

    expect(axiosInstanceMock.get).toHaveBeenNthCalledWith(1, "https://api.example/users", {
      params: { id: [1, 2] },
    });
    expect(axiosInstanceMock.get).toHaveBeenNthCalledWith(2, "https://api.example/users/7");
    expect(axiosInstanceMock.get).toHaveBeenNthCalledWith(3, "https://api.example/users");
    expect(axiosInstanceMock.post).toHaveBeenCalledWith("https://api.example/users", {
      name: "Alice",
    });
    expect(axiosInstanceMock.put).toHaveBeenCalledWith("https://api.example/users/7", {
      name: "Updated",
    });
    expect(axiosInstanceMock.delete).toHaveBeenCalledWith("https://api.example/users/7");
  });

  it("builds custom relative and absolute requests with query metadata", async () => {
    const provider = dataProvider("https://api.example", httpClient);
    const response = { status: "success", data: { ok: true } };
    axiosInstanceMock.mockResolvedValue({ data: response });

    await expect(
      provider.custom?.({
        url: "/reports",
        method: "post",
        payload: { filter: "active" },
        query: { page: 1 },
        meta: { tenant: "acme" },
        headers: { "x-client": "test" },
      })
    ).resolves.toBe(response);

    await provider.custom?.({ url: "https://external.example/report", method: "get" });

    expect(axiosInstanceMock).toHaveBeenNthCalledWith(1, {
      url: "https://api.example/reports",
      method: "post",
      headers: { "x-client": "test" },
      data: { filter: "active" },
      params: { page: 1, tenant: "acme" },
    });
    expect(axiosInstanceMock).toHaveBeenNthCalledWith(2, {
      url: "https://external.example/report",
      method: "get",
      headers: undefined,
      data: undefined,
      params: {},
    });
  });

  it("uses the default provider and honors an injected provider context", () => {
    const customProvider = dataProvider("https://custom.api", httpClient);
    const defaultResult = renderHook(() => useDataProvider());
    expect(defaultResult.result.current).toBe(defaultDataProvider);
    expect(defaultResult.result.current.getApiUrl()).toBe("https://default.api");

    const customResult = renderHook(() => useDataProvider(), {
      wrapper: ({ children }: { children?: ReactNode }) =>
        createElement(DataProviders, { value: customProvider }, children),
    });
    expect(customResult.result.current).toBe(customProvider);
  });
});
