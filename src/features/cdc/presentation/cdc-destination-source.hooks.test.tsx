import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { useQueryMock } = vi.hoisted(() => ({ useQueryMock: vi.fn() }));

vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-query")>()),
  useQuery: useQueryMock,
}));

vi.mock("../composition", () => ({
  cdcReadGateway: { listRelationships: vi.fn(), getLineage: vi.fn() },
}));

import { useCdcDestinationSourceContext } from "./cdc-destination-source.hooks";

describe("CDC destination source context", () => {
  beforeEach(() => useQueryMock.mockReset());

  it("deduplicates source options and selects source lineage by identity", () => {
    useQueryMock.mockImplementation((options?: { queryKey: readonly unknown[] }) => {
      if (!options) return {};
      if (options.queryKey[1] === "connectors") {
        return {
          data: [
            { source: { name: " source-one " } },
            { source: { name: "source-one" } },
            { source: { name: "source-two" } },
          ],
        };
      }
      return {
        data: {
          nodes: [
            { id: "other", kind: "source", topics: ["wrong"] },
            {
              id: "source-one",
              kind: "source",
              topics: ["source-one.public.orders"],
              tableIncludeList: ["public.orders"],
            },
          ],
        },
        isLoading: false,
      };
    });

    const { result } = renderHook(() =>
      useCdcDestinationSourceContext("source-one", true)
    );

    expect(result.current.sourceOptions).toEqual([
      { value: "source-one", label: "source-one" },
      { value: "source-two", label: "source-two" },
    ]);
    expect(result.current.sourceTopics).toEqual(["source-one.public.orders"]);
    expect(result.current.sourceTables).toEqual(["public.orders"]);
  });
});
