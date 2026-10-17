import React, { type MouseEvent, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SiteHeader } from "./site-header";

type Response = { data: unknown; error: unknown };
type Transport = { table: string; steps: unknown[][]; signal?: AbortSignal };
type LinkProps = {
  to: string;
  params?: Record<string, string>;
  children?: ReactNode;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  onAuxClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  className?: string;
  title?: string;
  "aria-label"?: string;
};
const state = vi.hoisted(() => ({
  account: "account-a" as string | null,
  loading: false,
  admin: false,
  staff: false,
  sales: false,
  moderator: false,
  support: false,
  advertising: false,
  businesses: vi.fn<(transport: Transport) => Promise<Response>>(),
  profile: vi.fn<(transport: Transport) => Promise<Response>>(),
  transports: [] as Transport[],
  links: new Set<{ current: LinkProps }>(),
  navigation: [] as Array<{ to: string; params?: Record<string, string>; auxiliary: boolean }>,
  navigate: vi.fn(),
  signOut: vi.fn(),
  notifications: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: state.account ? { id: state.account } : null,
    loading: state.loading,
    profileName: state.account === "account-b" ? "PROFILE-B" : "PROFILE-A",
    isAdmin: state.admin,
    realIsAdmin: state.admin,
    isStaff: state.staff,
    isSales: state.sales,
    isModerator: state.moderator,
    isSupport: state.support,
    isAdvertising: state.advertising,
    signOut: state.signOut,
    authError: null,
    retryAuth: vi.fn(),
    realSellerType: "private",
    effectiveSellerType: "private",
    simulatedSellerType: null,
    setSimulatedSellerType: vi.fn(),
    effectiveRoles: state.admin ? ["admin"] : [],
    simulatedRoles: null,
    setSimulatedRoles: vi.fn(),
    realRoles: state.admin ? ["admin"] : [],
    resetPersona: () => ({ ok: true, realRoles: ["admin"], realSellerType: "private" }),
  }),
}));
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => state.navigate,
  Link: (props: LinkProps) => {
    const ref = React.useRef(props);
    ref.current = props;
    React.useLayoutEffect(() => {
      state.links.add(ref);
      return () => {
        state.links.delete(ref);
      };
    }, []);
    const href = Object.entries(props.params ?? {}).reduce(
      (path, [key, value]) => path.replace(`$${key}`, value),
      props.to,
    );
    return (
      <a
        href={href}
        className={props.className}
        title={props.title}
        aria-label={props["aria-label"]}
        onClick={(event) => {
          props.onClick?.(event);
          if (!event.defaultPrevented)
            state.navigation.push({ to: props.to, params: props.params, auxiliary: false });
          event.preventDefault();
        }}
        onAuxClick={(event) => {
          props.onAuxClick?.(event);
          if (!event.defaultPrevented)
            state.navigation.push({ to: props.to, params: props.params, auxiliary: true });
          event.preventDefault();
        }}
      >
        {props.children}
      </a>
    );
  },
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => {
      const transport: Transport = { table, steps: [["from", table]] };
      state.transports.push(transport);
      const builder = {
        select: (...args: unknown[]) => {
          transport.steps.push(["select", ...args]);
          return builder;
        },
        eq: (...args: unknown[]) => {
          transport.steps.push(["eq", ...args]);
          return builder;
        },
        in: (...args: unknown[]) => {
          transport.steps.push(["in", ...args]);
          return builder;
        },
        order: (...args: unknown[]) => {
          transport.steps.push(["order", ...args]);
          return builder;
        },
        limit: (...args: unknown[]) => {
          transport.steps.push(["limit", ...args]);
          return builder;
        },
        maybeSingle: () => {
          transport.steps.push(["maybeSingle"]);
          return builder;
        },
        abortSignal: (signal: AbortSignal) => {
          transport.signal = signal;
          transport.steps.push(["abortSignal", signal]);
          return builder;
        },
        then: (resolve: (value: Response) => unknown, reject?: (reason: unknown) => unknown) =>
          (table === "businesses" ? state.businesses(transport) : state.profile(transport)).then(
            resolve,
            reject,
          ),
      };
      return builder;
    },
  },
}));
vi.mock("@/hooks/use-user-notifications", () => ({
  useUserNotifications: (options: unknown) => {
    state.notifications(options);
    return { data: undefined };
  },
}));
vi.mock("@/components/brand-logo", () => ({ BrandLogo: () => <span>Brand</span> }));
vi.mock("@/components/language-switcher", () => ({
  LanguageSwitcher: () => <button type="button">Language</button>,
}));
vi.mock("sonner", () => ({ toast: { success: state.success, error: state.error } }));
vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) =>
    onClick ? (
      <button type="button" onClick={onClick}>
        {children}
      </button>
    ) : (
      <>{children}</>
    ),
  DropdownMenuTrigger: ({ children }: { children: ReactNode }) => <>{children}</>,
  DropdownMenuSeparator: () => <hr />,
}));
vi.mock("@/components/ui/sheet", () => ({
  Sheet: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SheetContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SheetTrigger: ({ children }: { children: ReactNode }) => <>{children}</>,
  SheetClose: ({ children }: { children: ReactNode }) => <>{children}</>,
  SheetTitle: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
  SheetDescription: ({ children }: { children: ReactNode }) => <p>{children}</p>,
}));

