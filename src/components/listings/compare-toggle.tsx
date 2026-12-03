import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { toggleComparisonId, useListingComparison } from "@/hooks/use-listing-comparison";

export function CompareToggle({ id, title }: { id: string; title: string }) {
  const ids = useListingComparison();
  const [message, setMessage] = useState("");
  const selected = ids.includes(id.toLowerCase());
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border p-2.5">
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={`${selected ? "Remove from" : "Add to"} comparison: ${title}`}
        aria-pressed={selected}
        onClick={() => {
          const result = toggleComparisonId(id);
          setMessage(
            result === "full"
              ? "Compare up to 4 listings. Remove one first."
              : result === "invalid"
                ? "This listing cannot be added to comparison."
                : "",
          );
        }}
      >
        {selected ? "Pinned for comparison" : "Compare"}
      </Button>
      {ids.length > 0 && (
        <Link to="/compare" className="text-sm font-medium text-primary underline">
          View comparison ({ids.length}/4)
        </Link>
      )}
      <span role="status" className="w-full text-xs text-muted-foreground">
        {message}
      </span>
    </div>
  );
}
