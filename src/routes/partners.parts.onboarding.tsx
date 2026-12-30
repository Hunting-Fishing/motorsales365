import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site-layout";
import { SupplierReadinessForm } from "@/components/parts/supplier-readiness-form";
export const Route = createFileRoute("/partners/parts/onboarding")({
  head:()=>({meta:[{title:"Supplier readiness inquiry — 365 MotorSales"},{name:"description",content:"Country-aware supplier readiness, warehouse details and inventory sample requirements. Confidential documents are collected only through a verified private review process."}]}),
  component:()=> <SiteLayout><main className="container mx-auto max-w-4xl space-y-6 px-4 py-8"><header><h1 className="text-3xl font-bold">Supplier readiness inquiry</h1><p className="mt-2 text-sm text-muted-foreground">Start with business and fulfillment information. A separate review is required for contracts, confidential documents, seller approval and inventory publication.</p></header><SupplierReadinessForm/></main></SiteLayout>,
});
