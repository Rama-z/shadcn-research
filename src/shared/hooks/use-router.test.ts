import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { navigateMock, routerMock, locationState, searchState, paramsState } = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  routerMock: { history: { back: vi.fn() } },
  locationState: { pathname: "/users/42/edit" },
  searchState: { page: 2, active: true, ignored: undefined, empty: null },
  paramsState: { id: "42" as string | undefined },
}));

vi.mock("@tanstack/react-router", () => ({
  useNavigate: vi.fn(() => navigateMock),
  useLocation: vi.fn(() => locationState),
  useParams: vi.fn(() => paramsState),
  useSearch: vi.fn(() => searchState),
  useRouter: vi.fn(() => routerMock),
}));

import { useBack, useGo, useParsed, useRouter } from "./use-router";

describe("shared router hooks", () => {
  beforeEach(() => {
    navigateMock.mockReset();
    routerMock.history.back.mockReset();
    locationState.pathname = "/users/42/edit";
    searchState.page = 2;
    searchState.active = true;
    searchState.ignored = undefined;
    searchState.empty = null;
    paramsState.id = "42";
  });

  it("exposes location and serializes usable search parameters", () => {
    const { result } = renderHook(() => useRouter());

    expect(result.current.location).toBe(locationState);
    expect(result.current.searchParams.toString()).toBe("page=2&active=true");
  });

  it("navigates with strings and filters nullish query and route params", () => {
    const { result } = renderHook(() => useRouter());

    act(() => {
      result.current.navigate("/dashboard");
    });
    expect(navigateMock).toHaveBeenNthCalledWith(1, { to: "/dashboard" });

    act(() => {
      result.current.navigate({
        to: "/users",
        replace: true,
        query: { page: 3, active: false, missing: undefined, empty: null },
        params: { id: 42, missing: undefined, empty: null },
      });
    });
    expect(navigateMock).toHaveBeenNthCalledWith(2, {
      to: "/users",
      replace: true,
      search: { page: 3, active: false },
      params: { id: 42 },
    });

    act(() => {
      result.current.navigate({ query: { page: 1 } });
    });
    expect(navigateMock).toHaveBeenCalledTimes(2);
  });

  it("parses resource, id, action, and merged route parameters", () => {
    const { result } = renderHook(() => useParsed());

    expect(result.current).toEqual({
      id: "42",
      resource: "users",
      action: "edit",
      pathname: "/users/42/edit",
      params: { page: 2, active: true, ignored: undefined, empty: null, id: "42" },
    });

    locationState.pathname = "/roles/create";
    paramsState.id = undefined;
    const created = renderHook(() => useParsed());
    expect(created.result.current.action).toBe("create");
    expect(created.result.current.resource).toBe("roles");
  });

  it("provides shorthand navigation and back actions", () => {
    const go = renderHook(() => useGo());
    act(() => go.result.current("/home"));
    expect(navigateMock).toHaveBeenCalledWith({ to: "/home" });

    const back = renderHook(() => useBack());
    act(() => back.result.current());
    expect(routerMock.history.back).toHaveBeenCalledOnce();
  });
});
