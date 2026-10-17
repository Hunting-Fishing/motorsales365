import { useId, useRef, useState } from "react";
import { hashKey } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { usePrivateScopeAlive } from "@/hooks/use-private-read";
import { submitNetworkPartInquiry } from "@/lib/network-stock.functions";
import type { NetworkStockRow } from "@/lib/network-stock.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

type InquiryProps = {
  row: NetworkStockRow | null;
  onClose: () => void;
  onSubmitted?: () => void;
};

export function NetworkPartInquiryDialog(props: InquiryProps) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return (
    <InquiryAccountBoundary
      key={hashKey([user?.id ?? null, user?.email ?? null])}
      {...props}
      signedIn={!!user}
      accountEmail={user?.email ?? ""}
    />
  );
}

function InquiryAccountBoundary({
  row,
  signedIn,
  accountEmail,
  ...props
}: InquiryProps & { signedIn: boolean; accountEmail: string }) {
  const accountAlive = usePrivateScopeAlive();
  if (!row) return null;
  return (
    <InquiryForm
      key={hashKey([row])}
      {...props}
      row={row}
      accountEmail={accountEmail}
      signedIn={signedIn}
      isAccountCurrent={() => accountAlive.current}
    />
  );
}

function InquiryForm({
  row,
  onClose,
  onSubmitted,
  accountEmail,
  signedIn,
  isAccountCurrent,
}: Omit<InquiryProps, "row"> & {
  row: NetworkStockRow;
  accountEmail: string;
  signedIn: boolean;
  isAccountCurrent: () => boolean;
}) {
  const submitFn = useServerFn(submitNetworkPartInquiry);
  const alive = usePrivateScopeAlive();
  const writing = useRef(false);
  const id = useId();
  const current = () => alive.current && isAccountCurrent();
  const [form, setForm] = useState({
    contact_name: "",
    contact_email: accountEmail,
    contact_phone: "",
    quantity: 1,
    message: "",
  });
  const [busy, setBusy] = useState(false);

  function setField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    if (current() && !writing.current) setForm((previous) => ({ ...previous, [key]: value }));
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!current() || writing.current) return;
    writing.current = true;
    setBusy(true);
    try {
      await submitFn({
        data: {
          business_id: row.business_id,
          item_id: row.id,
          sku: row.sku,
          part_name: row.name,
          quantity: Number(form.quantity) || 1,
          contact_name: form.contact_name,
          contact_email: form.contact_email,
          contact_phone: form.contact_phone || null,
          message: form.message || null,
        },
      });
      if (!current()) return;
      onSubmitted?.();
      if (!current()) return;
      if (signedIn) {
        let tracked = false;
        toast.success("Request sent", {
          description: "Track its status in My part requests.",
          action: {
            label: "Track",
            onClick: () => {
              // Ordinary close retires the form, not this account's tracking
              // action. Account/loading/unmount transitions retire both.
              if (!isAccountCurrent() || tracked) return;
              tracked = true;
              window.location.href = "/parts/my-requests";
            },
          },
        });
      }
      if (current()) onClose();
    } catch {
      if (current())
        toast.error("Could not confirm the request. Check with the shop before sending it again.");
    } finally {
      writing.current = false;
      if (alive.current) setBusy(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o && current()) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Request "{row.name}"</DialogTitle>
          <DialogDescription>
            From {row.business_name}
            {row.city ? ` — ${row.city}` : ""}. The shop will contact you to confirm price and
            pickup.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor={`${id}-name`}>Your name</Label>
              <Input
                id={`${id}-name`}
                required
                value={form.contact_name}
                onChange={(e) => setField("contact_name", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor={`${id}-quantity`}>Quantity</Label>
              <Input
                id={`${id}-quantity`}
                type="number"
                min={1}
                value={form.quantity}
                onChange={(e) => setField("quantity", Number(e.target.value) || 1)}
              />
            </div>
            <div>
              <Label htmlFor={`${id}-email`}>Email</Label>
              <Input
                id={`${id}-email`}
                required
                type="email"
                value={form.contact_email}
                onChange={(e) => setField("contact_email", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor={`${id}-phone`}>Phone (optional)</Label>
              <Input
                id={`${id}-phone`}
                value={form.contact_phone}
                onChange={(e) => setField("contact_phone", e.target.value)}
              />
            </div>
          </div>
          <div>
            <Label htmlFor={`${id}-message`}>Message (optional)</Label>
            <Textarea
              id={`${id}-message`}
              rows={3}
              value={form.message}
              onChange={(e) => setField("message", e.target.value)}
              placeholder="Vehicle year/make/model, preferred pickup time, etc."
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                if (current()) onClose();
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Sending…" : "Send request"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
