import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { AlertTriangle, Award as AwardIcon, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { SiteLayout } from "@/components/site-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { useHrPrivateRead } from "@/hooks/use-hr-private-read";
import { usePrivateScopeAlive } from "@/hooks/use-private-read";
import { smSupabase } from "@/lib/shop-manager/db";

export const Route = createFileRoute("/_authenticated/workspace/certificates")({
  head: () => ({
    meta: [{ title: "Staff Certificates — Shop Manager" }, { name: "robots", content: "noindex" }],
  }),
  component: CertificatesPage,
  errorComponent: ({ error, reset }) => (
    <SiteLayout>
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="text-2xl font-bold">Certificates</h1>
        <p className="mt-2 text-destructive">{String((error as any)?.message ?? error)}</p>
        <Button className="mt-4" onClick={reset}>
          Retry
        </Button>
      </div>
    </SiteLayout>
  ),
  notFoundComponent: () => (
    <SiteLayout>
      <div className="p-10">Not found.</div>
    </SiteLayout>
  ),
});

function daysUntil(d: string | null | undefined) {
  if (!d) return null;
  const diff = Math.floor((new Date(d).getTime() - Date.now()) / 86_400_000);
  return diff;
}

function CertificatesPage() {
  return (
    <SiteLayout>
      <CertificatesContent />
    </SiteLayout>
  );
}

export function CertificatesContent() {
  const { user, loading } = useAuth();
  const accountId = typeof user?.id === "string" ? user.id : "";
  if (loading) return <p role="status">Loading certificates…</p>;
  if (!accountId.trim()) return <p role="status">Sign in to use certificates.</p>;
  return <CertificatesReader key={accountId} accountId={accountId} />;
}

type CertificateRead = { types: any[]; certs: any[]; staff: any[] };
const CERTIFICATE_TABLES = ["staff_certificates", "staff_certificate_types"];

async function fetchCertificates(signal: AbortSignal): Promise<CertificateRead> {
  const [types, certs, staff] = await Promise.all([
    (smSupabase as any)
      .from("staff_certificate_types")
      .select("*")
      .order("name")
      .abortSignal(signal),
    (smSupabase as any)
      .from("staff_certificates")
      .select("*")
      .order("expiry_date", { ascending: true, nullsFirst: false })
      .abortSignal(signal),
    (smSupabase as any)
      .from("technicians")
      .select("id, first_name, last_name")
      .limit(500)
      .abortSignal(signal),
  ]);
  if (
    signal.aborted ||
    types.error ||
    certs.error ||
    staff.error ||
    !Array.isArray(types.data) ||
    !Array.isArray(certs.data) ||
    !Array.isArray(staff.data)
  )
    throw new Error("Certificates could not be loaded.");
  return { types: types.data, certs: certs.data, staff: staff.data };
}

function isCertificateRead(value: unknown): value is CertificateRead {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const data = value as CertificateRead;
  const text = (v: unknown) => v === null || v === undefined || typeof v === "string";
  return (
    Array.isArray(data.types) &&
    data.types.every(
      (row) => row && typeof row.id === "string" && row.id.trim() && typeof row.name === "string",
    ) &&
    Array.isArray(data.certs) &&
    data.certs.every(
      (row) =>
        row &&
        typeof row.id === "string" &&
        row.id.trim() &&
        typeof row.certificate_type_id === "string" &&
        text(row.staff_id) &&
        text(row.expiry_date) &&
        text(row.certificate_number) &&
        text(row.issuing_authority),
    ) &&
    Array.isArray(data.staff) &&
    data.staff.every(
      (row) =>
        row &&
        typeof row.id === "string" &&
        row.id.trim() &&
        text(row.first_name) &&
        text(row.last_name),
    )
  );
}

function CertificatesReader({ accountId }: { accountId: string }) {
  const read = useHrPrivateRead({
    accountId,
    resource: "staff-certificates-workspace",
    tables: CERTIFICATE_TABLES,
    fetch: fetchCertificates,
    validate: isCertificateRead,
  });
  if (read.failed)
    return (
      <div role="alert">
        Certificates could not be loaded.{" "}
        <Button disabled={read.refreshing} onClick={read.refresh}>
          Retry certificates
        </Button>
      </div>
    );
  if (!read.ready || !read.data)
    return (
      <div role="status">
        Loading certificates…{" "}
        <Button disabled={read.refreshing} onClick={read.refresh}>
          Refresh certificates
        </Button>
      </div>
    );
  return (
    <CertificatesForm
      key={read.epoch}
      data={read.data}
      isCurrent={read.isCurrent}
      invalidate={read.invalidate}
    />
  );
}

function CertificatesForm({
  data,
  isCurrent,
  invalidate,
}: {
  data: CertificateRead;
  isCurrent: () => boolean;
  invalidate: () => void;
}) {
  const alive = usePrivateScopeAlive();
  const busy = useRef(false);
  const uncertainRef = useRef(false);
  const [uncertain, setUncertain] = useState(false);
  const current = () => alive.current && isCurrent();
  const guarded = (action: () => void) => {
    if (current() && !busy.current) action();
  };
  const failed = () => {
    if (current()) {
      uncertainRef.current = true;
      setUncertain(true);
    }
  };
  const dispatch = (action: () => void) =>
    guarded(() => {
      if (uncertainRef.current) return;
      busy.current = true;
      action();
    });
  const [openCert, setOpenCert] = useState(false);
  const [openType, setOpenType] = useState(false);
  const [cert, setCert] = useState<any>({
    staff_id: "",
    certificate_type_id: "",
    certificate_number: "",
    issue_date: "",
    expiry_date: "",
    issuing_authority: "",
    notes: "",
  });
  const [ctype, setCtype] = useState<any>({
    name: "",
    description: "",
    requires_renewal: true,
    default_validity_months: 24,
  });
  const setCertField = (field: string, value: unknown) =>
    guarded(() => {
      if (
        field === "certificate_type_id" &&
        (typeof value !== "string" || (value !== "" && !data.types.some((row) => row.id === value)))
      )
        return;
      if (
        field === "staff_id" &&
        (typeof value !== "string" || (value !== "" && !data.staff.some((row) => row.id === value)))
      )
        return;
      setCert((previous: any) => ({ ...previous, [field]: value }));
    });
  const setTypeField = (field: string, value: unknown) =>
    guarded(() => setCtype((previous: any) => ({ ...previous, [field]: value })));

  const types = { data: data.types };
  const certs = { data: data.certs, isLoading: false };
  const staffQ = { data: data.staff };

  const typeMap = useMemo(
    () => new Map((types.data ?? []).map((t: any) => [t.id, t])),
    [types.data],
  );
  const staffMap = useMemo(
    () =>
      new Map(
        (staffQ.data ?? []).map((s: any) => [
          s.id,
          `${s.first_name ?? ""} ${s.last_name ?? ""}`.trim() || s.id.slice(0, 8),
        ]),
      ),
    [staffQ.data],
  );

  const expiringSoon = (certs.data ?? []).filter((c: any) => {
    const d = daysUntil(c.expiry_date);
    return d !== null && d <= 30 && d >= 0;
  }).length;
  const expired = (certs.data ?? []).filter((c: any) => {
    const d = daysUntil(c.expiry_date);
    return d !== null && d < 0;
  }).length;

  const createCert = useMutation({
    retry: false,
    mutationFn: async () => {
      if (!current()) throw new Error("Retired certificate form");
      if (!cert.certificate_type_id) throw new Error("Type required");
      if (
        !data.types.some((row) => row.id === cert.certificate_type_id) ||
        (cert.staff_id && !data.staff.some((row) => row.id === cert.staff_id))
      )
        throw new Error("Certificate choices are no longer current");
      const payload = {
        ...cert,
        issue_date: cert.issue_date || null,
        expiry_date: cert.expiry_date || null,
        staff_id: cert.staff_id || null,
        status: "active",
      };
      const { error } = await (smSupabase as any).from("staff_certificates").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      if (!current()) return;
      toast.success("Certificate added");
      if (!current()) return;
      setOpenCert(false);
      setCert({
        staff_id: "",
        certificate_type_id: "",
        certificate_number: "",
        issue_date: "",
        expiry_date: "",
        issuing_authority: "",
        notes: "",
      });
      invalidate();
    },
    onError: failed,
    onSettled: () => {
      busy.current = false;
    },
  });

  const createType = useMutation({
    retry: false,
    mutationFn: async () => {
      if (!current()) throw new Error("Retired certificate form");
      if (!ctype.name.trim()) throw new Error("Name required");
      const { error } = await (smSupabase as any).from("staff_certificate_types").insert(ctype);
      if (error) throw error;
    },
    onSuccess: () => {
      if (!current()) return;
      toast.success("Type added");
      if (!current()) return;
      setOpenType(false);
      setCtype({ name: "", description: "", requires_renewal: true, default_validity_months: 24 });
      invalidate();
    },
    onError: failed,
    onSettled: () => {
      busy.current = false;
    },
  });

  const removeCert = useMutation({
    retry: false,
    mutationFn: async (id: string) => {
      if (!current() || !data.certs.some((row) => row.id === id))
        throw new Error("Retired certificate deletion");
      const { error } = await (smSupabase as any).from("staff_certificates").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      if (current()) invalidate();
    },
    onError: failed,
    onSettled: () => {
      busy.current = false;
    },
  });

  const blocked = createCert.isPending || createType.isPending || removeCert.isPending || uncertain;
  const confirmRemove = (row: any) => {
    if (
      !current() ||
      busy.current ||
      uncertainRef.current ||
      data.certs.find((item) => item.id === row.id) !== row
    )
      return;
    let confirmed = false;
    try {
      confirmed = confirm("Delete certificate?");
    } catch {
      failed();
      return;
    }
    if (
      !confirmed ||
      !current() ||
      busy.current ||
      uncertainRef.current ||
      data.certs.find((item) => item.id === row.id) !== row
    )
      return;
    dispatch(() => removeCert.mutate(row.id));
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <AwardIcon className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Staff Certificates</h1>
            <p className="text-muted-foreground">
              Track ASE, safety, and specialty certifications with expiries.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Dialog open={openType} onOpenChange={(value) => guarded(() => setOpenType(value))}>
            <DialogTrigger asChild>
              <Button variant="outline" disabled={blocked}>
                Manage Types
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Certificate Type</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label>Name</Label>
                  <Input
                    value={ctype.name}
                    onChange={(e) => setTypeField("name", e.target.value)}
                    placeholder="ASE Master Tech"
                  />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea
                    rows={2}
                    value={ctype.description}
                    onChange={(e) => setTypeField("description", e.target.value)}
                  />
                </div>
                <div>
                  <Label>Default validity (months)</Label>
                  <Input
                    type="number"
                    value={ctype.default_validity_months}
                    onChange={(e) =>
                      setTypeField("default_validity_months", Number(e.target.value))
                    }
                  />
                </div>
                {(types.data ?? []).length > 0 && (
                  <div className="pt-3 border-t">
                    <Label className="mb-2 block text-xs">Existing types</Label>
                    <div className="flex flex-wrap gap-1.5">
                      {(types.data ?? []).map((t: any) => (
                        <Badge key={t.id} variant="outline">
                          {t.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button onClick={() => dispatch(() => createType.mutate())} disabled={blocked}>
                  Save Type
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Dialog open={openCert} onOpenChange={(value) => guarded(() => setOpenCert(value))}>
            <DialogTrigger asChild>
              <Button disabled={blocked}>
                <Plus className="mr-2 h-4 w-4" /> New Certificate
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Certificate</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label>Staff member</Label>
                  <Select value={cert.staff_id} onValueChange={(v) => setCertField("staff_id", v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select staff" />
                    </SelectTrigger>
                    <SelectContent>
                      {(staffQ.data ?? []).map((s: any) => (
                        <SelectItem key={s.id} value={s.id}>
                          {`${s.first_name ?? ""} ${s.last_name ?? ""}`.trim() || s.id.slice(0, 8)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Type</Label>
                  <Select
                    value={cert.certificate_type_id}
                    onValueChange={(v) => setCertField("certificate_type_id", v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {(types.data ?? []).map((t: any) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Certificate #</Label>
                  <Input
                    value={cert.certificate_number}
                    onChange={(e) => setCertField("certificate_number", e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Issue date</Label>
                    <Input
                      type="date"
                      value={cert.issue_date}
                      onChange={(e) => setCertField("issue_date", e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Expiry date</Label>
                    <Input
                      type="date"
                      value={cert.expiry_date}
                      onChange={(e) => setCertField("expiry_date", e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <Label>Issuing authority</Label>
                  <Input
                    value={cert.issuing_authority}
                    onChange={(e) => setCertField("issuing_authority", e.target.value)}
                  />
                </div>
                <div>
                  <Label>Notes</Label>
                  <Textarea
                    rows={2}
                    value={cert.notes}
                    onChange={(e) => setCertField("notes", e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={() => dispatch(() => createCert.mutate())} disabled={blocked}>
                  Save
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {uncertain && (
        <p role="alert">
          The certificate change could not be confirmed. Check certificate records before another
          attempt. <Button onClick={() => guarded(invalidate)}>Refresh certificates</Button>
        </p>
      )}
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="text-xs text-muted-foreground">Total certificates</div>
            <div className="text-2xl font-bold">{(certs.data ?? []).length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-xs text-muted-foreground">Expiring ≤30 days</div>
            <div className="text-2xl font-bold text-amber-600">{expiringSoon}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-xs text-muted-foreground">Expired</div>
            <div className="text-2xl font-bold text-destructive">{expired}</div>
          </CardContent>
        </Card>
      </div>

      {certs.isLoading ? (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : (certs.data ?? []).length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-sm text-muted-foreground">
            No certificates yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-2">
          {(certs.data ?? []).map((c: any) => {
            const d = daysUntil(c.expiry_date);
            const status = d === null ? null : d < 0 ? "expired" : d <= 30 ? "expiring" : "valid";
            return (
              <Card key={c.id}>
                <CardContent className="pt-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium truncate">
                      {(typeMap.get(c.certificate_type_id) as any)?.name ?? "—"}
                    </div>
                    <div className="text-xs text-muted-foreground flex flex-wrap gap-2">
                      <span>{c.staff_id ? (staffMap.get(c.staff_id) as any) : "Unassigned"}</span>
                      {c.certificate_number && <span>#{c.certificate_number}</span>}
                      {c.issuing_authority && <span>· {c.issuing_authority}</span>}
                      {c.expiry_date && (
                        <span>· Expires {new Date(c.expiry_date).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {status === "expired" && (
                      <Badge variant="destructive">
                        <AlertTriangle className="mr-1 h-3 w-3" /> Expired
                      </Badge>
                    )}
                    {status === "expiring" && (
                      <Badge className="bg-amber-500/20 text-amber-700 border-amber-500/50">
                        Expiring · {d}d
                      </Badge>
                    )}
                    {status === "valid" && <Badge variant="outline">{d}d left</Badge>}
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={blocked}
                      onClick={() => confirmRemove(c)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
