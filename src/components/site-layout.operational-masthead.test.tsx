import React, { useEffect, useState, type AnchorHTMLAttributes } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import bannerImage from "@/assets/banner.webp";
import { isOperationalLayoutPath } from "@/lib/operational-layout";
import { SiteLayout } from "./site-layout";

type RouterState = { location: { pathname: string; hash: string } };
type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  to: string;
  params?: Record<string, string>;
};
const state = vi.hoisted(() => ({
  router: { location: { pathname: "/", hash: "" } },
  nextInstance: 0,
  lifecycle: [] as string[],
}));

vi.mock("@tanstack/react-router", () => ({
  useRouterState: ({ select }: { select: (router: RouterState) => unknown }) =>
    select(state.router),
  Link: ({ to, params, children, ...props }: LinkProps) => {
    const href = to.replace(/\$([^/]+)/g, (_, key: string) => params?.[key] ?? `$${key}`);
    return (
      <a
        {...props}
        href={href}
        data-router-to={to}
        data-router-params={params ? JSON.stringify(params) : undefined}
      >
        {children}
      </a>
    );
  },
}));

// These are boundary sentinels, not substitutes for chrome/Auth behaviour.
// Their committed state/effect identities expose accidental remounts when
// the actual SiteLayout conditionally removes or restores its masthead.
function StatefulMarker({ name }: { name: string }) {
  const [instance] = useState(() => `${name}-${++state.nextInstance}`);
  useEffect(() => {
    state.lifecycle.push(`mount:${instance}`);
    return () => {
      state.lifecycle.push(`unmount:${instance}`);
    };
  }, [instance]);
  return (
    <div data-testid={`marker-${name}`} data-instance={instance}>
      {name}
    </div>
  );
}

vi.mock("./site-header", () => ({
  SiteHeader: () => <StatefulMarker name="header" />,
}));
vi.mock("./site-footer", () => ({
  SiteFooter: () => <StatefulMarker name="footer" />,
}));
vi.mock("./cookie-banner", () => ({
  CookieBanner: () => <StatefulMarker name="cookies" />,
}));
vi.mock("./PaymentTestModeBanner", () => ({
  PaymentTestModeBanner: () => <StatefulMarker name="payment" />,
}));
vi.mock("./mobile-tab-bar", () => ({
  MobileTabBar: () => <StatefulMarker name="mobile" />,
}));
vi.mock("./support/floating-help-widget", () => ({
  FloatingHelpWidget: () => <StatefulMarker name="help" />,
}));
vi.mock("./notifications-listener", () => ({
  NotificationsListener: () => <StatefulMarker name="notifications" />,
}));

const bannerAlt = "365 Motor Sales — Buy, Sell, List Vehicles & Equipment across the Philippines";
const markerNames = [
  "payment",
  "header",
  "footer",
  "cookies",
  "help",
  "mobile",
  "notifications",
  "child",
] as const;
const operationalPaths = [
  "/dashboard",
  "/dashboard/",
  "/dashboard/business/example/inventory",
  "/workspace",
  "/workspace/",
  "/workspace/work-orders/example",
  "/admin",
  "/admin/",
  "/admin/businesses/example",
] as const;
const publicPaths = [
  "/",
  "/parts",
  "/features",
  "/dashboardx",
  "/workspaces",
  "/administrator",
  "/Dashboard",
  "/cart/checkout/confirm",
] as const;
const additionalPublicBoundaries = ["/Workspace/deep", "/shop/dashboard", ""] as const;

