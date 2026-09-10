import { describe, expect, it } from "vitest";

import {
  ACCESS_CONTROL_SUPERUSER_ROLES,
  FEATURE_CATEGORIES,
  LOCAL_PROJECT_FEATURES,
  findLocalProjectFeature,
  getLocalReadFeaturesByPath,
  normalizeFeatureIdentifier,
  normalizeFeatureKey,
} from "./access-control.constants";

describe("access-control constants and feature matching", () => {
  it("contains the local feature catalog and unique categories", () => {
    expect(ACCESS_CONTROL_SUPERUSER_ROLES).toContain("Key User");
    expect(LOCAL_PROJECT_FEATURES.length).toBeGreaterThan(20);
    expect(FEATURE_CATEGORIES).toEqual([
      ...new Set(LOCAL_PROJECT_FEATURES.map(({ category }) => category)),
    ]);
    expect(
      LOCAL_PROJECT_FEATURES.every(
        (feature) => feature.featureKey === feature.featureKey.toUpperCase()
      )
    ).toBe(true);
    expect(LOCAL_PROJECT_FEATURES).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          featureKey: "READ_METADATA",
          featureName: "Read Metadata",
          action: "READ",
        }),
        expect.objectContaining({
          featureKey: "CREATE_METADATA",
          featureName: "Create Metadata",
          action: "CREATE",
        }),
        expect.objectContaining({
          featureKey: "UPDATE_METADATA",
          featureName: "Update Metadata",
          action: "UPDATE",
        }),
        expect.objectContaining({
          featureKey: "DELETE_METADATA",
          featureName: "Delete Metadata",
          action: "DELETE",
        }),
      ])
    );
  });

  it("normalizes feature identifiers and keys consistently", () => {
    expect(normalizeFeatureIdentifier("  Read_CDC   Connector ")).toBe("read cdc connector");
    expect(normalizeFeatureIdentifier(null)).toBe("");
    expect(normalizeFeatureKey(" read-cdc/connector ")).toBe("READ_CDC_CONNECTOR");
    expect(normalizeFeatureKey(undefined)).toBe("");
  });

  it("matches local features by key, exact name, or unambiguous subject", () => {
    expect(findLocalProjectFeature({ featureKey: "read_cdc_connector" })).toMatchObject({
      featureKey: "READ_CDC_CONNECTOR",
      featureName: "Read CDC Connector",
    });
    expect(findLocalProjectFeature({ featureName: "Read Data Quality" })).toMatchObject({
      featureKey: "DATA_QUALITY_PUBLIC_ROLE",
    });
    expect(findLocalProjectFeature({ name: "create Role" })).toMatchObject({
      featureKey: "CREATE_ROLE",
    });
    expect(findLocalProjectFeature({ name: "does-not-exist" })).toBeUndefined();
    expect(findLocalProjectFeature({})).toBeUndefined();
  });

  it("resolves read features for exact paths and nested paths", () => {
    expect(
      getLocalReadFeaturesByPath("/cdc-connector").map((feature) => feature.featureKey)
    ).toContain("READ_CDC_CONNECTOR");
    expect(
      getLocalReadFeaturesByPath("/cdc-connector/source/orders").map(
        (feature) => feature.featureKey
      )
    ).toEqual(expect.arrayContaining(["READ_CDC_CONNECTOR", "READ_CDC_SOURCE"]));
    expect(getLocalReadFeaturesByPath("/not-a-project-page")).toEqual([]);
    expect(getLocalReadFeaturesByPath("").map((feature) => feature.featureKey)).toContain(
      "READ_HOME"
    );
  });
});