const clients: QueryClient[] = [];
function row(label = "A") {
  return {
    id: `business-${label}`,
    name: `PRIVATE-BUSINESS-${label}`,
    type_slug: "repair_shop",
    status: "active",
  };
}
function profile() {
  return { seller_type: "private", business_kind: null, business_name: null };
}
function response(data: unknown, error: unknown = null): Response {
  return { data, error };
}
function derived(label = "A") {
  return { list: [row(label)], setup: { needed: false, kind: null, kindLabel: null, name: null } };
}
function key(account = "account-a") {
  return ["header-businesses", account];
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function newClient() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: 3, staleTime: Infinity, gcTime: Infinity } },
  });
  clients.push(client);
  return client;
}
function show(client = newClient(), strict = false) {
  const view = () => (
    <QueryClientProvider client={client}>
      <SiteHeader />
    </QueryClientProvider>
  );
  return { ...render(view(), { reactStrictMode: strict }), view, client };
}
function links() {
  return Array.from(state.links, (ref) => ref.current);
}
function privateLinks() {
  return links().filter(
    (link) =>
      link.to.startsWith("/dashboard/business/$businessId") || link.to === "/businesses/submit",
  );
}
async function ready(label = "A") {
  await waitFor(() => expect(screen.getAllByText(`PRIVATE-BUSINESS-${label}`)).toHaveLength(2));
}
function masked() {
  expect(privateLinks()).toHaveLength(0);
  expect(screen.queryAllByText(/PRIVATE-BUSINESS-|PRIVATE-SETUP-/)).toHaveLength(0);
  expect(screen.queryAllByText(/Setup pending|Finish setting up your/)).toHaveLength(0);
}
function invoke(link: LinkProps, auxiliary = false) {
  let prevented = false;
  const event = {
    preventDefault: vi.fn(() => {
      prevented = true;
    }),
    stopPropagation: vi.fn(),
  };
  (auxiliary ? link.onAuxClick : link.onClick)?.(event as unknown as MouseEvent<HTMLAnchorElement>);
  if (!prevented) state.navigation.push({ to: link.to, params: link.params, auxiliary });
  return event;
}
function blocked(captured: LinkProps[]) {
  for (const link of captured)
    for (const auxiliary of [false, true]) {
      const event = invoke(link, auxiliary);
      expect(event.preventDefault).toHaveBeenCalledTimes(1);
      expect(event.stopPropagation).toHaveBeenCalledTimes(1);
    }
}
function rawButton(button: HTMLElement) {
  const property = Object.getOwnPropertyNames(button).find((name) =>
    name.startsWith("__reactProps$"),
  );
  const props: unknown = property ? Reflect.get(button, property) : undefined;
  if (
    !props ||
    typeof props !== "object" ||
    !("onClick" in props) ||
    typeof props.onClick !== "function"
  )
    throw new Error("Missing synthetic header retry callback.");
  return props.onClick as () => void;
}
function retry() {
  return screen.getAllByRole("button", { name: "Business links unavailable. Retry" });
}
async function failed() {
  await waitFor(() => expect(retry()).toHaveLength(2));
  masked();
}
async function settle(work: () => void = () => {}) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