type ExpectedHotspot = {
  name: string;
  title: string;
  to: string;
  href: string;
  params?: { category: string };
  left: string;
  width: string;
  top: string;
  height: string;
};
const tile = (name: string, category: string, left: string, width: string): ExpectedHotspot => ({
  name,
  title: name,
  to: "/browse/$category",
  href: `/browse/${category}`,
  params: { category },
  left,
  width,
  top: "76.6%",
  height: "12.4%",
});
const expectedHotspots: readonly ExpectedHotspot[] = [
  {
    name: "365 Motor Sales home",
    title: "Home",
    to: "/",
    href: "/",
    left: "24%",
    width: "28%",
    top: "8%",
    height: "60%",
  },
  tile("Browse cars", "car", "9.3%", "9.2%"),
  tile("Browse motorcycles", "motorcycle", "18.8%", "9.2%"),
  tile("Browse trucks", "truck", "28.3%", "9.5%"),
  tile("Browse heavy equipment", "equipment", "38.1%", "9.5%"),
  {
    name: "Browse parts",
    title: "Browse parts",
    to: "/parts",
    href: "/parts",
    left: "47.8%",
    width: "9.3%",
    top: "76.6%",
    height: "12.4%",
  },
  tile("Browse tires", "tires", "57.4%", "9.5%"),
  tile("Find repair shops", "repair", "67.1%", "9.6%"),
  {
    name: "Related businesses",
    title: "Related businesses",
    to: "/businesses",
    href: "/businesses",
    left: "76.9%",
    width: "16.2%",
    top: "76.6%",
    height: "12.4%",
  },
];

function show(pathname: string, hash = "") {
  state.router = { location: { pathname, hash } };
  const ui = () => (
    <SiteLayout>
      <StatefulMarker name="child" />
    </SiteLayout>
  );
  const view = render(ui());
  return {
    ...view,
    move(nextPathname: string, nextHash = "") {
      state.router = { location: { pathname: nextPathname, hash: nextHash } };
      view.rerender(ui());
    },
  };
}

function expectRetainedChrome(pathname: string) {
  for (const name of markerNames) {
    expect(screen.getByTestId(`marker-${name}`)).toHaveTextContent(name);
  }
  const header = screen.getByTestId("marker-header");
  expect(header.parentElement).toHaveClass("sticky", "top-0", "z-50");
  const main = screen.getByRole("main");
  expect(main).toHaveClass("flex-1");
  expect(main).toContainElement(screen.getByTestId("marker-child"));
  // Preserve the pre-existing cleanBg policy independently of the stricter
  // masthead boundary: even the PUBLIC /workspaces collision stays solid.
  if (pathname.startsWith("/workspace") || /\/checkout(\/|$)/.test(pathname)) {
    expect(main).toHaveClass("bg-background");
    expect(main).not.toHaveClass("brand-watermark");
  } else {
    expect(main).toHaveClass("brand-watermark");
    expect(main).not.toHaveClass("bg-background");
  }
}

function expectPublicMasthead() {
  const image = screen.getByRole("img", { name: bannerAlt });
  expect(image).toHaveAttribute("src", bannerImage);
  expect(image).toHaveAttribute("alt", bannerAlt);
  expect(image).toHaveAttribute("loading", "eager");
  expect(image).toHaveClass("h-auto", "w-full", "object-contain", "object-center");
  const masthead = image.parentElement;
  if (!masthead) throw new Error("Expected the public masthead wrapper");
  expect(masthead).toHaveClass("relative", "block", "bg-white");
  expect(within(masthead).getAllByRole("link")).toHaveLength(9);
  for (const hotspot of expectedHotspots) {
    const link = within(masthead).getByRole("link", { name: hotspot.name });
    expect(link).toHaveAttribute("href", hotspot.href);
    expect(link).toHaveAttribute("data-router-to", hotspot.to);
    if (hotspot.params) {
      expect(link).toHaveAttribute("data-router-params", JSON.stringify(hotspot.params));
    } else {
      expect(link).not.toHaveAttribute("data-router-params");
    }
    expect(link).toHaveAttribute("aria-label", hotspot.name);
    expect(link).toHaveAttribute("title", hotspot.title);
    expect(link).toHaveClass("absolute", "rounded-md", "transition");
    expect(link).toHaveStyle({
      left: hotspot.left,
      width: hotspot.width,
      top: hotspot.top,
      height: hotspot.height,
    });
  }
}

function expectNoMasthead(container: HTMLElement) {
  expect(screen.queryByRole("img", { name: bannerAlt })).not.toBeInTheDocument();
  for (const hotspot of expectedHotspots) {
    expect(screen.queryByRole("link", { name: hotspot.name })).not.toBeInTheDocument();
  }
  expect(container.querySelector(".relative.block.bg-white")).toBeNull();
}

