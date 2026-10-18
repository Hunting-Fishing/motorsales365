import type { Feature, FeatureStatus } from "@/data/features-catalog";

// A repeated catalogue ID describes the same capability. Keep its first entry
// and existing order. Explicit capability metadata affects counts, not articles.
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
  const counted: Record<FeatureStatus, Set<string>> = {
    live: new Set(),
    beta: new Set(),
    new: new Set(),
    roadmap: new Set(),
  };
  const capabilities = new Set<string>();
  for (const feature of features) {
    const capabilityId = feature.capabilityId ?? feature.id;
    capabilities.add(capabilityId);
    counted[feature.status].add(capabilityId);
  }
  // Conflicting labels remain in their own buckets; never infer a winning status.
  for (const status of ["live", "beta", "new", "roadmap"] as const) {
    counts[status] = counted[status].size;
  }
  return { features, counts, capabilityCount: capabilities.size };
}
