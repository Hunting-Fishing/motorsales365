import { useId, useLayoutEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Input } from "@/components/ui/input";
import { FUEL_TYPES } from "@/lib/category-attributes";
import { getEquipmentCatalog } from "@/lib/equipment-catalog.functions";

type FieldValue = string | number | boolean | string[] | undefined;
type Values = Record<string, FieldValue>;
type Props = { value: Values; onChange: (value: Values) => void; filter?: boolean };

function text(value: FieldValue): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function names(value: FieldValue): string[] | null {
  if (value === undefined) return [];
  if (
    !Array.isArray(value) ||
    value.length > 200 ||
    !Array.from(
      value,
      (name, index) =>
        Object.hasOwn(value, index) &&
        typeof name === "string" &&
        name.length > 0 &&
        name.length <= 100 &&
        name.trim() === name,
    ).every(Boolean) ||
    new Set(value.map((name) => name.toLowerCase())).size !== value.length
  )
    return null;
  return [...value];
}

/** Public table catalogue only; failed/refreshing reads never become a healthy empty list. */
export function EquipmentFields({ value, onChange, filter = false }: Props) {
  const id = useId();
  const client = useQueryClient();
  const alive = useRef(false);
  const frame = useRef(value);
  useLayoutEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useLayoutEffect(() => {
    frame.current = value;
  }, [value]);
  const queryKey = ["public-equipment-catalog", id] as const;
  const read = useServerFn(getEquipmentCatalog);
  const catalog = useQuery({
    queryKey,
    queryFn: ({ signal }) => read({ signal }),
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnMount: "always",
    structuralSharing: false,
  });
  const current = catalog.isSuccess && catalog.fetchStatus === "idle" ? catalog.data : undefined;
  const readState = client.getQueryState(queryKey);
  const currentOptions = () =>
    alive.current &&
    frame.current === value &&
    !!current &&
    client.getQueryState(queryKey) === readState &&
    !!readState &&
    readState.data === current &&
    readState.status === "success" &&
    readState.fetchStatus === "idle" &&
    !readState.isInvalidated;
  const brandKey = filter ? "equipment_brand" : "brand";
  const capacityKey = filter ? "capacity_tonnes_max" : "capacity_tonnes";
  const hoursKey = filter ? "operating_hours_max" : "operating_hours";
  const selected = names(value.attachments);
  const update = (key: string, next: FieldValue) => {
    if (alive.current && frame.current === value) onChange({ ...value, [key]: next });
  };
  const numeric = (key: string, next: string) => {
    if (next === "") update(key, undefined);
    else if (Number.isFinite(Number(next)) && Number(next) >= 0)
      update(key, filter ? next : Number(next));
  };
  const selectClass = "h-9 w-full rounded-md border border-input bg-background px-2 text-sm";
  const field = (key: string, label: string) => (
    <div className="space-y-1">
      <label htmlFor={`${id}-${key}`} className="text-xs font-medium">
        {label}
      </label>
      <Input
        id={`${id}-${key}`}
        type="number"
        min="0"
        step="any"
        value={text(value[key])}
        onChange={(event) => numeric(key, event.target.value)}
      />
    </div>
  );
  return (
    <>
      <div className="space-y-1">
        <label htmlFor={`${id}-brand`} className="text-xs font-medium">
          Brand
        </label>
        <select
          id={`${id}-brand`}
          className={selectClass}
          value={text(value[brandKey])}
          disabled={!current}
          onChange={(event) => {
            const next = event.target.value;
            if (
              currentOptions() &&
              current &&
              (next === "" || current.brands.some((option) => option.name === next))
            )
              update(brandKey, next || undefined);
          }}
        >
          <option value="">{filter ? "Any brand" : "Select brand"}</option>
          {text(value[brandKey]) &&
            !current?.brands.some((option) => option.name === value[brandKey]) && (
              <option value={text(value[brandKey])} disabled>
                {text(value[brandKey])} (not in current catalogue)
              </option>
            )}
          {current?.brands.map((option) => (
            <option key={option.id} value={option.name}>
              {option.name}
            </option>
          ))}
        </select>
      </div>
      {field(
        capacityKey,
        filter ? "Maximum load/lifting capacity (t)" : "Load/lifting capacity (t)",
      )}
      {field(hoursKey, filter ? "Maximum operating hours" : "Operating hours")}
      <div className="space-y-1">
        <label htmlFor={`${id}-fuel`} className="text-xs font-medium">
          Fuel type
        </label>
        <select
          id={`${id}-fuel`}
          className={selectClass}
          value={text(value.fuel)}
          onChange={(event) => {
            const next = event.target.value;
            if (next === "" || FUEL_TYPES.some((option) => option.value === next))
              update("fuel", next || undefined);
          }}
        >
          <option value="">{filter ? "Any fuel type" : "Select fuel type"}</option>
          {value.fuel && !FUEL_TYPES.some((option) => option.value === value.fuel) ? (
            <option value={text(value.fuel)} disabled>
              {text(value.fuel)} (legacy)
            </option>
          ) : null}
          {FUEL_TYPES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <fieldset className="col-span-full space-y-2 rounded-md border p-2">
        <legend className="px-1 text-xs font-medium">Attachments</legend>
        <p className="text-xs text-muted-foreground">
          {filter
            ? "Matches all selected attachments. Leave empty for any."
            : "Select one or more fitted/included attachments, or leave empty."}
        </p>
        {!current && (
          <p role="status" className="text-xs">
            {catalog.isError
              ? "Equipment catalogue could not be loaded."
              : "Loading equipment catalogue…"}
          </p>
        )}
        {catalog.isError && (
          <button
            type="button"
            className="text-xs underline"
            onClick={() => void catalog.refetch()}
          >
            Retry equipment catalogue
          </button>
        )}
        {current && current.brands.length === 0 && (
          <p className="text-xs">No active brands are available in the catalogue.</p>
        )}
        {current && current.attachments.length === 0 && (
          <p className="text-xs">No active attachments are available in the catalogue.</p>
        )}
        {selected === null ? (
          <p className="text-xs">
            Unrecognized attachment data is preserved.{" "}
            <button
              type="button"
              className="underline"
              onClick={() => update("attachments", undefined)}
            >
              Clear attachment data
            </button>
          </p>
        ) : (
          <>
            {current?.attachments.map((option) => (
              <label key={option.id} className="mr-3 inline-flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={selected.includes(option.name)}
                  onChange={(event) => {
                    if (!currentOptions()) return;
                    const next = event.target.checked
                      ? [...selected, option.name]
                      : selected.filter((name) => name !== option.name);
                    if (
                      next.length <= 200 &&
                      new Set(next.map((name) => name.toLowerCase())).size === next.length
                    )
                      update("attachments", next.length ? next : undefined);
                  }}
                />
                {option.name}
              </label>
            ))}
            {selected
              .filter((name) => !current?.attachments.some((option) => option.name === name))
              .map((name) => (
                <p key={name} className="text-xs">
                  {name} (not in current catalogue){" "}
                  <button
                    type="button"
                    className="underline"
                    onClick={() => {
                      const next = selected.filter((entry) => entry !== name);
                      update("attachments", next.length ? next : undefined);
                    }}
                  >
                    Remove {name}
                  </button>
                </p>
              ))}
          </>
        )}
      </fieldset>
      {!filter && (value.hours !== undefined || value.attachment_type !== undefined) && (
        <p className="col-span-full text-xs text-muted-foreground">
          Legacy data preserved without conversion:{" "}
          {value.hours !== undefined
            ? `old capacity/hours field: ${text(value.hours)} (unit unconfirmed). `
            : ""}
          {value.attachment_type !== undefined
            ? `Old attachment text: ${text(value.attachment_type)}.`
            : ""}{" "}
          Enter verified values in the new fields separately.
        </p>
      )}
      {filter &&
        ["hours_min", "hours_max", "brand", "attachment_type"].some(
          (key) => value[key] !== undefined,
        ) && (
          <p className="col-span-full text-xs text-muted-foreground">
            Legacy equipment filters remain active and unchanged. Remove their filter chips to clear
            them; they are not the new capacity, hours, brand or attachment filters.
          </p>
        )}
    </>
  );
}
