import {
  AIRCRAFT_SELLER,
  AIRWORTHINESS,
  BOAT_ENGINE_TYPES,
  BOAT_TYPES,
  BOAT_USAGE,
  BODY_TYPES,
  DRIVETRAINS,
  EQUIPMENT_TYPES,
  HULL_MATERIALS,
  MAINTENANCE_LOGS,
  MOTO_CONDITION,
  MOTO_TYPES,
  RENTAL_OR_SALE,
} from "@/lib/category-attributes";

export type ComparisonCategory = "car" | "motorcycle" | "equipment" | "boat" | "airplane";

export const COMPARISON_CATEGORY_SPEC_KEYS = Object.freeze([
  "body_type",
  "drivetrain",
  "mileage_km",
  "moto_type",
  "engine_cc",
  "moto_condition",
  "equipment_type",
  "brand",
  "capacity_tonnes",
  "operating_hours",
  "attachments",
  "hours",
  "operating_weight_tons",
  "attachment_type",
  "rental_or_sale",
  "with_operator",
  "boat_type",
  "hull_material",
  "boat_engine_type",
  "length_ft",
  "boat_usage",
  "trailer_included",
  "airworthiness",
  "maintenance_logs",
  "engine_hours",
  "airport_code",
  "aircraft_seller",
  "inspection_required",
] as const);

export type ComparisonCategorySpecKey = (typeof COMPARISON_CATEGORY_SPEC_KEYS)[number];

export type ComparisonCategorySpecOption = Readonly<{ value: string; label: string }>;

export type ComparisonCategorySpec = Readonly<{
  key: ComparisonCategorySpecKey;
  label: string;
  categories: readonly ComparisonCategory[];
  options: readonly ComparisonCategorySpecOption[];
}>;

const BOOLEAN_OPTIONS: readonly ComparisonCategorySpecOption[] = [
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];

function spec(
  key: ComparisonCategorySpecKey,
  category: ComparisonCategory,
  label: string,
  options: readonly ComparisonCategorySpecOption[] = [],
): ComparisonCategorySpec {
  // Copy first: shared editor/filter option exports must remain untouched.
  const copiedOptions = Object.freeze(
    options.map((option) => Object.freeze({ value: option.value, label: option.label })),
  );
  return Object.freeze({
    key,
    label,
    categories: Object.freeze([category]),
    options: copiedOptions,
  });
}

// Deliberately excludes identifiers, contact details, document contents and trust enrichment.
// These are seller-provided attributes, not independently verified measurements or claims.
export const COMPARISON_CATEGORY_SPECS: readonly ComparisonCategorySpec[] = Object.freeze([
  spec("body_type", "car", "Body type", BODY_TYPES),
  spec("drivetrain", "car", "Drivetrain", DRIVETRAINS),
  spec("mileage_km", "car", "Mileage (km)"),
  spec("moto_type", "motorcycle", "Motorcycle type", MOTO_TYPES),
  spec("engine_cc", "motorcycle", "Engine displacement (cc)"),
  spec("moto_condition", "motorcycle", "Motorcycle condition", MOTO_CONDITION),
  spec("equipment_type", "equipment", "Equipment type", EQUIPMENT_TYPES),
  spec("brand", "equipment", "Equipment brand"),
  spec("capacity_tonnes", "equipment", "Capacity (tonnes)"),
  spec("operating_hours", "equipment", "Operating hours"),
  spec("attachments", "equipment", "Attachments"),
  // New canonical fields do not reinterpret or convert the old editor's stored `hours` value.
  spec("hours", "equipment", "Legacy capacity value (unit unconfirmed)"),
  spec("operating_weight_tons", "equipment", "Operating weight (tons)"),
  spec("attachment_type", "equipment", "Legacy attachment text (unconfirmed)"),
  spec("rental_or_sale", "equipment", "Rental or sale", RENTAL_OR_SALE),
  spec("with_operator", "equipment", "With operator", BOOLEAN_OPTIONS),
  spec("boat_type", "boat", "Boat type", BOAT_TYPES),
  spec("hull_material", "boat", "Hull material", HULL_MATERIALS),
  spec("boat_engine_type", "boat", "Boat engine type", BOAT_ENGINE_TYPES),
  spec("length_ft", "boat", "Boat length (ft)"),
  spec("boat_usage", "boat", "Boat usage", BOAT_USAGE),
  spec("trailer_included", "boat", "Trailer included", BOOLEAN_OPTIONS),
  spec("airworthiness", "airplane", "Airworthiness", AIRWORTHINESS),
  spec("maintenance_logs", "airplane", "Maintenance logs", MAINTENANCE_LOGS),
  spec("engine_hours", "airplane", "Aircraft engine hours"),
  spec("airport_code", "airplane", "Home airport code"),
  spec("aircraft_seller", "airplane", "Aircraft seller type", AIRCRAFT_SELLER),
  spec("inspection_required", "airplane", "Inspection required before sale", BOOLEAN_OPTIONS),
]);

// Only compile-time literal keys above can contribute JSON aliases; never raw attributes.
export const COMPARISON_CATEGORY_SPEC_PROJECTION = COMPARISON_CATEGORY_SPEC_KEYS.map((key) =>
  key === "attachments" ? "attachments:attributes->attachments" : `${key}:attributes->>${key}`,
).join(",");

const EMPTY_SPECS: readonly ComparisonCategorySpec[] = Object.freeze([]);

function categorySpecs(category: ComparisonCategory): readonly ComparisonCategorySpec[] {
  return Object.freeze(
    COMPARISON_CATEGORY_SPECS.filter((entry) => entry.categories.includes(category)),
  );
}

const SPECS_BY_CATEGORY = Object.freeze({
  car: categorySpecs("car"),
  motorcycle: categorySpecs("motorcycle"),
  equipment: categorySpecs("equipment"),
  boat: categorySpecs("boat"),
  airplane: categorySpecs("airplane"),
});

export function getComparisonCategorySpecs(category: string): readonly ComparisonCategorySpec[] {
  switch (category) {
    case "car":
    case "motorcycle":
    case "equipment":
    case "boat":
    case "airplane":
      return SPECS_BY_CATEGORY[category];
    default:
      return EMPTY_SPECS;
  }
}

export function formatComparisonCategorySpec(
  key: ComparisonCategorySpecKey,
  value: string | null,
): string | null {
  if (value === null || value.trim() === "") return null;
  const definition = COMPARISON_CATEGORY_SPECS.find((entry) => entry.key === key);
  return definition?.options.find((option) => option.value === value)?.label ?? value;
}