let scrollYDescriptor: PropertyDescriptor | undefined;

beforeEach(() => {
  state.router = { location: { pathname: "/", hash: "" } };
  state.nextInstance = 0;
  state.lifecycle = [];
  scrollYDescriptor = Object.getOwnPropertyDescriptor(window, "scrollY");
  Object.defineProperty(window, "scrollY", { configurable: true, value: 30 });
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  if (scrollYDescriptor) Object.defineProperty(window, "scrollY", scrollYDescriptor);
  else Reflect.deleteProperty(window, "scrollY");
});

// Actual SiteLayout and path helper execute. Router state/Link and external
// chrome are synthetic boundaries; no Auth, server, provider or API is used.
// DOM/style and deterministic geometry assertions are not viewport, pixel,
// browser/device, access-control or private-page acceptance evidence.
describe("operational layout path boundaries", () => {
  it.each(operationalPaths)("recognizes only the operational root family at %s", (pathname) => {
    expect(isOperationalLayoutPath(pathname)).toBe(true);
  });

  it.each([...publicPaths, ...additionalPublicBoundaries])(
    "retains public presentation at the exact non-family path %j",
    (pathname) => {
      expect(isOperationalLayoutPath(pathname)).toBe(false);
    },
  );
});

describe("SiteLayout marketing masthead presentation", () => {
  it.each(publicPaths)(
    "preserves the image and all nine exact public hotspots at %s",
    (pathname) => {
      show(pathname);
      expectPublicMasthead();
      expectRetainedChrome(pathname);
    },
  );

  it.each(operationalPaths)(
    "omits the whole masthead but retains shared chrome at %s",
    (pathname) => {
      const view = show(pathname);
      expectNoMasthead(view.container);
      expectRetainedChrome(pathname);
    },
  );

  it("restores public hotspots without remounting header, listener, chrome or main children", () => {
    const view = show("/parts");
    expectPublicMasthead();
    const header = screen.getByTestId("marker-header");
    const main = screen.getByRole("main");
    const instances = markerNames.map((name) =>
      screen.getByTestId(`marker-${name}`).getAttribute("data-instance"),
    );
    const committedLifecycle = [...state.lifecycle];

    for (const pathname of [
      "/dashboard/business/example/inventory",
      "/workspace/work-orders/example",
      "/admin/businesses/example",
      "/features",
    ]) {
      view.move(pathname);
      if (pathname === "/features") expectPublicMasthead();
      else expectNoMasthead(view.container);
      expectRetainedChrome(pathname);
      expect(screen.getByTestId("marker-header")).toBe(header);
      expect(screen.getByRole("main")).toBe(main);
      expect(
        markerNames.map((name) =>
          screen.getByTestId(`marker-${name}`).getAttribute("data-instance"),
        ),
      ).toEqual(instances);
      expect(state.lifecycle).toEqual(committedLifecycle);
    }
  });

  it("keeps initial, same-path, hash-jump and real-path scroll behaviour unchanged", () => {
    let geometryTop = 120;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => ({
      x: 0,
      y: geometryTop,
      top: geometryTop,
      left: 0,
      right: 800,
      bottom: geometryTop + 600,
      width: 800,
      height: 600,
      toJSON: () => ({}),
    }));
    const view = show("/");
    expect(window.scrollTo).not.toHaveBeenCalled();
    view.move("/", "#jump");
    expect(window.scrollTo).not.toHaveBeenCalled();
    view.move("/dashboard", "#jump");
    expect(window.scrollTo).not.toHaveBeenCalled();
    view.move("/dashboard");
    expect(window.scrollTo).not.toHaveBeenCalled();

    view.move("/workspace/work-orders/example");
    expect(window.scrollTo).toHaveBeenCalledTimes(1);
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 146, behavior: "auto" });
    view.move("/workspace/work-orders/example");
    expect(window.scrollTo).toHaveBeenCalledTimes(1);
    geometryTop = -100;
    view.move("/parts");
    expect(window.scrollTo).toHaveBeenCalledTimes(2);
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: "auto" });
    expectPublicMasthead();
  });
});
