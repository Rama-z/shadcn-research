import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import ts from "typescript";

import { validateMigratedArchitecture } from "./architecture-policy.mjs";

const rootDir = process.cwd();
const sourceRoot = path.join(rootDir, "src");
const baselinePath = path.join(rootDir, "architecture", "legacy-allowlist.json");
const writeBaseline = process.argv.includes("--write-baseline");
const requestedMigrations = process.argv
  .filter((argument) => argument.startsWith("--migrate="))
  .flatMap((argument) => argument.slice("--migrate=".length).split(","))
  .filter(Boolean);

const toPosix = (value) => value.split(path.sep).join("/");
const relativePath = (value) => toPosix(path.relative(rootDir, value));
const isSourceFile = (value) =>
  value.startsWith(`${sourceRoot}${path.sep}`) &&
  /\.[cm]?[jt]sx?$/.test(value) &&
  !value.endsWith(".d.ts");

const configFile = ts.readConfigFile(path.join(rootDir, "tsconfig.app.json"), ts.sys.readFile);
if (configFile.error) {
  throw new Error(ts.formatDiagnostic(configFile.error, ts.createCompilerHost({})));
}

const parsedConfig = ts.parseJsonConfigFileContent(configFile.config, ts.sys, rootDir);
const program = ts.createProgram(parsedConfig.fileNames, parsedConfig.options);
const moduleResolutionHost = {
  fileExists: ts.sys.fileExists,
  readFile: ts.sys.readFile,
  realpath: ts.sys.realpath,
  directoryExists: ts.sys.directoryExists,
  getCurrentDirectory: () => rootDir,
  getDirectories: ts.sys.getDirectories,
};

