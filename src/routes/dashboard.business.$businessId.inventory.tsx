import { useEffect, useRef, useState } from "react";
import { createFileRoute, useParams } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus,
  Package,
  Trash2,
  Pencil,
  Minus,
  Plus as PlusIcon,
  AlertTriangle,
  Search,
  Link2,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import {
  hasCurrentPrivateRead,
  privateReadOptions,
  usePrivateReadReady,
  usePrivateScopeAlive,
} from "@/hooks/use-private-read";
import {
  listBusinessInventory,
  adjustBusinessInventory,
  deleteBusinessInventoryItem,
  getCanonicalLinkCapability,
  linkBusinessInventoryCanonicalPart,
} from "@/lib/business-inventory.functions";
import { getCanonicalCatalogMatches } from "@/lib/parts-network-operations.functions";
import {
  listShopInquiries,
  updateNetworkInquiryStatus,
  reserveNetworkInquiry,
  releaseNetworkInquiry,
  NETWORK_INQUIRY_STATUSES,
  type NetworkInquiryStatus,
} from "@/lib/network-stock.functions";
import { NetworkExposureCard } from "@/components/parts/network-exposure-card";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { InventoryItemFormDialog } from "@/components/business/inventory-item-form";

export const Route = createFileRoute("/dashboard/business/$businessId/inventory")({
  component: InventoryPage,
});

function InventoryPage() {
  const { businessId } = useParams({ from: "/dashboard/business/$businessId/inventory" });
  const { user, loading } = useAuth();
  if (loading || !user) return null;
  return (
    <PrivateInventoryPage
      key={`${user.id}:${businessId}`}
      accountId={user.id}
      businessId={businessId}
    />
  );
}

