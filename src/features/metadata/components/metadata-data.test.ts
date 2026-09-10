import { describe, expect, it } from "vitest";

import { findMetadataSelection, metadataGroupsFromResponse } from "./metadata-data";

describe("metadata response normalizer", () => {
  it("groups flat metadata references and preserves detail rows", () => {
    const groups = metadataGroupsFromResponse({
      data: {
        content: [
          {
            id: 11,
            technology: "4G",
            type: "RAN",
            vendor: "Huawei",
            outputField: "Cell Availability",
            sourceType: "RAW File",
            sourceField: "availability",
            neName: null,
            remarks: "-",
            group: "PM RAN",
          },
          {
            id: 12,
            technology: "4G",
            type: "RAN",
            vendor: "Huawei",
            outputField: "Cell Configuration",
            sourceType: "ICAM",
            sourceField: "configuration",
            neName: null,
            remarks: "-",
            group: "PM RAN",
          },
        ],
        page: 0,
        size: 100,
        totalElements: 2,
        totalPages: 1,
        last: true,
      },
      meta: { timestamp: "2026-09-01T07:12:17.900088719Z", requestId: "req-1" },
    });

    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ name: "PM RAN" });
    expect(groups[0].rows).toHaveLength(1);
    expect(groups[0].rows[0]).toMatchObject({
      id: "11",
      metric: "Huawei 4G",
      identifier: "huawei_4g",
      technology: "4G",
    });
    expect(groups[0].rows[0].references).toEqual([
      {
        id: "11",
        description: "Cell Availability",
        source: "RAW File",
        field: "availability",
        type: "RAN",
        neName: null,
        remarks: "-",
      },
      {
        id: "12",
        description: "Cell Configuration",
        source: "ICAM",
        field: "configuration",
        type: "RAN",
        neName: null,
        remarks: "-",
      },
    ]);
  });

  it("supports an already grouped response", () => {
    const groups = metadataGroupsFromResponse({
      data: {
        content: [
          {
            id: 99,
            technology: "4G",
            type: "RAN",
            vendor: "Huawei",
            outputField: "",
            sourceType: "",
            sourceField: "",
            neName: null,
            remarks: "-",
            name: "PM RAN",
            categories: [{ name: "Cell Availability" }],
            rows: [
              {
                id: "huawei-4g",
                metric: "Huawei 4G",
                identifier: "huawei_4g",
                technology: "4G",
              },
            ],
          },
        ],
        page: 0,
        size: 100,
        totalElements: 1,
        totalPages: 1,
        last: true,
      },
      meta: { timestamp: "2026-09-01T07:12:17.900088719Z", requestId: "req-2" },
    });

    expect(groups[0]).toMatchObject({
      id: "pm-ran",
      name: "PM RAN",
      categories: [{ name: "Cell Availability" }],
      rows: [
        {
          id: "huawei-4g",
          metric: "Huawei 4G",
          identifier: "huawei_4g",
          technology: "4G",
        },
      ],
    });
    expect(findMetadataSelection("huawei-4g", groups)?.row.metric).toBe("Huawei 4G");
  });
});
