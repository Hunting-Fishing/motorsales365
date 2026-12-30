import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useId } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { SiteLayout } from "@/components/site-layout";
import { PartsLaunchPanel } from "@/components/parts/parts-launch-panel";
import { PartsWizard } from "@/components/parts/parts-wizard";
import { OemSearch } from "@/components/parts/oem-search";
import { PartnerProductsGrid } from "@/components/parts/partner-products-grid";
import { CategoryMegaGrid } from "@/components/parts/category-mega-grid";
import { ListingCard, type ListingCardData } from "@/components/listing-card";
import { browseUsedParts } from "@/lib/parts-search.functions";
import { MarketplaceToolbar, type ViewMode } from "@/components/marketplace/marketplace-toolbar";
import { ListingCardSkeletonGrid } from "@/components/marketplace/listing-card-skeleton";
import { ListingsMapView } from "@/components/marketplace/listings-map-view.lazy";
import { useGridDensity, densityGridClass } from "@/hooks/use-grid-density";

export const Route=createFileRoute("/parts/")({
  head:()=>({meta:[{title:"Parts sourcing and supplier comparison — 365 MotorSales"},{name:"description",content:"Automotive, motorcycle, truck and workshop sourcing. Explore product references, compare public supplier candidates and prepare inventory feeds for approved trade routes."}],links:[{rel:"canonical",href:"https://365motorsales.com/parts"}]}),
  component:PartsHub,
});
function PartsHub(){
  const browse=useServerFn(browseUsedParts), readerId=useId();
  const [density,setDensity]=useGridDensity(3),[viewMode,setViewMode]=useState<ViewMode>("grid");
  const [showUsed,setShowUsed]=useState(false),[showExternal,setShowExternal]=useState(false);
  const [vehicleCtx,setVehicleCtx]=useState({make:"",model:"",year:""});
  const used=useQuery({queryKey:["parts-hub-used",readerId],queryFn:async()=>{const result=await browse({data:{limit:30}});if(!Array.isArray(result?.listings))throw new Error("Used parts could not be loaded.");return result.listings as ListingCardData[];},enabled:showUsed,staleTime:Infinity,retry:false,refetchOnWindowFocus:false,refetchOnReconnect:false});
  const grid=densityGridClass(density);
  return <SiteLayout><main className="container mx-auto max-w-6xl space-y-6 px-4 py-6 md:py-8">
    <PartsLaunchPanel/>
    <section className="space-y-3" aria-labelledby="existing-parts-tools"><h2 id="existing-parts-tools" className="text-xl font-semibold">More parts tools</h2>
      <details className="rounded-xl border border-border p-4"><summary className="cursor-pointer font-semibold">Browse existing categories</summary><p className="my-3 text-xs text-muted-foreground">Category pages may include external listings. Confirm seller identity, current stock, fitment and delivery terms.</p><CategoryMegaGrid/></details>
      <details className="rounded-xl border border-border p-4"><summary className="cursor-pointer font-semibold">Guided vehicle and part finder</summary><div className="mt-3"><PartsWizard onContextChange={setVehicleCtx}/></div><p className="mt-2 text-xs text-muted-foreground">Vehicle context: {[vehicleCtx.year,vehicleCtx.make,vehicleCtx.model].filter(Boolean).join(" ")||"not selected"}. Confirm fitment with the manufacturer or supplier.</p></details>
      <details className="rounded-xl border border-border p-4" open={showExternal} onToggle={e=>setShowExternal(e.currentTarget.open)}><summary className="cursor-pointer font-semibold">External retailer results</summary><p className="my-3 text-xs text-muted-foreground">External retailer offers are separate from 365 warehouse inventory. A link is not a confirmed dropshipping agreement or a 365 delivery commitment.</p>{showExternal&&<PartnerProductsGrid query={[vehicleCtx.make,vehicleCtx.model,"parts"].filter(Boolean).join(" ")} make={vehicleCtx.make||null} model={vehicleCtx.model||null} year={vehicleCtx.year||null} onClearFilters={()=>setVehicleCtx({make:"",model:"",year:""})} title="External retailer results — verify availability with the seller"/>}</details>
      <details className="rounded-xl border border-border p-4" open={showUsed} onToggle={e=>setShowUsed(e.currentTarget.open)}><summary className="cursor-pointer font-semibold">Used and salvage listings</summary><div className="mt-3 space-y-3">{used.isError?<div role="alert"><p>Used parts could not be loaded.</p><button type="button" className="rounded border px-3 py-2" disabled={used.fetchStatus!=="idle"} onClick={()=>{if(used.fetchStatus==="idle")void used.refetch({cancelRefetch:false});}}>Retry used parts</button></div>:<><MarketplaceToolbar resultCount={used.data?.length??0} loading={used.isPending} view={viewMode} onViewChange={setViewMode} density={density} onDensityChange={setDensity}/>{used.isPending?<div className={grid}><ListingCardSkeletonGrid count={6}/></div>:used.data.length===0?<p className="rounded border border-dashed p-5">No used parts are listed in this result set. <Link className="underline" to="/wanted-parts">View the parts-wanted board</Link>.</p>:viewMode==="map"?<ListingsMapView listings={used.data}/>:<div className={grid}>{used.data.map(l=><ListingCard key={l.id} listing={l} compact/>)}</div>}</>}</div></details>
      <details className="rounded-xl border border-border p-4"><summary className="cursor-pointer font-semibold">OEM lookup — supplier availability unconfirmed</summary><p className="my-3 text-xs">Lookup is not proof of dealer authorization, stock or fitment. Confirm application and terms before ordering.</p><OemSearch/></details>
    </section>
    <nav aria-label="Additional parts services" className="flex flex-wrap gap-4 rounded-xl border border-border p-4 text-sm"><Link to="/sell" search={{category:"parts"} as any}>Sell a part</Link><Link to="/parts/network">Public network stock</Link><Link to="/businesses">Business directory</Link><Link to="/wanted-parts">Parts-wanted board</Link><Link to="/partners/parts">Supplier applications</Link></nav>
  </main></SiteLayout>;
}