function PrivateInventoryPage({
  accountId,
  businessId,
}: {
  accountId: string;
  businessId: string;
}) {
  const qc = useQueryClient();
  const loadFn = useServerFn(listBusinessInventory);
  const inquiriesFn = useServerFn(listShopInquiries);
  const capabilityFn = useServerFn(getCanonicalLinkCapability);
  const inventoryKey = ["business-inventory", businessId, accountId];
  const capabilityKey = ["business-canonical-link-capability", businessId, accountId];
  const kindKey = ["business-kind", businessId, accountId];
  const inquiriesKey = ["business-network-inquiries", businessId, accountId];

  const q = useQuery({
    ...privateReadOptions,
    queryKey: inventoryKey,
    queryFn: ({ signal }) => loadFn({ data: { businessId }, signal }),
  });
  const capability = useQuery({
    ...privateReadOptions,
    queryKey: capabilityKey,
    queryFn: ({ signal }) => capabilityFn({ data: { businessId }, signal }),
  });

  const businessMeta = useQuery({
    ...privateReadOptions,
    queryKey: kindKey,
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .from("businesses")
        .select("type_slug")
        .eq("id", businessId)
        .abortSignal(signal)
        .maybeSingle();
      if (error) throw error;
      return (data?.type_slug as string | null) ?? null;
    },
  });

  const inquiries = useQuery({
    ...privateReadOptions,
    queryKey: inquiriesKey,
    queryFn: ({ signal }) => inquiriesFn({ data: { businessId }, signal }),
  });
  const inventoryReady = usePrivateReadReady(qc, inventoryKey, q);
  const capabilityReady = usePrivateReadReady(qc, capabilityKey, capability);
  const kindReady = usePrivateReadReady(qc, kindKey, businessMeta);
  const inquiriesReady = usePrivateReadReady(qc, inquiriesKey, inquiries);

  // Realtime: reflect stock changes from other staff/devices instantly.
  useEffect(() => {
    if (!businessId) return;
    let active = true;
    const channel = supabase
      .channel(`inv-${businessId}-${accountId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "business_inventory_items",
          filter: `business_id=eq.${businessId}`,
        },
        () => {
          if (active) void qc.invalidateQueries({ queryKey: inventoryKey, exact: true });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "network_part_inquiries",
          filter: `business_id=eq.${businessId}`,
        },
        () => {
          if (active) void qc.invalidateQueries({ queryKey: inquiriesKey, exact: true });
        },
      )
      .subscribe();
    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
    // Keys are the fixed business/account scope, not render-time array identities.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, businessId, qc]);

  if (!inventoryReady || !capabilityReady || !kindReady || !inquiriesReady) {
    const failed = [q, capability, businessMeta, inquiries].some((query) => query.isError);
    const fetching = [q, capability, businessMeta, inquiries].some((query) => query.isFetching);
    return (
      <section className="space-y-3">
        <h1 className="text-xl font-semibold">Inventory</h1>
        <p role={failed ? "alert" : "status"}>
          {failed ? "Could not load this business inventory." : "Loading business inventory…"}
        </p>
        <Button
          disabled={fetching}
          onClick={() => {
            void q.refetch();
            void capability.refetch();
            void businessMeta.refetch();
            void inquiries.refetch();
          }}
        >
          Refresh inventory
        </Button>
      </section>
    );
  }
  return (
    <InventoryContent
      accountId={accountId}
      businessId={businessId}
      rows={q.data ?? []}
      capability={capability.data}
      businessKind={businessMeta.data ?? null}
      inquiries={inquiries.data ?? []}
    />
  );
}

function InventoryContent({
  accountId,
  businessId,
  rows,
  capability,
  businessKind,
  inquiries,
}: {
  accountId: string;
  businessId: string;
  rows: any[];
  capability: any;
  businessKind: string | null;
  inquiries: any[];
}) {
  const qc = useQueryClient();
  const alive = usePrivateScopeAlive();
  const writing = useRef(false);
  const adjustFn = useServerFn(adjustBusinessInventory);
  const delFn = useServerFn(deleteBusinessInventoryItem);
  const linkCanonicalFn = useServerFn(linkBusinessInventoryCanonicalPart);
  const catalogFn = useServerFn(getCanonicalCatalogMatches);
  const scopeCurrent = () =>
    alive.current &&
    hasCurrentPrivateRead(qc, ["business-inventory", businessId, accountId], rows) &&
    hasCurrentPrivateRead(
      qc,
      ["business-canonical-link-capability", businessId, accountId],
      capability,
    ) &&
    hasCurrentPrivateRead(qc, ["business-kind", businessId, accountId], businessKind) &&
    hasCurrentPrivateRead(qc, ["business-network-inquiries", businessId, accountId], inquiries);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [inventorySearch, setInventorySearch] = useState("");
  const [linkingItem, setLinkingItem] = useState<any | null>(null);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [selectedCatalogPartId, setSelectedCatalogPartId] = useState<string | null>(null);
  const [linking, setLinking] = useState(false);

  const catalogMatches = useQuery({
    ...privateReadOptions,
    queryKey: ["canonical-link-search", businessId, accountId, catalogSearch],
    enabled: !!linkingItem && catalogSearch.trim().length >= 3,
    queryFn: ({ signal }) =>
      catalogFn({ data: { query: catalogSearch.trim(), limit: 20 }, signal }),
  });
  const catalogReady = usePrivateReadReady(
    qc,
    ["canonical-link-search", businessId, accountId, catalogSearch],
    catalogMatches,
  );

  function openNew() {
    if (!scopeCurrent() || !capability?.canManage) return;
    setEditing(null);
    setOpen(true);
  }

  function openEdit(row: any) {
    if (!scopeCurrent() || !capability?.canManage || !rows.includes(row)) return;
    setEditing(row);
    setOpen(true);
  }

  function openCanonicalLink(row: any) {
    if (!scopeCurrent() || !capability?.allowed || !rows.includes(row)) return;
    setLinkingItem(row);
    setCatalogSearch(row.manufacturer_part_number || row.sku || row.name || "");
    setSelectedCatalogPartId(row.catalog_part_id ?? null);
  }

  async function saveCanonicalLink() {
    if (
      !scopeCurrent() ||
      writing.current ||
      !linkingItem ||
      !capability?.allowed ||
      !rows.includes(linkingItem)
    )
      return;
    if (
      selectedCatalogPartId !== null &&
      selectedCatalogPartId !== linkingItem.catalog_part_id &&
      (!catalogReady ||
        !hasCurrentPrivateRead(
          qc,
          ["canonical-link-search", businessId, accountId, catalogSearch],
          catalogMatches.data,
        ) ||
        !catalogMatches.data?.some((match) => match.id === selectedCatalogPartId))
    )
      return;
    writing.current = true;
    setLinking(true);
    try {
      await linkCanonicalFn({
        data: {
          businessId,
          itemId: linkingItem.id,
          catalogPartId: selectedCatalogPartId,
        },
      });
      if (!scopeCurrent()) return;
      toast.success(selectedCatalogPartId ? "Canonical product linked" : "Canonical link removed");
      setLinkingItem(null);
      qc.invalidateQueries({ queryKey: ["business-inventory", businessId] });
    } catch {
      if (scopeCurrent()) toast.error("Could not update canonical link.");
    } finally {
      writing.current = false;
      if (alive.current) setLinking(false);
    }
  }

  async function adjust(itemId: string, delta: number) {
    if (!scopeCurrent() || writing.current || !rows.some((row) => row.id === itemId)) return;
    writing.current = true;
    try {
      await adjustFn({
        data: { itemId, businessId, delta, reason: delta > 0 ? "Restock" : "Used" },
      });
      if (scopeCurrent())
        void qc.invalidateQueries({ queryKey: ["business-inventory", businessId] });
    } catch {
      if (scopeCurrent()) toast.error("Could not adjust inventory.");
    } finally {
      writing.current = false;
    }
  }

  async function handleDelete(id: string) {
    if (
      !scopeCurrent() ||
      writing.current ||
      !capability?.canManage ||
      !rows.some((row) => row.id === id)
    )
      return;
    if (!confirm("Delete this item?")) return;
    if (!scopeCurrent() || writing.current) return;
    writing.current = true;
    try {
      await delFn({ data: { id, businessId } });
      if (!scopeCurrent()) return;
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["business-inventory", businessId] });
    } catch {
      if (scopeCurrent()) toast.error("Could not delete inventory item.");
    } finally {
      writing.current = false;
    }
  }

  const normalizedSearch = inventorySearch
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  const visibleRows = normalizedSearch
    ? rows.filter((item: any) => {
        const values = [
          item.name,
          item.sku,
          item.category,
          item.brand,
          item.manufacturer_part_number,
          item.oem_part_number,
          item.barcode,
          item.supplier,
          ...(item.business_part_cross_references ?? []).flatMap((xref: any) => [
            xref.part_number,
            xref.supplier_name,
          ]),
        ];
        return values.some((value) =>
          String(value ?? "")
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "")
            .includes(normalizedSearch),
        );
      })
    : rows;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2">
            <Package className="h-5 w-5" /> Inventory
          </h1>
          <p className="text-sm text-muted-foreground">
            Track straps, dollies, fuel, spare parts, and any other consumables.
          </p>
        </div>
        {capability?.canManage && (
          <Button onClick={openNew}>
            <Plus className="h-4 w-4 mr-1" /> Add item
          </Button>
        )}
      </div>

      <NetworkExposureCard businessId={businessId} />

      <div className="relative max-w-xl">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={inventorySearch}
          onChange={(event) => setInventorySearch(event.target.value)}
          className="pl-9"
          placeholder="Search item, SKU, OEM, barcode, supplier, or cross-reference"
          aria-label="Search business inventory and private part cross-references"
        />
      </div>

      {inquiries.length > 0 && (
        <Card className="divide-y">
          <div className="p-4">
            <p className="font-medium">Network part requests</p>
            <p className="text-sm text-muted-foreground">
              Track requests through Pending → Accepted / Rejected → Fulfilled.
            </p>
          </div>
          {inquiries.slice(0, 20).map((r: any) => (
            <InquiryRow key={r.id} row={r} businessId={businessId} scopeCurrent={scopeCurrent} />
          ))}
        </Card>
      )}

      <Card className="divide-y">
        {rows.length === 0 && (
          <div className="p-6 text-center text-sm text-muted-foreground">
            No inventory yet. Add items you want to track so you never run out.
          </div>
        )}
        {rows.length > 0 && visibleRows.length === 0 && (
          <div className="p-6 text-center text-sm text-muted-foreground">
            No inventory matches “{inventorySearch}”.
          </div>
        )}
        {visibleRows.map((it: any) => {
          const low = it.reorder_at != null && Number(it.qty_on_hand) <= Number(it.reorder_at);
          return (
            <div key={it.id} className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-medium flex items-center gap-2">
                  {it.name}
                  {low && (
                    <Badge variant="destructive" className="text-[10px]">
                      <AlertTriangle className="h-3 w-3 mr-1" /> low
                    </Badge>
                  )}
                </div>
                <div className="text-xs text-muted-foreground">
                  {it.sku && <span>SKU {it.sku} · </span>}
                  {it.category && <span>{it.category} · </span>}
                  {(it.business_inventory_locations?.name || it.location) && (
                    <span>
                      @ {it.business_inventory_locations?.name ?? it.location}
                      {it.location && it.business_inventory_locations?.name
                        ? ` / ${it.location}`
                        : ""}
                    </span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {it.catalog_part_id && (
                    <Badge variant="outline" className="max-w-full text-[10px]">
                      <Link2 className="mr-1 h-3 w-3 shrink-0" />
                      <span className="truncate">
                        365:{" "}
                        {it.parts_catalog?.manufacturer_part_number ||
                          it.parts_catalog?.title ||
                          "catalogue linked"}
                      </span>
                    </Badge>
                  )}
                  {(it.business_part_cross_references ?? [])
                    .filter((xref: any) => xref.active)
                    .slice(0, 3)
                    .map((xref: any) => (
                      <Badge
                        key={`${xref.number_type}-${xref.part_number}`}
                        variant="secondary"
                        className="text-[10px]"
                      >
                        {String(xref.number_type).replaceAll("_", " ")}: {xref.part_number}
                      </Badge>
                    ))}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => adjust(it.id, -1)}
                    aria-label="Decrease"
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                  <div className="w-14 text-center font-semibold">{Number(it.qty_on_hand)}</div>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => adjust(it.id, 1)}
                    aria-label="Increase"
                  >
                    <PlusIcon className="h-3 w-3" />
                  </Button>
                  <span className="text-xs text-muted-foreground ml-1">{it.unit}</span>
                </div>
                {capability?.allowed && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openCanonicalLink(it)}
                    aria-label={`Link ${it.name} to canonical catalogue`}
                  >
                    <Link2 className="mr-1 h-3.5 w-3.5" /> Catalogue
                  </Button>
                )}
                {capability?.canManage && (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(it)}
                      aria-label={`Edit ${it.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(it.id)}
                      aria-label={`Delete ${it.name}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </Card>

      <InventoryItemFormDialog
        open={open}
        onOpenChange={setOpen}
        businessId={businessId}
        businessKind={businessKind}
        editing={editing}
        onSaved={() => {
          if (scopeCurrent())
            void qc.invalidateQueries({ queryKey: ["business-inventory", businessId] });
        }}
      />

      <Dialog open={!!linkingItem} onOpenChange={(next) => !next && setLinkingItem(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Link approved canonical product</DialogTitle>
            <DialogDescription>
              Match {linkingItem?.name} to one active 365 catalogue record. This action changes only
              the catalogue link and is recorded in inventory history.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Search by part number, brand, or product name</Label>
              <Input
                value={catalogSearch}
                onChange={(event) => setCatalogSearch(event.target.value)}
                placeholder="Enter at least 3 characters"
              />
            </div>
            <div className="max-h-72 space-y-2 overflow-y-auto rounded-md border p-2">
              {catalogMatches.isFetching && (
                <p className="p-3 text-sm text-muted-foreground">Searching approved catalogue…</p>
              )}
              {catalogMatches.isError && (
                <p role="alert">Could not search the approved catalogue.</p>
              )}
              {!catalogMatches.isFetching && catalogSearch.trim().length < 3 && (
                <p className="p-3 text-sm text-muted-foreground">Enter at least 3 characters.</p>
              )}
              {catalogReady &&
                catalogSearch.trim().length >= 3 &&
                (catalogMatches.data ?? []).length === 0 && (
                  <p className="p-3 text-sm text-muted-foreground">No approved products found.</p>
                )}
              {(catalogReady ? (catalogMatches.data ?? []) : []).map((match) => (
                <button
                  type="button"
                  key={match.id}
                  onClick={() => setSelectedCatalogPartId(match.id)}
                  className={`w-full rounded-md border p-3 text-left transition-colors ${
                    selectedCatalogPartId === match.id
                      ? "border-primary bg-primary/5"
                      : "hover:bg-muted/60"
                  }`}
                >
                  <div className="font-medium">{match.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {[match.manufacturer, match.manufacturer_part_number, match.match_reason]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </button>
              ))}
            </div>
          </div>
          <DialogFooter className="sm:justify-between">
            <Button variant="ghost" onClick={() => setSelectedCatalogPartId(null)}>
              Remove link
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setLinkingItem(null)}>
                Cancel
              </Button>
              <Button onClick={saveCanonicalLink} disabled={linking}>
                {linking ? "Saving…" : "Save catalogue link"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const STATUS_VARIANT: Record<
  NetworkInquiryStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending: "default",
  accepted: "secondary",
  rejected: "destructive",
  fulfilled: "outline",
  closed: "outline",
};

function InquiryRow({
  row,
  businessId,
  scopeCurrent,
}: {
  row: any;
  businessId: string;
  scopeCurrent: () => boolean;
}) {
  const qc = useQueryClient();
  const alive = usePrivateScopeAlive();
  const writing = useRef(false);
  const updateFn = useServerFn(updateNetworkInquiryStatus);
  const reserveFn = useServerFn(reserveNetworkInquiry);
  const releaseFn = useServerFn(releaseNetworkInquiry);
  const [note, setNote] = useState(row.response_note ?? "");
  const [busy, setBusy] = useState<NetworkInquiryStatus | "reserve" | "release" | null>(null);
  const [fulfillFor, setFulfillFor] = useState<NetworkInquiryStatus | null>(null);
  const [reserveOpen, setReserveOpen] = useState(false);
  const [reserve, setReserve] = useState({
    quantity: String(row.reserved_quantity ?? row.quantity ?? 1),
    hours: "24",
  });
  const [fulfill, setFulfill] = useState({
    price: row.fulfilled_price != null ? String(row.fulfilled_price) : "",
    quantity:
      row.fulfilled_quantity != null ? String(row.fulfilled_quantity) : String(row.quantity ?? 1),
    eta: row.fulfilled_eta ? new Date(row.fulfilled_eta).toISOString().slice(0, 16) : "",
    message: row.fulfilled_message ?? "",
  });

  async function setStatus(
    status: NetworkInquiryStatus,
    extras?: Parameters<typeof updateFn>[0]["data"],
  ) {
    if (!alive.current || !scopeCurrent() || writing.current) return;
    writing.current = true;
    setBusy(status);
    try {
      await updateFn({
        data: {
          id: row.id,
          businessId,
          status,
          note: note.trim() || null,
          ...extras,
        } as any,
      });
      if (!alive.current || !scopeCurrent()) return;
      toast.success(`Marked ${status}`);
      qc.invalidateQueries({ queryKey: ["business-network-inquiries", businessId] });
      setFulfillFor(null);
    } catch {
      if (alive.current && scopeCurrent()) toast.error("Could not update this request.");
    } finally {
      writing.current = false;
      if (alive.current) setBusy(null);
    }
  }

  function handleClick(s: NetworkInquiryStatus) {
    if (!alive.current || !scopeCurrent() || writing.current) return;
    if (s === "fulfilled" || s === "closed") {
      setFulfillFor(s);
      return;
    }
    if (s === "accepted" && row.item_id) {
      setReserveOpen(true);
      return;
    }
    setStatus(s);
  }

  async function submitReserve() {
    if (!alive.current || !scopeCurrent() || writing.current) return;
    const qty = Number(reserve.quantity);
    const hours = Number(reserve.hours);
    if (!Number.isFinite(qty) || qty <= 0) {
      toast.error("Enter a valid quantity to hold");
      return;
    }
    if (!Number.isInteger(hours) || hours <= 0 || hours > 168) {
      toast.error("Hold window must be 1–168 hours");
      return;
    }
    writing.current = true;
    setBusy("reserve");
    try {
      await reserveFn({
        data: {
          inquiryId: row.id,
          businessId,
          quantity: qty,
          hours,
          note: note.trim() || null,
        },
      });
      if (!alive.current || !scopeCurrent()) return;
      toast.success(`Reserved ${qty} for ${hours}h`);
      setReserveOpen(false);
      qc.invalidateQueries({ queryKey: ["business-network-inquiries", businessId] });
    } catch {
      if (alive.current && scopeCurrent()) toast.error("Could not reserve this request.");
    } finally {
      writing.current = false;
      if (alive.current) setBusy(null);
    }
  }

  async function releaseHold() {
    if (!alive.current || !scopeCurrent() || writing.current) return;
    writing.current = true;
    setBusy("release");
    try {
      await releaseFn({ data: { inquiryId: row.id, businessId } });
      if (!alive.current || !scopeCurrent()) return;
      toast.success("Reservation released");
      qc.invalidateQueries({ queryKey: ["business-network-inquiries", businessId] });
    } catch {
      if (alive.current && scopeCurrent()) toast.error("Could not release this request.");
    } finally {
      writing.current = false;
      if (alive.current) setBusy(null);
    }
  }

  async function submitFulfill() {
    if (!alive.current || !scopeCurrent() || writing.current) return;
    if (!fulfillFor) return;
    const priceNum = fulfill.price.trim() === "" ? null : Number(fulfill.price);
    const qtyNum = fulfill.quantity.trim() === "" ? null : Number(fulfill.quantity);
    if (priceNum != null && (Number.isNaN(priceNum) || priceNum < 0)) {
      toast.error("Enter a valid price");
      return;
    }
    if (qtyNum != null && (Number.isNaN(qtyNum) || qtyNum <= 0)) {
      toast.error("Enter a valid quantity");
      return;
    }
    await setStatus(fulfillFor, {
      id: row.id,
      businessId,
      status: fulfillFor,
      note: note.trim() || null,
      fulfilled_price: priceNum,
      fulfilled_quantity: qtyNum,
      fulfilled_eta: fulfill.eta ? new Date(fulfill.eta).toISOString() : null,
      fulfilled_message: fulfill.message.trim() || null,
    });
  }

  const status = (row.status ?? "pending") as NetworkInquiryStatus;
  return (
    <div className="p-4 space-y-2 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium truncate">
            {row.part_name}
            {row.sku ? <span className="text-muted-foreground"> · {row.sku}</span> : null}
          </p>
          <p className="text-xs text-muted-foreground">
            {row.contact_name} · {row.contact_email}
            {row.contact_phone ? ` · ${row.contact_phone}` : ""} · qty {Number(row.quantity)}
          </p>
          {row.message ? (
            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{row.message}</p>
          ) : null}
        </div>
        <Badge variant={STATUS_VARIANT[status] ?? "outline"} className="capitalize">
          {status}
        </Badge>
      </div>

      {(row.fulfilled_price != null ||
        row.fulfilled_quantity != null ||
        row.fulfilled_eta ||
        row.fulfilled_message) && (
        <div className="rounded-md border bg-muted/40 p-2 text-xs">
          <p className="font-medium">Fulfillment update</p>
          <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-muted-foreground">
            {row.fulfilled_price != null && (
              <span>Price ₱{Number(row.fulfilled_price).toLocaleString()}</span>
            )}
            {row.fulfilled_quantity != null && <span>Qty {Number(row.fulfilled_quantity)}</span>}
            {row.fulfilled_eta && <span>ETA {new Date(row.fulfilled_eta).toLocaleString()}</span>}
          </div>
          {row.fulfilled_message && (
            <p className="mt-1 text-muted-foreground">{row.fulfilled_message}</p>
          )}
        </div>
      )}

      {row.reserved_quantity && row.reserved_until && (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/5 p-2 text-xs">
          <p className="font-medium text-amber-700 dark:text-amber-400">
            Holding {Number(row.reserved_quantity)} unit(s)
            {new Date(row.reserved_until) > new Date()
              ? ` · expires ${new Date(row.reserved_until).toLocaleString()}`
              : " · hold expired"}
          </p>
          <button
            onClick={releaseHold}
            disabled={busy !== null}
            className="mt-1 text-xs underline text-amber-700 dark:text-amber-400 disabled:opacity-50"
          >
            {busy === "release" ? "Releasing…" : "Release hold"}
          </button>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Short note to the customer (reason, callback time…)"
          className="h-8 text-xs"
        />
        <div className="flex flex-wrap gap-1.5">
          {NETWORK_INQUIRY_STATUSES.filter((s) => s !== status).map((s) => (
            <Button
              key={s}
              size="sm"
              variant={s === "rejected" ? "destructive" : s === "accepted" ? "default" : "outline"}
              disabled={busy !== null}
              onClick={() => handleClick(s)}
              className="capitalize"
            >
              {busy === s ? "…" : s}
            </Button>
          ))}
        </div>
      </div>
      {row.responded_at && (
        <p className="text-[11px] text-muted-foreground">
          Last updated {new Date(row.responded_at).toLocaleString()}
        </p>
      )}

      <Dialog open={!!fulfillFor} onOpenChange={(o) => !o && setFulfillFor(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Mark as {fulfillFor === "closed" ? "Closed" : "Fulfilled"}</DialogTitle>
            <DialogDescription>
              Attach the final price, quantity, ETA, and a message. The customer sees this on their
              request status.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Final price (₱)</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={fulfill.price}
                onChange={(e) => setFulfill({ ...fulfill, price: e.target.value })}
                placeholder="e.g. 1250"
              />
            </div>
            <div>
              <Label>Quantity ready</Label>
              <Input
                type="number"
                min={0}
                step="1"
                value={fulfill.quantity}
                onChange={(e) => setFulfill({ ...fulfill, quantity: e.target.value })}
              />
            </div>
            <div className="col-span-2">
              <Label>ETA / pickup time</Label>
              <Input
                type="datetime-local"
                value={fulfill.eta}
                onChange={(e) => setFulfill({ ...fulfill, eta: e.target.value })}
              />
            </div>
            <div className="col-span-2">
              <Label>Message to customer</Label>
              <Textarea
                rows={3}
                value={fulfill.message}
                onChange={(e) => setFulfill({ ...fulfill, message: e.target.value })}
                placeholder={
                  fulfillFor === "closed"
                    ? "e.g. Customer did not confirm; closing request."
                    : "e.g. Ready for pickup at counter 2 tomorrow after 10am."
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setFulfillFor(null)}>
              Cancel
            </Button>
            <Button onClick={submitFulfill} disabled={busy !== null}>
              {busy ? "Saving…" : `Mark ${fulfillFor}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={reserveOpen} onOpenChange={setReserveOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Accept & hold stock</DialogTitle>
            <DialogDescription>
              Reserve stock for this customer so it can't be sold to anyone else while you
              coordinate pickup. The hold auto-expires when the window ends.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Quantity to hold</Label>
              <Input
                type="number"
                min={1}
                step="1"
                value={reserve.quantity}
                onChange={(e) => setReserve({ ...reserve, quantity: e.target.value })}
              />
            </div>
            <div>
              <Label>Hold for (hours)</Label>
              <Input
                type="number"
                min={1}
                max={168}
                step="1"
                value={reserve.hours}
                onChange={(e) => setReserve({ ...reserve, hours: e.target.value })}
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Common windows: 4h, 24h, 48h. Max 168h (7 days).
          </p>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setReserveOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submitReserve} disabled={busy !== null}>
              {busy === "reserve" ? "Reserving…" : "Accept & hold"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
