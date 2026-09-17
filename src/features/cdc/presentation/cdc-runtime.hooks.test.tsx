import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { executeMock, toastErrorMock, toastSuccessMock } = vi.hoisted(() => ({
  executeMock: vi.fn(),
  toastErrorMock: vi.fn(),
  toastSuccessMock: vi.fn(),
}));

vi.mock("../composition", () => ({
  cdcConnectorCommandController: { execute: executeMock },
  cdcRuntimeGateway: { getStatus: vi.fn() },
}));

vi.mock("sonner", () => ({
  toast: { error: toastErrorMock, success: toastSuccessMock },
}));

import { useCdcConnectorController } from "./cdc-runtime.hooks";

describe("CDC connector Presentation controller", () => {
  let queryClient: QueryClient;
  let invalidateQueries: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    executeMock.mockReset().mockResolvedValue(undefined);
    toastErrorMock.mockReset();
    toastSuccessMock.mockReset();
    queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  });

  function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }

  it("runs an allowed action, reports success, and invalidates every connector view", async () => {
    const { result } = renderHook(
      () =>
        useCdcConnectorController({
          target: { name: "source-one" },
          rawState: "RUNNING",
        }),
      { wrapper }
    );

    expect(result.current.policy).toMatchObject({ pause: true, resume: false, restart: false });
    await act(async () => {
      await expect(result.current.run("pause")).resolves.toBe(true);
    });

    expect(executeMock).toHaveBeenCalledWith({
      action: "pause",
      rawState: "RUNNING",
      target: { name: "source-one" },
    });
    expect(toastSuccessMock).toHaveBeenCalledWith("Connector paused successfully");
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["cdc", "connectors"] });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["cdc", "connector-details"] });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["cdc", "connector-status", "source-one"],
    });
  });

  it("returns false and reports a typed command failure", async () => {
    executeMock.mockRejectedValue(new Error("Connector cannot resume in its current state."));
    const { result } = renderHook(
      () =>
        useCdcConnectorController({
          target: { name: "source-one" },
          rawState: "FAILED",
        }),
      { wrapper }
    );

    await act(async () => {
      await expect(result.current.run("resume")).resolves.toBe(false);
    });

    expect(toastErrorMock).toHaveBeenCalledWith("Connector cannot resume in its current state.");
    expect(invalidateQueries).not.toHaveBeenCalled();
  });
});
