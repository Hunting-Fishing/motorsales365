/** PHP asking-price information, not a valuation or a confidence estimate. */
export function summarizeComparisonPrices(prices: readonly number[]) {
  if (prices.length === 0) return null;
  if (!prices.every((price) => Number.isFinite(price) && price > 0))
    throw new Error("Invalid comparison price sample.");
  const sorted = [...prices].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2
      ? sorted[middle]
      : sorted[middle - 1] + (sorted[middle] - sorted[middle - 1]) / 2;
  return { count: sorted.length, median, min: sorted[0], max: sorted[sorted.length - 1] };
}

export function comparisonDistanceKm(
  origin: { lat: number; lng: number },
  destination: { lat: number | null; lng: number | null },
) {
  const valid = (lat: number | null, lng: number | null): lat is number =>
    lat !== null &&
    lng !== null &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180;
  if (!valid(origin.lat, origin.lng) || !valid(destination.lat, destination.lng)) return null;
  const radians = (v: number) => (v * Math.PI) / 180;
  const dLat = radians(destination.lat - origin.lat);
  const dLng = radians(destination.lng! - origin.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(origin.lat)) * Math.cos(radians(destination.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(Math.min(1, a)), Math.sqrt(Math.max(0, 1 - a)));
}