beforeEach(() => {
  state.account = "account-a";
  state.loading = false;
  state.admin =
    state.staff =
    state.sales =
    state.moderator =
    state.support =
    state.advertising =
      false;
  state.businesses
    .mockReset()
    .mockImplementation(async () => response([row(state.account === "account-b" ? "B" : "A")]));
  state.profile.mockReset().mockImplementation(async () => response(profile()));
  state.transports = [];
  state.links.clear();
  state.navigation = [];
  state.navigate.mockReset();
  state.signOut.mockReset().mockResolvedValue(undefined);
  state.notifications.mockReset();
  state.success.mockReset();
  state.error.mockReset();
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  vi.restoreAllMocks();
});

// Actual header/hook/React/QueryClient. Thin menus expose desktop/mobile links;
// fluent Supabase, Auth, navigation and notifications are synthetic. No native
// Auth/RLS/role authorization, live deployment or global cache-erasure claim.
// The separate user-notifications cache is mocked, not repaired or accepted.
describe("site header private business lifetimes", () => {
  it("permits all five current business click/aux links while retaining public navigation", async () => {
    show();
    await ready();
    const current = privateLinks();
    expect(current).toHaveLength(5);
    expect(current.filter((link) => link.to.endsWith("/billing"))).toHaveLength(2);
    expect(current.every((link) => link.params?.businessId === "business-A")).toBe(true);
    for (const link of current)
      for (const aux of [false, true]) {
        const event = invoke(link, aux);
        expect(event.preventDefault).not.toHaveBeenCalled();
        expect(event.stopPropagation).not.toHaveBeenCalled();
      }
    expect(state.navigation).toHaveLength(10);
    for (const to of [
      "/browse/$category",
      "/businesses",
      "/parts",
      "/rides",
      "/wanted",
      "/workspace",
      "/sell",
    ])
      expect(links().some((link) => link.to === to)).toBe(true);
    const publicLink = links().find((link) => link.to === "/parts")!;
    expect(invoke(publicLink).preventDefault).not.toHaveBeenCalled();
    expect(state.notifications).toHaveBeenCalledWith({
      limit: 1,
      category: "messages",
      enabled: true,
    });
  });

  it("permits the three current setup links with original kind-label and private setup copy", async () => {
    state.businesses.mockResolvedValue(response([]));
    state.profile.mockResolvedValue(
      response({
        seller_type: "business",
        business_kind: "repair_shop",
        business_name: "PRIVATE-SETUP-A",
      }),
    );
    show();
    await waitFor(() => expect(privateLinks()).toHaveLength(3));
    expect(privateLinks().every((link) => link.to === "/businesses/submit")).toBe(true);
    expect(screen.getAllByText(/Finish setting up your repair shop business/)).toHaveLength(2);
    expect(screen.getByText("Continue with PRIVATE-SETUP-A")).toBeInTheDocument();
    for (const link of privateLinks())
      for (const aux of [false, true])
        expect(invoke(link, aux).preventDefault).not.toHaveBeenCalled();
    expect(state.navigation).toHaveLength(6);
  });

  it("preserves both exact transport vectors, owner filters and one shared consumed AbortSignal", async () => {
    state.businesses.mockResolvedValueOnce(response([{ ...row(), type_slug: null }]));
    const view = show();
    await ready();
    expect(state.transports).toHaveLength(2);
    const [business, person] = state.transports;
    expect(business.signal).toBeInstanceOf(AbortSignal);
    expect(person.signal).toBe(business.signal);
    expect(business.steps).toEqual([
      ["from", "businesses"],
      ["select", "id,name,type_slug,status"],
      ["eq", "owner_id", "account-a"],
      ["in", "status", ["active", "pending", "hidden"]],
      ["order", "created_at", { ascending: false }],
      ["limit", 6],
      ["abortSignal", business.signal],
    ]);
    expect(person.steps).toEqual([
      ["from", "profiles"],
      ["select", "seller_type, business_kind, business_name"],
      ["eq", "id", "account-a"],
      ["maybeSingle"],
      ["abortSignal", person.signal],
    ]);
    const query = view.client.getQueryCache().find({ queryKey: key(), exact: true });
    expect(query!.options).toMatchObject({
      retry: false,
      gcTime: 0,
      staleTime: 0,
      refetchOnMount: "always",
      structuralSharing: false,
    });
    expect(Reflect.get(query!.options, "placeholderData")).toBeUndefined();
  });

  it.each(["business-first", "profile-first"] as const)(
    "waits for both successful reads in %s settlement order",
    async (order) => {
      const business = deferred<Response>();
      const person = deferred<Response>();
      state.businesses.mockReturnValueOnce(business.promise);
      state.profile.mockReturnValueOnce(person.promise);
      show();
      await waitFor(() => expect(state.profile).toHaveBeenCalledTimes(1));
      await settle(() => {
        if (order === "business-first") business.resolve(response([row()]));
        else person.resolve(response(profile()));
      });
      masked();
      expect(screen.getAllByText("Loading businesses…")).toHaveLength(2);
      await settle(() => {
        if (order === "business-first") person.resolve(response(profile()));
        else business.resolve(response([row()]));
      });
      await ready();
    },
  );

  it.each([
    "null-profile",
    "missing-nullable-fields",
    "private-profile",
    "business-missing-nullable-fields",
  ] as const)("preserves empty-list %s semantics without inventing business rows", async (mode) => {
    state.businesses.mockResolvedValue(response([]));
    const person =
      mode === "null-profile"
        ? null
        : mode === "missing-nullable-fields"
          ? {}
          : mode === "private-profile"
            ? profile()
            : { seller_type: "business" };
    state.profile.mockResolvedValue(response(person));
    const view = show();
    await waitFor(() => expect(view.client.getQueryState(key())?.status).toBe("success"));
    await waitFor(() => expect(screen.queryAllByText("Loading businesses…")).toHaveLength(0));
    if (mode === "business-missing-nullable-fields") {
      expect(privateLinks()).toHaveLength(3);
      expect(screen.getAllByText(/Finish setting up your business/)).toHaveLength(2);
      expect(screen.getByText("Add details to publish your page")).toBeInTheDocument();
    } else masked();
    expect(
      screen.queryAllByRole("button", { name: "Business links unavailable. Retry" }),
    ).toHaveLength(0);
  });

  it.each(
    (["businesses", "profile"] as const).flatMap((table) =>
      (["error", "reject"] as const).map((mode) => ({ table, mode })),
    ),
  )(
    "contains the $table $mode branch in generic retryable UI, never setup or raw detail",
    async ({ table, mode }) => {
      const fn = state[table];
      if (mode === "error")
        fn.mockResolvedValueOnce(
          response(table === "businesses" ? [] : profile(), { message: "PRIVATE-READ-ERROR" }),
        );
      else fn.mockRejectedValueOnce(new Error("PRIVATE-READ-ERROR"));
      show();
      await failed();
      expect(screen.queryByText(/PRIVATE-READ-ERROR/)).not.toBeInTheDocument();
      expect(state.businesses).toHaveBeenCalledTimes(1);
      expect(state.profile).toHaveBeenCalledTimes(1);
      expect(state.error).not.toHaveBeenCalled();
      fireEvent.click(retry()[0]);
      await ready();
      expect(state.businesses).toHaveBeenCalledTimes(2);
      expect(state.profile).toHaveBeenCalledTimes(2);
    },
  );

  it.each([
    "null-businesses",
    "blank-id",
    "numeric-name",
    "missing-type",
    "array-profile",
    "numeric-profile-field",
  ] as const)("rejects a malformed %s response before revealing private controls", async (mode) => {
    if (mode === "null-businesses") state.businesses.mockResolvedValueOnce(response(null));
    if (mode === "blank-id")
      state.businesses.mockResolvedValueOnce(response([{ ...row(), id: " " }]));
    if (mode === "numeric-name")
      state.businesses.mockResolvedValueOnce(response([{ ...row(), name: 4 }]));
    if (mode === "missing-type")
      state.businesses.mockResolvedValueOnce(
        response([{ id: "business-A", name: "PRIVATE-BUSINESS-A" }]),
      );
    if (mode === "array-profile") state.profile.mockResolvedValueOnce(response([]));
    if (mode === "numeric-profile-field")
      state.profile.mockResolvedValueOnce(response({ seller_type: "business", business_kind: 4 }));
    show();
    await failed();
    expect(state.error).not.toHaveBeenCalled();
  });

  it.each(["signed-out", "loading"] as const)(
    "keeps public navigation but starts no private reads while %s",
    (mode) => {
      if (mode === "signed-out") state.account = null;
      else state.loading = true;
      show();
      masked();
      expect(state.transports).toHaveLength(0);
      expect(screen.queryAllByText("Loading businesses…")).toHaveLength(0);
      expect(links().some((link) => link.to === "/parts")).toBe(true);
      expect(
        invoke(links().find((link) => link.to === "/parts")!).preventDefault,
      ).not.toHaveBeenCalled();
      expect(state.notifications).toHaveBeenCalledWith({
        limit: 1,
        category: "messages",
        enabled: false,
      });
    },
  );

  it.each(["valid", "malformed"] as const)(
    "masks inherited %s scoped and unscoped caches until a fresh read",
    async (shape) => {
      const pending = deferred<Response>();
      state.businesses.mockReturnValueOnce(pending.promise);
      const client = newClient();
      client.setQueryData(["header-businesses"], derived("UNSCOPED"));
      client.setQueryData(
        key(),
        shape === "valid" ? derived("CACHED") : { list: [row("CACHED")], setup: null },
      );
      show(client);
      masked();
      expect(screen.getAllByText("Loading businesses…")).toHaveLength(2);
      await settle(() => pending.resolve(response([row()])));
      await ready();
    },
  );

  it.each(["list", "setup"] as const)(
    "masks a malformed current derived-cache %s and permits a fresh guarded retry",
    async (shape) => {
      const view = show();
      await ready();
      const old = privateLinks();
      const malformed =
        shape === "list"
          ? { ...derived(), list: [{ ...row(), id: " " }] }
          : { ...derived(), setup: { ...derived().setup, kindLabel: 42 } };
      act(() => {
        view.client.setQueryData(key(), malformed);
        blocked(old);
      });
      await failed();
      expect(state.navigation).toHaveLength(0);
      expect(state.error).not.toHaveBeenCalled();
      fireEvent.click(retry()[0]);
      await ready();
      expect(state.businesses).toHaveBeenCalledTimes(2);
      expect(invoke(privateLinks()[0]).preventDefault).not.toHaveBeenCalled();
    },
  );

  it.each(
    (["account", "loading", "signout", "unmount"] as const).flatMap((mode) =>
      (["resolve", "reject"] as const).map((outcome) => ({ mode, outcome })),
    ),
  )(
    "ignores pending old-scope $outcome after $mode and aborts both read signals",
    async ({ mode, outcome }) => {
      const business = deferred<Response>();
      const person = deferred<Response>();
      state.businesses.mockReturnValueOnce(business.promise);
      state.profile.mockReturnValueOnce(person.promise);
      const view = show();
      await waitFor(() => expect(state.transports).toHaveLength(2));
      const old = [...state.transports];
      if (mode === "account") state.account = "account-b";
      if (mode === "loading") state.loading = true;
      if (mode === "signout") state.account = null;
      if (mode === "unmount") view.unmount();
      else view.rerender(view.view());
      expect(old.every((read) => read.signal?.aborted)).toBe(true);
      await settle(() => {
        if (outcome === "resolve") {
          business.resolve(response([row("RETIRED")]));
          person.resolve(
            response({ seller_type: "business", business_name: "PRIVATE-SETUP-RETIRED" }),
          );
        } else {
          business.reject(new Error("PRIVATE-LATE-ERROR"));
          person.reject(new Error("PRIVATE-LATE-PROFILE"));
        }
      });
      if (mode === "account") await ready("B");
      else if (mode !== "unmount") masked();
      expect(screen.queryAllByText(/RETIRED|PRIVATE-LATE/)).toHaveLength(0);
      expect(state.navigation).toHaveLength(0);
      expect(state.error).not.toHaveBeenCalled();
    },
  );

  it("observes account A-B-A with fresh reads and permanently blocks old A navigation", async () => {
    const view = show();
    await ready();
    const old = privateLinks();
    state.account = "account-b";
    view.rerender(view.view());
    await ready("B");
    const oldB = privateLinks();
    state.account = "account-a";
    view.rerender(view.view());
    await ready();
    act(() => {
      blocked(old);
      blocked(oldB);
    });
    expect(state.navigation).toHaveLength(0);
    expect(state.businesses).toHaveBeenCalledTimes(3);
    expect(invoke(privateLinks()[0]).preventDefault).not.toHaveBeenCalled();
  });

  it.each(["new-data", "same-data"] as const)(
    "retires captured navigation on an exact %s QueryState replacement while fresh new links remain usable",
    async (mode) => {
      const view = show();
      await ready();
      const old = privateLinks();
      const original = view.client.getQueryData(key());
      act(() => {
        view.client.setQueryData(key(), mode === "same-data" ? original : derived("REPLACED"));
        blocked(old);
      });
      expect(state.navigation).toHaveLength(0);
      await ready(mode === "same-data" ? "A" : "REPLACED");
      expect(invoke(privateLinks()[0]).preventDefault).not.toHaveBeenCalled();
    },
  );

  it("masks idle invalidation synchronously, permits one explicit refresh and retires the captured old refresh", async () => {
    const pending = deferred<Response>();
    const view = show();
    await ready();
    const old = privateLinks();
    act(() => {
      void view.client.invalidateQueries({ queryKey: key(), exact: true, refetchType: "none" });
      blocked(old);
    });
    masked();
    const refreshButtons = screen.getAllByRole("button", { name: "Refresh businesses" });
    expect(refreshButtons).toHaveLength(2);
    const captured = rawButton(refreshButtons[0]);
    state.businesses.mockReturnValueOnce(pending.promise);
    act(() => {
      captured();
      captured();
    });
    await waitFor(() => expect(state.businesses).toHaveBeenCalledTimes(2));
    masked();
    expect(screen.queryAllByRole("button", { name: "Refresh businesses" })).toHaveLength(0);
    await settle(() => pending.resolve(response([row()])));
    await ready();
    act(() => {
      captured();
    });
    await settle();
    expect(state.businesses).toHaveBeenCalledTimes(2);
    expect(state.navigation).toHaveLength(0);
  });

  it("masks a real refetch and blocks old links without reviving them after successful settlement", async () => {
    const pending = deferred<Response>();
    const view = show();
    await ready();
    const old = privateLinks();
    state.businesses.mockReturnValueOnce(pending.promise);
    act(() => {
      void view.client.refetchQueries({ queryKey: key(), exact: true });
      blocked(old);
    });
    await waitFor(() => expect(state.businesses).toHaveBeenCalledTimes(2));
    masked();
    await settle(() => pending.resolve(response([row()])));
    await ready();
    act(() => {
      blocked(old);
    });
    expect(state.navigation).toHaveLength(0);
    expect(invoke(privateLinks()[0]).preventDefault).not.toHaveBeenCalled();
  });

  it("rejects a captured retry after its exact cached state is replaced", async () => {
    state.businesses.mockRejectedValueOnce(new Error("PRIVATE-FAIL"));
    const view = show();
    await failed();
    const captured = rawButton(retry()[0]);
    act(() => {
      view.client.setQueryData(key(), derived());
      captured();
    });
    await ready();
    expect(state.businesses).toHaveBeenCalledTimes(1);
  });

  it.each(["account", "loading", "signout", "unmount"] as const)(
    "rejects a captured retry after %s retirement",
    async (mode) => {
      state.businesses.mockRejectedValueOnce(new Error("PRIVATE-FAIL"));
      const view = show();
      await failed();
      const captured = rawButton(retry()[0]);
      if (mode === "account") state.account = "account-b";
      if (mode === "loading") state.loading = true;
      if (mode === "signout") state.account = null;
      if (mode === "unmount") view.unmount();
      else view.rerender(view.view());
      act(() => {
        captured();
      });
      await settle();
      expect(state.businesses).toHaveBeenCalledTimes(mode === "account" ? 2 : 1);
      expect(state.error).not.toHaveBeenCalled();
    },
  );

  it("single-flights a captured current retry and rejects it again after success", async () => {
    state.businesses.mockRejectedValueOnce(new Error("PRIVATE-FAIL"));
    show();
    await failed();
    const captured = rawButton(retry()[0]);
    const pending = deferred<Response>();
    state.businesses.mockReturnValueOnce(pending.promise);
    act(() => {
      captured();
      captured();
    });
    await waitFor(() => expect(state.businesses).toHaveBeenCalledTimes(2));
    masked();
    await settle(() => pending.resolve(response([row()])));
    await ready();
    act(() => {
      captured();
    });
    await settle();
    expect(state.businesses).toHaveBeenCalledTimes(2);
  });

  it("requires fresh private reads on same-account remount and keeps retired links blocked", async () => {
    const client = newClient();
    const oldView = show(client);
    await ready();
    const old = privateLinks();
    oldView.unmount();
    const pending = deferred<Response>();
    state.businesses.mockReturnValueOnce(pending.promise);
    show(client);
    masked();
    act(() => {
      blocked(old);
    });
    await settle(() => pending.resolve(response([row()])));
    await ready();
    expect(state.businesses).toHaveBeenCalledTimes(2);
    expect(state.navigation).toHaveLength(0);
  });

  it.each(["regular", "admin", "moderator", "support"] as const)(
    "preserves existing %s navigation policy without granting business authority",
    async (role) => {
      state.admin = role === "admin";
      state.moderator = role === "moderator";
      state.support = role === "support";
      state.staff = role !== "regular";
      show();
      await ready();
      const destinations = links().map((link) => link.to);
      expect(destinations.includes("/admin/listings")).toBe(
        role === "admin" || role === "moderator",
      );
      expect(destinations.includes("/admin/reports")).toBe(role === "admin" || role === "support");
      expect(destinations.includes("/admin/sales-reps")).toBe(role === "admin");
      expect(destinations.includes("/admin")).toBe(role === "admin");
      expect(privateLinks()).toHaveLength(5);
    },
  );

  it("survives root StrictMode replay with fresh signals and only current navigation", async () => {
    show(newClient(), true);
    await ready();
    expect(state.businesses.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(state.transports[0].signal?.aborted).toBe(true);
    expect(privateLinks()).toHaveLength(5);
    expect(invoke(privateLinks()[0]).preventDefault).not.toHaveBeenCalled();
  });

  it("retires all three setup links after observed account A-B-A", async () => {
    state.businesses.mockResolvedValue(response([]));
    state.profile.mockImplementation(async () =>
      response({
        seller_type: "business",
        business_kind: "repair_shop",
        business_name: state.account === "account-b" ? "PRIVATE-SETUP-B" : "PRIVATE-SETUP-A",
      }),
    );
    const view = show();
    await waitFor(() =>
      expect(screen.getByText("Continue with PRIVATE-SETUP-A")).toBeInTheDocument(),
    );
    const oldA = privateLinks();
    expect(oldA).toHaveLength(3);
    expect(oldA.every((link) => link.to === "/businesses/submit")).toBe(true);
    for (const link of oldA)
      for (const auxiliary of [false, true])
        expect(invoke(link, auxiliary).preventDefault).not.toHaveBeenCalled();
    expect(state.navigation).toHaveLength(6);
    state.navigation = [];
    state.account = "account-b";
    view.rerender(view.view());
    await waitFor(() =>
      expect(screen.getByText("Continue with PRIVATE-SETUP-B")).toBeInTheDocument(),
    );
    expect(screen.queryByText("Continue with PRIVATE-SETUP-A")).not.toBeInTheDocument();
    const oldB = privateLinks();
    expect(oldB).toHaveLength(3);
    expect(oldB.every((link) => link.to === "/businesses/submit")).toBe(true);
    for (const link of oldB)
      for (const auxiliary of [false, true])
        expect(invoke(link, auxiliary).preventDefault).not.toHaveBeenCalled();
    expect(state.navigation).toHaveLength(6);
    state.navigation = [];
    state.account = "account-a";
    view.rerender(view.view());
    await waitFor(() =>
      expect(screen.getByText("Continue with PRIVATE-SETUP-A")).toBeInTheDocument(),
    );
    expect(screen.queryByText("Continue with PRIVATE-SETUP-B")).not.toBeInTheDocument();
    const freshA = privateLinks();
    expect(freshA).toHaveLength(3);
    act(() => {
      blocked(oldA);
      blocked(oldB);
    });
    expect(state.navigation).toHaveLength(0);
    for (const link of freshA)
      for (const auxiliary of [false, true])
        expect(invoke(link, auxiliary).preventDefault).not.toHaveBeenCalled();
    expect(state.navigation).toHaveLength(6);
    expect(state.businesses).toHaveBeenCalledTimes(3);
    expect(state.profile).toHaveBeenCalledTimes(3);
  });

  it("retires all three setup links after identical-data QueryState replacement", async () => {
    state.businesses.mockResolvedValue(response([]));
    state.profile.mockResolvedValue(
      response({
        seller_type: "business",
        business_kind: "repair_shop",
        business_name: "PRIVATE-SETUP-A",
      }),
    );
    const view = show();
    await waitFor(() =>
      expect(screen.getByText("Continue with PRIVATE-SETUP-A")).toBeInTheDocument(),
    );
    const old = privateLinks();
    expect(old).toHaveLength(3);
    expect(old.every((link) => link.to === "/businesses/submit")).toBe(true);
    const snapshot = view.client.getQueryData(key());
    const originalState = view.client.getQueryState(key());
    expect(snapshot).toBeDefined();
    act(() => {
      view.client.setQueryData(key(), snapshot);
      blocked(old);
    });
    expect(view.client.getQueryData(key())).toBe(snapshot);
    expect(view.client.getQueryState(key())).not.toBe(originalState);
    expect(state.navigation).toHaveLength(0);
    await waitFor(() => {
      expect(privateLinks()).toHaveLength(3);
      expect(privateLinks()[0].onClick).not.toBe(old[0].onClick);
    });
    const fresh = privateLinks();
    expect(fresh.every((link) => link.to === "/businesses/submit")).toBe(true);
    for (const link of fresh)
      for (const auxiliary of [false, true])
        expect(invoke(link, auxiliary).preventDefault).not.toHaveBeenCalled();
    expect(state.navigation).toHaveLength(6);
    expect(state.businesses).toHaveBeenCalledTimes(1);
    expect(state.profile).toHaveBeenCalledTimes(1);
  });
});
