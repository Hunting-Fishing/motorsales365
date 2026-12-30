import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { searchNetworkStock } from "@/lib/network-stock.functions";
import { CONTINENTS, COUNTRY_CODES, DOMAINS, countryName, csvTemplate, distanceKm, deliveredTotal, groupOffers, previewCsv, previewReportCsv, publicRowToOffer, quoteValid, sortOffers, stockState, MAX_CSV_BYTES, type Coordinates, type CsvPreview, type Offer, type OfferSort, type PartDomain } from "@/lib/parts-readiness";
import { demoOffers, REFERENCE_PRODUCTS, REFERENCE_REVIEWED_AT, SOURCING_GUIDES, type ReferenceProduct } from "@/data/parts-launch";

const field = "w-full rounded-md border border-border bg-background px-3 py-2 text-sm";
const action = "inline-flex items-center justify-center rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
const countries = [...COUNTRY_CODES].sort((a,b)=>countryName(a).localeCompare(countryName(b)));
function saveText(name:string, text:string, type="text/csv;charset=utf-8") {
  const url=URL.createObjectURL(new Blob([text],{type})); const anchor=document.createElement("a");
  anchor.href=url; anchor.download=name; document.body.appendChild(anchor); anchor.click(); anchor.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function money(amount:number|null,currency:string|null):string {
  if(amount==null || !currency || !Number.isFinite(amount)) return "Price/currency unconfirmed";
  return new Intl.NumberFormat("en",{style:"currency",currency,currencyDisplay:"code"}).format(amount);
}
export function CountryOptions(){return <>{countries.map(code=><option key={code} value={code}>{countryName(code)} ({code})</option>)}</>;}

export function PartsLaunchPanel(){
  const [domain,setDomain]=useState<PartDomain|"all">("all"), [search,setSearch]=useState("");
  const [destination,setDestination]=useState("PH"), [selected,setSelected]=useState<ReferenceProduct|null>(null);
  const [copied,setCopied]=useState("");
  const [referenceRequest,setReferenceRequest]=useState<ReferenceProduct|null>(null);
  const references=REFERENCE_PRODUCTS.filter(p=>(domain==="all"||p.domain===domain)&&[p.title,p.partNumber,p.manufacturer].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  return <section className="space-y-6" aria-labelledby="parts-launch-heading">
    <header className="rounded-2xl border border-border bg-card p-5 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">365 MotorSales · supplier network pilot</p>
      <h1 id="parts-launch-heading" className="mt-2 text-3xl font-bold">Find the part. Compare the source.</h1>
      <p className="mt-3 max-w-3xl text-sm text-muted-foreground">Automotive, motorcycle, truck and workshop sourcing. Build a request from an exact product identity, then compare independently owned stock by supplier and location. Purchasing and delivery remain subject to verified offers and agreements.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Intended delivery country or territory<select className={field} value={destination} onChange={e=>setDestination(e.target.value)}><CountryOptions/></select></label>
        <div className="rounded-lg bg-muted p-3 text-xs">Country selection expresses sourcing interest, not delivery availability. No international checkout routes are activated by this pilot. {destination==="AQ"&&<strong>Antarctica requires specialist logistics review and a bespoke quotation.</strong>}</div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Global expansion scope: {CONTINENTS.join(" · ")}. Each origin–destination route needs separate approval.</p>
      <nav className="mt-4 flex flex-wrap gap-2" aria-label="Parts pilot actions"><a className={action} href="/partners/parts">Become a supplier</a><a className={action} href="#supplier-demo">See the comparison demo</a><a className={action} href="#supplier-csv">Check an inventory file</a><a className={action} href="/parts/network">Existing public stock search</a></nav>
    </header>
    <section className="space-y-3" aria-labelledby="reference-heading">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 id="reference-heading" className="text-xl font-semibold">Product references for sourcing</h2><p className="text-xs text-muted-foreground">{REFERENCE_PRODUCTS.length} researched identities · reviewed {REFERENCE_REVIEWED_AT}. Not inventory, authorized dealerships or guaranteed fitment.</p></div><label className="text-sm">Search brand or part number<input className={field} value={search} maxLength={120} onChange={e=>setSearch(e.target.value)} placeholder="For example: CR7HSA"/></label></div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Product division">{(["all",...DOMAINS] as const).map(d=><button className={action} key={d} type="button" aria-pressed={domain===d} onClick={()=>setDomain(d)}>{d==="all"?"All divisions":SOURCING_GUIDES[d].title}</button>)}</div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{references.map(p=><article key={p.id} className="flex flex-col rounded-xl border border-border bg-card p-4">
        <p className="text-xs text-muted-foreground">{SOURCING_GUIDES[p.domain].title}</p><h3 className="mt-2 font-semibold">{p.manufacturer} {p.partNumber}</h3><p className="text-sm">{p.title}</p>
        <p className="mt-3 rounded bg-muted p-2 text-xs font-medium">Reference only — no verified supplier offer</p><p className="mt-2 text-xs text-muted-foreground">{p.note}</p>
        <p className="mt-2 text-xs">Price, stock and delivery: unconfirmed.</p><a className="mt-3 text-xs underline" href={p.source} target="_blank" rel="noopener noreferrer">Manufacturer reference ↗</a>
        <div className="mt-auto space-y-2 pt-3"><button className={action+" w-full"} type="button" onClick={()=>{setSelected(p);setReferenceRequest(null);}}>Check public supplier candidates</button><button className={action+" w-full"} type="button" onClick={()=>{setReferenceRequest(p);setSelected(null);setCopied("");}}>Prepare sourcing request</button></div>
      </article>)}</div>
      {references.length===0&&<p role="status" className="rounded-lg border border-dashed p-5">No reference matches. <a className="underline" href="/wanted-parts/new">Post a vehicle-specific parts request</a> or <a className="underline" href="/contact">contact us for tools or international sourcing</a>. Availability is not guaranteed.</p>}
      <p className="text-xs text-muted-foreground">These are factual product identifiers with original sourcing notes. No supplier prices, product photography, licensed fitment tables or stock quantities have been copied.</p>
    </section>
    {referenceRequest&&<section className="rounded-xl border border-border p-4 space-y-3" aria-live="polite"><h2 className="font-semibold">Request brief: {referenceRequest.manufacturer} {referenceRequest.partNumber}</h2><textarea readOnly className={field} rows={5} value={`Sourcing request — not an order\nProduct: ${referenceRequest.manufacturer} ${referenceRequest.partNumber} — ${referenceRequest.title}\nDestination country/territory: ${destination}\nQuantity, city/postcode, vehicle/engine or tool requirements: please complete\nPlease confirm fitment, condition, pack quantity, price/currency, stock, freight, taxes/duties and return terms.`}/><div className="flex flex-wrap gap-2"><button type="button" className={action} onClick={async()=>{try{await navigator.clipboard.writeText(`Sourcing request: ${referenceRequest.manufacturer} ${referenceRequest.partNumber}; destination ${destination}. Quantity/city/application to be confirmed. Please quote price, currency, stock, freight, duties, fitment and returns.`);setCopied("Copied. No request has been submitted.");}catch{setCopied("Copy unavailable. Select the text above manually.");}}}>Copy brief</button><a className={action} href={referenceRequest.domain==="tools"||destination!=="PH"?"/contact":"/wanted-parts/new"}>Open {referenceRequest.domain==="tools"||destination!=="PH"?"contact form":"parts request form"}</a></div><p className="text-xs" role="status">{copied||"Nothing is saved or submitted here. Copy the identity into the existing form; vehicle requests require vehicle details. Do not include confidential information in a public wanted post."}</p></section>}
    {selected&&<PublicOfferCandidates key={selected.id} product={selected} destination={destination}/>}
    <section className="grid gap-3 md:grid-cols-2" aria-label="Sourcing guides">{DOMAINS.map(d=><details className="rounded-xl border border-border bg-card p-4" key={d}><summary className="cursor-pointer font-semibold">{SOURCING_GUIDES[d].title}: what to verify</summary><p className="mt-3 text-sm text-muted-foreground">{SOURCING_GUIDES[d].summary}</p><ul className="mt-2 list-disc space-y-1 pl-5 text-xs">{SOURCING_GUIDES[d].checks.map(c=><li key={c}>{c}</li>)}</ul></details>)}</section>
    <SupplierDemo/>
    <SupplierCsvPreview/>
  </section>;
}
function PublicOfferCandidates({product,destination}:{product:ReferenceProduct;destination:string}){
  const read=useServerFn(searchNetworkStock);
  const [state,setState]=useState<{status:"loading"|"ready"|"error";offers:Offer[];more:boolean}>({status:"loading",offers:[],more:false});
  const [retry,setRetry]=useState(0);
  useEffect(()=>{let active=true;setState({status:"loading",offers:[],more:false});
    read({data:{query:product.partNumber,inStockOnly:false,limit:100,offset:0}}).then(result=>{
      if(!result||!Array.isArray(result.rows))throw new Error("Malformed public stock response");
      if(result.rows.some(r=>!r||typeof r.id!=="string"||typeof r.business_name!=="string"))throw new Error("Invalid public offer row");
      const key=(v:string)=>v.trim().normalize("NFKC").toUpperCase();
      const offers=result.rows.map(r=>publicRowToOffer(r as unknown as Record<string,unknown>)).filter(o=>key(o.manufacturer)===key(product.manufacturer)&&key(o.partNumber)===key(product.partNumber));
      if(active)setState({status:"ready",offers,more:result.nextOffset!=null});
    }).catch(()=>{if(active)setState({status:"error",offers:[],more:false});});return()=>{active=false;};
  },[read,product.manufacturer,product.partNumber,retry]);
  return <section className="rounded-xl border border-border p-4 space-y-3" aria-live="polite"><h2 className="font-semibold">Public supplier candidates: {product.manufacturer} {product.partNumber}</h2>
    {state.status==="loading"?<p>Checking approved public inventory…</p>:state.status==="error"?<div role="alert"><p>Public stock could not be checked. This is not a confirmation of zero inventory.</p><button className={action} type="button" onClick={()=>setRetry(n=>n+1)}>Retry stock check</button></div>:state.offers.length===0?<p>No exact manufacturer/part-number offer was found in the retrieved public results. This is not a complete worldwide stock search. <a className="underline" href="/parts/network">Open network search</a>.</p>:<><p className="text-xs">Only opt-in public stock is read. Unknown currency, pack size, origin or shipping must be confirmed before purchase. No ordering or reservations are enabled here.</p>{[...groupOffers(state.offers)].map(([key,offers])=><div key={key}><p className="mb-2 text-xs font-medium">{key.startsWith("unresolved:")?"Selling unit/pack is unconfirmed — do not compare as equivalent quantities.":`${offers[0].condition} · ${offers[0].unit} · pack ${offers[0].packQuantity}`}</p><OfferComparison offers={offers} destination={destination}/></div>)}</>}
    {state.more&&<p className="text-xs">Showing matches among the first 100 candidates only. <a href="/parts/network" className="underline">Refine the network search</a>; this is not a global cheapest-offer ranking.</p>}
  </section>;
}
function SupplierDemo(){
  const [open,setOpen]=useState(false),[now]=useState(()=>Date.now());
  const offers=useMemo(()=>demoOffers(now),[now]);
  return <section id="supplier-demo" className="scroll-mt-4 rounded-xl border border-dashed border-border bg-muted/30 p-5 space-y-3" aria-labelledby="supplier-demo-title">
    <h2 id="supplier-demo-title" className="text-xl font-semibold">Supplier comparison demonstration</h2><p className="text-sm">One fictional brake-pad set, four fictional warehouses. All suppliers, locations, prices, stock and delivery estimates below are synthetic. Nothing can be ordered.</p>
    <button className={action} type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?"Hide":"Open"} interactive demo</button>
    {open&&<><p className="text-xs font-semibold">DEMO ONLY · DEMO-BP-001 · Selling unit: one set · pack quantity 1. Delivery destination and distance origin are an illustrative Manila point, not your location. Sample freight covers quantity 1 only. Other quantities require new quotes.</p><OfferComparison offers={offers} destination="PH" demo nowOverride={now}/></>}
  </section>;
}
export function OfferComparison({offers,destination,demo=false,nowOverride}:{offers:Offer[];destination:string;demo?:boolean;nowOverride?:number}){
  const [mode,setMode]=useState<OfferSort>("price"),[currency,setCurrency]=useState("PHP"),[quantity,setQuantity]=useState(1);
  const [clock,setClock]=useState(()=>Date.now());
  const [origin,setOrigin]=useState<Coordinates|null>(demo?{lat:14.5995,lng:120.9842}:null),[locationMessage,setLocationMessage]=useState("");
  useEffect(()=>{if(demo)return;const timer=window.setInterval(()=>setClock(Date.now()),60000);return()=>window.clearInterval(timer);},[demo]);
  const now=nowOverride??clock;
  const currencies=[...new Set(["PHP","USD","CAD","EUR",...offers.map(o=>o.currency).filter((s):s is string=>!!s)])];
  const sorted=sortOffers(offers,mode,currency,quantity,destination,now,origin);
  function locate(){if(!navigator.geolocation){setLocationMessage("Device location unavailable. Distance remains unknown.");return;}navigator.geolocation.getCurrentPosition(p=>{setOrigin({lat:p.coords.latitude,lng:p.coords.longitude});setLocationMessage("Device location used only in this page; not sent to the stock search or saved.");},()=>setLocationMessage("Location was not available or permission was declined. Distance remains unknown."),{timeout:10000,maximumAge:60000});}
  return <div className="space-y-3">
    <div className="grid gap-2 sm:grid-cols-3"><label className="text-xs">Sort<select className={field} value={mode} onChange={e=>setMode(e.target.value as OfferSort)}><option value="price">Item price in selected currency</option><option value="distance">Nearest known location</option><option value="delivered">Known delivered total</option><option value="arrival">Known delivery estimate</option></select></label><label className="text-xs">Comparison currency<select className={field} value={currency} onChange={e=>setCurrency(e.target.value)}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label><label className="text-xs">Selling units<input className={field} type="number" min={1} max={9999} step={1} value={quantity} onChange={e=>setQuantity(Math.max(1,Math.min(9999,Math.floor(Number(e.target.value)||1))))}/></label></div>
    {!demo&&<div><button type="button" className={action} onClick={locate}>Use my location for approximate distance</button>{origin&&<button type="button" className={action+" ml-2"} onClick={()=>{setOrigin(null);setLocationMessage("Location cleared.");}}>Clear location</button>}<p role="status" className="mt-1 text-xs">{locationMessage}</p></div>}
    <p className="text-xs text-muted-foreground">No currency conversion. Incomparable currencies, unknown values and unavailable stock sort after comparable offers. Distance is straight-line, not driving distance or a delivery promise. Dispatch time is not arrival time.</p>
    <div className="overflow-x-auto"><table className="w-full min-w-[800px] text-left text-xs"><caption className="sr-only">{demo?"Synthetic demonstration offers":"Public supplier candidates"}</caption><thead><tr className="border-b"><th className="p-2">Supplier / dispatch location</th><th className="p-2">Price / unit</th><th className="p-2">Stock</th><th className="p-2">Distance</th><th className="p-2">Dispatch / arrival</th><th className="p-2">Delivered cost</th></tr></thead><tbody>{sorted.map(o=>{const distance=distanceKm(origin,o.coordinates),total=deliveredTotal(o,quantity,destination,now);return <tr key={o.id} className="border-b align-top"><td className="p-2"><strong>{o.seller}</strong><p>{o.location}</p><p>{o.country?`${o.country}${o.country!==destination?" · overseas for this destination":" · destination country"}`:"Dispatch country unconfirmed"}</p><p>{o.pickup?"Pickup offered; confirm hours":"Pickup not confirmed"}</p></td><td className="p-2">{money(o.unitPrice,o.currency)}<p>{o.condition??"Condition unknown"} · {o.unit??"Unit unknown"} · pack {o.packQuantity??"unknown"}</p></td><td className="p-2">{stockState(o,quantity,now)}<p>{o.available??"?"} selling units · minimum {o.minimumOrder??"unknown"}</p><p>As of: {o.stockAsOf??"unconfirmed"}</p></td><td className="p-2">{distance==null?"Unknown":`${distance.toFixed(1)} km (approx.)`}</td><td className="p-2"><p>Dispatch: {o.dispatchHours==null?"confirm":`${o.dispatchHours} hours reported`}</p><p>Arrival: {quoteValid(o,quantity,destination,now)&&o.arrivalHours!=null?`${o.arrivalHours} hours ${demo?"illustrative":"estimated"}`:"quote required"}</p></td><td className="p-2">{total==null?"Quote required":money(total,o.currency)}<p>{total==null?"Freight, tax/duties or quote scope unconfirmed":"Includes stated freight and tax/duties for this quote"}</p><p className="mt-1 font-medium">{demo?"Demo — not orderable":"Confirm supplier terms; no checkout here"}</p></td></tr>;})}</tbody></table></div>
  </div>;
}
export function SupplierCsvPreview(){
  const [preview,setPreview]=useState<CsvPreview|null>(null),[message,setMessage]=useState(""); const sequence=useRef(0);
  async function inspect(file:File|undefined){const ticket=++sequence.current;setPreview(null);setMessage("");if(!file)return;if(file.size>MAX_CSV_BYTES){setMessage("File exceeds the 2 MiB limit.");return;}try{const text=await file.text();if(ticket!==sequence.current)return;setPreview(previewCsv(text,Date.now()));setMessage("Local validation complete. Nothing was uploaded, saved or published.");}catch{if(ticket===sequence.current)setMessage("The file could not be read. Nothing was uploaded.");}}
  return <section id="supplier-csv" className="scroll-mt-4 rounded-xl border border-border bg-card p-5 space-y-3" aria-labelledby="supplier-csv-title"><h2 id="supplier-csv-title" className="text-xl font-semibold">Supplier inventory file preflight</h2><p className="text-sm">Check a CSV locally in your browser before sharing a sample with our team. This is not an inventory importer and grants no seller access. Do not include passwords, identity documents, customer data, internal costs or bank details.</p><div className="flex flex-wrap gap-2"><button className={action} type="button" onClick={()=>saveText("365-supplier-offers-template.csv",csvTemplate())}>Download blank CSV template</button><a className={action} href="/parts-launch/supplier-pack.md" download>Download field guide and supplier pack</a><a className={action} href="/partners/parts/onboarding">Supplier readiness inquiry</a></div><label className="block text-sm">Select UTF-8 CSV (maximum 2 MiB / 5,000 rows)<input className={field} type="file" accept=".csv,text/csv" onChange={e=>void inspect(e.target.files?.[0])}/></label><p role="status" className="text-xs">{message}</p>
    {preview&&<div aria-live="polite" className="space-y-2">{preview.errors.length>0&&<div role="alert" className="rounded border border-destructive p-3 text-sm">{preview.errors.join("; ")}</div>}<p className="text-sm">{preview.rows.length} rows · {preview.valid} structurally valid / still require review · {preview.quarantined} quarantined · {preview.invalid} invalid</p><p className="text-xs">Supplier-declared permissions are not verified approvals. Rights review, stock freshness, supplier identity, trade-lane eligibility and a secure production import are still required. Preview checks cannot detect duplicates already in the database.</p><button className={action} type="button" disabled={!preview.rows.length} onClick={()=>saveText("365-inventory-validation-report.csv",previewReportCsv(preview))}>Download validation report</button><div className="max-h-80 overflow-auto"><table className="w-full text-left text-xs"><thead><tr><th className="p-2">CSV line</th><th className="p-2">SKU</th><th className="p-2">Status / findings</th></tr></thead><tbody>{preview.rows.slice(0,100).map(r=><tr className="border-t" key={r.line}><td className="p-2">{r.line}</td><td className="p-2">{r.values.supplier_sku}</td><td className="p-2">{r.status}: {[...r.errors,...r.warnings].join("; ")||"Awaiting independent supplier and rights review"}</td></tr>)}</tbody></table></div>{preview.rows.length>100&&<p className="text-xs">First 100 rows displayed. The downloaded report includes all validated rows.</p>}</div>}
  </section>;
}
