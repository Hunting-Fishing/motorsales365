import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, within } from "@testing-library/react";
import { Accordion } from "@/components/ui/accordion";
import { FEATURES, PLAIN_LANGUAGE, type Feature } from "@/data/features-catalog";
import type { LatestScreenshot } from "./feature-screenshot";
import { FeatureRow } from "./feature-row";

type ScreenshotProps = {
  featureId: string;
  route: string;
  label: string;
  latest: LatestScreenshot;
};
const state = vi.hoisted(() => ({ screenshot: vi.fn<(props: ScreenshotProps) => void>() }));
vi.mock("@tanstack/react-router", () => ({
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
// Replace the entire screenshot boundary so rendering cannot import or call
// its capture-history transport, provider, SDK or actual image destination.
vi.mock("./feature-screenshot", () => ({
  FeatureScreenshot: (props: ScreenshotProps) => {
    state.screenshot(props);
    return (
      <div
        data-testid="feature-screenshot"
        data-feature-id={props.featureId}
        data-route={props.route}
        aria-label={`Synthetic screenshot boundary for ${props.label}`}
      />
    );
  },
}));

const approvedTargets = Object.freeze([
  { id: "automation", route: "/workspace/automation" },
  { id: "saved-searches", route: "/dashboard/searches" },
  { id: "purchase-orders", route: "/workspace/purchase-orders" },
  { id: "learning-cross-domain", route: "/learn/flashcards" },
  { id: "learning-certifications", route: "/learn/flashcards" },
  { id: "partner-qr-codes", route: "/dashboard/referral" },
] as const);

function feature(id: string) {
  const matching = FEATURES.filter((candidate) => candidate.id === id);
  expect(matching).toHaveLength(1);
  const result = matching[0];
  if (!result) throw new Error(`Missing actual catalogue feature: ${id}`);
  return result;
}
function show(f: Feature, latestScreenshot?: LatestScreenshot) {
  const view = render(
    <Accordion type="single" value={f.id}>
      <FeatureRow f={f} latestScreenshot={latestScreenshot} />
    </Accordion>,
  );
  const row = document.getElementById(f.id);
  expect(row).not.toBeNull();
  if (!row) throw new Error(`Missing actual feature row: ${f.id}`);
  expect(row).toHaveAttribute("id", f.id);
  expect(row).toHaveAttribute("data-state", "open");
  return { ...view, row };
}

beforeEach(() => {
  state.screenshot.mockReset();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// Actual catalogue, FeatureRow, installed Accordion, Button and StatusBadge
// execute. Router Link only becomes an anchor; screenshots are a thin boundary.
// No destination route, Auth/eligibility gate, screenshot history/capture,
// provider, clipboard write, browser/native or full-A11 acceptance is exercised.
// A repaired target does not verify a feature's marketing/roadmap claims.
describe("FeatureRow approved public navigation targets", () => {
  it("retains the exact six approved catalogue targets without promoting certification from roadmap", () => {
    const actual = approvedTargets.map(({ id }) => {
      const entry = feature(id);
      return { id: entry.id, route: entry.route };
    });
    expect(actual).toEqual(approvedTargets);
    expect(feature("learning-certifications").status).toBe("roadmap");
  });

  it.each(approvedTargets)(
    "uses the approved $route for $id Open, New tab and screenshot props",
    ({ id, route }) => {
      const f = feature(id);
      const { row } = show(f);
      const scope = within(row);
      const open = scope.getByRole("link", { name: `Open ${f.name}` });
      expect(open).toHaveAttribute("href", route);
      const newTab = scope.getByRole("link", { name: "New tab" });
      expect(newTab).toHaveAttribute("href", route);
      expect(newTab).toHaveAttribute("target", "_blank");
      expect(newTab).toHaveAttribute("rel", "noopener");
      // Both actual row links must point only at the reviewed target, so no
      // prior/wrong route can survive in an alternate row navigation control.
      expect(scope.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
        route,
        route,
      ]);
      expect(state.screenshot).toHaveBeenLastCalledWith({
        featureId: id,
        route,
        label: f.name,
        latest: null,
      });
      const shot = scope.getByTestId("feature-screenshot");
      expect(shot).toHaveAttribute("data-feature-id", id);
      expect(shot).toHaveAttribute("data-route", route);
      expect(scope.getByText(f.name)).toBeInTheDocument();
      expect(scope.getByText(f.pitch)).toBeInTheDocument();
      expect(scope.getByText(f.howItWorks)).toBeInTheDocument();
      if (PLAIN_LANGUAGE[id]) {
        expect(scope.getAllByText(PLAIN_LANGUAGE[id])).toHaveLength(2);
      }
      expect(scope.getByRole("button", { name: "Copy link" })).toBeInTheDocument();
      if (id === "learning-certifications") expect(scope.getByText("Roadmap")).toBeInTheDocument();
    },
  );

  it("preserves an actual route-less roadmap row, its ID/copy and Copy link without inventing navigation", () => {
    const f = feature("rm-driver-ed");
    expect(f.status).toBe("roadmap");
    expect(f.route).toBeUndefined();
    const { row } = show(f);
    const scope = within(row);
    expect(scope.getByText(f.name)).toBeInTheDocument();
    expect(scope.getByText(f.pitch)).toBeInTheDocument();
    expect(scope.getByText(f.howItWorks)).toBeInTheDocument();
    expect(scope.getByText("Roadmap")).toBeInTheDocument();
    expect(scope.queryByRole("link", { name: `Open ${f.name}` })).not.toBeInTheDocument();
    expect(scope.queryByRole("link", { name: "New tab" })).not.toBeInTheDocument();
    expect(scope.queryAllByRole("link")).toEqual([]);
    expect(scope.queryByTestId("feature-screenshot")).not.toBeInTheDocument();
    expect(state.screenshot).not.toHaveBeenCalled();
    expect(scope.getByRole("button", { name: "Copy link" })).toBeInTheDocument();
  });

  it("forwards an existing screenshot pointer unchanged while keeping the repaired route and feature ID", () => {
    const f = feature("automation");
    const latest: NonNullable<LatestScreenshot> = {
      id: "synthetic-screenshot-pointer",
      url: "https://example.invalid/synthetic-feature.png",
      captured_at: "2026-10-18T00:00:00.000Z",
      is_pinned: true,
      captured_by: null,
    };
    const { row } = show(f, latest);
    expect(state.screenshot).toHaveBeenLastCalledWith({
      featureId: "automation",
      route: "/workspace/automation",
      label: f.name,
      latest,
    });
    expect(state.screenshot.mock.calls.at(-1)?.[0].latest).toBe(latest);
    expect(within(row).getByRole("link", { name: `Open ${f.name}` })).toHaveAttribute(
      "href",
      "/workspace/automation",
    );
    expect(within(row).getByRole("button", { name: "Copy link" })).toBeInTheDocument();
  });
});
