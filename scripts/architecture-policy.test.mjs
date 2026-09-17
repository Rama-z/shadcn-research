import assert from "node:assert/strict";

import { validateMigratedArchitecture } from "./architecture-policy.mjs";

const errors = validateMigratedArchitecture({
  legacyFeatures: ["activity-log"],
  migratedFeatures: ["activity-log"],
  files: [
    "src/features/activity-log/index.ts",
    "src/features/activity-log/composition.ts",
    "src/features/activity-log/activity-log.types.ts",
    "src/features/activity-log/domain/activity-log-entry.ts",
  ],
  imports: [
    {
      from: "src/features/activity-log/index.ts",
      to: "src/features/activity-log/infrastructure/activity-log.dto.ts",
      specifier: "./infrastructure/activity-log.dto",
    },
    {
      from: "src/features/activity-log/composition.ts",
      to: "src/features/activity-log/presentation/activity-log.queries.ts",
      specifier: "./presentation/activity-log.queries",
    },
    {
      from: "src/features/activity-log/domain/activity-log-entry.ts",
      to: "src/features/activity-log/presentation/activity-log.queries.ts",
      specifier: "../presentation/activity-log.queries",
    },
  ],
  exceptionEdges: [
    {
      ruleId: "feature-deep-import",
      from: "src/routes/activity-log-page.tsx",
      to: "src/features/activity-log/presentation/components/activity-log-page.tsx",
    },
  ],
});

assert.ok(errors.some((error) => error.includes("both legacy and migrated")));
assert.ok(errors.some((error) => error.includes("legacy-shaped file")));
assert.ok(errors.some((error) => error.includes("public API")));
assert.ok(errors.some((error) => error.includes("composition.ts")));
assert.ok(errors.some((error) => error.includes("Domain")));
assert.ok(errors.some((error) => error.includes("cannot retain an exception")));

console.log("Architecture policy negative cases passed.");
