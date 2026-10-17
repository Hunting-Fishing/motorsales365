import { useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { hashKey, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRightLeft, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import {
  hasCurrentPrivateRead,
  privateReadOptions,
  usePrivateReadReady,
  usePrivateScopeAlive,
} from "@/hooks/use-private-read";
import type { NetworkStockRow } from "@/lib/network-stock.functions";
import {
  createPartsNetworkOrder,
  listMyPartsBusinesses,
  type PartsBusinessOption,
} from "@/lib/parts-network-operations.functions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const NONE = "__none__";

type NetworkPartOrderDialogProps = {
  row: NetworkStockRow | null;
  workOrderId?: string | null;
  onClose: () => void;
  onCreated?: (result: { order_number: string }) => void;
};
type SelectedOrderProps = Omit<NetworkPartOrderDialogProps, "row"> & { row: NetworkStockRow };

export function NetworkPartOrderDialog(props: NetworkPartOrderDialogProps) {
  const { user, loading } = useAuth();
  if (!props.row || loading) return null;
  if (!user) {
    return (
      <OrderDialogFrame row={props.row} onClose={props.onClose}>
        <div className="space-y-4 rounded-lg border bg-muted/40 p-4 text-sm">
          <p>Business ordering is available to signed-in 365 Associates and shop managers.</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link to="/auth">Sign in</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/partners/parts/onboarding">Join as an Associate</Link>
            </Button>
          </div>
        </div>
      </OrderDialogFrame>
    );
  }
  return (
    <PrivateOrderReader
      key={hashKey([user.id, props.row, props.workOrderId ?? null])}
      {...props}
      row={props.row}
      accountId={user.id}
    />
  );
}

function PrivateOrderReader({ accountId, ...props }: SelectedOrderProps & { accountId: string }) {
  const listBusinesses = useServerFn(listMyPartsBusinesses);
  const qc = useQueryClient();
  const alive = usePrivateScopeAlive();
  const key = [
    "parts-order-businesses",
    accountId,
    props.row.business_id,
    props.row.id,
    props.row.stock_location_id ?? null,
    props.workOrderId ?? null,
  ];
  const businesses = useQuery({
    ...privateReadOptions,
    queryKey: key,
    queryFn: ({ signal }) => listBusinesses({ signal }),
  });
  const ready = usePrivateReadReady(qc, key, businesses);
  const rows = ready ? businesses.data : undefined;
  if (rows && rows.length > 0) {
    return <PrivateOrderForm key={hashKey(rows)} {...props} businesses={rows} businessKey={key} />;
  }
  return (
    <OrderDialogFrame
      row={props.row}
      onClose={() => {
        if (alive.current) props.onClose();
      }}
    >
      {!ready ? (
        <div className="space-y-3">
          <p
            role={businesses.isError ? "alert" : "status"}
            className="text-sm text-muted-foreground"
          >
            {businesses.isError
              ? "Could not load your businesses."
              : "Loading your business locations…"}
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={businesses.isFetching}
            onClick={() => void businesses.refetch()}
          >
            Refresh businesses
          </Button>
        </div>
      ) : (
        <div className="space-y-3 rounded-lg border bg-muted/40 p-4 text-sm">
          <p>
            An owner, manager, or assistant manager role on a 365 business is required before
            placing orders.
          </p>
          <Button asChild variant="outline">
            <Link to="/partners/parts/onboarding">Set up an Associate business</Link>
          </Button>
        </div>
      )}
    </OrderDialogFrame>
  );
}

function PrivateOrderForm({
  row,
  onClose,
  onCreated,
  workOrderId,
  businesses,
  businessKey,
}: SelectedOrderProps & {
  businesses: PartsBusinessOption[];
  businessKey: readonly unknown[];
}) {
  const createOrder = useServerFn(createPartsNetworkOrder);
  const qc = useQueryClient();
  const alive = usePrivateScopeAlive();
  const writing = useRef(false);
  const scopeCurrent = () => alive.current && hasCurrentPrivateRead(qc, businessKey, businesses);
  const [requesterBusinessId, setRequesterBusinessId] = useState(
    businesses.length === 1 ? businesses[0].id : "",
  );
  const [destinationLocationId, setDestinationLocationId] = useState("");
  const [fulfillmentMethod, setFulfillmentMethod] = useState<"pickup" | "delivery" | "courier">(
    "pickup",
  );
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const requester = businesses.find((business) => business.id === requesterBusinessId) ?? null;
  const isTransfer = requesterBusinessId === row.business_id;
  const sourceLocationMissing =
    isTransfer &&
    (!row.stock_location_id ||
      !requester?.locations.some((location) => location.id === row.stock_location_id));
  const destinationRequired = isTransfer;
  const estimatedTotal = row?.price != null ? Number(row.price) * quantity : null;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!scopeCurrent() || writing.current) return;
    if (!requesterBusinessId || !requester) {
      toast.error("Choose the business receiving this part");
      return;
    }
    if (destinationRequired && !destinationLocationId) {
      toast.error("Choose the destination location for this transfer");
      return;
    }
    if (
      sourceLocationMissing ||
      (destinationLocationId &&
        (!requester.locations.some((location) => location.id === destinationLocationId) ||
          (isTransfer && destinationLocationId === row.stock_location_id)))
    ) {
      toast.error("Choose an available destination location for this order or transfer.");
      return;
    }
    writing.current = true;
    setBusy(true);
    try {
      const result = await createOrder({
        data: {
          requesterBusinessId,
          supplierBusinessId: row.business_id,
          itemId: row.id,
          quantity,
          sourceLocationId: row.stock_location_id,
          destinationLocationId: destinationLocationId || null,
          fulfillmentMethod: isTransfer ? "transfer" : fulfillmentMethod,
          workOrderId: workOrderId ?? null,
          note: note || null,
        },
      });
      if (!scopeCurrent()) return;
      onCreated?.(result);
      if (!scopeCurrent()) return;
      toast.success(`${isTransfer ? "Transfer" : "Order"} ${result.order_number} submitted`);
      if (scopeCurrent()) onClose();
    } catch {
      if (scopeCurrent())
        toast.error("Could not confirm the order. Check order history before continuing.");
    } finally {
      writing.current = false;
      if (alive.current) setBusy(false);
    }
  }

  return (
    <OrderDialogFrame
      row={row}
      onClose={() => {
        if (scopeCurrent()) onClose();
      }}
      isTransfer={isTransfer}
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <Label>Receiving business</Label>
          <Select
            value={requesterBusinessId || NONE}
            onValueChange={(value) => {
              if (
                !scopeCurrent() ||
                writing.current ||
                (value !== NONE && !businesses.some((business) => business.id === value))
              )
                return;
              setRequesterBusinessId(value === NONE ? "" : value);
              setDestinationLocationId("");
              setQuantity(1);
              setNote("");
              setFulfillmentMethod("pickup");
            }}
          >
            <SelectTrigger aria-label="Receiving business">
              <SelectValue placeholder="Choose your business" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Choose your business</SelectItem>
              {businesses.map((business) => (
                <SelectItem key={business.id} value={business.id}>
                  {business.name}
                  {business.province ? ` — ${business.province}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {requester && (requester.locations.length > 0 || destinationRequired) ? (
          <div>
            <Label>
              {destinationRequired ? "Destination location" : "Receive into location (optional)"}
            </Label>
            <Select
              value={destinationLocationId || NONE}
              onValueChange={(value) => {
                if (
                  !scopeCurrent() ||
                  writing.current ||
                  (value !== NONE &&
                    !requester.locations.some(
                      (location) =>
                        location.id === value &&
                        (!isTransfer || location.id !== row.stock_location_id),
                    ))
                )
                  return;
                setDestinationLocationId(value === NONE ? "" : value);
              }}
            >
              <SelectTrigger aria-label="Receiving location">
                <SelectValue placeholder="Choose location" />
              </SelectTrigger>
              <SelectContent>
                {!destinationRequired && (
                  <SelectItem value={NONE}>Business main location</SelectItem>
                )}
                {requester.locations
                  .filter((location) => !isTransfer || location.id !== row.stock_location_id)
                  .map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {location.name}
                      {location.city ? ` — ${location.city}` : ""}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            {sourceLocationMissing ? (
              <p className="mt-1 text-xs text-destructive">
                Assign this inventory item to a source location before transferring it.
              </p>
            ) : null}
          </div>
        ) : null}

        {!isTransfer ? (
          <div>
            <Label>Fulfillment</Label>
            <Select
              value={fulfillmentMethod}
              onValueChange={(value) => setFulfillmentMethod(value as typeof fulfillmentMethod)}
            >
              <SelectTrigger aria-label="Fulfillment">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(row.fulfillment_methods?.includes("pickup") ?? true) && (
                  <SelectItem value="pickup">Pickup</SelectItem>
                )}
                {row.fulfillment_methods?.includes("delivery") && (
                  <SelectItem value="delivery">Local delivery</SelectItem>
                )}
                {row.fulfillment_methods?.includes("courier") && (
                  <SelectItem value="courier">Courier</SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Quantity</Label>
            <Input
              type="number"
              aria-label="Order quantity"
              min={1}
              max={Math.max(1, Number(row.available_qty ?? row.qty_on_hand))}
              step="any"
              value={quantity}
              onChange={(event) => setQuantity(Math.max(1, Number(event.target.value) || 1))}
            />
          </div>
          <div className="rounded-md border bg-muted/30 px-3 py-2">
            <p className="text-xs text-muted-foreground">Estimated parts subtotal</p>
            <p className="font-semibold">
              {estimatedTotal == null ? "Quote required" : `₱${estimatedTotal.toLocaleString()}`}
            </p>
          </div>
        </div>

        <div>
          <Label>Order note (optional)</Label>
          <Textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={2000}
            placeholder="Work order, delivery window, contact person, or fitment confirmation needed"
          />
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (scopeCurrent()) onClose();
            }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={
              busy ||
              !requesterBusinessId ||
              sourceLocationMissing ||
              (destinationRequired && !destinationLocationId)
            }
          >
            {busy ? "Submitting…" : isTransfer ? "Submit transfer" : "Submit order"}
          </Button>
        </DialogFooter>
      </form>
    </OrderDialogFrame>
  );
}

function OrderDialogFrame({
  row,
  onClose,
  isTransfer = false,
  children,
}: {
  row: NetworkStockRow;
  onClose: () => void;
  isTransfer?: boolean;
  children: ReactNode;
}) {
  const alive = usePrivateScopeAlive();
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && alive.current) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isTransfer ? (
              <ArrowRightLeft className="h-5 w-5" />
            ) : (
              <ShoppingCart className="h-5 w-5" />
            )}
            {isTransfer ? "Transfer stock" : "Order through the 365 network"}
          </DialogTitle>
          <DialogDescription>
            {row.name} from {row.stock_location_name || row.business_name}. Price, tax, fees, part
            number, and warranty are snapshotted when the order is submitted.
          </DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