const featureFromPath = (file) => file.match(/^src\/features\/([^/]+)\//)?.[1];
const layerFromPath = (file) =>
  file.match(
    /^src\/features\/[^/]+\/(domain|application|infrastructure|presentation)(?:\/|$)/
  )?.[1];

const imports = [];

function addImport(sourceFile, specifier) {
  const fromAbsolute = path.resolve(sourceFile.fileName);
  const resolved = ts.resolveModuleName(
    specifier,
    fromAbsolute,
    parsedConfig.options,
    moduleResolutionHost
  ).resolvedModule?.resolvedFileName;

  imports.push({
    from: relativePath(fromAbsolute),
    specifier,
    to:
      resolved && isSourceFile(path.resolve(resolved))
        ? relativePath(path.resolve(resolved))
        : null,
  });
}

for (const sourceFile of program.getSourceFiles()) {
  if (!isSourceFile(path.resolve(sourceFile.fileName))) continue;

  const visit = (node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteralLike(node.moduleSpecifier)
    ) {
      addImport(sourceFile, node.moduleSpecifier.text);
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments.length === 1 &&
      ts.isStringLiteralLike(node.arguments[0])
    ) {
      addImport(sourceFile, node.arguments[0].text);
    }

    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
}

const violations = new Map();

function addViolation(ruleId, from, to) {
  const key = `${ruleId}\0${from}\0${to}`;
  violations.set(key, { ruleId, from, to });
}

const forbiddenDomainFrameworkImport =
  /^(?:react(?:-dom)?|@tanstack\/|axios(?:\/|$)|zustand(?:\/|$)|sonner(?:\/|$))/;
const forbiddenApplicationFrameworkImport = /^(?:axios(?:\/|$)|zustand(?:\/|$)|sonner(?:\/|$))/;

for (const dependency of imports) {
  const fromFeature = featureFromPath(dependency.from);
  const toFeature = dependency.to ? featureFromPath(dependency.to) : undefined;
  const fromLayer = layerFromPath(dependency.from);
  const toLayer = dependency.to ? layerFromPath(dependency.to) : undefined;
  const target = dependency.to ?? `external:${dependency.specifier}`;

  if (
    toFeature &&
    fromFeature !== toFeature &&
    dependency.to !== `src/features/${toFeature}/index.ts` &&
    !(
      dependency.from.startsWith("src/app/") &&
      dependency.to === `src/features/${toFeature}/composition.ts`
    )
  ) {
    addViolation("feature-deep-import", dependency.from, target);
  }

  if (toFeature && /^(?:src\/(?:shared|lib|components)\/|src\/App\.tsx$)/.test(dependency.from)) {
    addViolation("platform-to-feature", dependency.from, target);
  }

  const legacyPresentationFile =
    /(?:\/components\/|\.(?:hooks|query)\.tsx?$)/.test(dependency.from) ||
    /^(?:src\/routes\/|src\/components\/|src\/App\.tsx$)/.test(dependency.from);
  if (dependency.to?.match(/^src\/features\/[^/]+\/[^/]+\.api\.ts$/) && legacyPresentationFile) {
    addViolation("legacy-presentation-to-api", dependency.from, target);
  }

  if (fromLayer === "domain") {
    if (toLayer && toLayer !== "domain")
      addViolation("domain-layer-dependency", dependency.from, target);
    if (!dependency.to && forbiddenDomainFrameworkImport.test(dependency.specifier)) {
      addViolation("domain-framework-dependency", dependency.from, target);
    }
  }

  if (fromLayer === "application") {
    if (toLayer === "infrastructure" || toLayer === "presentation") {
      addViolation("application-layer-dependency", dependency.from, target);
    }
    if (!dependency.to && forbiddenApplicationFrameworkImport.test(dependency.specifier)) {
      addViolation("application-framework-dependency", dependency.from, target);
    }
  }

  if (fromLayer === "infrastructure" && toLayer === "presentation") {
    addViolation("infrastructure-presentation-dependency", dependency.from, target);
  }

  if (fromLayer === "presentation" && toLayer === "infrastructure") {
    addViolation("presentation-infrastructure-dependency", dependency.from, target);
  }

  if (
    dependency.from.startsWith("src/shared/kernel/") &&
    ((!dependency.to && forbiddenDomainFrameworkImport.test(dependency.specifier)) || toFeature)
  ) {
    addViolation("shared-kernel-dependency", dependency.from, target);
  }
}

const graph = new Map();
for (const sourceFile of program.getSourceFiles()) {
  const absolute = path.resolve(sourceFile.fileName);
  if (isSourceFile(absolute)) graph.set(relativePath(absolute), new Set());
}
for (const dependency of imports) {
  if (dependency.to && graph.has(dependency.from) && graph.has(dependency.to)) {
    graph.get(dependency.from).add(dependency.to);
  }
}

function stronglyConnectedComponents(nodes) {
  let nextIndex = 0;
  const indexes = new Map();
  const lowLinks = new Map();
  const stack = [];
  const onStack = new Set();
  const components = [];

  const connect = (node) => {
    indexes.set(node, nextIndex);
    lowLinks.set(node, nextIndex);
    nextIndex += 1;
    stack.push(node);
    onStack.add(node);

    for (const dependency of graph.get(node) ?? []) {
      if (!indexes.has(dependency)) {
        connect(dependency);
        lowLinks.set(node, Math.min(lowLinks.get(node), lowLinks.get(dependency)));
      } else if (onStack.has(dependency)) {
        lowLinks.set(node, Math.min(lowLinks.get(node), indexes.get(dependency)));
      }
    }

    if (lowLinks.get(node) !== indexes.get(node)) return;

    const component = [];
    let current;
    do {
      current = stack.pop();
      onStack.delete(current);
      component.push(current);
    } while (current !== node);

    const hasSelfCycle = component.length === 1 && graph.get(component[0])?.has(component[0]);
    if (component.length > 1 || hasSelfCycle) components.push(component.sort());
  };

  for (const node of nodes) {
    if (!indexes.has(node)) connect(node);
  }

  return components.sort((left, right) => left.join("\0").localeCompare(right.join("\0")));
}

const cycles = stronglyConnectedComponents([...graph.keys()]);
const currentFeatures = [...new Set([...graph.keys()].map(featureFromPath).filter(Boolean))].sort();

const phaseByFeature = {
  "activity-log": "Fase 2",
  auth: "Fase 3",
  "access-control": "Fase 4",
  permissions: "Fase 4",
  roles: "Fase 4",
  users: "Fase 4",
  dashboard: "Fase 5",
  "data-quality": "Fase 5",
  metadata: "Fase 5",
  reference: "Fase 5",
  cdc: "Fase 6",
};

const reasonByRule = {
  "feature-deep-import": "Legacy consumer bypasses the feature public API.",
  "platform-to-feature": "Legacy platform/shared module depends on feature code.",
  "legacy-presentation-to-api": "Legacy presentation code calls a feature API module directly.",
};

function removalPhaseFor(violation) {
  return (
    phaseByFeature[featureFromPath(violation.to)] ??
    phaseByFeature[featureFromPath(violation.from)] ??
    "Fase 7"
  );
}

if (writeBaseline) {
  const previousBaseline = fs.existsSync(baselinePath)
    ? JSON.parse(fs.readFileSync(baselinePath, "utf8"))
    : { migratedFeatures: [] };
  const migratedFeatures = [
    ...new Set([...previousBaseline.migratedFeatures, ...requestedMigrations]),
  ]
    .filter((feature) => currentFeatures.includes(feature))
    .sort();
  const migratedFeatureSet = new Set(migratedFeatures);
  const manifest = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    legacyFeatures: currentFeatures.filter((feature) => !migratedFeatureSet.has(feature)),
    migratedFeatures,
    violations: [...violations.values()]
      .sort((left, right) =>
        `${left.ruleId}\0${left.from}\0${left.to}`.localeCompare(
          `${right.ruleId}\0${right.from}\0${right.to}`
        )
      )
      .map((violation) => ({
        ...violation,
        reason: reasonByRule[violation.ruleId] ?? "Legacy dependency retained during migration.",
        removalPhase: removalPhaseFor(violation),
      })),
    cycles: cycles.map((members) => ({
      members,
      reason: "Legacy barrel cycle retained during incremental migration.",
      removalPhase: "Fase 7",
    })),
  };

  fs.mkdirSync(path.dirname(baselinePath), { recursive: true });
  fs.writeFileSync(baselinePath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(
    `Wrote ${relativePath(baselinePath)} with ${manifest.violations.length} rule violations and ${manifest.cycles.length} dependency cycles.`
  );
  process.exit(0);
}

if (!fs.existsSync(baselinePath)) {
  console.error(`Missing ${relativePath(baselinePath)}. Run yarn architecture:baseline once.`);
  process.exit(1);
}

const baseline = JSON.parse(fs.readFileSync(baselinePath, "utf8"));
const errors = [];
const baselineViolations = new Map(
  baseline.violations.map((violation) => [
    `${violation.ruleId}\0${violation.from}\0${violation.to}`,
    violation,
  ])
);

for (const [key, violation] of violations) {
  if (!baselineViolations.has(key)) {
    errors.push(`New ${violation.ruleId}: ${violation.from} -> ${violation.to}`);
  }
}
for (const [key, violation] of baselineViolations) {
  if (!violations.has(key)) {
    errors.push(`Stale allowlist entry: ${violation.ruleId}: ${violation.from} -> ${violation.to}`);
  }
  if (!violation.reason || !violation.removalPhase) {
    errors.push(
      `Incomplete allowlist metadata: ${violation.ruleId}: ${violation.from} -> ${violation.to}`
    );
  }
}

const cycleKey = (members) => [...members].sort().join("\0");
const currentCycles = new Map(cycles.map((members) => [cycleKey(members), members]));
const baselineCycles = new Map(baseline.cycles.map((cycle) => [cycleKey(cycle.members), cycle]));
for (const [key, members] of currentCycles) {
  if (!baselineCycles.has(key))
    errors.push(`New or expanded dependency cycle: ${members.join(" -> ")}`);
}
for (const [key, cycle] of baselineCycles) {
  if (!currentCycles.has(key))
    errors.push(`Stale cycle allowlist entry: ${cycle.members.join(" -> ")}`);
  if (!cycle.reason || !cycle.removalPhase) {
    errors.push(`Incomplete cycle metadata: ${cycle.members.join(" -> ")}`);
  }
}

const legacyFeatures = new Set(baseline.legacyFeatures);
const migratedFeatures = new Set(baseline.migratedFeatures);
for (const feature of currentFeatures) {
  if (!legacyFeatures.has(feature) && !migratedFeatures.has(feature)) {
    errors.push(`New feature must be registered as migrated: ${feature}`);
  }
}
errors.push(
  ...validateMigratedArchitecture({
    legacyFeatures: baseline.legacyFeatures,
    migratedFeatures: baseline.migratedFeatures,
    files: [...graph.keys()],
    imports,
    exceptionEdges: baseline.violations,
  })
);

if (errors.length > 0) {
  console.error(`Architecture check failed with ${errors.length} issue(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(
  `Architecture check passed (${baseline.violations.length} legacy rule violations, ${baseline.cycles.length} legacy cycles, ${baseline.migratedFeatures.length} migrated features).`
);
