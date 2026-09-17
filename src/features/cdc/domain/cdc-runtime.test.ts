import { describe, expect, it } from "vitest";

import {
  getConnectorActionPolicy,
  normalizeConnectorRuntimeState,
} from "./cdc-runtime";

describe("CDC connector action policy", () => {
  it.each([
    [" RUNNING ", "running"],
    ["paused", "paused"],
    ["FAILED", "failed"],
    ["unassigned", "unassigned"],
    ["restarting", "unknown"],
    ["", "unknown"],
  ] as const)("normalizes %s to %s", (rawState, expectedState) => {
    expect(normalizeConnectorRuntimeState(rawState)).toBe(expectedState);
  });

  it.each([
    ["running", { pause: true, resume: false, restart: false }],
    ["paused", { pause: false, resume: true, restart: false }],
    ["failed", { pause: false, resume: false, restart: true }],
    ["unassigned", { pause: false, resume: false, restart: true }],
    ["restarting", { pause: false, resume: false, restart: false }],
  ] as const)("exposes only valid transitions for %s", (rawState, expectedTransitions) => {
    expect(getConnectorActionPolicy(rawState)).toEqual({
      state: normalizeConnectorRuntimeState(rawState),
      ...expectedTransitions,
      edit: true,
      delete: true,
    });
  });
});
