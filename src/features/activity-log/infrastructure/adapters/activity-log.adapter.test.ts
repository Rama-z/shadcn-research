import { describe, expect, it } from "vitest";

import { ActivityLogContractError } from "./activity-log-contract.error";
import { toActivityLogPage } from "./activity-log.adapter";

describe("Activity Log response mapping", () => {
  it("maps a backend page into the application read model", () => {
    const page = toActivityLogPage({
      data: {
        content: [
          {
            id: 17,
            username: "alice",
            activityLog: "Updated a role",
            activityDate: "2026-09-10T08:44:59.308Z",
          },
        ],
        totalPages: 4,
        totalElements: 31,
        number: 0,
        numberOfElements: 1,
        size: 10,
        pageable: {
          offset: 0,
          pageNumber: 0,
          pageSize: 10,
          paged: true,
          sort: { empty: true, sorted: false, unsorted: true },
        },
        sort: { empty: true, sorted: false, unsorted: true },
      },
      status: 200,
      message: null,
    });

    expect(page).toEqual({
      entries: [
        {
          id: 17,
          username: "alice",
          activity: "Updated a role",
          occurredAt: new Date("2026-09-10T08:44:59.308Z"),
        },
      ],
      totalPages: 4,
      totalEntries: 31,
    });
  });

  it("maps an invalid activity date to null without rejecting the page", () => {
    const page = toActivityLogPage({
      data: {
        content: [
          {
            id: 18,
            username: "bob",
            activityLog: "Viewed a dashboard",
            activityDate: "not-an-iso-date",
          },
        ],
        totalPages: 1,
        totalElements: 1,
        number: 0,
        numberOfElements: 1,
        size: 10,
        pageable: {
          offset: 0,
          pageNumber: 0,
          pageSize: 10,
          paged: true,
          sort: { empty: true, sorted: false, unsorted: true },
        },
        sort: { empty: true, sorted: false, unsorted: true },
      },
      status: 200,
      message: null,
    });

    expect(page.entries[0]?.occurredAt).toBeNull();
  });

  it("rejects a malformed required response field with a contract error", () => {
    expect(() =>
      toActivityLogPage({
        data: {
          content: "not-an-array",
          totalPages: 1,
          totalElements: 1,
        },
      })
    ).toThrowError(ActivityLogContractError);
  });
});
