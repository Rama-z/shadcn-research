import { keepPreviousData } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import type { ActivityLogQuery } from "../../domain/repositories/activity-log.repository";
import { activityLogKeys, createActivityLogQueries } from "./activity-log.queries";

describe("Activity Log query adapter", () => {
  it("uses a stable key and delegates loading to the injected gateway", async () => {
    const query: ActivityLogQuery = {
      pageIndex: 0,
      pageSize: 10,
      search: "alice",
      fromTimestamp: 100,
      toTimestamp: 200,
    };
    const page = { entries: [], totalPages: 0, totalEntries: 0 };
    const listActivityLogs = vi.fn().mockResolvedValue(page);
    const options = createActivityLogQueries({ list: listActivityLogs }).list(query);

    expect(activityLogKeys.list(query)).toEqual(["activity-log", "list", query]);
    expect(options.queryKey).toEqual(["activity-log", "list", query]);
    expect(options.placeholderData).toBe(keepPreviousData);

    if (!options.queryFn) throw new Error("Activity Log query function is missing");
    await expect(options.queryFn({} as Parameters<typeof options.queryFn>[0])).resolves.toBe(page);
    expect(listActivityLogs).toHaveBeenCalledWith(query);
  });
});
