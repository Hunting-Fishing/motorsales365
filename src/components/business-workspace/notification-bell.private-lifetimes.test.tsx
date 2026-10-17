import React from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WorkspaceNotificationBell } from "./notification-bell";

type Status = "inactive" | "loading" | "error" | "refresh" | "ready";
type Counts = { tow: number; inquiries: number; bookings: number; messages: number; total: number };
type Data = {
  tow: Record<string, unknown>[];
  inquiries: Record<string, unknown>[];
  bookings: Record<string, unknown>[];
  messages: Record<string, unknown>[];
  ownerId: string | null;
};
const state = vi.hoisted(() => ({
  businessId: "synthetic-business-a",
  status: "ready" as Status,
  counts: { tow: 0, inquiries: 0, bookings: 0, messages: 0, total: 0 } as Counts,
  data: undefined as Data | undefined,
  permission: "default" as NotificationPermission | "unsupported",
  isCurrent: vi.fn<() => boolean>(),
  refetch: vi.fn(),
  requestPermission: vi.fn(),
  navigate: vi.fn<(href: string) => void>(),
  followed: [] as { href: string; prevented: boolean }[],
}));
vi.mock("./notifications-provider", () => ({
  useWorkspaceNotifications: () => ({
    businessId: state.businessId,
    status: state.status,
    isReady: state.status === "ready",
    isLoading: state.status === "loading",
    isError: state.status === "error",
    counts: state.counts,
    data: state.data,
    isCurrent: state.isCurrent,
    refetch: state.refetch,
    browserPermission: state.permission,
    requestBrowserPermission: state.requestPermission,
  }),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    onClick,
    children,
    className,
  }: React.PropsWithChildren<{
    to: string;
    onClick?: React.MouseEventHandler<HTMLAnchorElement>;
    className?: string;
  }>) => (
    <a
      href={to}
      className={className}
      onClick={(event) => {
        onClick?.(event);
        state.followed.push({ href: to, prevented: event.defaultPrevented });
        if (!event.defaultPrevented) state.navigate(to);
        event.preventDefault();
      }}
    >
      {children}
    </a>
  ),
}));
vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: React.PropsWithChildren<{ asChild?: boolean }>) => (
    <>{children}</>
  ),
  DropdownMenuContent: ({ children }: React.PropsWithChildren) => (
    <section aria-label="Workspace notification list">{children}</section>
  ),
}));
vi.mock("@/components/ui/scroll-area", () => ({
  ScrollArea: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));

// Actual bell consumer with synthetic provider/Link and thin dropdown/scroll
// shells. No provider, hosted subscription, native Auth/RLS, browser permission,
// popup, notification delivery, outreach or server-authority proof follows.
const created = "2026-10-18T01:02:03.000Z";
const starts = "2026-10-20T08:30:00.000Z";
const messageBody = `PRIVATE-MESSAGE-${"m".repeat(90)}`;
const inquiryBody = `PRIVATE-INQUIRY-${"i".repeat(100)}`;
const sectionTitles = ["New tow requests", "Unread messages", "New inquiries", "Pending bookings"];

function fixture(): Data {
  return {
    ownerId: "synthetic-owner-a",
    tow: [
      {
        id: "tow-a",
        vehicle_summary: "PRIVATE-TOW-A",
        pickup_city: "SYNTHETIC-PICKUP",
        urgency: "urgent",
        created_at: created,
      },
    ],
    messages: [{ id: "message-a", body: messageBody, created_at: created }],
    inquiries: [
      {
        id: "inquiry-a",
        name: "PRIVATE-INQUIRER-A",
        message: inquiryBody,
        created_at: created,
      },
    ],
    bookings: [
      {
        id: "booking-a",
        customer_name: "PRIVATE-BOOKING-A",
        starts_at: starts,
        created_at: created,
      },
    ],
  };
}

function noPrivateNotifications() {
  for (const title of sectionTitles) expect(screen.queryByText(title)).not.toBeInTheDocument();
  expect(screen.queryByText(/PRIVATE-/)).not.toBeInTheDocument();
  expect(screen.queryAllByRole("link")).toHaveLength(0);
  expect(screen.queryByText("You're all caught up.")).not.toBeInTheDocument();
  expect(screen.queryByText("99+")).not.toBeInTheDocument();
}

function rawClick(control: HTMLElement) {
  const key = Object.getOwnPropertyNames(control).find((name) => name.startsWith("__reactProps$"));
  if (!key) throw new Error("Missing synthetic React handler.");
  const props: unknown = Reflect.get(control, key);
  if (!props || typeof props !== "object") throw new Error("Missing synthetic React handler.");
  const handler: unknown = Reflect.get(props, "onClick");
  if (typeof handler !== "function") throw new Error("Missing synthetic React handler.");
  return () => {
    const event = {
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true;
      },
    };
    handler(event);
    return event;
  };
}

