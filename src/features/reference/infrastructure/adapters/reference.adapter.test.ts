import { describe, expect, it } from "vitest";

import { ReferenceFailure } from "../../application/errors/reference.failure";
import { toCmZtePage, toReferenceFilterPage, toReferenceNetworkPage } from "./reference.adapter";

const twoGRecord = {
  id: 1,
  date: "2026-09-16",
  vendor: "ZTE",
  cellName: "CELL-1",
  siteId: "SITE-1",
  siteName: "Site One",
  bscName: "BSC-1",
  lac: "10",
  ci: "20",
  neId: "NE-1",
  cellNameAlias: "Alias",
  updatedAt: "2026-09-16T00:00:00Z",
  meid: "ME-1",
};

describe("Reference adapter", () => {
  it("removes the transport envelope and preserves the network discriminator", () => {
    expect(
      toReferenceNetworkPage("2g", {
        data: { content: [twoGRecord], totalPages: 2, totalElements: 11, ignored: true },
        status: "success",
      })
    ).toEqual({ network: "2g", entries: [twoGRecord], totalPages: 2, totalEntries: 11 });
  });

  it("maps CM-ZTE and filter pages to domain-facing models", () => {
    const cmZte = {
      id: "10::166::6",
      cellIdentity: "CELL",
      userLabel: "Label",
      updatedAt: "now",
      gbtsSiteManager: "GBTS",
      gbssFunction: "GBSS",
      ggsmCell: "GGSN",
    };
    expect(toCmZtePage({ data: { content: [cmZte], totalPages: 1, totalElements: 1 } })).toEqual({
      entries: [cmZte],
      totalPages: 1,
      totalEntries: 1,
    });
    expect(
      toReferenceFilterPage({
        data: { content: ["A", "B"], page: 1, totalPages: 3, totalElements: 5 },
      })
    ).toEqual({ values: ["A", "B"], pageIndex: 1, totalPages: 3, totalEntries: 5 });
  });

  it("normalizes nullish text values and omits empty filter options", () => {
    expect(
      toReferenceNetworkPage("2g", {
        data: {
          content: [
            {
              ...twoGRecord,
              date: null,
              vendor: undefined,
              bscName: null,
              lac: undefined,
            },
          ],
          totalPages: 1,
          totalElements: 1,
        },
      })
    ).toEqual({
      network: "2g",
      entries: [
        {
          ...twoGRecord,
          date: "",
          vendor: "",
          bscName: "",
          lac: "",
        },
      ],
      totalPages: 1,
      totalEntries: 1,
    });

    expect(
      toCmZtePage({
        data: {
          content: [
            {
              id: "10::166::6",
              cellIdentity: null,
              userLabel: undefined,
              updatedAt: "now",
              gbtsSiteManager: null,
              gbssFunction: "GBSS",
              ggsmCell: null,
            },
          ],
          totalPages: 1,
          totalElements: 1,
        },
      })
    ).toEqual({
      entries: [
        {
          id: "10::166::6",
          cellIdentity: "",
          userLabel: "",
          updatedAt: "now",
          gbtsSiteManager: "",
          gbssFunction: "GBSS",
          ggsmCell: "",
        },
      ],
      totalPages: 1,
      totalEntries: 1,
    });

    expect(
      toReferenceFilterPage({
        data: { content: [null, "A", undefined, ""], page: 0, totalPages: 1, totalElements: 4 },
      })
    ).toEqual({ values: ["A"], pageIndex: 0, totalPages: 1, totalEntries: 4 });
  });

  it("rejects malformed envelopes and entries as contract failures", () => {
    for (const response of [
      { data: { content: [], totalPages: "one", totalElements: 0 } },
      { data: { content: [{ ...twoGRecord, id: "1" }], totalPages: 1, totalElements: 1 } },
    ]) {
      expect(() => toReferenceNetworkPage("2g", response)).toThrowError(
        expect.objectContaining<Partial<ReferenceFailure>>({ kind: "contract" })
      );
    }
  });
});
