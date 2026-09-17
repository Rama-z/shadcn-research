const featureFromPath = (file) => file.match(/^src\/features\/([^/]+)(?:\/|$)/)?.[1];

const layerFromPath = (file) =>
  file.match(
    /^src\/features\/[^/]+\/(domain|application|infrastructure|presentation)(?:\/|$)/
  )?.[1];

const allowedLayerDependencies = {
  domain: new Set(["domain"]),
  application: new Set(["domain", "application"]),
  infrastructure: new Set(["domain", "application", "infrastructure"]),
  presentation: new Set(["domain", "application", "presentation"]),
};

function touchesFeature(edge, features) {
  return features.has(featureFromPath(edge.from)) || features.has(featureFromPath(edge.to));
}

export function validateMigratedArchitecture({
  legacyFeatures,
  migratedFeatures,
  files,
  imports,
  exceptionEdges,
}) {
  const errors = [];
  const legacy = new Set(legacyFeatures);
  const migrated = new Set(migratedFeatures);

  for (const feature of migrated) {
    if (legacy.has(feature)) {
      errors.push(`Feature cannot be both legacy and migrated: ${feature}`);
    }
  }

  for (const file of files) {
    const feature = featureFromPath(file);
    if (!feature || !migrated.has(feature)) continue;

    const featureRoot = `src/features/${feature}/`;
    const relative = file.slice(featureRoot.length);
    const isRootBoundary = relative === "index.ts" || relative === "composition.ts";
    const isLayered = /^(?:domain|application|infrastructure|presentation)\//.test(relative);
    if (!isRootBoundary && !isLayered) {
      errors.push(`Migrated feature contains a legacy-shaped file: ${file}`);
    }
  }

  for (const dependency of imports) {
    if (!dependency.to) continue;

    const fromFeature = featureFromPath(dependency.from);
    if (!fromFeature || !migrated.has(fromFeature)) continue;

    const featureRoot = `src/features/${fromFeature}`;
    if (dependency.from === `${featureRoot}/index.ts`) {
      if (!dependency.to.startsWith(`${featureRoot}/presentation/`)) {
        errors.push(
          `Migrated feature public API may expose Presentation only: ${dependency.from} -> ${dependency.to}`
        );
      }
      continue;
    }

    if (dependency.from === `${featureRoot}/composition.ts`) {
      const isOwnApplication = dependency.to.startsWith(`${featureRoot}/application/`);
      const isOwnInfrastructure = dependency.to.startsWith(`${featureRoot}/infrastructure/`);
      const isPlatformInfrastructure = dependency.to.startsWith("src/infrastructure/");
      const isHttpClient = dependency.to === "src/lib/axios.ts";
      if (!isOwnApplication && !isOwnInfrastructure && !isPlatformInfrastructure && !isHttpClient) {
        errors.push(
          `Migrated composition.ts may wire Application and Infrastructure only: ${dependency.from} -> ${dependency.to}`
        );
      }
      continue;
    }

    const fromLayer = layerFromPath(dependency.from);
    if (!fromLayer) continue;

    const toFeature = featureFromPath(dependency.to);
    const toLayer = layerFromPath(dependency.to);
    if (toFeature === fromFeature && toLayer && !allowedLayerDependencies[fromLayer].has(toLayer)) {
      const label = fromLayer[0].toUpperCase() + fromLayer.slice(1);
      errors.push(
        `${label} layer cannot depend on ${toLayer}: ${dependency.from} -> ${dependency.to}`
      );
    }

    if (fromLayer === "domain") {
      const isOwnDomain = toFeature === fromFeature && toLayer === "domain";
      const isSharedKernel = dependency.to.startsWith("src/shared/kernel/");
      if (!isOwnDomain && !isSharedKernel) {
        errors.push(
          `Domain layer may depend only on its own Domain or shared kernel: ${dependency.from} -> ${dependency.to}`
        );
      }
    }

    if (fromLayer === "presentation" && dependency.to === `${featureRoot}/composition.ts`) {
      continue;
    }
  }

  for (const edge of exceptionEdges) {
    if (touchesFeature(edge, migrated)) {
      errors.push(
        `Migrated feature cannot retain an exception: ${edge.ruleId}: ${edge.from} -> ${edge.to}`
      );
    }
  }

  return errors;
}
