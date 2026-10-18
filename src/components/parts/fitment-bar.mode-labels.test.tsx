import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { FitmentBar } from "./fitment-bar";

type Ymm = { make: string; model: string; year: string };
const modeNames = ["By Vehicle", "By VIN", "Part number"] as const;
type ModeName = (typeof modeNames)[number];
const state = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => state.navigate }));

const storageKey = "365_parts_ymm";
const vinPlaceholder = "Enter 17-character VIN";
const pnPlaceholder = "OEM or aftermarket part number (e.g. 90915-YZZD4)";
let precedingStorage: string | null = null;

function hideResponsiveLabels() {
  for (const name of modeNames) {
    const span = screen.getByText(name, { selector: "span" });
    const button = span.closest("button");
    expect(button).not.toBeNull();
    expect(span).toHaveClass("hidden", "sm:inline");
    // Model the label-unavailable condition directly. jsdom does not prove
    // Tailwind media-query application, a real mobile viewport or layout.
    span.style.display = "none";
    expect(span).toHaveStyle({ display: "none" });
    expect(span).not.toBeVisible();
    expect(button).toHaveAttribute("aria-label", name);
    expect(button).toHaveAccessibleName(name);
    expect(screen.getByRole("button", { name })).toBe(button);
  }
}
function show() {
  const onContextChange = vi.fn<(context: Ymm) => void>();
  const view = render(<FitmentBar onContextChange={onContextChange} />);
  hideResponsiveLabels();
  return { ...view, onContextChange };
}
function chooseMode(name: ModeName) {
  fireEvent.click(screen.getByRole("button", { name }));
  for (const candidate of modeNames) {
    const button = screen.getByRole("button", { name: candidate });
    expect(button).toHaveAccessibleName(candidate);
    expect(button).toHaveAttribute("aria-label", candidate);
    expect(button).toHaveAttribute("aria-pressed", candidate === name ? "true" : "false");
    const span = button.querySelector("span");
    expect(span).not.toBeNull();
    expect(span).toHaveStyle({ display: "none" });
    expect(span).not.toBeVisible();
  }
}
function selectVehicle() {
  const context = { make: "Toyota", model: "Vios", year: "2023" };
  fireEvent.change(screen.getByRole("combobox", { name: "Year" }), {
    target: { value: context.year },
  });
  fireEvent.change(screen.getByRole("combobox", { name: "Make" }), {
    target: { value: context.make },
  });
  fireEvent.change(screen.getByRole("combobox", { name: "Model" }), {
    target: { value: context.model },
  });
  return context;
}

beforeEach(() => {
  precedingStorage = sessionStorage.getItem(storageKey);
  sessionStorage.removeItem(storageKey);
  state.navigate.mockReset();
});
afterEach(() => {
  cleanup();
  if (precedingStorage === null) sessionStorage.removeItem(storageKey);
  else sessionStorage.setItem(storageKey, precedingStorage);
  vi.restoreAllMocks();
});

