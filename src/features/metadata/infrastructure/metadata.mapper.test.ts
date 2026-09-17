import { describe, expect, it } from "vitest";

import { MetadataFailure } from "../application/metadata.failure";
import { findMetadataSelection } from "../domain/metadata-catalog";
import { toMetadataGroups, toMetadataPage } from "./metadata.mapper";

const flatReferences = [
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
];

describe("Metadata mapper", () => {
  it("validates the page envelope and ignores unknown envelope fields", () => {
    expect(
      toMetadataPage({
        data: {
          content: flatReferences,
          page: 0,
          size: 10,
          totalElements: 2,
          totalPages: 1,
          last: true,
          ignored: true,
        },
        meta: { requestId: "request-1" },
      })
    ).toMatchObject({ content: flatReferences, totalPages: 1 });
  });

  it("groups flat references and creates a stable aggregate identity", () => {
    const groups = toMetadataGroups(flatReferences);

    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ id: "pm-ran", name: "PM RAN" });
    expect(groups[0].rows).toHaveLength(1);
    expect(groups[0].rows[0]).toMatchObject({
      id: "pm-ran--huawei-4g",
      identifier: "huawei_4g",
      metric: "Huawei 4G",
      technology: "4G",
    });
    expect(groups[0].rows[0].references).toHaveLength(2);
    expect(findMetadataSelection("pm-ran--huawei-4g", groups)?.row.metric).toBe("Huawei 4G");

    const reversed = toMetadataGroups([...flatReferences].reverse());
    expect(reversed[0].rows[0].id).toBe("pm-ran--huawei-4g");
  });

  it("accepts the characterized grouped entry shape", () => {
    const groups = toMetadataGroups([
      {
        name: "PM RAN",
        categories: [{ name: "Cell Availability" }],
        rows: [{ metric: "Huawei 4G", identifier: "huawei_4g", technology: "4G" }],
      },
    ]);

    expect(groups[0]).toMatchObject({
      id: "pm-ran",
      categories: [{ id: "pm-ran-category-cell-availability" }],
      rows: [{ id: "pm-ran--huawei-4g", metric: "Huawei 4G" }],
    });
  });

  it("rejects a malformed page instead of silently treating it as empty", () => {
    expect(() => toMetadataPage({ data: { content: [null], totalPages: "1" } })).toThrowError(
      MetadataFailure
    );
  });
});
