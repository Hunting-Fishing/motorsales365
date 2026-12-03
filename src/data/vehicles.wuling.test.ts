import { describe, expect, it } from "vitest";
import {
  ATV_UTV_MAKES,
  CAR_MAKES,
  CAR_MODEL_YEARS,
  HEAVY_EQUIPMENT_MAKES,
  HEAVY_TRUCK_MAKES,
  MARINE_MAKES,
  MOTORCYCLE_MAKES,
  MOTORCYCLE_MODEL_YEARS,
  getMakes,
  getMakesForYear,
  getModelYears,
  getModelsForYear,
  getYearOptions,
  modelMatchesYear,
} from "./vehicles";

const expectedModels = Object.freeze([
  "Hongguang",
  "Hongguang Mini EV",
  "Bingo",
  "Bingo S",
  "Almaz",
  "Air EV",
  "Cloud EV",
  "Cortez",
  "Starlight",
  "Xingguang",
  "Confero",
  "Confero S",
  "Formo",
  "Alvez",
  "Almaz Hybrid",
  "Almaz RS",
  "Mini EV Macaron",
  "Mini EV Cabrio",
]);
const firstTen = Object.freeze(expectedModels.slice(0, 10));
const formerlyHidden = Object.freeze(expectedModels.slice(10));
// These are pinned existing source ranges, not newly researched year facts.
const existingYears = Object.freeze({
  Hongguang: Object.freeze({ start: 2010 }),
  "Hongguang Mini EV": Object.freeze({ start: 2020 }),
  "Air EV": Object.freeze({ start: 2022 }),
  Almaz: Object.freeze({ start: 2019 }),
  Bingo: Object.freeze({ start: 2023 }),
});
const mappedNames = new Set(Object.keys(existingYears));
const unmappedModels = Object.freeze(expectedModels.filter((model) => !mappedNames.has(model)));
const otherCategories = Object.freeze([
  { category: "motorcycle", makes: MOTORCYCLE_MAKES, years: MOTORCYCLE_MODEL_YEARS },
  { category: "heavy_truck", makes: HEAVY_TRUCK_MAKES, years: CAR_MODEL_YEARS },
  { category: "atv_utv", makes: ATV_UTV_MAKES, years: CAR_MODEL_YEARS },
  { category: "marine", makes: MARINE_MAKES, years: CAR_MODEL_YEARS },
  { category: "heavy_equipment", makes: HEAVY_EQUIPMENT_MAKES, years: CAR_MODEL_YEARS },
] as const);

function wuling() {
  const matches = CAR_MAKES.filter((entry) => entry.make.toLowerCase() === "wuling");
  expect(matches).toHaveLength(1);
  const entry = matches[0];
  if (!entry) throw new Error("Missing consolidated Wuling fixture");
  return entry;
}

