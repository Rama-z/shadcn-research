import { describe, expect, it } from "vitest";

import { formatActivityDate } from "./activity-log.constants";

describe("Activity Log date formatting", () => {
  it("shows the local date and time through seconds", () => {
    const date = new Date(2026, 8, 16, 9, 59, 16, 556);

    expect(formatActivityDate(date)).toBe("16 Sep 2026 09:59:16");
  });

  it("uses a placeholder when the activity has no date", () => {
    expect(formatActivityDate(null)).toBe("-");
  });
});
