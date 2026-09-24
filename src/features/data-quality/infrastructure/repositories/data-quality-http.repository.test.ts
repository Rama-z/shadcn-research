import axios, { AxiosError } from "axios";
import { describe, expect, it, vi } from "vitest";

import type { DataQualityApi } from "../api/data-quality.api";
import { DataQualityHttpRepository } from "./data-quality-http.repository";

function createApi(overrides: Partial<DataQualityApi> = {}): DataQualityApi {
  return {
    list: vi.fn(),
    listRegions: vi.fn(),
    ...overrides,
  };
}

describe("Data Quality HTTP repository", () => {
  it("adapts raw API responses into domain-facing values", async () => {
    const api = createApi({
      listRegions: vi.fn().mockResolvedValue({ data: ["JAWA", null, "", "SUMATERA"] }),
    });

    await expect(new DataQualityHttpRepository(api).listRegions()).resolves.toEqual([
      "JAWA",
      "SUMATERA",
    ]);
  });

  it("translates forbidden and transport failures", async () => {
    const forbiddenApi = createApi({
      listRegions: vi.fn().mockRejectedValue(
        new AxiosError("forbidden", "403", undefined, undefined, {
          data: undefined,
          status: 403,
          statusText: "Forbidden",
          headers: {},
          config: { headers: new axios.AxiosHeaders() },
        })
      ),
    });
    await expect(new DataQualityHttpRepository(forbiddenApi).listRegions()).rejects.toMatchObject({
      kind: "forbidden",
    });

    const offlineApi = createApi({
      listRegions: vi.fn().mockRejectedValue(new Error("offline")),
    });
    await expect(new DataQualityHttpRepository(offlineApi).listRegions()).rejects.toMatchObject({
      kind: "transient",
    });
  });
});
