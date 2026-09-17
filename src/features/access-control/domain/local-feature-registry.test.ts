import { describe, expect, it } from "vitest";

import { diagnoseLocalFeatureMapping } from "./local-feature-registry";

describe("local Feature diagnostic mapping", () => {
  it("prefers normalized Feature Key and uses name only as a diagnostic fallback", () => {
    expect(diagnoseLocalFeatureMapping({ key: "read-role", name: "unexpected" })).toMatchObject({
      featureKey: "READ_ROLE",
    });
    expect(diagnoseLocalFeatureMapping({ name: "Read User" })).toMatchObject({
      featureKey: "READ_USER",
    });
    expect(diagnoseLocalFeatureMapping({ name: "unknown" })).toBeUndefined();
  });
});
