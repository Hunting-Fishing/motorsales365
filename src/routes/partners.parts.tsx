import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site-layout";
import { SupplierReadinessForm } from "@/components/parts/supplier-readiness-form";
export const Route = createFileRoute("/partners/parts")({
  head:()=>({meta:[{title:"Global parts supplier program — 365 MotorSales"},{name:"description",content:"Supplier inquiries for automotive, motorcycle, truck and workshop parts. Discuss warehouse stock, online resale, inventory feeds and direct fulfillment."}],links:[{rel:"canonical",href:"https://365motorsales.com/partners/parts"}]}),
  component:PartnersPartsPage,
});
function PartnersPartsPage(){
  const path=useRouterState({select:state=>state.location.pathname});
  // Nested onboarding must render its own route, not the parent's inquiry twice.
  if(path.replace(/\/$/,"")!=="/partners/parts")return <Outlet/>;
  return <SiteLayout><main className="container mx-auto max-w-5xl space-y-6 px-4 py-8"><header className="rounded-xl border border-border bg-card p-6"><p className="text-xs font-semibold uppercase tracking-wide text-primary">365 MotorSales · supplier recruitment</p><h1 className="mt-2 text-3xl font-bold">Your stock. Your locations. A wider market.</h1><p className="mt-3 text-sm text-muted-foreground">Connect automotive, motorcycle, truck and tools inventory from existing stores and warehouses. We are preparing a network where buyers compare exact products across independent supplier offers. Each supplier, inventory connection and trade route must be approved before activation.</p><p className="mt-3 text-sm">Recruitment scope includes North America, South America, Europe, Asia, Africa and Oceania. Antarctic requests require specialist review; no worldwide shipping promise is made.</p><p className="mt-3 text-xs text-muted-foreground">CRM stock, a supplier's own website and marketplace orders should share one reservation ledger after integration is tested. The current pilot demonstrates comparison and validates files; it does not activate multi-channel stock synchronization.</p></header><SupplierReadinessForm/></main></SiteLayout>;
}
