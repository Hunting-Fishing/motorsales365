import { describe, it, expect, vi } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import type React from "react";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, search, children, ...rest }: React.PropsWithChildren<{ to: string; search?: Record<string, string> }>) => (
    <a href={`${to}${search ? `?${new URLSearchParams(search as Record<string, string>).toString()}` : ""}`} {...rest}>{children}</a>
  ),
}));

import { ReferenceProductCard, REFERENCE_ONLY_LABEL } from "@/components/parts/reference-product-card";
import { OfferComparison } from "@/components/parts/offer-comparison";
import { SupplierChecklist } from "@/components/parts/supplier-checklist";
import { REFERENCE_PRODUCTS, searchReferenceProducts } from "@/data/parts-reference-products";
import { buildDemoOffers, DEMO_BUYER } from "@/data/parts-supplier-demo";
import { checklistFor } from "@/data/supplier-requirements";

const NOW = new Date("2026-12-30T12:00:00Z");

describe("reference product cards are not saleable", () => {
  it("contains exactly the eight approved identities", () => {
    expect(REFERENCE_PRODUCTS.map((p) => `${p.brand} ${p.mpn}`)).toEqual([
      "DENSO K16R-U11", "Bosch 0242235914", "NGK CR7HSA", "NGK CR8E",
      "Donaldson P550008", "Donaldson P550588", "Bosch Professional 06012271K2", "STANLEY STMT71648",
    ]);
    for (const p of REFERENCE_PRODUCTS) expect(p.sourceUrls.every((u) => u.startsWith("https://"))).toBe(true);
  });
  it.each(REFERENCE_PRODUCTS.map((p) => [p.mpn, p] as const))("%s card shows reference label, unknown price/stock/ETA and no cart", (_mpn, p) => {
    render(<ReferenceProductCard product={p} />);
    const card = screen.getByTestId("reference-card");
    expect(within(card).getByText(REFERENCE_ONLY_LABEL)).toBeTruthy();
    expect(within(card).getAllByText("Unknown")).toHaveLength(3);
    expect(card.textContent).not.toMatch(/add to cart|buy now|₱|\bPHP\b/i);
    expect(within(card).getByText("Illustration")).toBeTruthy();
    expect(card.querySelector("img")).toBeNull();
    const cta = within(card).getByText("Request this part from suppliers").closest("a")!;
    expect(cta.getAttribute("href")).toContain("/wanted-parts/new");
    expect(cta.getAttribute("href")).toContain(encodeURIComponent(p.mpn).replace(/%20/g, "+"));
  });
  it("searches by MPN ignoring case and punctuation, and by brand", () => {
    expect(searchReferenceProducts("k16ru11").map((p) => p.mpn)).toEqual(["K16R-U11"]);
    expect(searchReferenceProducts("ngk").map((p) => p.mpn)).toEqual(["CR7HSA", "CR8E"]);
    expect(searchReferenceProducts("nothing-like-this")).toEqual([]);
  });
});

describe("offer comparison (synthetic demo)", () => {
  const offers = buildDemoOffers(NOW);
  const renderDemo = () => render(
    <OfferComparison offers={offers} now={NOW} buyerCountry="PH" origin={DEMO_BUYER.point} synthetic preferredCurrency="PHP" />,
  );
  it("keeps JPY separate from PHP and never converts", () => {
    renderDemo();
    expect(screen.getByText(/Prices in PHP/)).toBeTruthy();
    expect(screen.getByText(/Prices in JPY/)).toBeTruthy();
  });
  it("shows unknown distance for the location without coordinates (never 0 km)", () => {
    renderDemo();
    const c = document.querySelector('[data-offer-id="demo-c"]')!;
    expect(c.textContent).toContain("Distance unknown");
    expect(document.body.textContent).not.toMatch(/≈ 0(\.0)? km/);
  });
  it("labels unknown shipping as quote required and overseas stock distinctly", () => {
    renderDemo();
    const d = document.querySelector('[data-offer-id="demo-d"]')!;
    expect(d.textContent).toContain("Overseas stock");
    expect(d.textContent).toContain("quote required");
    expect(d.textContent).toMatch(/not delivery time/);
  });
  it("delivered sort ranks quoted offers before unquoted ones", () => {
    renderDemo();
    fireEvent.change(screen.getByLabelText("Sort offers"), { target: { value: "delivered" } });
    const ids = [...document.querySelectorAll("[data-offer-id]")].map((n) => n.getAttribute("data-offer-id"));
    expect(ids.slice(0, 3)).toEqual(["demo-a", "demo-b", "demo-c"]);
  });
  it("quantity changes flag insufficient stock and stale counts", () => {
    renderDemo();
    fireEvent.change(screen.getByLabelText("Quantity"), { target: { value: "20" } });
    const a = document.querySelector('[data-offer-id="demo-a"]')!;
    expect(a.textContent).toContain("Not enough stock for this quantity");
    const c = document.querySelector('[data-offer-id="demo-c"]')!;
    expect(c.textContent).toContain("stale");
  });
  it("marks every demo row as synthetic", () => {
    renderDemo();
    expect(screen.getAllByText("Synthetic")).toHaveLength(4);
  });
});

describe("supplier checklist", () => {
  it("shows the Philippine document checklist only for PH entities", () => {
    expect(checklistFor("PH").localTitle).toBe("Philippine entity documents");
    for (const c of ["CN", "JP", "TW", "US", "OTHER"]) {
      expect(checklistFor(c).local.join(" ")).not.toMatch(/BIR|DTI|Mayor/);
    }
    render(<SupplierChecklist />);
    expect(screen.getByTestId("local-checklist-title").textContent).toBe("Philippine entity documents");
    fireEvent.change(screen.getByLabelText("Business registration country"), { target: { value: "JP" } });
    expect(screen.getByTestId("local-checklist-title").textContent).toBe("International supplier requirements");
    expect(document.body.textContent).not.toMatch(/guaranteed|automatic approval/i);
  });
});
