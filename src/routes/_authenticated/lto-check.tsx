import { createFileRoute, Link } from "@tanstack/react-router";
import { hashKey, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { SiteLayout } from "@/components/site-layout";
import { LtoVerificationSection } from "@/components/sell/lto-verification";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import {
  hasCurrentPrivateRead,
  privateReadOptions,
  usePrivateScopeAlive,
} from "@/hooks/use-private-read";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/lto-check")({
  head: () => ({
    meta: [
      { title: "LTO document check — 365 MotorSales" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LtoCheckPage,
});

const PAGE_SIZE = 50;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type OwnedListing = Readonly<{
  id: string;
  user_id: string;
  title: string;
  category_slug: string;
}>;

// A selected client DTO, not native ownership, session or tenant authority.
function ownedRows(value: unknown, accountId: string): readonly OwnedListing[] | null {
  try {
    if (!Array.isArray(value) || value.length > PAGE_SIZE) return null;
    const ids = new Set<string>();
    const rows: OwnedListing[] = [];
    for (const row of value) {
      if (!row || typeof row !== "object") return null;
      if (!["id", "user_id", "title", "category_slug"].every((key) => Object.hasOwn(row, key)))
        return null;
      const { id, user_id, title, category_slug } = row;
      if (
        typeof id !== "string" ||
        !UUID.test(id) ||
        ids.has(id) ||
        user_id !== accountId ||
        typeof title !== "string" ||
        typeof category_slug !== "string"
      )
        return null;
      ids.add(id);
      rows.push(Object.freeze({ id, user_id, title, category_slug }));
    }
    return Object.freeze(rows);
  } catch {
    return null;
  }
}

function LtoCheckPage() {
  const { user, loading } = useAuth();
  const accountId = typeof user?.id === "string" ? user.id : "";
  return (
    <SiteLayout>
      <section className="mx-auto max-w-4xl space-y-5 px-4 py-8">
        <div>
          <h1 className="text-2xl font-bold">LTO document check</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose one of your saved listings to upload CR/OR documents and review their automated
            comparison with the listing details.
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Automated checks assist review. They are not official LTO authentication or a guarantee
            that a document has not been altered.
          </p>
        </div>
        {loading ? (
          <p role="status">Loading your account…</p>
        ) : accountId.trim() ? (
          <OwnedListings key={accountId} accountId={accountId} />
        ) : (
          <p role="status">Sign in to check your listing documents.</p>
        )}
      </section>
    </SiteLayout>
  );
}

function OwnedListings({ accountId }: { accountId: string }) {
  const [page, setPage] = useState(0);
  return <OwnedPage key={page} accountId={accountId} page={page} onPage={setPage} />;
}

function OwnedPage({
  accountId,
  page,
  onPage,
}: {
  accountId: string;
  page: number;
  onPage: (page: number) => void;
}) {
  const qc = useQueryClient();
  const readerId = useId();
  const alive = usePrivateScopeAlive();
  const key = useMemo(
    () => ["lto-owned-listings", accountId, readerId, page],
    [accountId, readerId, page],
  );
  const query = useQuery({
    ...privateReadOptions,
    queryKey: key,
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .from("listings")
        .select("id,user_id,title,category_slug")
        .eq("user_id", accountId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: true })
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1)
        .abortSignal(signal);
      if (error || signal.aborted) throw new Error("Your listings could not be loaded.");
      const value = ownedRows(data, accountId);
      if (!value) throw new Error("Your listings could not be loaded.");
      return { accountId, page, value };
    },
  });
  const queryHash = hashKey(key);
  const snapshot = useSyncExternalStore(
    (notify) =>
      qc.getQueryCache().subscribe((event) => {
        if (event.query.queryHash === queryHash) notify();
      }),
    () => qc.getQueryState(key),
    () => undefined,
  );
  const counter = useRef(0);
  const epoch = useMemo(() => (snapshot ? ++counter.current : 0), [snapshot]);
  const envelope = query.data;
  const rows = useMemo(() => {
    try {
      if (
        !envelope ||
        !["accountId", "page", "value"].every((field) => Object.hasOwn(envelope, field))
      )
        return null;
      if (envelope.accountId !== accountId || envelope.page !== page) return null;
      return ownedRows(envelope.value, accountId);
    } catch {
      return null;
    }
  }, [envelope, accountId, page]);
  const isCurrent = () =>
    alive.current &&
    query.isFetchedAfterMount &&
    rows !== null &&
    qc.getQueryState(key) === snapshot &&
    hasCurrentPrivateRead(qc, key, envelope);
  if (!isCurrent()) {
    const failed = query.isError || (query.isSuccess && rows === null);
    return (
      <div className="space-y-3 rounded-lg border bg-card p-4">
        <p role={failed ? "alert" : "status"}>
          {failed ? "Your listings could not be loaded." : "Loading your listings…"}
        </p>
        <Button
          type="button"
          variant="outline"
          disabled={snapshot?.fetchStatus !== "idle"}
          onClick={() => {
            if (
              alive.current &&
              qc.getQueryState(key) === snapshot &&
              snapshot?.fetchStatus === "idle"
            )
              void query.refetch({ cancelRefetch: false });
          }}
        >
          Refresh listings
        </Button>
      </div>
    );
  }
  return (
    <ChooseListing
      key={epoch}
      accountId={accountId}
      rows={rows!}
      page={page}
      onPage={onPage}
      isReadCurrent={isCurrent}
    />
  );
}

function ChooseListing({
  accountId,
  rows,
  page,
  onPage,
  isReadCurrent,
}: {
  accountId: string;
  rows: readonly OwnedListing[];
  page: number;
  onPage: (page: number) => void;
  isReadCurrent: () => boolean;
}) {
  const selectId = useId();
  const alive = usePrivateScopeAlive();
  const [selectedId, setSelectedId] = useState("");
  const current = () => alive.current && isReadCurrent();
  const selected = rows.find((row) => row.id === selectedId);
  return (
    <div className="space-y-5">
      <div className="space-y-3 rounded-lg border bg-card p-4">
        {rows.length ? (
          <div className="space-y-1.5">
            <Label htmlFor={selectId}>Your listing</Label>
            <select
              id={selectId}
              className="h-10 w-full min-w-0 rounded-md border bg-background px-3 text-sm"
              value={selectedId}
              onChange={(event) => {
                const next = event.currentTarget.value;
                if (!current()) return;
                if (next === "" || rows.some((row) => row.id === next)) setSelectedId(next);
              }}
            >
              <option value="">Choose a listing</option>
              {rows.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.title || "Untitled listing"} — {row.category_slug}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <p role="status">
            {page === 0 ? "No saved listings found for your account." : "No listings on this page."}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            Page {page + 1} · up to50 listings per page
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={page === 0}
              onClick={() => {
                if (current() && page > 0) onPage(page - 1);
              }}
            >
              Previous page
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={rows.length < PAGE_SIZE}
              onClick={() => {
                if (current() && rows.length === PAGE_SIZE) onPage(page + 1);
              }}
            >
              Next page
            </Button>
          </div>
        </div>
        {!rows.length && page === 0 && (
          <Link
            to="/sell"
            className="inline-block text-sm text-primary underline"
            onClick={(event) => {
              if (!current()) event.preventDefault();
            }}
            onAuxClick={(event) => {
              if (!current()) event.preventDefault();
            }}
          >
            Create a listing
          </Link>
        )}
      </div>
      {selected && (
        <LtoVerificationSection key={hashKey([accountId, selected.id])} listingId={selected.id} />
      )}
    </div>
  );
}
