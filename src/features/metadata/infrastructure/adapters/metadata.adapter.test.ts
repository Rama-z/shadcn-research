import { describe, expect, it } from "vitest";

import { MetadataFailure } from "../../application/errors/metadata.failure";
import { findMetadataSelection } from "../../domain/entities/metadata-catalog";
import { toMetadataGroups, toMetadataOptionValues, toMetadataPage } from "./metadata.adapter";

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

describe("Metadata adapter", () => {
  it("keeps source and field empty instead of borrowing unrelated values", () => {
    const groups = toMetadataGroups([
      {
        id: 367,
        technology: "2G",
        type: "RAN",
        vendor: "Ericsson",
        outputField: "test",
        sourceType: "",
        sourceField: "",
        model: "unrelated-model",
        neName: "",
        remarks: "",
        group: "PM RAN",
      },
    ]);

    expect(groups[0].rows[0].references?.[0]).toMatchObject({
      description: "test",
      source: "-",
      field: "-",
    });
  });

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
      vendor: "Huawei",
      identifier: "huawei_4g",
      metric: "Huawei 4G",
      technology: "4G",
    });
    expect(groups[0].rows[0].references).toHaveLength(2);
    expect(groups[0].rows[0].references?.[0]).toMatchObject({
      description: "Cell Availability",
      source: "RAW File",
      field: "availability",
      type: "RAN",
      remarks: "-",
    });
    expect(groups[0].rows[0].references?.[0]).not.toHaveProperty("dataType");
    expect(findMetadataSelection("pm-ran--huawei-4g", groups)?.row.metric).toBe("Huawei 4G");
    expect(groups[0].categories).toEqual([{ id: "pm-ran-category-huawei-4g", name: "Huawei 4G" }]);

    const reversed = toMetadataGroups([...flatReferences].reverse());
    expect(reversed[0].rows[0].id).toBe("pm-ran--huawei-4g");
  });

  it("groups CORE references by vendor and neName", () => {
    const groups = toMetadataGroups([
      {
        id: 21,
        technology: "5G",
        type: "CORE",
        vendor: "Ericsson",
        outputField: "sessionId",
        sourceType: "Service Input",
        sourceField: "sessionId",
        neName: "UDM",
      },
      {
        id: 22,
        technology: "5G",
        type: "CORE",
        vendor: "Ericsson",
        outputField: "subscriberId",
        sourceType: "Service Input",
        sourceField: "subscriberId",
        neName: "UDM",
      },
      {
        id: 23,
        technology: "5G",
        type: "CORE",
        vendor: "Ericsson",
        outputField: "policyId",
        sourceType: "Service Input",
        sourceField: "policyId",
        neName: "PCF",
      },
    ]);

    expect(groups[0]).toMatchObject({ id: "core", name: "CORE" });
    expect(groups[0].rows).toHaveLength(2);
    expect(groups[0].rows[0]).toMatchObject({
      id: "core--ericsson-udm",
      vendor: "Ericsson",
      metric: "Ericsson UDM",
      identifier: "ericsson_udm",
      technology: "5G",
      neType: "UDM",
    });
    expect(groups[0].rows[0].references).toHaveLength(2);
    expect(groups[0].rows[1]).toMatchObject({
      id: "core--ericsson-pcf",
      neType: "PCF",
    });
    expect(groups[0].categories.map((category) => category.name)).toEqual([
      "Ericsson UDM",
      "Ericsson PCF",
    ]);
  });

  it("does not use technology as a CORE category dimension", () => {
    const groups = toMetadataGroups([
      {
        type: "CORE",
        vendor: "Ericsson",
        technology: "4G",
        neName: "HSS",
        outputField: "subscriberId",
      },
      {
        type: "CORE",
        vendor: "Ericsson",
        technology: "5G",
        neName: "HSS",
        outputField: "subscriberProfile",
      },
    ]);

    expect(groups[0].categories.map((category) => category.name)).toEqual(["Ericsson HSS"]);
  });

  it("creates RAN categories from each vendor and technology combination", () => {
    const groups = toMetadataGroups(
      ["Ericsson", "Huawei", "ZTE"].flatMap((vendor) =>
        ["2G", "4G", "5G"].map((technology) => ({
          type: "RAN",
          vendor,
          technology,
          outputField: `${vendor.toLowerCase()}_${technology.toLowerCase()}_metric`,
        }))
      )
    );

    expect(groups[0].name).toBe("RAN");
    expect(groups[0].categories.map((category) => category.name)).toEqual([
      "Ericsson 2G",
      "Ericsson 4G",
      "Ericsson 5G",
      "Huawei 2G",
      "Huawei 4G",
      "Huawei 5G",
      "ZTE 2G",
      "ZTE 4G",
      "ZTE 5G",
    ]);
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
      categories: [{ id: "pm-ran-category-huawei-4g", name: "Huawei 4G" }],
      rows: [{ id: "pm-ran--huawei-4g", metric: "Huawei 4G" }],
    });
  });

  it("rejects a malformed page instead of silently treating it as empty", () => {
    expect(() => toMetadataPage({ data: { content: [null], totalPages: "1" } })).toThrowError(
      MetadataFailure
    );
  });

  it("normalizes primitive and object metadata options", () => {
    expect(
      toMetadataOptionValues({ data: ["2G", { technology: "4G" }, "2G"] }, ["technology"])
    ).toEqual(["2G", "4G"]);
    expect(
      toMetadataOptionValues({ data: { content: [{ type: "RAN" }, { value: "CORE" }] } }, ["type"])
    ).toEqual(["RAN", "CORE"]);
  });
});