// Actual data module/helpers only. No browser/native/registration/release or
// new model-year knowledge is established by these fixed local fixtures.
describe("Wuling stable model union", () => {
  it("contains one exact raw Wuling make with the original ten then eight additional exact model strings", () => {
    const entry = wuling();
    expect(entry.make).toBe("Wuling");
    expect(entry.models).toEqual(expectedModels);
    expect(entry.models).toHaveLength(18);
    expect(entry.models.slice(0, 10)).toEqual(firstTen);
    expect(entry.models.slice(10)).toEqual(formerlyHidden);
    expect(new Set(entry.models).size).toBe(18);
    expect(new Set(entry.models.map((model) => model.toLowerCase())).size).toBe(18);
  });

  it("retains the first Wuling entry's raw position rather than sorting or moving the make", () => {
    const index = CAR_MAKES.indexOf(wuling());
    expect(CAR_MAKES[index - 1].make).toBe("Skywell");
    expect(CAR_MAKES[index + 1].make).toBe("Leapmotor");
    expect(CAR_MAKES[0].make).toBe("Toyota");
    expect(getMakes("car")).toBe(CAR_MAKES);
  });

  it.each([
    ["undefined", undefined],
    ["zero", 0],
  ] as const)("returns all eighteen unchanged models for a falsy %s year", (_label, year) => {
    expect(getModelsForYear("car", "Wuling", year)).toBe(wuling().models);
    expect(getModelsForYear("car", "Wuling", year)).toEqual(expectedModels);
  });

  it.each(["Wuling", "wuling", "WULING", "WuLiNg"])(
    "retains case-insensitive make lookup for %s",
    (make) => {
      expect(getModelsForYear("car", make, 2023)).toEqual(expectedModels);
    },
  );

  it.each(formerlyHidden)(
    "makes the formerly hidden exact model %s reachable through the existing helper",
    (model) => {
      expect(getModelsForYear("car", "Wuling", undefined)).toContain(model);
      expect(getModelsForYear("car", "wuling", 2002)).toContain(model);
      expect(getModelsForYear("car", "Wuling", 2023)).toContain(model);
    },
  );

  it("keeps the five existing mapped ranges and their source-map identity unchanged", () => {
    expect(getModelYears("car")).toBe(CAR_MODEL_YEARS);
    expect(CAR_MODEL_YEARS.Wuling).toEqual(existingYears);
    expect(Object.keys(CAR_MODEL_YEARS.Wuling)).toHaveLength(5);
  });

  it.each(Object.entries(existingYears))(
    "preserves %s mapped lower boundary and existing open-ended behavior",
    (model, range) => {
      expect(modelMatchesYear("car", "Wuling", model, range.start - 1)).toBe(false);
      expect(modelMatchesYear("car", "Wuling", model, range.start)).toBe(true);
      expect(modelMatchesYear("car", "Wuling", model, range.start + 10)).toBe(true);
      expect(modelMatchesYear("car", "Wuling", model, undefined)).toBe(true);
      expect(modelMatchesYear("car", "Wuling", model, 0)).toBe(true);
      expect(getModelsForYear("car", "Wuling", range.start - 1)).not.toContain(model);
      expect(getModelsForYear("car", "Wuling", range.start)).toContain(model);
    },
  );

  it.each(unmappedModels)(
    "keeps unmapped %s visible without inventing a production range",
    (model) => {
      expect(modelMatchesYear("car", "Wuling", model, 1900)).toBe(true);
      expect(modelMatchesYear("car", "Wuling", model, 2001)).toBe(true);
      expect(getModelsForYear("car", "Wuling", 2002)).toContain(model);
      expect(getModelsForYear("car", "Wuling", 2023)).toContain(model);
    },
  );

  it("keeps filtered models in stable union order without normalizing saved model strings", () => {
    expect(unmappedModels).toHaveLength(13);
    expect(getModelsForYear("car", "Wuling", 2002)).toEqual(unmappedModels);
    expect(getModelsForYear("car", "Wuling", 2020)).toEqual(
      expectedModels.filter((model) => model !== "Bingo" && model !== "Air EV"),
    );
    expect(getModelsForYear("car", "Wuling", 2023)).toEqual(expectedModels);
  });

  it("preserves the distinct existing normalization rules of make lookup and model-year matching", () => {
    expect(getModelsForYear("car", " Wuling ", 2023)).toEqual([]);
    expect(modelMatchesYear("car", " WULING ", " almaz ", 2018)).toBe(false);
    expect(modelMatchesYear("car", " WULING ", " almaz ", 2019)).toBe(true);
    expect(getModelsForYear("car", "Unknown synthetic make", 2023)).toEqual([]);
    expect(modelMatchesYear("car", "Unknown synthetic make", "Unknown model", 1900)).toBe(true);
  });

  it.each([
    ["undefined", undefined, true],
    ["zero", 0, true],
    ["before cutoff", 2001, false],
    ["cutoff", 2002, true],
    ["mapped modern year", 2023, true],
  ] as const)("keeps one Wuling at the existing %s make-year gate", (_label, year, available) => {
    const matches = getMakesForYear("car", year).filter((entry) => entry.make === "Wuling");
    expect(matches).toHaveLength(available ? 1 : 0);
    if (available) expect(matches[0]).toBe(wuling());
  });

  it("alphabetizes a copied make list with a single Wuling and Other last without changing raw order", () => {
    const rawOrder = CAR_MAKES.map((entry) => entry.make);
    const sorted = getMakesForYear("car", undefined);
    const names = sorted.filter((entry) => entry.make !== "Other").map((entry) => entry.make);
    expect(sorted).not.toBe(CAR_MAKES);
    expect(sorted.filter((entry) => entry.make === "Wuling")).toHaveLength(1);
    expect(names).toEqual(
      [...names].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })),
    );
    expect(sorted.at(-1)?.make).toBe("Other");
    expect(CAR_MAKES.map((entry) => entry.make)).toEqual(rawOrder);
  });

  it.each(otherCategories)(
    "does not leak Wuling models into $category or change its existing year-map selection",
    ({ category, makes, years }) => {
      expect(getMakes(category)).toBe(makes);
      expect(getModelYears(category)).toBe(years);
      expect(getMakes(category).some((entry) => entry.make.toLowerCase() === "wuling")).toBe(false);
      expect(getModelsForYear(category, "Wuling", undefined)).toEqual([]);
      expect(getModelsForYear(category, "Wuling", 2023)).toEqual([]);
      expect(
        getMakesForYear(category, 2023).some((entry) => entry.make.toLowerCase() === "wuling"),
      ).toBe(false);
    },
  );

  it("does not mutate raw makes, models, pinned years or expected fixtures while helpers are called", () => {
    const entry = wuling();
    const rawOrder = CAR_MAKES.map((make) => make.make);
    const modelReference = entry.models;
    const beforeModels = [...entry.models];
    for (const year of [undefined, 0, 2001, 2002, 2010, 2019, 2020, 2022, 2023]) {
      getMakesForYear("car", year);
      getModelsForYear("car", "wuling", year);
      for (const model of expectedModels) modelMatchesYear("car", "Wuling", model, year);
    }
    expect(CAR_MAKES.map((make) => make.make)).toEqual(rawOrder);
    expect(entry.models).toBe(modelReference);
    expect(entry.models).toEqual(beforeModels);
    expect(CAR_MODEL_YEARS.Wuling).toEqual(existingYears);
    expect(expectedModels).toEqual(beforeModels);
    expect(Object.isFrozen(expectedModels)).toBe(true);
    expect(Object.isFrozen(formerlyHidden)).toBe(true);
    expect(Object.isFrozen(existingYears)).toBe(true);
    for (const range of Object.values(existingYears)) expect(Object.isFrozen(range)).toBe(true);
  });

  it("preserves the existing current-year-plus-one through 1885 dropdown contract", () => {
    const current = new Date().getFullYear();
    const years = getYearOptions();
    expect(years[0]).toBe(current + 1);
    expect(years.at(-1)).toBe(1885);
    expect(years).toHaveLength(current + 2 - 1885);
    expect(years.every((year, index) => index === 0 || years[index - 1] === year + 1)).toBe(true);
  });
});
