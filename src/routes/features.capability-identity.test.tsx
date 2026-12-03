import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { FEATURES, MODULES, type Feature } from "@/data/features-catalog";
import { getFeatureCatalogueSummary } from "@/lib/feature-catalogue-summary";
import { ModuleSection } from "@/components/features/module-section";
import { Route } from "./features";

type ScreenshotProps = { featureId: string; route: string; label: string; latest: unknown };
const state = vi.hoisted(() => ({
  loaderData: { screenshots: {} },
  latest: vi.fn(() => {
    throw new Error("Unexpected screenshot transport invocation");
  }),
  screenshot: vi.fn<(props: ScreenshotProps) => void>(),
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
vi.mock("@/lib/feature-screenshots.functions", () => ({
  listLatestFeatureScreenshots: state.latest,
}));
vi.mock("@/components/features/feature-screenshot", () => ({
  FeatureScreenshot: (props: ScreenshotProps) => {
    state.screenshot(props);
    return <div data-testid="synthetic-capability-screenshot" data-route={props.route} />;
  },
}));
vi.mock("@/components/features/comparison-table", () => ({
  ComparisonTable: () => <div data-testid="unrelated-comparison-boundary" />,
}));

const Page = Route.options.component as React.ComponentType;
const aliases = [
  { article: "slug-redirects", canonical: "slug-history" },
  { article: "network-inquiries", canonical: "inquiry-lifecycle" },
  { article: "rm-live-auctions", canonical: "rm-auctions" },
  { article: "rm-vehicle-history", canonical: "rm-vhistory" },
] as const;
const qualifier =
  "Counts use declared capability IDs within each stated label. Multiple articles can share one count; labels are not verified release availability. Beta and New are separate from Live.";
const firstById = new Map<string, Feature>();
for (const entry of FEATURES) if (!firstById.has(entry.id)) firstById.set(entry.id, entry);
const articles = Array.from(firstById.values());

function article(id: string) {
  const result = articles.find((entry) => entry.id === id);
  if (!result) throw new Error(`Missing actual catalogue article: ${id}`);
  return result;
}
function fixture(patch: Partial<Feature>): Feature {
  const template = FEATURES[0];
  return {
    ...template,
    capabilityId: undefined,
    whyUseful: [...template.whyUseful],
    vsCompetition: [...template.vsCompetition],
    ...patch,
  };
}
function capabilityCount(entries: readonly Feature[]) {
  return new Set(entries.map((entry) => entry.capabilityId ?? entry.id)).size;
}
function pills() {
  for (const text of [
    "91 labelled Live",
    "9 labelled Beta",
    "4 labelled New",
    "12 labelled Roadmap",
  ]) {
    expect(screen.getByText(text)).toBeInTheDocument();
  }
  expect(screen.getByText(qualifier)).toBeInTheDocument();
}
function renderedArticles(expected: Feature[]) {
  const current = Array.from(document.querySelectorAll<HTMLElement>('[class~="group/row"]'));
  const ordinary = expected.filter((entry) => entry.status !== "roadmap");
  expect(current.map((row) => row.id).sort()).toEqual(ordinary.map((entry) => entry.id).sort());
  for (const entry of ordinary) {
    const row = document.getElementById(entry.id);
    expect(row).toHaveTextContent(entry.name);
    expect(row).toHaveTextContent(entry.pitch);
  }
  const roadmap = expected.filter((entry) => entry.status === "roadmap");
  const heading = screen.queryByRole("heading", { name: "Upcoming features", level: 2 });
  if (!roadmap.length) expect(heading).not.toBeInTheDocument();
  else {
    const section = heading?.closest("section");
    if (!section) throw new Error("Missing actual roadmap section");
    const cards = within(section).getAllByRole("heading", { level: 3 });
    expect(cards.map((card) => card.textContent)).toEqual(roadmap.map((entry) => entry.name));
    cards.forEach((card, index) => {
      expect(card.parentElement).toHaveTextContent(roadmap[index].pitch);
      expect(card.parentElement).toHaveTextContent(roadmap[index].howItWorks);
    });
    const count = capabilityCount(roadmap);
    expect(
      within(section).getByText(
        `${count} ${count === 1 ? "capability" : "capabilities"} on the roadmap.`,
      ),
    ).toBeInTheDocument();
  }
}

beforeEach(() => {
  state.latest.mockClear();
  state.screenshot.mockReset();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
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

// Actual helper/catalogue/route/ModuleSection/FeatureRow/installed UI execute;
// only router and complete screenshot/transport/comparison boundaries are fake.
// This tests explicit metadata, not inferred semantic equivalence, release
// availability, status conflict resolution, destination/clipboard/screenshot
// services, SDK/Auth/provider/browser/native behavior or full A15 acceptance.
describe("declared catalogue capability identity", () => {
  it.each(aliases)(
    "binds $article only to its reviewed existing same-module/status canonical $canonical",
    ({ article: id, canonical }) => {
      const alias = article(id);
      const target = article(canonical);
      expect(alias.capabilityId).toBe(canonical);
      expect(alias.id).not.toBe(target.id);
      expect(alias.module).toBe(target.module);
      expect(alias.status).toBe(target.status);
      expect(target.capabilityId).toBeUndefined();
      expect(target.id.trim()).not.toBe("");
    },
  );

  it("retains all raw/article identities, copy and routes while only four declared aliases reduce the current count", () => {
    const refs = [...FEATURES];
    const snapshot = FEATURES.map((entry) => ({
      ...entry,
      whyUseful: [...entry.whyUseful],
      vsCompetition: [...entry.vsCompetition],
    }));
    const result = getFeatureCatalogueSummary(FEATURES);
    expect(FEATURES).toHaveLength(121);
    expect(result.features).toHaveLength(120);
    expect(result.features).toEqual(articles);
    result.features.forEach((entry, index) => expect(entry).toBe(articles[index]));
    expect(result.counts).toEqual({ live: 91, beta: 9, new: 4, roadmap: 12 });
    expect(result.capabilityCount).toBe(116);
    expect(
      result.features
        .filter((entry) => entry.capabilityId !== undefined)
        .map((entry) => ({ article: entry.id, canonical: entry.capabilityId })),
    ).toEqual(aliases);
    expect(FEATURES).toEqual(snapshot);
    FEATURES.forEach((entry, index) => expect(entry).toBe(refs[index]));
  });

  it.each(["canonical first", "alias first"] as const)(
    "counts one declared capability with %s without reordering or replacing either article",
    (order) => {
      const canonical = Object.freeze(
        fixture({ id: "synthetic-canonical", name: "Canonical copy", status: "live" }),
      );
      const alias = Object.freeze(
        fixture({
          id: "synthetic-alias",
          capabilityId: canonical.id,
          name: "Alias copy",
          status: "live",
        }),
      );
      const input = Object.freeze(
        order === "canonical first" ? [canonical, alias] : [alias, canonical],
      );
      const result = getFeatureCatalogueSummary(input);
      expect(result.features).toEqual(input);
      input.forEach((entry, index) => expect(result.features[index]).toBe(entry));
      expect(result.counts).toEqual({ live: 1, beta: 0, new: 0, roadmap: 0 });
      expect(result.capabilityCount).toBe(1);
      expect(canonical.name).toBe("Canonical copy");
      expect(alias.name).toBe("Alias copy");
    },
  );

  it("counts several same-status declared articles once without dropping any article object", () => {
    const canonical = fixture({ id: "synthetic-base", status: "beta" });
    const one = fixture({ id: "synthetic-one", capabilityId: canonical.id, status: "beta" });
    const two = fixture({ id: "synthetic-two", capabilityId: canonical.id, status: "beta" });
    const result = getFeatureCatalogueSummary(Object.freeze([canonical, one, two]));
    expect(result.features).toEqual([canonical, one, two]);
    expect(result.features[1]).toBe(one);
    expect(result.features[2]).toBe(two);
    expect(result.counts).toEqual({ live: 0, beta: 1, new: 0, roadmap: 0 });
    expect(result.capabilityCount).toBe(1);
  });

  it("keeps conflicting labels in both buckets while counting their shared global identity once", () => {
    const live = Object.freeze(fixture({ id: "synthetic-live", status: "live" }));
    const planned = Object.freeze(
      fixture({ id: "synthetic-planned", capabilityId: live.id, status: "roadmap" }),
    );
    const result = getFeatureCatalogueSummary(Object.freeze([live, planned]));
    expect(result.features).toEqual([live, planned]);
    expect(result.features[0]).toBe(live);
    expect(result.features[1]).toBe(planned);
    expect(result.features.map((entry) => entry.status)).toEqual(["live", "roadmap"]);
    expect(result.counts).toEqual({ live: 1, beta: 0, new: 0, roadmap: 1 });
    expect(Object.values(result.counts).reduce((sum, count) => sum + count, 0)).toBe(2);
    expect(result.capabilityCount).toBe(1);
  });

  it("applies exact article-ID first retention before counting later conflicting metadata", () => {
    const first = fixture({ id: "synthetic-repeated", status: "live" });
    const later = fixture({
      id: first.id,
      capabilityId: "synthetic-other",
      name: "Later article",
      status: "new",
    });
    const result = getFeatureCatalogueSummary(Object.freeze([first, later]));
    expect(result.features).toEqual([first]);
    expect(result.features[0]).toBe(first);
    expect(result.counts).toEqual({ live: 1, beta: 0, new: 0, roadmap: 0 });
    expect(result.capabilityCount).toBe(1);
  });

  it("does not infer shared identity from equal copy or normalize literal declared IDs", () => {
    const first = fixture({ id: "synthetic-first", name: "Same words", status: "live" });
    const second = fixture({ id: "synthetic-second", name: first.name, status: "live" });
    const literals = ["literal", " literal ", "LITERAL"].map((capabilityId, index) =>
      fixture({ id: `synthetic-literal-${index}`, capabilityId, name: first.name, status: "live" }),
    );
    const input = Object.freeze([first, second, ...literals]);
    const result = getFeatureCatalogueSummary(input);
    expect(result.features).toEqual(input);
    expect(result.counts).toEqual({ live: 5, beta: 0, new: 0, roadmap: 0 });
    expect(result.capabilityCount).toBe(5);
  });

  it("does not resolve a synthetic alias chain; actual-catalogue tests require non-chain metadata", () => {
    const canonical = fixture({ id: "synthetic-root", status: "live" });
    const alias = fixture({ id: "synthetic-alias", capabilityId: canonical.id, status: "live" });
    const chain = fixture({ id: "synthetic-chain", capabilityId: alias.id, status: "live" });
    const result = getFeatureCatalogueSummary(Object.freeze([canonical, alias, chain]));
    expect(result.features).toEqual([canonical, alias, chain]);
    expect(result.counts).toEqual({ live: 2, beta: 0, new: 0, roadmap: 0 });
    expect(result.capabilityCount).toBe(2);
  });
});

describe("article-preserving capability counts in actual UI", () => {
  it.each([
    { name: "singular", extra: false, count: 1 },
    { name: "plural", extra: true, count: 2 },
  ])(
    "uses the $name module capability heading while keeping every real article and route",
    async ({ extra, count }) => {
      const canonical = article("slug-history");
      const alias = article("slug-redirects");
      const other = articles.find(
        (entry) =>
          entry.module === canonical.module &&
          entry.status === canonical.status &&
          Boolean(entry.route) &&
          (entry.capabilityId ?? entry.id) !== canonical.id,
      );
      if (!other) throw new Error("Missing unrelated actual module article");
      const entries = extra ? [canonical, alias, other] : [canonical, alias];
      render(<ModuleSection moduleId={canonical.module} features={entries} />);
      const mod = MODULES.find((entry) => entry.id === canonical.module);
      if (!mod) throw new Error("Missing actual module definition");
      const section = document.querySelector<HTMLElement>(`section[id="${mod.id}"]`);
      if (!section) throw new Error("Missing actual module section");
      expect(within(section).getByRole("heading", { level: 2 })).toHaveTextContent(
        `· ${count} ${count === 1 ? "capability" : "capabilities"}`,
      );
      expect(Array.from(section.querySelectorAll('[class~="group/row"]'), (row) => row.id)).toEqual(
        entries.map((entry) => entry.id),
      );
      for (const entry of entries) {
        const row = document.getElementById(entry.id);
        if (!row) throw new Error("Missing actual article fixture");
        expect(row).toHaveTextContent(entry.name);
        expect(row).toHaveTextContent(entry.pitch);
        const screenshotCalls = state.screenshot.mock.calls.length;
        fireEvent.click(within(row).getByRole("button"));
        expect(row).toHaveTextContent(entry.howItWorks);
        expect(within(row).getByRole("button", { name: "Copy link" })).toBeInTheDocument();
        if (entry.id === canonical.id) {
          expect(entry.route).toBeUndefined();
          expect(within(row).queryByRole("link", { name: `Open ${entry.name}` })).toBeNull();
          expect(within(row).queryByRole("link", { name: "New tab" })).toBeNull();
          expect(state.screenshot.mock.calls).toHaveLength(screenshotCalls);
          continue;
        }
        if (!entry.route) throw new Error("Missing actual routable alias/other fixture");
        if (entry.id === alias.id) expect(entry.route).toBe("/");
        expect(
          await within(row).findByRole("link", { name: `Open ${entry.name}` }),
        ).toHaveAttribute("href", entry.route);
        expect(within(row).getByRole("link", { name: "New tab" })).toHaveAttribute(
          "href",
          entry.route,
        );
        expect(state.screenshot).toHaveBeenLastCalledWith({
          featureId: entry.id,
          route: entry.route,
          label: entry.name,
          latest: null,
        });
      }
    },
  );

  it("renders all 120 unique-ID articles with 116 declared capabilities and preserves alias articles through filters/reset", () => {
    render(<Page />);
    pills();
    renderedArticles(articles);
    expect(document.querySelectorAll('[class~="group/row"]')).toHaveLength(106);
    const roadmap = screen
      .getByRole("heading", { name: "Upcoming features", level: 2 })
      .closest("section");
    if (!roadmap) throw new Error("Missing actual roadmap section");
    expect(within(roadmap).getAllByRole("heading", { level: 3 })).toHaveLength(14);
    expect(within(roadmap).getByText("12 capabilities on the roadmap.")).toBeInTheDocument();
    const marketplace = MODULES.find((entry) => entry.id === "marketplace");
    if (!marketplace) throw new Error("Missing actual marketplace module");
    fireEvent.click(screen.getByRole("button", { name: marketplace.label }));
    renderedArticles(articles.filter((entry) => entry.module === "marketplace"));
    fireEvent.click(screen.getByRole("button", { name: "Live" }));
    renderedArticles(
      articles.filter((entry) => entry.module === "marketplace" && entry.status === "live"),
    );
    expect(document.getElementById("slug-history")).toBeInTheDocument();
    expect(document.getElementById("slug-redirects")).toBeInTheDocument();
    pills();
    fireEvent.click(screen.getByRole("button", { name: "Roadmap" }));
    renderedArticles(
      articles.filter((entry) => entry.module === "marketplace" && entry.status === "roadmap"),
    );
    for (const id of ["rm-auctions", "rm-live-auctions"]) {
      expect(screen.getByRole("heading", { name: article(id).name, level: 3 })).toBeInTheDocument();
    }
    pills();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    renderedArticles(articles);
    pills();
  });
});
