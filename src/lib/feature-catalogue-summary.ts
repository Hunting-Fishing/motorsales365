import type { Feature, FeatureStatus } from "@/data/features-catalog";

// A repeated catalogue ID describes the same capability. Keep its first entry
// and existing order; this does not reconcile conflicting capability claims.
export function getFeatureCatalogueSummary(catalogue: readonly Feature[]) {
  const seen = new Set<string>();
  const features = catalogue.filter((feature) => {
    if (seen.has(feature.id)) return false;
    seen.add(feature.id);
    return true;
  });
  const counts: Record<FeatureStatus, number> = {
    live: 0,
    beta: 0,
    new: 0,
    roadmap: 0,
  };
  for (const feature of features) counts[feature.status]++;
  return { features, counts };
}
