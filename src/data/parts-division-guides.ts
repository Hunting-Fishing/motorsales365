import type { PartsDivision } from "@/data/parts-reference-products";

export type DivisionGuide = {
  division: PartsDivision;
  label: string;
  tagline: string;
  intro: string;
  sections: Array<{ heading: string; points: string[] }>;
};

/** Original 365 MotorSales sourcing guidance. Not manufacturer content, not fitment data. */
export const DIVISION_GUIDES: DivisionGuide[] = [
  {
    division: "automotive",
    label: "Automotive",
    tagline: "Cars, SUVs, pickups and vans",
    intro:
      "Most passenger-vehicle parts in the Philippines are sold by part number, not by picture. The safest request names the vehicle, the engine and the manufacturer part number — then lets the seller confirm compatibility in writing.",
    sections: [
      {
        heading: "Identify before you buy",
        points: [
          "Read the VIN or chassis number from your OR/CR or the vehicle plate, and note the engine code stamped on the block.",
          "Copy the part number printed on the old part or its box. Photos of the old part help a seller cross-check, but a number is better.",
          "PH-market variants can differ from the same model sold in Japan, Thailand or the US. Mention where the vehicle was assembled or imported from if you know.",
        ],
      },
      {
        heading: "Genuine, OEM-supplier and aftermarket",
        points: [
          "Genuine parts come through the vehicle maker's channel. OEM-supplier parts are made by companies that supply the factory but sold under their own brand.",
          "Aftermarket parts can be fine, but quality varies widely. Ask for the brand and part number, not just 'same as original'.",
          "A cross-reference list is a starting point, not a guarantee. Ask the seller to confirm the exact application.",
        ],
      },
      {
        heading: "Ask the seller",
        points: [
          "Is the item new, used, remanufactured or refurbished? Is it in original packaging?",
          "What are the seller's own return and warranty terms, and who pays return shipping?",
          "Is the price per piece or per set? Spark plugs, brake pads and shocks are often sold in different pack sizes.",
        ],
      },
      {
        heading: "Watch for",
        points: [
          "Prices far below the usual market for a branded part can indicate counterfeits. Check packaging, print quality and seller history.",
          "Electrical and safety parts (brakes, steering, airbags) should be fitted and tested by a qualified mechanic.",
        ],
      },
    ],
  },
  {
    division: "motorcycle",
    label: "Motorcycle",
    tagline: "Scooters, underbones, big bikes and tricycles",
    intro:
      "Motorcycles share many consumables across models, which makes it easy to buy the wrong one. Heat range, thread reach and size codes matter even when two parts look identical.",
    sections: [
      {
        heading: "Identify before you buy",
        points: [
          "Note the make, model, year and engine displacement. Many PH-market scooters have local variants with different parts.",
          "For spark plugs, read the full code on the old plug — the letters and numbers describe thread, heat range and design.",
          "Tyres, chains and sprockets are sized by code; write the code down instead of guessing from a photo.",
        ],
      },
      {
        heading: "Tricycles and working bikes",
        points: [
          "Tricycle conversions often use heavier-duty parts than the base motorcycle. Tell the seller the bike is used as a tricycle.",
          "For fleet or delivery bikes, ask about bulk pack sizes and whether the seller can hold stock for repeat orders.",
        ],
      },
      {
        heading: "Ask the seller",
        points: [
          "Is the part genuine, OEM-supplier or aftermarket, and which brand?",
          "Can you see the packaging and part number before paying?",
          "What happens if the part does not fit — exchange, refund or nothing?",
        ],
      },
      {
        heading: "Watch for",
        points: [
          "Counterfeit plugs and brake shoes are common in some channels. Buy from sellers who can show where their stock comes from.",
          "A wrong heat-range spark plug can damage an engine. Do not substitute numbers without checking the manufacturer's data.",
        ],
      },
    ],
  },
  {
    division: "truck",
    label: "Truck & Heavy",
    tagline: "Trucks, buses, jeepneys and equipment — filtration first",
    intro:
      "Heavy-vehicle parts are usually sourced by filter or component number, often across several brands that publish cross-references. The pilot starts with filtration as a sourcing reference only; we make no truck-model fitment claims.",
    sections: [
      {
        heading: "Identify before you buy",
        points: [
          "Record the engine make, model and serial number, not just the truck body. Many bodies share engines, and many engines appear in different bodies.",
          "Copy the full number from the old filter. Filters with the same thread can have very different micron ratings and bypass settings.",
          "For fleets, keep a parts list per unit so every request uses the same numbers.",
        ],
      },
      {
        heading: "Cross-references",
        points: [
          "Filtration brands publish cross-reference tools. Treat them as leads to verify, not as proof of fit.",
          "Ask the seller to confirm the cross-reference against the engine, in writing, before ordering in quantity.",
        ],
      },
      {
        heading: "Ask the seller",
        points: [
          "Is the price per piece or per case? What is the minimum order quantity?",
          "Where is the stock physically held, and how long until it is ready for dispatch or pickup?",
          "Is the stock imported by the seller or by a local distributor?",
        ],
      },
      {
        heading: "Watch for",
        points: [
          "Wrong fuel/water separators can starve an engine or let water through. Fit and test with a qualified mechanic.",
          "Very old stock can have degraded seals. Ask about manufacture date where it matters.",
        ],
      },
    ],
  },
  {
    division: "tools",
    label: "Tools & Workshop",
    tagline: "Power tools, hand tools and workshop equipment",
    intro:
      "Tools are identified by brand and model or order number. Regional versions can differ in voltage, plug type and kit contents, so the order number is the detail to confirm.",
    sections: [
      {
        heading: "Identify before you buy",
        points: [
          "Use the full order or model number, not just the product line name. One name can cover several regional versions.",
          "For corded tools, confirm the voltage and plug type for Philippine outlets.",
          "For sets, ask for the exact contents list — pack contents can change between markets.",
        ],
      },
      {
        heading: "Warranty",
        points: [
          "Manufacturer warranty often depends on where and from whom the tool was bought. Ask the seller how warranty claims are handled locally.",
          "Keep the receipt and serial number. A grey-import tool may not be serviced by the local brand office.",
        ],
      },
      {
        heading: "Ask the seller",
        points: [
          "Is the tool new and sealed, or display/used stock?",
          "Are batteries and chargers included, or sold separately?",
          "What are the seller's own return terms if the tool is faulty on arrival?",
        ],
      },
    ],
  },
];
