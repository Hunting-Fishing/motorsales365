import { createFileRoute, Link } from "@tanstack/react-router";
import { hashKey, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, type MouseEvent, type ReactNode } from "react";
import {
  Wrench,
  BarChart3,
  ClipboardList,
  Users2,
  Boxes,
  Receipt,
  FileText,
  Calendar as CalendarIcon,
  Car,
  PackageSearch,
  Truck,
  Users,
  Settings,
  Loader2,
  Tag,
  Bell,
  Award,
  Ticket,
  CalendarClock,
  AlertTriangle,
  Sparkles,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  ArrowRightLeft,
  ScanLine,
} from "lucide-react";

import { useShopRealtime } from "@/hooks/use-shop-realtime";
import { useAuth } from "@/hooks/use-auth";
import {
  hasCurrentPrivateRead,
  privateReadOptions,
  usePrivateReadReady,
  usePrivateScopeAlive,
} from "@/hooks/use-private-read";
import { SiteLayout } from "@/components/site-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { smSupabase } from "@/lib/shop-manager/db";

export const Route = createFileRoute("/_authenticated/workspace/")({
  head: () => ({
    meta: [
      { title: "Shop Manager — 365 Motor Sales" },
      {
        name: "description",
        content: "Live KPIs, recent work orders, and low-stock alerts for your shop.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ShopHome,
  errorComponent: ({ reset }) => (
    <SiteLayout>
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="text-2xl font-bold">Shop Manager</h1>
        <p className="mt-2 text-destructive">Shop Manager could not be loaded.</p>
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

export async function fetchDashboard(signal: AbortSignal) {
  const sm = smSupabase as any;
  const [wo, cust, inv, invc, lowStock, recent] = await Promise.all([
    sm.from("work_orders").select("id,status", { count: "exact" }).limit(1000).abortSignal(signal),
    sm.from("customers").select("id", { count: "exact", head: true }).abortSignal(signal),
    sm.from("inventory_items").select("id", { count: "exact", head: true }).abortSignal(signal),
    sm.from("invoices").select("id,total,status").limit(1000).abortSignal(signal),
    sm
      .from("inventory_items")
      .select("id,name,sku,quantity,reorder_point")
      .order("quantity", { ascending: true })
      .limit(6)
      .abortSignal(signal),
    sm
      .from("work_orders")
      .select("id,work_order_number,status,created_at,total_cost,customers(first_name,last_name)")
      .order("created_at", { ascending: false })
      .limit(6)
      .abortSignal(signal),
  ]);
  if ([wo, cust, inv, invc, lowStock, recent].some((result) => result.error)) {
    throw new Error("Shop dashboard read failed");
  }

  const openWO = (wo.data ?? []).filter(
    (w: any) =>
      !["completed", "closed", "cancelled", "canceled"].includes(
        String(w.status ?? "").toLowerCase(),
      ),
  ).length;
  const invoiceTotal = (invc.data ?? []).reduce(
    (sum: number, i: any) => sum + Number(i.total ?? 0),
    0,
  );
  const outstandingInvoices = (invc.data ?? []).filter(
    (i: any) => !["paid", "void", "cancelled"].includes(String(i.status ?? "").toLowerCase()),
  ).length;
  const low = (lowStock.data ?? []).filter((i: any) => (i.quantity ?? 0) <= (i.reorder_point ?? 0));

  return {
    counts: {
      workOrders: wo.count ?? wo.data?.length ?? 0,
      openWO,
      customers: cust.count ?? 0,
      inventory: inv.count ?? 0,
      invoiceTotal,
      outstandingInvoices,
    },
    lowStock: low,
    recent: recent.data ?? [],
  };
}

const QUICK_LINKS = [
  { title: "Employee Operations", icon: ScanLine, to: "/workspace/operations" as const },
  { title: "Counter Sale", icon: Receipt, to: "/workspace/counter-sale" as const },
  { title: "Work Orders", icon: ClipboardList, to: "/workspace/work-orders" as const },
  { title: "Inspections", icon: ClipboardCheck, to: "/workspace/inspections" as const },
  { title: "Customers", icon: Users2, to: "/workspace/customers" as const },
  { title: "Vehicles", icon: Car, to: "/workspace/vehicles" as const },
  { title: "Inventory", icon: Boxes, to: "/workspace/inventory" as const },
  { title: "365 Parts Network", icon: ArrowRightLeft, to: "/parts/network" as const },
  { title: "Purchase Orders", icon: PackageSearch, to: "/workspace/purchase-orders" as const },
  { title: "Invoices", icon: Receipt, to: "/workspace/invoices" as const },
  { title: "Quotes", icon: FileText, to: "/workspace/quotes" as const },
  { title: "Calendar", icon: CalendarIcon, to: "/workspace/appointments" as const },
  { title: "Vendors", icon: Truck, to: "/workspace/vendors" as const },
  { title: "Vendor Bills", icon: Receipt, to: "/workspace/vendor-bills" as const },
  { title: "Technicians", icon: Users, to: "/workspace/technicians" as const },
  { title: "Expenses", icon: Receipt, to: "/workspace/expenses" as const },
  { title: "Reports", icon: BarChart3, to: "/workspace/reports" as const },
  { title: "Accounting", icon: BarChart3, to: "/workspace/accounting" as const },
  { title: "Segments", icon: Tag, to: "/workspace/segments" as const },
  { title: "Service Reminders", icon: Bell, to: "/workspace/service-reminders" as const },
  { title: "Loyalty", icon: Award, to: "/workspace/loyalty" as const },
  { title: "Discounts", icon: Ticket, to: "/workspace/discounts" as const },
  { title: "Scheduling", icon: CalendarClock, to: "/workspace/scheduling" as const },
  { title: "Stock Alerts", icon: AlertTriangle, to: "/workspace/stock-alerts" as const },
  { title: "Automation", icon: Sparkles, to: "/workspace/automation" as const },
  { title: "Certificates", icon: Award, to: "/workspace/certificates" as const },
  { title: "Leave", icon: CalendarDays, to: "/workspace/leave" as const },
  { title: "Leave Requests", icon: CalendarDays, to: "/workspace/leave-requests" as const },
  { title: "General Ledger", icon: BookOpen, to: "/workspace/journal" as const },
  { title: "P&L Statement", icon: BookOpen, to: "/workspace/accounting/pnl" as const },
  { title: "Settings", icon: Settings, to: "/workspace/settings" as const },
];

type EmployeeContext = {
  shop_id: string;
  profile_id: string;
  allowed_modules: string[];
};

function isEmployeeContext(value: unknown): value is EmployeeContext {
  if (!value || typeof value !== "object") return false;
  const context = value as Partial<EmployeeContext>;
  return (
    typeof context.shop_id === "string" &&
    context.shop_id.trim().length > 0 &&
    typeof context.profile_id === "string" &&
    context.profile_id.trim().length > 0 &&
    Array.isArray(context.allowed_modules) &&
    context.allowed_modules.every(
      (module) => typeof module === "string" && module.trim().length > 0,
    )
  );
}

export function ShopHome() {
  const { user, loading } = useAuth();
  return (
    <SiteLayout>
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-8 flex items-center gap-3">
          <Wrench className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Shop Manager</h1>
            <p className="text-muted-foreground">Run your shop. Win every job.</p>
          </div>
        </div>
        {loading ? (
          <PrivateReadStatus loading />
        ) : user?.id ? (
          <AccountDashboard key={user.id} accountId={user.id} />
        ) : (
          <p>Sign in to view your shop dashboard.</p>
        )}
      </div>
    </SiteLayout>
  );
}

function AccountDashboard({ accountId }: { accountId: string }) {
  const client = useQueryClient();
  const alive = usePrivateScopeAlive();
  const contextKey = useMemo(
    () => ["shop-manager", "employee-operations", "context", accountId] as const,
    [accountId],
  );
  const realtimeScope = useMemo(
    () => ({
      id: accountId,
      invalidate: () => {
        if (!alive.current) return;
        void client.invalidateQueries({ queryKey: contextKey, exact: true });
        void client.invalidateQueries({ queryKey: ["shop-manager", "dashboard", accountId] });
      },
    }),
    [accountId, alive, client, contextKey],
  );
  useShopRealtime(undefined, realtimeScope);
  const access = useQuery({
    queryKey: contextKey,
    queryFn: async ({ signal }) => {
      const { data, error } = await (smSupabase as any)
        .rpc("employee_operating_context")
        .abortSignal(signal);
      if (error || !isEmployeeContext(data)) throw new Error("Shop access read failed");
      return data;
    },
    ...privateReadOptions,
  });
  const ready = usePrivateReadReady(client, contextKey, access);
  const retryState = client.getQueryState(contextKey);
  const isCurrentContext = () =>
    alive.current && hasCurrentPrivateRead(client, contextKey, access.data);
  if (!ready || !access.data) {
    return (
      <PrivateReadStatus
        loading={access.isFetching}
        error={access.isError}
        onRetry={() => {
          if (
            alive.current &&
            client.getQueryState(contextKey) === retryState &&
            retryState?.fetchStatus !== "fetching"
          ) {
            void access.refetch();
          }
        }}
      />
    );
  }
  if (access.data.allowed_modules.length === 0) {
    return <p>No shop modules are available for this account.</p>;
  }
  const contextScope = hashKey([access.data]);
  return (
    <PrivateDashboard
      key={contextScope}
      accountId={accountId}
      context={access.data}
      contextScope={contextScope}
      isCurrentContext={isCurrentContext}
    />
  );
}

function PrivateDashboard({
  accountId,
  context,
  contextScope,
  isCurrentContext,
}: {
  accountId: string;
  context: EmployeeContext;
  contextScope: string;
  isCurrentContext: () => boolean;
}) {
  const client = useQueryClient();
  const alive = usePrivateScopeAlive();
  const queryKey = ["shop-manager", "dashboard", accountId, contextScope] as const;
  const dashboard = useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchDashboard(signal),
    ...privateReadOptions,
  });
  const ready = usePrivateReadReady(client, queryKey, dashboard);
  const retryState = client.getQueryState(queryKey);
  const isCurrent = () =>
    alive.current && isCurrentContext() && hasCurrentPrivateRead(client, queryKey, dashboard.data);
  if (!ready || !dashboard.data) {
    return (
      <PrivateReadStatus
        loading={dashboard.isFetching}
        error={dashboard.isError}
        onRetry={() => {
          if (
            alive.current &&
            isCurrentContext() &&
            client.getQueryState(queryKey) === retryState &&
            retryState?.fetchStatus !== "fetching"
          ) {
            void dashboard.refetch();
          }
        }}
      />
    );
  }
  const guardNavigation = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isCurrent()) event.preventDefault();
  };
  const data = dashboard.data;
  const access = { data: context };

  return (
    <>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          icon={ClipboardList}
          label="Open Work Orders"
          value={data.counts.openWO}
          to="/workspace/work-orders"
          sub={`${data.counts.workOrders} total`}
          onClick={guardNavigation}
        />
        <KpiCard
          icon={Users2}
          label="Customers"
          value={data.counts.customers}
          to="/workspace/customers"
          onClick={guardNavigation}
        />
        <KpiCard
          icon={Boxes}
          label="Inventory Items"
          value={data.counts.inventory}
          to="/workspace/inventory"
          sub={data.lowStock.length ? `${data.lowStock.length} low-stock` : "healthy"}
          onClick={guardNavigation}
        />
        <KpiCard
          icon={Receipt}
          label="Invoiced"
          value={`₱${data.counts.invoiceTotal.toLocaleString()}`}
          to="/workspace/invoices"
          sub={`${data.counts.outstandingInvoices} outstanding`}
          onClick={guardNavigation}
        />
      </div>

      <div className="mb-8 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" /> Recent Work Orders
            </CardTitle>
            <Button asChild size="sm" variant="ghost">
              <Link to="/workspace/work-orders" onClick={guardNavigation}>
                View all
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">No work orders yet.</p>
            ) : (
              data.recent.map((w: any) => (
                <Link
                  key={w.id}
                  to="/workspace/work-orders/$id"
                  params={{ id: w.id }}
                  onClick={guardNavigation}
                  className="flex items-center justify-between rounded border p-2 text-sm hover:bg-muted/50"
                >
                  <span className="font-mono">{w.work_order_number ?? w.id.slice(0, 8)}</span>
                  <span className="text-muted-foreground truncate mx-3">
                    {w.customers
                      ? `${w.customers.first_name ?? ""} ${w.customers.last_name ?? ""}`.trim()
                      : "—"}
                  </span>
                  <Badge variant="outline">{w.status ?? "—"}</Badge>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Low Stock</CardTitle>
            <Button asChild size="sm" variant="ghost">
              <Link to="/workspace/inventory" onClick={guardNavigation}>
                Inventory
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.lowStock.length === 0 ? (
              <p className="text-sm text-muted-foreground">All items above reorder point.</p>
            ) : (
              data.lowStock.map((i: any) => (
                <div
                  key={i.id}
                  className="flex items-center justify-between rounded border p-2 text-sm"
                >
                  <span className="truncate">{i.name ?? i.sku ?? "—"}</span>
                  <Badge variant="destructive">{i.quantity ?? 0} left</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <h2 className="mb-3 text-sm font-semibold text-muted-foreground uppercase tracking-wide">
        Modules
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {QUICK_LINKS.filter((m) => {
          const allowed = access.data?.allowed_modules;
          if (!allowed?.length) return false;
          const moduleByTitle: Record<string, string> = {
            "Employee Operations": "operations",
            Customers: "customers",
            Vehicles: "vehicles",
            "Work Orders": "work_orders",
            Inspections: "inspections",
            Inventory: "inventory",
            "365 Parts Network": "parts_network",
            "Purchase Orders": "purchase_orders",
            Invoices: "invoices",
            Quotes: "quotes",
            Calendar: "appointments",
            Vendors: "vendors",
            "Vendor Bills": "vendor_bills",
            Technicians: "technicians",
            Reports: "reports",
            Accounting: "accounting",
            Discounts: "discounts",
            Scheduling: "scheduling",
            Settings: "settings",
          };
          const required = moduleByTitle[m.title];
          return !required || allowed.includes(required);
        }).map((m) => (
          <Link key={m.title} to={m.to as any} className="block" onClick={guardNavigation}>
            <Card className="transition hover:border-primary/50 hover:shadow-sm">
              <CardHeader className="flex flex-row items-center gap-3 space-y-0">
                <m.icon className="h-5 w-5 text-primary" />
                <CardTitle className="text-base">{m.title}</CardTitle>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>

      <div className="mt-10 text-sm text-muted-foreground">
        Looking for pricing?{" "}
        <Link to="/shop-manager" className="underline hover:text-foreground">
          See Shop Manager plans
        </Link>
        .
      </div>
    </>
  );
}

function PrivateReadStatus({
  loading,
  error = false,
  onRetry,
}: {
  loading: boolean;
  error?: boolean;
  onRetry?: () => void;
}) {
  return (
    <div role="status" className="space-y-3">
      {loading ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading dashboard…
        </p>
      ) : (
        <>
          <p>
            {error
              ? "Your shop dashboard could not be loaded."
              : "Refresh to view your shop dashboard."}
          </p>
          <Button onClick={onRetry}>Refresh dashboard</Button>
        </>
      )}
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  to,
  onClick,
}: {
  icon: any;
  label: string;
  value: ReactNode;
  sub?: string;
  to: any;
  onClick: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <Link to={to} className="block" onClick={onClick}>
      <Card className="transition hover:border-primary/50 hover:shadow-sm">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Icon className="h-4 w-4" /> {label}
          </div>
          <div className="mt-2 text-2xl font-bold">{value}</div>
          {sub ? <div className="text-xs text-muted-foreground mt-1">{sub}</div> : null}
        </CardContent>
      </Card>
    </Link>
  );
}
