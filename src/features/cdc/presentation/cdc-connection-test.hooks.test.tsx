import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { toastErrorMock, toastSuccessMock } = vi.hoisted(() => ({
  toastErrorMock: vi.fn(),
  toastSuccessMock: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { error: toastErrorMock, success: toastSuccessMock },
}));

import { useConnectionTestController } from "./cdc-connection-test.hooks";

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

describe("CDC connection test Presentation controller", () => {
  beforeEach(() => {
    toastErrorMock.mockReset();
    toastSuccessMock.mockReset();
  });

  it("binds a successful result to the tested input fingerprint", async () => {
    const execute = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useConnectionTestController({
        fingerprintInput: { host: "db.internal", password: "secret" },
        execute,
        successMessage: "Database connection test succeeded",
        failureMessage: "Database connection test failed",
      })
    );

    expect(result.current.status).toBe("idle");
    await act(async () => {
      await expect(result.current.run()).resolves.toBe(true);
    });

    expect(result.current.status).toBe("connected");
    expect(toastSuccessMock).toHaveBeenCalledWith("Database connection test succeeded");
  });

  it("returns to idle when connection input changes after success", async () => {
    const execute = vi.fn().mockResolvedValue(undefined);
    const { result, rerender } = renderHook(
      ({ password }) =>
        useConnectionTestController({
          fingerprintInput: { host: "db.internal", password },
          execute,
          successMessage: "succeeded",
          failureMessage: "failed",
        }),
      { initialProps: { password: "first" } }
    );

    await act(async () => {
      await result.current.run();
    });
    expect(result.current.status).toBe("connected");

    rerender({ password: "second" });
    expect(result.current.status).toBe("idle");
  });

  it("ignores an obsolete response when input changes during the request", async () => {
    const request = deferred();
    const execute = vi.fn().mockReturnValue(request.promise);
    const { result, rerender } = renderHook(
      ({ host }) =>
        useConnectionTestController({
          fingerprintInput: { host },
          execute,
          successMessage: "succeeded",
          failureMessage: "failed",
        }),
      { initialProps: { host: "first.internal" } }
    );

    let pending!: Promise<boolean>;
    act(() => {
      pending = result.current.run();
    });
    expect(result.current.status).toBe("testing");

    rerender({ host: "second.internal" });
    expect(result.current.status).toBe("idle");
    await act(async () => request.resolve());

    await expect(pending).resolves.toBe(false);
    expect(result.current.status).toBe("idle");
    expect(toastSuccessMock).not.toHaveBeenCalled();
  });

  it("reports a failure for the current fingerprint", async () => {
    const execute = vi.fn().mockRejectedValue(new Error("Connection rejected"));
    const { result } = renderHook(() =>
      useConnectionTestController({
        fingerprintInput: { host: "db.internal" },
        execute,
        successMessage: "succeeded",
        failureMessage: "fallback",
      })
    );

    await act(async () => {
      await expect(result.current.run()).resolves.toBe(false);
    });

    expect(result.current.status).toBe("failed");
    expect(toastErrorMock).toHaveBeenCalledWith("Connection rejected");
  });
});
