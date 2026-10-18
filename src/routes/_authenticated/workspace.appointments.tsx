import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Calendar as CalendarIcon, Loader2, Plus } from "lucide-react";
import { SiteLayout } from "@/components/site-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { smSupabase } from "@/lib/shop-manager/db";
import { useAuth } from "@/hooks/use-auth";
import { useAppointmentPrivateRead } from "@/hooks/use-appointment-private-read";
import { usePrivateScopeAlive } from "@/hooks/use-private-read";

type Appt = {
  id: string;
  customer_id: string | null;
  vehicle_id: string | null;
  advisor_id: string | null;
  date: string | null;
  duration: number | null;
  status: string | null;
  notes: string | null;
};

async function fetchAppts(signal: AbortSignal): Promise<Appt[]> {
  const { data, error } = await (smSupabase as any)
    .from("appointments")
    .select("id,customer_id,vehicle_id,advisor_id,date,duration,status,notes")
    .order("date", { ascending: true })
    .limit(500)
    .abortSignal(signal);
  if (error) throw error;
  return copyRows(data, appointmentFields, 500) as Appt[];
}

export const Route = createFileRoute("/_authenticated/workspace/appointments")({
  head: () => ({
    meta: [
      { title: "Appointments — Shop Manager" },
      { name: "description", content: "Upcoming shop appointments and schedule." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AppointmentsPage,
  errorComponent: ({ error, reset }) => (
    <SiteLayout>
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="text-2xl font-bold">Appointments</h1>
        <p className="mt-2 text-destructive">{String((error as any)?.message ?? error)}</p>
        <Button className="mt-4" onClick={reset}>
          Retry
        </Button>
      </div>
    </SiteLayout>
  ),
  notFoundComponent: () => (
    <SiteLayout>
      <div className="mx-auto max-w-4xl px-4 py-10">Not found.</div>
    </SiteLayout>
  ),
});

function fmtDay(d: Date) {
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}
function keyDay(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

type CustomerOpt = { id: string; first_name: string | null; last_name: string | null };
type VehicleOpt = {
  id: string;
  customer_id: string | null;
  year: number | null;
  make: string | null;
  model: string | null;
};
type FieldKind = "id" | "nullableId" | "string" | "number";
type Fields = readonly (readonly [string, FieldKind])[];
const appointmentFields: Fields = [
  ["id", "id"],
  ["customer_id", "nullableId"],
  ["vehicle_id", "nullableId"],
  ["advisor_id", "nullableId"],
  ["date", "string"],
  ["duration", "number"],
  ["status", "string"],
  ["notes", "string"],
];
const customerFields: Fields = [
  ["id", "id"],
  ["first_name", "string"],
  ["last_name", "string"],
];
const vehicleFields: Fields = [
  ["id", "id"],
  ["customer_id", "nullableId"],
  ["year", "number"],
  ["make", "string"],
  ["model", "string"],
];

function copyRows<T>(value: unknown, fields: Fields, limit: number): T[] {
  if (!Array.isArray(value) || value.length > limit) throw new Error("Invalid appointment rows");
  const seen = new Set<string>();
  return Array.from(value, (_, index) => {
    const entry = Object.getOwnPropertyDescriptor(value, String(index));
    if (
      !entry ||
      !("value" in entry) ||
      !entry.value ||
      typeof entry.value !== "object" ||
      Array.isArray(entry.value)
    )
      throw new Error("Invalid appointment row");
    const copy: Record<string, string | number | null> = {};
    for (const [name, kind] of fields) {
      const field = Object.getOwnPropertyDescriptor(entry.value, name);
      if (!field || !("value" in field)) throw new Error("Invalid appointment field");
      const item: unknown = field.value;
      const valid =
        kind === "id"
          ? typeof item === "string" && item.trim().length > 0
          : kind === "nullableId"
            ? item === null || (typeof item === "string" && item.trim().length > 0)
            : item === null || typeof item === kind;
      if (!valid) throw new Error("Invalid appointment field");
      copy[name] = item as string | number | null;
    }
    const id = copy.id as string;
    if (seen.has(id)) throw new Error("Duplicate appointment row");
    seen.add(id);
    return copy as T;
  });
}
function validRows<T>(value: unknown, fields: Fields, limit: number): value is T[] {
  try {
    copyRows<T>(value, fields, limit);
    return true;
  } catch {
    return false;
  }
}
const validAppointments = (value: unknown): value is Appt[] =>
  validRows<Appt>(value, appointmentFields, 500);
const validCustomers = (value: unknown): value is CustomerOpt[] =>
  validRows<CustomerOpt>(value, customerFields, 500);

type PrivateRead<T> = ReturnType<typeof useAppointmentPrivateRead<T>>;

function AppointmentsPage() {
  const { user, loading } = useAuth();
  const accountId = typeof user?.id === "string" && user.id.trim() ? user.id : null;
  return (
    <SiteLayout>
      <div className="mx-auto max-w-5xl px-4 py-10">
        {loading ? (
          <AppointmentStatus text="Loading appointments…" />
        ) : !accountId ? (
          <p>Sign in to view appointments.</p>
        ) : (
          <AppointmentsReader key={accountId} accountId={accountId} />
        )}
        <div className="mt-6">
          <Button asChild variant="ghost">
            <Link to="/workspace">← Back to Shop Manager</Link>
          </Button>
        </div>
      </div>
    </SiteLayout>
  );
}

function AppointmentStatus({ text }: { text: string }) {
  return (
    <div role="status" className="flex items-center gap-2 text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" />
      {text}
    </div>
  );
}

function ReadStatus({
  resource,
  read,
}: {
  resource: "Appointments" | "Customers" | "Vehicles";
  read: Pick<PrivateRead<unknown>, "failed" | "refreshing" | "refresh">;
}) {
  const lower = resource.toLowerCase();
  if (read.failed)
    return (
      <div role="alert">
        <p>{resource} could not be loaded.</p>
        <Button variant="outline" onClick={read.refresh}>
          Retry {lower}
        </Button>
      </div>
    );
  if (read.refreshing) return <AppointmentStatus text={`Loading ${lower}…`} />;
  return (
    <div role="status">
      <p>{resource} need a fresh read.</p>
      <Button variant="outline" onClick={read.refresh}>
        Refresh {lower}
      </Button>
    </div>
  );
}

function AppointmentsReader({ accountId }: { accountId: string }) {
  const read = useAppointmentPrivateRead({
    accountId,
    resource: "list",
    scope: "list",
    fetch: fetchAppts,
    validate: validAppointments,
  });
  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <CalendarIcon className="h-7 w-7 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">Appointments</h1>
          <p className="text-muted-foreground">Upcoming schedule.</p>
        </div>
      </div>
      {read.ready && read.data ? (
        <AppointmentsContent
          key={read.epoch}
          accountId={accountId}
          data={read.data}
          isCurrent={read.isCurrent}
        />
      ) : (
        <ReadStatus resource="Appointments" read={read} />
      )}
    </>
  );
}

function AppointmentsContent({
  accountId,
  data,
  isCurrent,
}: {
  accountId: string;
  data: Appt[];
  isCurrent: () => boolean;
}) {
  const alive = usePrivateScopeAlive();
  const [showPast, setShowPast] = useState(false);
  const frame = useMemo(() => ({ showPast }), [showPast]);
  const committed = useRef<typeof frame | null>(null);
  useLayoutEffect(() => {
    committed.current = frame;
    return () => {
      committed.current = null;
    };
  }, [frame]);
  const current = () => alive.current && committed.current === frame && isCurrent();
  const fenceLink = (event: { preventDefault: () => void }) => {
    if (!current()) event.preventDefault();
  };
  const grouped = useMemo(() => {
    const now = Date.now();
    const filtered = data.filter((a) => {
      if (!a.date) return false;
      if (showPast) return true;
      return new Date(a.date).getTime() >= now - 24 * 3600 * 1000;
    });
    const map = new Map<string, { day: Date; items: Appt[] }>();
    for (const a of filtered) {
      const d = new Date(a.date!);
      const k = keyDay(d);
      const bucket = map.get(k) ?? {
        day: new Date(d.getFullYear(), d.getMonth(), d.getDate()),
        items: [],
      };
      bucket.items.push(a);
      map.set(k, bucket);
    }
    return [...map.values()].sort((a, b) => a.day.getTime() - b.day.getTime());
  }, [data, showPast]);
  return (
    <>
      <div className="mb-6 flex items-center justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            if (!current()) return;
            committed.current = null;
            setShowPast((value) => !value);
          }}
        >
          {showPast ? "Hide past" : "Show past"}
        </Button>
        <NewAppointmentDialog
          key={showPast ? "past" : "upcoming"}
          accountId={accountId}
          isListCurrent={current}
        />
      </div>
      {grouped.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No {showPast ? "" : "upcoming "}appointments.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {grouped.map((g) => (
            <Card key={keyDay(g.day)}>
              <CardHeader>
                <CardTitle className="text-base">{fmtDay(g.day)}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {g.items.map((a) => {
                  const t = new Date(a.date!);
                  return (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-center gap-3 rounded border p-3 text-sm"
                    >
                      <div className="w-20 font-mono text-xs">
                        {t.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{a.notes ?? "Appointment"}</div>
                        <div className="text-xs text-muted-foreground">
                          {a.duration ? `${a.duration} min` : ""}
                        </div>
                      </div>
                      <Badge variant="outline">{a.status ?? "scheduled"}</Badge>
                      {a.vehicle_id ? (
                        <Link
                          to="/workspace/vehicles/$id"
                          params={{ id: a.vehicle_id }}
                          className="text-primary text-xs hover:underline"
                          onClick={fenceLink}
                          onAuxClick={fenceLink}
                        >
                          Vehicle
                        </Link>
                      ) : null}
                      {a.customer_id ? (
                        <Link
                          to="/workspace/customers/$id"
                          params={{ id: a.customer_id }}
                          className="text-primary text-xs hover:underline"
                          onClick={fenceLink}
                          onAuxClick={fenceLink}
                        >
                          Customer
                        </Link>
                      ) : null}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

function NewAppointmentDialog({
  accountId,
  isListCurrent,
}: {
  accountId: string;
  isListCurrent: () => boolean;
}) {
  const alive = usePrivateScopeAlive();
  const [open, setOpen] = useState(false);
  const dialogId = useId();
  const trigger = useRef<HTMLButtonElement | null>(null);
  const openRef = useRef(false);
  const closedFocus = useRef<{ frame: object; button: HTMLButtonElement } | null>(null);
  const frame = useMemo(() => ({ open }), [open]);
  const committed = useRef<typeof frame | null>(null);
  useLayoutEffect(() => {
    committed.current = frame;
    return () => {
      committed.current = null;
    };
  }, [frame]);
  const current = () => alive.current && committed.current === frame && isListCurrent();
  const close = () => {
    if (!current()) return;
    closedFocus.current = trigger.current ? { frame, button: trigger.current } : null;
    openRef.current = false;
    committed.current = null;
    setOpen(false);
  };
  const returnFocus = (event: { preventDefault: () => void }) => {
    event.preventDefault();
    const ticket = closedFocus.current;
    if (
      !alive.current ||
      !isListCurrent() ||
      openRef.current ||
      ticket?.frame !== frame ||
      ticket.button !== trigger.current ||
      !ticket.button.isConnected
    )
      return;
    closedFocus.current = null;
    try {
      ticket.button.focus();
    } catch {
      /* Focus return is best effort and never retries another element. */
    }
  };
  return (
    <>
      <Button
        ref={trigger}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
        size="sm"
        onClick={() => {
          if (!current() || open) return;
          closedFocus.current = null;
          openRef.current = true;
          committed.current = null;
          setOpen(true);
        }}
      >
        <Plus className="mr-1 h-4 w-4" /> New Appointment
      </Button>
      {open ? (
        <OpenAppointmentDialog
          accountId={accountId}
          isListCurrent={isListCurrent}
          close={close}
          onCloseAutoFocus={returnFocus}
          contentId={dialogId}
        />
      ) : null}
    </>
  );
}

function OpenAppointmentDialog({
  accountId,
  isListCurrent,
  close,
  onCloseAutoFocus,
  contentId,
}: {
  accountId: string;
  isListCurrent: () => boolean;
  close: () => void;
  onCloseAutoFocus: (event: { preventDefault: () => void }) => void;
  contentId: string;
}) {
  const read = useAppointmentPrivateRead({
    accountId,
    resource: "customers",
    scope: "new",
    fetch: async (signal) => {
      const { data, error } = await (smSupabase as any)
        .from("customers")
        .select("id, first_name, last_name")
        .order("last_name", { ascending: true })
        .limit(500)
        .abortSignal(signal);
      if (error) throw error;
      return copyRows<CustomerOpt>(data, customerFields, 500);
    },
    validate: validCustomers,
  });
  const closeFrame = () => {
    if (read.isFrameCurrent() && isListCurrent()) close();
  };
  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) closeFrame();
      }}
    >
      <DialogContent id={contentId} onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>New appointment</DialogTitle>
        </DialogHeader>
        {read.ready && read.data ? (
          <AppointmentForm
            key={read.epoch}
            accountId={accountId}
            customers={read.data}
            isCustomersCurrent={read.isCurrent}
            isListCurrent={isListCurrent}
            close={() => {
              if (read.isCurrent()) close();
            }}
          />
        ) : (
          <>
            <ReadStatus resource="Customers" read={read} />
            <DialogFooter>
              <Button variant="ghost" onClick={closeFrame}>
                Cancel
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

const appointmentStatuses = [
  ["scheduled", "Scheduled"],
  ["confirmed", "Confirmed"],
  ["in_progress", "In progress"],
  ["completed", "Completed"],
  ["cancelled", "Cancelled"],
  ["no_show", "No show"],
] as const;
type CreateAppointment = {
  customer_id: string;
  vehicle_id: string | null;
  date: string;
  duration: number;
  status: string;
  notes: string | null;
};
type AppointmentOperation = {
  payload: CreateAppointment;
  current: () => boolean;
  dispatched: boolean;
  retired: boolean;
};

function AppointmentForm({
  accountId,
  customers,
  isCustomersCurrent,
  isListCurrent,
  close,
}: {
  accountId: string;
  customers: CustomerOpt[];
  isCustomersCurrent: () => boolean;
  isListCurrent: () => boolean;
  close: () => void;
}) {
  const qc = useQueryClient();
  const alive = usePrivateScopeAlive();
  const fieldId = useId();
  const [customerId, setCustomerId] = useState("");
  const [vehicleChoice, setVehicleChoice] = useState<{ id: string; epoch: number } | null>(null);
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState<string>("09:00");
  const [duration, setDuration] = useState("60");
  const [status, setStatus] = useState("scheduled");
  const [notes, setNotes] = useState("");
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const busyRef = useRef(false);
  const uncertainRef = useRef(false);
  const activeOperation = useRef<AppointmentOperation | null>(null);
  const vehicles = useAppointmentPrivateRead({
    accountId,
    resource: "vehicles",
    scope: customerId,
    enabled: !!customerId,
    fetch: async (signal) => {
      const { data, error } = await (smSupabase as any)
        .from("vehicles")
        .select("id, customer_id, year, make, model")
        .eq("customer_id", customerId)
        .limit(200)
        .abortSignal(signal);
      if (error) throw error;
      const rows = copyRows<VehicleOpt>(data, vehicleFields, 200);
      if (rows.some((row) => row.customer_id !== customerId))
        throw new Error("Invalid vehicle customer");
      return rows;
    },
    validate: (value: unknown): value is VehicleOpt[] =>
      validRows<VehicleOpt>(value, vehicleFields, 200) &&
      value.every((row) => row.customer_id === customerId),
  });
  const vehicleId = vehicleChoice?.epoch === vehicles.epoch ? vehicleChoice.id : "";
  const frame = useMemo(
    () => ({
      customerId,
      vehicleChoice,
      date,
      time,
      duration,
      status,
      notes,
      revision,
      vehicleEpoch: vehicles.epoch,
    }),
    [customerId, vehicleChoice, date, time, duration, status, notes, revision, vehicles.epoch],
  );
  const committed = useRef<typeof frame | null>(null);
  useLayoutEffect(() => {
    committed.current = frame;
    return () => {
      committed.current = null;
    };
  }, [frame]);
  const current = () =>
    alive.current &&
    committed.current === frame &&
    isCustomersCurrent() &&
    isListCurrent() &&
    (!customerId || vehicles.isFrameCurrent());
  useLayoutEffect(() => {
    const operation = activeOperation.current;
    if (operation && !operation.current()) operation.retired = true;
  });
  const editable = () =>
    current() && !busyRef.current && !uncertainRef.current && activeOperation.current === null;
  const edit = (change: () => void) => {
    if (!editable()) return;
    committed.current = null;
    change();
    setRevision((value) => value + 1);
  };
  const create = useMutation({
    retry: false,
    mutationFn: async (operation: AppointmentOperation) => {
      if (activeOperation.current !== operation || operation.retired || !operation.current()) {
        operation.retired = true;
        return false;
      }
      operation.dispatched = true;
      const { error } = await (smSupabase as any).from("appointments").insert(operation.payload);
      if (error) throw error;
      return true;
    },
  });
  const submit = async () => {
    if (!editable()) return;
    if (!customerId || !customers.some((customer) => customer.id === customerId)) {
      try {
        toast.error("Pick a customer");
      } catch {
        /* No write was dispatched. */
      }
      return;
    }
    if (!vehicles.isCurrent()) return;
    const dt = new Date(`${date}T${time}:00`);
    if (isNaN(dt.getTime())) {
      try {
        toast.error("Invalid date/time");
      } catch {
        /* No write was dispatched. */
      }
      return;
    }
    if (
      vehicleId &&
      (!vehicles.isCurrent() ||
        !vehicles.data?.some(
          (vehicle) => vehicle.id === vehicleId && vehicle.customer_id === customerId,
        ))
    )
      return;
    const payload = {
      customer_id: customerId,
      vehicle_id: vehicleId || null,
      date: dt.toISOString(),
      duration: Number(duration) || 60,
      status,
      notes: notes.trim() || null,
    };
    if (!editable()) return;
    const operation: AppointmentOperation = { payload, current, dispatched: false, retired: false };
    activeOperation.current = operation;
    busyRef.current = true;
    setBusy(true);
    try {
      let saved: boolean;
      try {
        saved = await create.mutateAsync(operation);
      } catch {
        if (!operation.dispatched || !current()) return;
        uncertainRef.current = true;
        setUncertain(true);
        try {
          toast.error(
            "Appointment outcome is unknown. Check appointment history before scheduling again.",
          );
        } catch {
          /* The write remains uncertain even if feedback cannot be published. */
        }
        return;
      }
      if (!saved || !current()) return;
      try {
        toast.success("Appointment scheduled");
      } catch {
        /* A feedback exception does not change the completed SDK write result. */
      }
      if (!current()) return;
      close();
      if (isListCurrent())
        void qc.invalidateQueries({ queryKey: ["shop-manager", "appointments", accountId] });
    } finally {
      if (!operation.current()) operation.retired = true;
      busyRef.current = false;
      if (alive.current) setBusy(false);
    }
  };
  const cancel = () => {
    if (current()) close();
  };
  const operation = activeOperation.current;
  const contextRetired = operation !== null && (operation.retired || !operation.current());
  const disabled = busy || uncertain || operation !== null;
  return (
    <>
      <div className="space-y-3">
        <div>
          <Label htmlFor={`${fieldId}-customer`}>Customer *</Label>
          <Select
            value={customerId}
            disabled={disabled}
            onValueChange={(value) => {
              if (!editable() || !customers.some((customer) => customer.id === value)) return;
              edit(() => {
                setCustomerId(value);
                if (value !== customerId) setVehicleChoice(null);
              });
            }}
          >
            <SelectTrigger id={`${fieldId}-customer`}>
              <SelectValue placeholder="Pick a customer…" />
            </SelectTrigger>
            <SelectContent>
              {customers.map((customer) => (
                <SelectItem key={customer.id} value={customer.id}>
                  {`${customer.first_name ?? ""} ${customer.last_name ?? ""}`.trim() ||
                    customer.id.slice(0, 8)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor={`${fieldId}-vehicle`}>Vehicle</Label>
          <Select
            value={vehicleId}
            disabled={disabled || !customerId || !vehicles.ready}
            onValueChange={(value) => {
              if (!editable() || !vehicles.isCurrent()) return;
              if (
                value !== "__none__" &&
                !vehicles.data?.some(
                  (vehicle) => vehicle.id === value && vehicle.customer_id === customerId,
                )
              )
                return;
              edit(() =>
                setVehicleChoice(
                  value === "__none__" ? null : { id: value, epoch: vehicles.epoch },
                ),
              );
            }}
          >
            <SelectTrigger id={`${fieldId}-vehicle`}>
              <SelectValue placeholder={customerId ? "(optional)" : "Pick customer first"} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">No vehicle</SelectItem>
              {vehicles.ready
                ? vehicles.data?.map((vehicle) => (
                    <SelectItem key={vehicle.id} value={vehicle.id}>
                      {[vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ") ||
                        vehicle.id.slice(0, 8)}
                    </SelectItem>
                  ))
                : null}
            </SelectContent>
          </Select>
          {customerId && !vehicles.ready ? (
            <ReadStatus resource="Vehicles" read={vehicles} />
          ) : null}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <Label htmlFor={`${fieldId}-date`}>Date *</Label>
            <Input
              id={`${fieldId}-date`}
              type="date"
              value={date}
              disabled={disabled}
              onChange={(event) => edit(() => setDate(event.target.value))}
            />
          </div>
          <div>
            <Label htmlFor={`${fieldId}-time`}>Time *</Label>
            <Input
              id={`${fieldId}-time`}
              type="time"
              value={time}
              disabled={disabled}
              onChange={(event) => edit(() => setTime(event.target.value))}
            />
          </div>
          <div>
            <Label htmlFor={`${fieldId}-duration`}>Duration (min)</Label>
            <Input
              id={`${fieldId}-duration`}
              type="number"
              min="15"
              step="15"
              value={duration}
              disabled={disabled}
              onChange={(event) => edit(() => setDuration(event.target.value))}
            />
          </div>
        </div>
        <div>
          <Label htmlFor={`${fieldId}-status`}>Status</Label>
          <Select
            value={status}
            disabled={disabled}
            onValueChange={(value) => {
              if (!appointmentStatuses.some(([option]) => option === value)) return;
              edit(() => setStatus(value));
            }}
          >
            <SelectTrigger id={`${fieldId}-status`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {appointmentStatuses.map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor={`${fieldId}-notes`}>Notes</Label>
          <Textarea
            id={`${fieldId}-notes`}
            rows={3}
            value={notes}
            disabled={disabled}
            onChange={(event) => edit(() => setNotes(event.target.value))}
          />
        </div>
        {uncertain ? (
          <p role="alert">
            Appointment outcome is unknown. Check appointment history before scheduling again.
          </p>
        ) : null}
        {contextRetired ? (
          <p role="alert">
            {operation.dispatched
              ? "Appointment read context changed after scheduling started. Check appointment history before scheduling again."
              : "Appointment read context changed before scheduling started. Refresh this appointment context before scheduling."}
          </p>
        ) : null}
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={cancel}>
          Cancel
        </Button>
        <Button
          onClick={() => {
            void submit();
          }}
          disabled={disabled || (!!customerId && !vehicles.ready)}
        >
          {contextRetired ? "Read context changed" : busy ? "Saving…" : "Schedule"}
        </Button>
      </DialogFooter>
    </>
  );
}
