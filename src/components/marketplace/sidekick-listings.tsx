import { useQuery } from "@tanstack/react-query";

const eligible = new Set([
  "car",
  "truck",
  "motorcycle",
  "boat",
  "equipment",
  "tires",
  "parts",
  "airplane",
  "drone",
  "salvage",
  "other",
]);
const supported = new Set(["q", "min", "max", "sort"]);
const price = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
type Card = {
  id: string;
  title: string;
  area: string;
  price: number;
  hasPhoto: boolean;
};

export function SidekickListings({
  category,
  search,
}: {
  category: string;
  search: Record<string, unknown>;
}) {
  const active = Object.entries(search).filter(
    ([, v]) => v != null && v !== "" && v !== false,
  );
  const compatible =
    eligible.has(category) && active.every(([k]) => supported.has(k));
  const params = new URLSearchParams({ category });
  for (const [k, v] of active) if (supported.has(k)) params.set(k, String(v));
  const query = params.toString();
  const result = useQuery({
    queryKey: ["sidekick-market", query],
    enabled: compatible,
    refetchOnMount: "always",
    queryFn: async ({ signal }) => {
      const res = await fetch("/sidekick-market/feed?" + query, { signal });
      if (!res.ok) throw Error("Partner listings unavailable");
      return ((await res.json()) as { items: Card[] }).items;
    },
    retry: false,
  });
  if (!compatible || !result.data?.length) return null;
  return (
    <section aria-label="Barangay Sidekick listings" className="mt-7 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold">
          From Barangay Sidekick
        </h2>
        <a
          className="text-sm font-semibold text-primary underline"
          href={"/sidekick-market?" + query}
        >
          Browse shared listings
        </a>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {result.data.map((item) => (
          <a
            key={item.id}
            href={"/sidekick-market/" + item.id}
            className="overflow-hidden rounded-xl border bg-card hover:border-primary"
          >
            {item.hasPhoto && (
              <img
                alt=""
                loading="lazy"
                className="aspect-video w-full object-cover"
                src={"/sidekick-market/" + item.id + "/photo"}
              />
            )}
            <div className="p-3">
              <strong>{price.format(item.price)}</strong>
              <h3 className="font-medium">{item.title}</h3>
              <p className="text-sm text-muted-foreground">{item.area}</p>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
