import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { FEATURES, MODULES, type Feature, type FeatureStatus } from "@/data/features-catalog";
import { getFeatureCatalogueSummary } from "@/lib/feature-catalogue-summary";
import { BenefitsGrid } from "@/components/franchise/benefits-grid";
import { FranchiseFaq } from "@/components/franchise/franchise-faq";
import { TierCompareTable } from "@/components/franchise/tier-compare-table";
import type { FranchiseTier } from "@/lib/franchise.functions";
import { Route } from "./features";

type ScreenshotProps = { featureId: string; route: string; label: string; latest: unknown };
const state = vi.hoisted(() => ({
  loaderData: { screenshots: {} },
  latest: vi.fn(() => {
    throw new Error("Unexpected screenshot transport invocation");
  }),
  screenshot: vi.fn<(props: ScreenshotProps) => void>(),
  observe: vi.fn(),
  disconnect: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useLoaderData: () => state.loaderData }),
  Link: ({
    to,
    children,
    ...props
  }: React.PropsWithChildren<
    { to: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">
  >) => (
    <a {...props} href={to}>
      {children}
    </a>
  ),
}));
// Entire server/screenshot modules are replaced: no provider, SDK, Auth,
// screenshot history/capture/image or loader transport executes in these tests.
vi.mock("@/lib/feature-screenshots.functions", () => ({
  listLatestFeatureScreenshots: state.latest,
}));
vi.mock("@/components/features/feature-screenshot", () => ({
  FeatureScreenshot: (props: ScreenshotProps) => {
    state.screenshot(props);
    return <div data-testid="synthetic-feature-screenshot" data-route={props.route} />;
  },
}));
vi.mock("@/components/features/comparison-table", () => ({
  ComparisonTable: () => <div data-testid="unrelated-comparison-boundary" />,
}));

const Page = Route.options.component as React.ComponentType;
const statuses = ["live", "beta", "new", "roadmap"] as const;
const expectedCounts: Record<FeatureStatus, number> = { live: 91, beta: 9, new: 4, roadmap: 12 };
const statusLabels: Record<FeatureStatus, string> = {
  live: "Live",
  beta: "Beta",
  new: "New",
  roadmap: "Roadmap",
};
const explanation =
  "Counts use declared capability IDs within each stated label. Multiple articles can share one count; labels are not verified release availability. Beta and New are separate from Live.";
const firstById = new Map<string, Feature>();
for (const entry of FEATURES) if (!firstById.has(entry.id)) firstById.set(entry.id, entry);
const unique = Array.from(firstById.values());

function cloneFeature(patch: Partial<Feature> = {}): Feature {
  const source = FEATURES[0];
  return {
    ...source,
    whyUseful: [...source.whyUseful],
    vsCompetition: [...source.vsCompetition],
    ...patch,
  };
}
function emptyCounts(): Record<FeatureStatus, number> {
  return { live: 0, beta: 0, new: 0, roadmap: 0 };
}
function globalPills() {
  for (const status of statuses) {
    expect(
      screen.getByText(`${expectedCounts[status]} labelled ${statusLabels[status]}`),
    ).toBeInTheDocument();
  }
  expect(screen.getByText(explanation)).toBeInTheDocument();
  expect(screen.queryByText(/^\d+ live features$/)).not.toBeInTheDocument();
}
function expectedSearch(query: string, source = unique) {
  const needle = query.trim().toLowerCase();
  return source.filter((entry) =>
    [entry.name, entry.pitch, entry.howItWorks, ...entry.whyUseful, ...entry.vsCompetition]
      .join(" ")
      .toLowerCase()
      .includes(needle),
  );
}
function expectRendered(expected: Feature[]) {
  const active = expected.filter((entry) => entry.status !== "roadmap");
  const rows = Array.from(document.querySelectorAll<HTMLElement>('[class~="group/row"]'));
  expect(rows.map((row) => row.id).sort()).toEqual(active.map((entry) => entry.id).sort());
  expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length);
  for (const mod of MODULES) {
    const matching = active.filter((entry) => entry.module === mod.id);
    const section = document.querySelector<HTMLElement>(`section[id="${mod.id}"]`);
    if (matching.length === 0) expect(section).toBeNull();
    else {
      expect(section).not.toBeNull();
      if (!section) throw new Error("Missing actual module section");
      expect(section.querySelectorAll('[class~="group/row"]')).toHaveLength(matching.length);
      const heading = within(section).getByRole("heading", { level: 2 });
      expect(heading).toHaveTextContent(mod.label);
      const capabilityCount = new Set(matching.map((entry) => entry.capabilityId ?? entry.id)).size;
      expect(heading).toHaveTextContent(
        new RegExp(
          `·\\s*${capabilityCount} ${capabilityCount === 1 ? "capability" : "capabilities"}`,
        ),
      );
    }
  }
  const roadmap = expected.filter((entry) => entry.status === "roadmap");
  const heading = screen.queryByRole("heading", { name: "Upcoming features", level: 2 });
  if (roadmap.length === 0) expect(heading).not.toBeInTheDocument();
  else {
    expect(heading).toBeInTheDocument();
    const section = heading?.closest("section");
    if (!section) throw new Error("Missing actual roadmap section");
    const cards = within(section).getAllByRole("heading", { level: 3 });
    expect(cards.map((card) => card.textContent)).toEqual(roadmap.map((entry) => entry.name));
    for (const card of cards) {
      if (!card.parentElement) throw new Error("Missing actual roadmap card");
      expect(within(card.parentElement).getByText("Roadmap")).toBeInTheDocument();
    }
  }
}
function search(value: string) {
  fireEvent.change(screen.getByPlaceholderText("Search 30+ features…"), { target: { value } });
}

