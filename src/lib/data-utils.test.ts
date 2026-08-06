import { describe, expect, it } from "vitest";

import { fileToBase64, generateFilter, generateSort } from "./data-utils";

describe("data provider utilities", () => {
  it("generates comma-separated sort fields and directions", () => {
    expect(
      generateSort([
        { field: "createdAt", order: "desc" },
        { field: "name", order: "asc" },
      ])
    ).toEqual({
      _sort: "createdAt,name",
      _order: "desc,asc",
    });
  });

  it("maps equality filters directly and other operators to suffixed keys", () => {
    expect(
      generateFilter([
        { field: "status", operator: "eq", value: "ACTIVE" },
        { field: "age", operator: "gte", value: 18 },
        { operator: "or", value: [{ field: "name", operator: "contains", value: "a" }] },
      ])
    ).toEqual({
      status: "ACTIVE",
      age_gte: 18,
    });
  });

  it("converts a browser file into its raw base64 payload", async () => {
    const file = new File(["hello"], "hello.txt", { type: "text/plain" });

    await expect(fileToBase64(file)).resolves.toBe("aGVsbG8=");
  });
});
