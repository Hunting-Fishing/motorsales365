import type { Offer, PartDomain } from "../lib/parts-readiness";
export const REFERENCE_REVIEWED_AT = "2026-12-30";
export interface ReferenceProduct {
  id: string; manufacturer: string; partNumber: string; title: string; domain: PartDomain;
  source: string; note: string; mode: "reference_only";
}
/** Identifiers only. No supplier, price, stock, image licence or fitment is implied. */
export const REFERENCE_PRODUCTS: ReferenceProduct[] = [
  {id:"denso-k16r-u11",manufacturer:"DENSO",partNumber:"K16R-U11",title:"Spark plug",domain:"automotive",source:"https://am.denso.com/plug-global/products/lineup-car/",note:"Confirm engine, market variant and required quantity before sourcing.",mode:"reference_only"},
  {id:"denso-k16pr-u11",manufacturer:"DENSO",partNumber:"K16PR-U11",title:"Spark plug",domain:"automotive",source:"https://am.denso.com/plug-global/products/lineup-car/",note:"Different part numbers are not treated as interchangeable.",mode:"reference_only"},
  {id:"ngk-cr7hsa",manufacturer:"NGK",partNumber:"CR7HSA",title:"Spark plug",domain:"motorcycle",source:"https://www.ngk-sparkplugs.jp/ngk/sparkplugs/search/price/result?plug=cr7hsa",note:"Confirm frame/model, engine and manufacturer application; not universal fit.",mode:"reference_only"},
  {id:"ngk-cr8e",manufacturer:"NGK",partNumber:"CR8E",title:"Spark plug",domain:"motorcycle",source:"https://www.ngk-sparkplugs.jp/ngk/sparkplugs/search/number_list/standard.html",note:"Verify exact application. A category label is not a fitment guarantee.",mode:"reference_only"},
  {id:"donaldson-p550008",manufacturer:"Donaldson",partNumber:"P550008",title:"Lube filter",domain:"truck",source:"https://shop.donaldson.com/store/fr-us/product/P550008/20017",note:"Filtration sourcing reference; vehicle and equipment applicability unconfirmed.",mode:"reference_only"},
  {id:"donaldson-p550588",manufacturer:"Donaldson",partNumber:"P550588",title:"Fuel / water separator",domain:"truck",source:"https://shop.donaldson.com/store/fr-us/product/P550588/20456",note:"Confirm engine, housing and installation requirements with the supplier.",mode:"reference_only"},
  {id:"bosch-gsb13re",manufacturer:"Bosch Professional",partNumber:"06012271K2",title:"GSB 13 RE impact drill",domain:"tools",source:"https://www.bosch-pt.com.ph/ph/en/products/gsb-13-re-06012271K2",note:"Confirm regional voltage, plug, package contents and warranty territory.",mode:"reference_only"},
  {id:"stanley-stmt71648",manufacturer:"STANLEY",partNumber:"STMT71648",title:"40-piece mechanic tool set",domain:"tools",source:"https://www.stanleytools.ca/product/stmt71648/14-38-drive-mechanic-tool-set-40-pc",note:"Confirm selling unit and regional package specification before quoting.",mode:"reference_only"},
];
export const SOURCING_GUIDES: Record<PartDomain, {title:string; summary:string; checks:string[]}> = {
  automotive:{title:"Automotive parts",summary:"Start with the manufacturer and exact part number, then verify the vehicle's market specification. One model name can cover different engines and production variants.",checks:["Record make, model, year, engine and chassis/VIN where applicable.","Confirm front/rear position, left/right side and pack quantity.","Ask for documented fitment and warranty terms before ordering."]},
  motorcycle:{title:"Motorcycle parts",summary:"Use frame, engine and model identifiers rather than assuming every motorcycle has a 17-character VIN. Keep scooter, underbone and motorcycle applications distinct.",checks:["Confirm engine code, production variant and intended market.","Match the exact part number, connector or dimensions with a qualified supplier.","Do not infer compatibility from appearance or an AI suggestion."]},
  truck:{title:"Truck and commercial parts",summary:"Identify the component as well as the vehicle: engine, transmission, axle, braking system and equipment specification may each have their own part numbers.",checks:["Capture chassis and relevant component serial/model identifiers.","Confirm core charges, condition, handling and packed weight.","Treat safety-critical fitment as a supplier/manufacturer verification step."]},
  tools:{title:"Tools and workshop equipment",summary:"Compare the same selling unit and complete kit, not just a similar product name. Regional power and service arrangements must be confirmed before cross-border sourcing.",checks:["Check voltage, frequency, plug and regional certification where applicable.","Confirm accessories, calibration needs and local warranty service.","Get a freight quote for heavy equipment and a carrier review for batteries."]},
};
/** Synthetic only: no supplier accounts, stock writes, payment actions or customer quotes. */
export function demoOffers(now: number): Offer[] {
  const base:Offer={id:"demo-a",manufacturer:"DEMO ONLY",partNumber:"DEMO-BP-001",unit:"set",packQuantity:1,condition:"new",seller:"Fictional supplier A",location:"Illustrative Metro Manila location A",country:"PH",currency:"PHP",unitPrice:1200,available:8,minimumOrder:1,stockAsOf:new Date(now).toISOString(),coordinates:{lat:14.600,lng:120.990},pickup:true,dispatchHours:2,shipping:120,taxesAndDuties:0,arrivalHours:4,quoteQuantity:1,quoteDestination:"PH",quoteExpiresAt:new Date(now+3_600_000).toISOString(),approved:false,demo:true};
  return [base,{...base,id:"demo-b",seller:"Fictional supplier B",location:"Illustrative Metro Manila location B",unitPrice:1050,available:2,coordinates:{lat:14.660,lng:121.030},dispatchHours:8,shipping:320,arrivalHours:24},{...base,id:"demo-c",seller:"Fictional supplier C",location:"Illustrative location C — coordinates missing",unitPrice:950,available:12,coordinates:null,shipping:null,arrivalHours:null},{...base,id:"demo-d",seller:"Fictional overseas supplier D",location:"Illustrative overseas warehouse",country:"US",currency:"USD",unitPrice:18,available:10,coordinates:{lat:34.05,lng:-118.24},pickup:false,shipping:null,taxesAndDuties:null,arrivalHours:null}];
}
export interface LaneApproval {
  origin:string; destination:string; currency:string; sellerLegalEntity:string;
  supplierAgreement:string; resaleRights:string; carrierApproval:string;
  taxCustomsReview:string; paymentRefundApproval:string; restrictedGoodsReview:string;
  validUntil:string; antarcticSpecialistApproval?:string;
}
/** Enabling a UI country does not activate commerce. No trade lanes are activated by this release. */
export const APPROVED_TRADE_LANES: readonly LaneApproval[] = [];