beforeEach(() => {
  state.latest.mockClear();
  state.screenshot.mockReset();
  state.observe.mockReset();
  state.disconnect.mockReset();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe(target: Element) {
        state.observe(target);
      }
      unobserve() {}
      disconnect() {
        state.disconnect();
      }
    },
  );
});
afterEach(() => {
  cleanup();
  try {
    expect(state.latest).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  }
});

// Actual helper/catalogue/page/ModuleSection/FeatureRow/StatusBadge and installed
// UI execute. Only four tests mount a page; pure fixtures handle other vectors.
// Counts describe stated labels for declared capability identities, not verified
// unique workflows, release availability, permissions, screenshot/clipboard behavior,
// destination services, Auth/provider/browser/device or complete A15 acceptance.
describe("feature catalogue summary", () => {
  it("counts declared capability labels and keeps the first rm-loans object/copy without mutating raw data", () => {
    const refs = [...FEATURES];
    const snapshot = FEATURES.map((entry) => ({
      ...entry,
      whyUseful: [...entry.whyUseful],
      vsCompetition: [...entry.vsCompetition],
    }));
    const result = getFeatureCatalogueSummary(FEATURES);
    expect(result.counts).toEqual(expectedCounts);
    expect(Object.values(result.counts).reduce((sum, count) => sum + count, 0)).toBe(116);
    expect(result.features).toHaveLength(120);
    expect(result.features.map((entry) => entry.id)).toEqual(unique.map((entry) => entry.id));
    const loans = FEATURES.filter((entry) => entry.id === "rm-loans");
    expect(loans).toHaveLength(2);
    expect(loans.map((entry) => entry.name)).toEqual([
      "Loan & financing match",
      "Pre-qualify for car loans in-app",
    ]);
    const retained = result.features.filter((entry) => entry.id === "rm-loans");
    expect(retained).toHaveLength(1);
    expect(retained[0]).toBe(loans[0]);
    expect(retained[0].pitch).toBe(loans[0].pitch);
    expect(result.features.find((entry) => entry.id === "shared-crm")?.status).toBe("roadmap");
    expect(result.features.find((entry) => entry.id === "rm-service-history-api")?.status).toBe(
      "roadmap",
    );
    expect(FEATURES).toEqual(snapshot);
    FEATURES.forEach((entry, index) => expect(entry).toBe(refs[index]));
  });

  it("deduplicates frozen input stably by first object even when a later duplicate has a conflicting status/copy", () => {
    const first = Object.freeze(
      cloneFeature({ id: "synthetic-repeated", name: "First copy", status: "beta" }),
    );
    const later = Object.freeze(
      cloneFeature({ id: "synthetic-repeated", name: "Later copy", status: "live" }),
    );
    const next = Object.freeze(cloneFeature({ id: "synthetic-next", status: "new" }));
    const roadmap = Object.freeze(cloneFeature({ id: "synthetic-roadmap", status: "roadmap" }));
    const input = Object.freeze([first, next, later, roadmap, first]);
    const result = getFeatureCatalogueSummary(input);
    expect(result.features).toEqual([first, next, roadmap]);
    expect(result.features[0]).toBe(first);
    expect(result.features[1]).toBe(next);
    expect(result.features[2]).toBe(roadmap);
    expect(result.counts).toEqual({ live: 0, beta: 1, new: 1, roadmap: 1 });
    expect(input).toEqual([first, next, later, roadmap, first]);
    expect(first.name).toBe("First copy");
    expect(later.name).toBe("Later copy");
    expect(first.status).toBe("beta");
    expect(later.status).toBe("live");
  });

  it("returns every status bucket as zero for an empty frozen catalogue", () => {
    expect(getFeatureCatalogueSummary(Object.freeze([]))).toEqual({
      features: [],
      counts: emptyCounts(),
      capabilityCount: 0,
    });
  });

  it("uses exact IDs without trimming, case folding or semantic-name deduplication", () => {
    const first = cloneFeature({
      id: "synthetic-id",
      name: "Same capability words",
      status: "live",
    });
    const spaced = cloneFeature({ id: " synthetic-id ", name: first.name, status: "live" });
    const uppercase = cloneFeature({ id: "SYNTHETIC-ID", name: first.name, status: "live" });
    const duplicate = cloneFeature({ id: first.id, status: "roadmap" });
    const result = getFeatureCatalogueSummary(Object.freeze([first, spaced, uppercase, duplicate]));
    expect(result.features).toEqual([first, spaced, uppercase]);
    expect(result.counts).toEqual({ live: 3, beta: 0, new: 0, roadmap: 0 });
  });

  it.each(statuses)(
    "counts %s only in its stated bucket, never as a synonym for Live",
    (status) => {
      const input = Object.freeze([
        Object.freeze(cloneFeature({ id: `synthetic-${status}`, status })),
      ]);
      expect(getFeatureCatalogueSummary(input).counts).toEqual({ ...emptyCounts(), [status]: 1 });
    },
  );
});