beforeEach(() => {
  state.businessId = "synthetic-business-a";
  state.status = "ready";
  state.counts = { tow: 3, inquiries: 5, bookings: 2, messages: 120, total: 130 };
  state.data = fixture();
  state.permission = "default";
  state.isCurrent = vi.fn(() => true);
  state.refetch.mockReset();
  state.requestPermission.mockReset();
  state.navigate.mockReset();
  state.followed = [];
});
afterEach(() => cleanup());

describe("WorkspaceNotificationBell private read states", () => {
  it.each([
    ["inactive", "Sign in to view notifications."],
    ["loading", "Loading notifications…"],
    ["error", "Notifications could not be loaded."],
    ["refresh", "Refresh to view notifications."],
  ] as const)(
    "masks retained private content and a false zero-count label while %s",
    (status, copy) => {
      state.status = status;
      state.isCurrent.mockReturnValue(false);
      render(<WorkspaceNotificationBell />);
      expect(screen.getByText(copy)).toBeVisible();
      const trigger = screen.getByRole("button", { name: /^Notifications/ });
      expect(trigger).not.toHaveAccessibleName(/0 new|130 new/);
      noPrivateNotifications();
      expect(screen.queryByRole("button", { name: "Enable popups" })).not.toBeInTheDocument();
      expect(state.requestPermission).not.toHaveBeenCalled();
      expect(state.refetch).not.toHaveBeenCalled();
    },
  );

  it("shows all-caught-up only for a successful ready empty result", () => {
    state.counts = { tow: 0, inquiries: 0, bookings: 0, messages: 0, total: 0 };
    state.data = { tow: [], inquiries: [], bookings: [], messages: [], ownerId: null };
    render(<WorkspaceNotificationBell />);
    expect(screen.getByRole("button", { name: "Notifications (0 new)" })).toBeVisible();
    expect(screen.getByText("You're all caught up.")).toBeVisible();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    for (const title of sectionTitles) expect(screen.queryByText(title)).not.toBeInTheDocument();
  });

  it.each(["error", "refresh"] as const)(
    "forwards explicit %s refresh to the provider callback instead of claiming empty success",
    (status) => {
      state.status = status;
      state.isCurrent.mockReturnValue(false);
      render(<WorkspaceNotificationBell />);
      fireEvent.click(screen.getByRole("button", { name: "Refresh notifications" }));
      expect(state.refetch).toHaveBeenCalledTimes(1);
      noPrivateNotifications();
      expect(state.requestPermission).not.toHaveBeenCalled();
    },
  );

  it("preserves all four section titles, counts, message truncations, dates and destinations", () => {
    render(<WorkspaceNotificationBell />);
    for (const title of sectionTitles) expect(screen.getByText(title)).toBeVisible();
    for (const count of ["3", "120", "5", "2"]) expect(screen.getByText(count)).toBeVisible();
    expect(screen.getByText("SYNTHETIC-PICKUP • urgent")).toBeVisible();
    expect(screen.getByText(messageBody.slice(0, 60))).toBeVisible();
    expect(screen.queryByText(messageBody)).not.toBeInTheDocument();
    expect(screen.getByText(inquiryBody.slice(0, 80))).toBeVisible();
    expect(screen.queryByText(inquiryBody)).not.toBeInTheDocument();
    expect(screen.getByText("Tap to open inbox")).toBeVisible();
    expect(screen.getByText(new Date(starts).toLocaleString())).toBeVisible();
    expect(screen.getAllByText(new Date(created).toLocaleString())).toHaveLength(4);
    expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/dashboard/business/synthetic-business-a/dispatch",
      "/dashboard/inbox",
      "/dashboard/business/synthetic-business-a",
      "/dashboard/business/synthetic-business-a",
    ]);
    expect(screen.queryByText("You're all caught up.")).not.toBeInTheDocument();
  });

  it("preserves the existing tow fallback labels for a current row without vehicle or pickup text", () => {
    state.data!.tow[0] = {
      id: "tow-a",
      vehicle_summary: null,
      pickup_city: null,
      urgency: null,
      created_at: created,
    };
    render(<WorkspaceNotificationBell />);
    expect(screen.getByText("Vehicle")).toBeVisible();
    expect(screen.getByText(/Pickup •/)).toBeVisible();
  });

  it("keeps all four current item links usable through the supplied current-read witness", () => {
    render(<WorkspaceNotificationBell />);
    for (const link of screen.getAllByRole("link")) fireEvent.click(link);
    expect(state.followed).toEqual([
      { href: "/dashboard/business/synthetic-business-a/dispatch", prevented: false },
      { href: "/dashboard/inbox", prevented: false },
      { href: "/dashboard/business/synthetic-business-a", prevented: false },
      { href: "/dashboard/business/synthetic-business-a", prevented: false },
    ]);
    expect(state.navigate).toHaveBeenCalledTimes(4);
    expect(state.isCurrent).toHaveBeenCalledTimes(4);
  });

  it("blocks every captured item synchronously when the exact provider witness becomes false before rerender", () => {
    render(<WorkspaceNotificationBell />);
    const captured = screen.getAllByRole("link").map(rawClick);
    state.isCurrent.mockReturnValue(false);
    for (const follow of captured) expect(follow().defaultPrevented).toBe(true);
    expect(state.followed).toHaveLength(4);
    expect(state.followed.every(({ prevented }) => prevented)).toBe(true);
    expect(state.navigate).not.toHaveBeenCalled();
  });

  it("does not revive retired captured item callbacks when another current scope replaces them", () => {
    const view = render(<WorkspaceNotificationBell />);
    const oldWitness = state.isCurrent;
    const oldLinks = screen.getAllByRole("link").map(rawClick);
    oldWitness.mockReturnValue(false);
    state.businessId = "synthetic-business-b";
    state.isCurrent = vi.fn(() => true);
    view.rerender(<WorkspaceNotificationBell />);
    for (const follow of oldLinks) expect(follow().defaultPrevented).toBe(true);
    expect(state.navigate).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole("link")[0]);
    expect(state.navigate).toHaveBeenCalledExactlyOnceWith(
      "/dashboard/business/synthetic-business-b/dispatch",
    );
  });

  it.each([
    [99, "99"],
    [100, "99+"],
    [205, "99+"],
  ] as const)(
    "caps the visible total badge for %s without changing its exact accessible count",
    (total, badge) => {
      state.counts = { tow: 0, inquiries: 0, bookings: 0, messages: total, total };
      render(<WorkspaceNotificationBell />);
      const trigger = screen.getByRole("button", { name: `Notifications (${total} new)` });
      expect(within(trigger).getByText(badge)).toBeVisible();
    },
  );
});

describe("WorkspaceNotificationBell optional existing popup control", () => {
  it("requests permission only after a ready/default user click, never merely by rendering", () => {
    render(<WorkspaceNotificationBell />);
    const enable = screen.getByRole("button", { name: "Enable popups" });
    expect(state.requestPermission).not.toHaveBeenCalled();
    fireEvent.click(enable);
    expect(state.requestPermission).toHaveBeenCalledTimes(1);
  });

  it("retains the denied permission copy without presenting another enable action", () => {
    state.permission = "denied";
    render(<WorkspaceNotificationBell />);
    expect(screen.getByText("Popups blocked")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Enable popups" })).not.toBeInTheDocument();
    expect(state.requestPermission).not.toHaveBeenCalled();
  });

  it.each(["granted", "unsupported"] as const)(
    "does not offer another permission request while browser support is %s",
    (permission) => {
      state.permission = permission;
      render(<WorkspaceNotificationBell />);
      expect(screen.queryByRole("button", { name: "Enable popups" })).not.toBeInTheDocument();
      expect(screen.queryByText("Popups blocked")).not.toBeInTheDocument();
      expect(state.requestPermission).not.toHaveBeenCalled();
    },
  );
});
