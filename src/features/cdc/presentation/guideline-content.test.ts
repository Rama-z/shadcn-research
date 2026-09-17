import { describe, expect, it } from "vitest";

import {
  FIELD_REFERENCES,
  IMPLEMENTATION_GUIDES,
  REFERENCE_SECTIONS_BY_ID,
  TROUBLESHOOTING_CONNECTOR_GUIDES,
  TROUBLESHOOTING_DATABASE_GUIDES,
  USER_GUIDE_DETAILS,
  USER_GUIDES,
} from "./guideline-content";

describe("CDC guideline content catalog", () => {
  it("keeps group identities unique and every group useful", () => {
    for (const catalog of [
      USER_GUIDES,
      FIELD_REFERENCES,
      IMPLEMENTATION_GUIDES,
      TROUBLESHOOTING_DATABASE_GUIDES,
      TROUBLESHOOTING_CONNECTOR_GUIDES,
    ]) {
      expect(new Set(catalog.map((group) => group.id)).size).toBe(catalog.length);
      expect(
        catalog.every((group) => group.title && (group.details.length > 0 || group.query))
      ).toBe(true);
    }
  });

  it("derives detail navigation and reference sections from existing groups", () => {
    const expectedUserDetailCount = USER_GUIDES.reduce(
      (count, group) => count + group.details.length,
      0
    );
    expect(USER_GUIDE_DETAILS).toHaveLength(expectedUserDetailCount);

    const referenceIds = new Set(FIELD_REFERENCES.map((group) => group.id));
    expect(Object.keys(REFERENCE_SECTIONS_BY_ID).every((id) => referenceIds.has(id))).toBe(true);
    expect(
      Object.values(REFERENCE_SECTIONS_BY_ID).every((sections) =>
        sections.every((section) => section.title && section.rows.length > 0)
      )
    ).toBe(true);
  });
});