describe("actual feature catalogue labels and filtering", () => {
  it("renders honest global pills and the first duplicate-ID roadmap card only once", () => {
    render(<Page />);
    globalPills();
    expectRendered(unique);
    expect(
      screen.getAllByRole("heading", { name: "Loan & financing match", level: 3 }),
    ).toHaveLength(1);
    expect(screen.getByText("Pre-qualify with partner banks in-app.")).toBeInTheDocument();
    expect(screen.queryByText("Pre-qualify for car loans in-app")).not.toBeInTheDocument();
    expect(state.observe).toHaveBeenCalled();
  });

  it("filters all four exact statuses and badges without changing any global count pill", () => {
    render(<Page />);
    for (const status of statuses) {
      fireEvent.click(screen.getByRole("button", { name: statusLabels[status] }));
      const expected = unique.filter((entry) => entry.status === status);
      expectRendered(expected);
      globalPills();
      for (const entry of expected.filter((item) => item.status !== "roadmap")) {
        const row = document.getElementById(entry.id);
        if (!row) throw new Error("Missing actual filtered FeatureRow");
        expect(within(row).getByText(statusLabels[status])).toBeInTheDocument();
        if (status === "new" || status === "beta") {
          expect(within(row).queryByText("Live")).not.toBeInTheDocument();
        }
      }
      if (status === "roadmap") {
        search("history");
        expectRendered(expectedSearch("history", expected));
        for (const id of ["shared-crm", "rm-service-history-api"]) {
          const entry = unique.find((feature) => feature.id === id);
          if (!entry) throw new Error("Missing actual history roadmap feature");
          const heading = screen.getByRole("heading", { name: entry.name, level: 3 });
          if (!heading.parentElement) throw new Error("Missing actual history roadmap card");
          expect(within(heading.parentElement).getByText("Roadmap")).toBeInTheDocument();
          if (id === "shared-crm") {
            expect(
              within(heading.parentElement).getByText(/not yet available/),
            ).toBeInTheDocument();
          }
        }
        globalPills();
        fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
      }
    }
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    expectRendered(unique);
    globalPills();
  });

  it("preserves case/whitespace search, module union toggles, empty/reset and clear-search behavior with global counts", () => {
    render(<Page />);
    const nameSearch = "  SAVED SEARCHES  ";
    search(nameSearch);
    expectRendered(expectedSearch(nameSearch));
    globalPills();
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expectRendered(unique);
    const benefitSearch = "zero manual reminder work";
    search(benefitSearch);
    expectRendered(expectedSearch(benefitSearch));
    globalPills();
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    const learning = MODULES.find((entry) => entry.id === "learning");
    const marketplace = MODULES.find((entry) => entry.id === "marketplace");
    if (!learning || !marketplace) throw new Error("Missing actual module fixture");
    fireEvent.click(screen.getByRole("button", { name: learning.label }));
    expectRendered(unique.filter((entry) => entry.module === "learning"));
    fireEvent.click(screen.getByRole("button", { name: marketplace.label }));
    expectRendered(
      unique.filter((entry) => entry.module === "learning" || entry.module === "marketplace"),
    );
    fireEvent.click(screen.getByRole("button", { name: learning.label }));
    expectRendered(unique.filter((entry) => entry.module === "marketplace"));
    fireEvent.click(screen.getByRole("button", { name: "Beta" }));
    search("SYNTHETIC-NO-CATALOGUE-MATCH-098761");
    expectRendered([]);
    expect(screen.getByRole("heading", { name: "No features match" })).toBeInTheDocument();
    globalPills();
    fireEvent.click(screen.getByRole("button", { name: "Reset filters" }));
    expect(screen.getByPlaceholderText("Search 30+ features…")).toHaveValue("");
    expect(screen.getByRole("button", { name: "All" })).toHaveClass("bg-primary");
    expect(screen.queryByRole("button", { name: "Reset" })).not.toBeInTheDocument();
    expectRendered(unique);
    globalPills();
  });

  it("keeps actual ModuleSection and FeatureRow navigation and screenshot arguments after deduplicated search", async () => {
    render(<Page />);
    search("Service-reminder automation");
    const expected = expectedSearch("Service-reminder automation");
    expectRendered(expected);
    const automation = unique.find((entry) => entry.id === "automation");
    if (!automation) throw new Error("Missing actual automation feature");
    const row = document.getElementById(automation.id);
    if (!row) throw new Error("Missing actual automation row");
    fireEvent.click(within(row).getByRole("button"));
    expect(
      await within(row).findByRole("link", { name: `Open ${automation.name}` }),
    ).toHaveAttribute("href", "/workspace/automation");
    const newTab = within(row).getByRole("link", { name: "New tab" });
    expect(newTab).toHaveAttribute("href", "/workspace/automation");
    expect(newTab).toHaveAttribute("target", "_blank");
    expect(newTab).toHaveAttribute("rel", "noopener");
    expect(state.screenshot).toHaveBeenLastCalledWith({
      featureId: "automation",
      route: "/workspace/automation",
      label: automation.name,
      latest: null,
    });
    expect(within(row).getByRole("button", { name: "Copy link" })).toBeInTheDocument();
    globalPills();
  });
});