// Actual FitmentBar, vehicle data, native buttons/selects, Button, Input and
// synthetic-DOM sessionStorage execute; only useNavigate is mocked. Hidden
// label spans are asserted explicitly, not inferred from class names alone.
// No actual CSS breakpoint/browser/device/decoder/fitment or full-A16 proof,
// nor a once-only callback/StrictMode contract, follows from this cohort.
describe("FitmentBar mode names with responsive label text hidden", () => {
  it("gives all three mode buttons their exact existing explicit accessible names", () => {
    show();
    expect(
      screen.getAllByRole("button", { name: /^(By Vehicle|By VIN|Part number)$/ }),
    ).toHaveLength(3);
    for (const name of modeNames) {
      const button = screen.getByRole("button", { name });
      expect(button).toHaveAttribute("type", "button");
      expect(button).toHaveAttribute("aria-label", name);
      expect(button).toHaveAccessibleName(name);
      expect(button).toHaveAttribute("aria-pressed", name === "By Vehicle" ? "true" : "false");
    }
    expect(screen.getByRole("combobox", { name: "Year" })).toBeInTheDocument();
    expect(state.navigate).not.toHaveBeenCalled();
  });

  it.each(modeNames)(
    "activates %s by its explicit name and keeps a single pressed mode",
    (name) => {
      show();
      chooseMode(name === "Part number" ? "By VIN" : "Part number");
      chooseMode(name);
      if (name === "By Vehicle") {
        expect(screen.getAllByRole("combobox")).toHaveLength(3);
        expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
        expect(screen.queryByPlaceholderText(vinPlaceholder)).not.toBeInTheDocument();
        expect(screen.queryByPlaceholderText(pnPlaceholder)).not.toBeInTheDocument();
      } else if (name === "By VIN") {
        expect(screen.getByPlaceholderText(vinPlaceholder)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Decode VIN" })).toBeInTheDocument();
        expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
        expect(screen.queryByPlaceholderText(pnPlaceholder)).not.toBeInTheDocument();
      } else {
        expect(screen.getByPlaceholderText(pnPlaceholder)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Find part" })).toBeInTheDocument();
        expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
        expect(screen.queryByPlaceholderText(vinPlaceholder)).not.toBeInTheDocument();
      }
      expect(state.navigate).not.toHaveBeenCalled();
      expect(sessionStorage.getItem(storageKey)).toBeNull();
    },
  );

  it("retains all mode drafts and existing string-YMM callback/storage and numeric navigation", () => {
    const view = show();
    const context = selectVehicle();
    expect(view.onContextChange).toHaveBeenLastCalledWith(context);
    const stored = JSON.stringify(context);
    expect(sessionStorage.getItem(storageKey)).toBe(stored);
    chooseMode("By VIN");
    fireEvent.change(screen.getByPlaceholderText(vinPlaceholder), {
      target: { value: " ab12-xy " },
    });
    chooseMode("Part number");
    fireEvent.change(screen.getByPlaceholderText(pnPlaceholder), {
      target: { value: " raw-Abc123 " },
    });
    chooseMode("By Vehicle");
    expect(screen.getByRole("combobox", { name: "Year" })).toHaveValue("2023");
    expect(screen.getByRole("combobox", { name: "Make" })).toHaveValue("Toyota");
    expect(screen.getByRole("combobox", { name: "Model" })).toHaveValue("Vios");
    expect(view.onContextChange).toHaveBeenLastCalledWith(context);
    expect(sessionStorage.getItem(storageKey)).toBe(stored);
    expect(state.navigate).not.toHaveBeenCalled();
    chooseMode("By VIN");
    expect(screen.getByPlaceholderText(vinPlaceholder)).toHaveValue(" ab12-xy ");
    chooseMode("Part number");
    expect(screen.getByPlaceholderText(pnPlaceholder)).toHaveValue(" raw-Abc123 ");
    chooseMode("By Vehicle");
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(state.navigate).toHaveBeenLastCalledWith({
      to: "/parts/search",
      search: { mk: "Toyota", md: "Vios", yr: 2023 },
    });
    expect(sessionStorage.getItem(storageKey)).toBe(stored);
    expect(view.onContextChange).toHaveBeenLastCalledWith(context);
  });

  it.each(["button", "Enter"] as const)(
    "preserves VIN trim/uppercase through %s after activating its hidden-text named mode",
    (method) => {
      show();
      chooseMode("By VIN");
      const input = screen.getByPlaceholderText(vinPlaceholder);
      fireEvent.change(input, { target: { value: " ab12-xy " } });
      if (method === "button") fireEvent.click(screen.getByRole("button", { name: "Decode VIN" }));
      else fireEvent.keyDown(input, { key: "Enter" });
      expect(state.navigate).toHaveBeenLastCalledWith({
        to: "/parts/search",
        search: { vin: "AB12-XY" },
      });
      expect(input).toHaveValue(" ab12-xy ");
      expect(sessionStorage.getItem(storageKey)).toBeNull();
    },
  );

  it.each(["button", "Enter"] as const)(
    "preserves part-number trim/case through %s after activating its hidden-text named mode",
    (method) => {
      show();
      chooseMode("Part number");
      const input = screen.getByPlaceholderText(pnPlaceholder);
      fireEvent.change(input, { target: { value: "  raw-Abc123  " } });
      if (method === "button") fireEvent.click(screen.getByRole("button", { name: "Find part" }));
      else fireEvent.keyDown(input, { key: "Enter" });
      expect(state.navigate).toHaveBeenLastCalledWith({
        to: "/parts/search",
        search: { q: "raw-Abc123" },
      });
      expect(input).toHaveValue("  raw-Abc123  ");
      expect(sessionStorage.getItem(storageKey)).toBeNull();
    },
  );
});
