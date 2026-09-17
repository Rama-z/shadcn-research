import { describe, expect, it, vi } from "vitest";

import type { DataQualityGateway, DataQualityPage } from "../application/data-quality.gateway";
import { DataQualityFailure } from "../application/data-quality.failure";
import {
  createDataQualityQueries,
  dataQualityKeys,
  preserveSameKindData,
  shouldRetryDataQualityQuery,
} from "./data-quality.queries";

const query = {
  kind: "completeness",
  pageIndex: 0,
  pageSize: 10,
  search: "",
  filters: {},
} as const;

const page: DataQualityPage = {
  kind: "completeness",
  entries: [],
  totalPages: 0,
  totalEntries: 0,
};

describe("Data Quality queries", () => {
  it("uses the injected gateway and includes the query in its key", async () => {
    const list = vi.fn().mockResolvedValue(page);
    const gateway: DataQualityGateway = {
      list,
      listRegions: vi.fn().mockResolvedValue(["JAWA"]),
    };
    const options = createDataQualityQueries(gateway).list(query);

    expect(options.queryKey).toEqual(dataQualityKeys.list(query));
    await expect(options.queryFn?.({} as never)).resolves.toBe(page);
    expect(list).toHaveBeenCalledWith(query);
  });

  it("keeps placeholder data only within the same record kind", () => {
    expect(preserveSameKindData(page, "completeness")).toBe(page);
    expect(preserveSameKindData(page, "timeliness")).toBeUndefined();
  });

  it("automatically retries one transient failure only", () => {
    const transient = new DataQualityFailure("transient", "offline");
    expect(shouldRetryDataQualityQuery(0, transient)).toBe(true);
    expect(shouldRetryDataQualityQuery(1, transient)).toBe(false);
    expect(shouldRetryDataQualityQuery(0, new DataQualityFailure("contract", "bad payload"))).toBe(
      false
    );
    expect(shouldRetryDataQualityQuery(0, new DataQualityFailure("forbidden", "forbidden"))).toBe(
      false
    );
  });
});