describe("actual franchise shared-CRM availability wording", () => {
  it("keeps the benefits grid while describing shared customer CRM as planned and unavailable", () => {
    render(<BenefitsGrid />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(4);
    const heading = screen.getByRole("heading", {
      name: "Shared customer CRM — planned",
      level: 3,
    });
    if (!heading.parentElement) throw new Error("Missing actual CRM benefit card");
    expect(
      within(heading.parentElement).getByText(
        "Planned: a consent-based profile across partner shops, including service history, quotes, and notes. This cross-shop workflow is not yet available.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Shared customer CRM", level: 3 }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Parts pricing & network stock", level: 3 }),
    ).toBeInTheDocument();
  });

  it("opens the actual CRM FAQ with not-yet, consent/revocation and narrower-workflow distinctions", async () => {
    render(<FranchiseFaq />);
    const question = screen.getByRole("button", { name: "Is shared customer CRM available?" });
    expect(question).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(question);
    expect(question).toHaveAttribute("aria-expanded", "true");
    expect(
      await screen.findByText(
        "Not yet. Cross-shop CRM is planned: customer consent and revocation must govern sharing of service history, quotes, and notes across partner shops. Current shop-scoped customer records and owner-shared vehicle summaries are separate, narrower workflows.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Are there fees?" })).toBeInTheDocument();
  });

  it("shows Planned rather than an availability check for a CRM-included tier and retains the false-tier X", () => {
    const included: FranchiseTier = {
      id: "synthetic-planned-crm-tier",
      slug: "partner",
      name: "Synthetic partner",
      tagline: "Synthetic tier fixture",
      monthly_fee_cents: 10000,
      setup_fee_cents: 0,
      parts_discount_bps: 500,
      ad_discount_bps: 250,
      includes_shop_manager: true,
      includes_inventory: true,
      includes_shared_crm: true,
      branding_rights: "Synthetic brand terms",
      features: [],
      is_active: true,
      sort_order: 1,
    };
    const excluded: FranchiseTier = {
      ...included,
      id: "synthetic-no-crm-tier",
      slug: "synthetic-basic",
      name: "Synthetic basic",
      includes_shop_manager: false,
      includes_inventory: false,
      includes_shared_crm: false,
      sort_order: 2,
    };
    render(<TierCompareTable tiers={[included, excluded]} />);
    const row = screen.getByRole("row", { name: /Shared customer CRM/ });
    const cells = within(row).getAllByRole("cell");
    expect(cells).toHaveLength(3);
    expect(cells[1]).toHaveTextContent("Planned");
    expect(cells[1].querySelector("svg")).toBeNull();
    expect(within(cells[2]).queryByText("Planned")).not.toBeInTheDocument();
    expect(cells[2].querySelector("svg")).toHaveClass("lucide-x");
    const software = screen.getByRole("row", { name: /Shop Manager software/ });
    expect(within(software).getAllByRole("cell")[1].querySelector("svg")).toHaveClass(
      "lucide-check",
    );
    expect(screen.getByRole("columnheader", { name: /Synthetic partner/ })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /Synthetic basic/ })).toBeInTheDocument();
  });
});
