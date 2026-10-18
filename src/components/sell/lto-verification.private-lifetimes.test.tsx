import React from "react";
import { flushSync } from "react-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LtoVerificationSection } from "./lto-verification";

type Outcome = { error: null | { message: string } };
const state = vi.hoisted(() => ({
  accountId: "" as string | null,
  loading: false,
  read: vi.fn<
    (options: { data: { listingId: string }; signal?: AbortSignal }) => Promise<unknown>
  >(),
  verify: vi.fn<(options: { data: { listingId: string } }) => Promise<{ status: string }>>(),
  remove: vi.fn<(options: { data: { documentId: string } }) => Promise<unknown>>(),
  upload: vi.fn<(path: string, file: File, options: unknown) => Promise<Outcome>>(),
  storageRemove: vi.fn<(paths: string[]) => Promise<Outcome>>(),
  rowDelete: vi.fn<(key: string, id: string) => Promise<Outcome>>(),
  insert: vi.fn<(value: unknown) => Promise<Outcome>>(),
  storageFrom: vi.fn<(bucket: string) => void>(),
  from: vi.fn<(table: string) => void>(),
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: state.accountId === null ? null : { id: state.accountId },
    loading: state.loading,
  }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/listing-verification.functions", () => ({
  getListingVerification: state.read,
  verifyListingDocuments: state.verify,
  deleteListingDocument: state.remove,
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    storage: {
      from: (bucket: string) => {
        state.storageFrom(bucket);
        return { upload: state.upload, remove: state.storageRemove };
      },
    },
    from: (table: string) => {
      state.from(table);
      return { insert: state.insert, delete: () => ({ eq: state.rowDelete }) };
    },
  },
}));
vi.mock("sonner", () => ({
  toast: {
    success: state.success,
    error: state.error,
    warning: state.warning,
    info: state.info,
  },
}));

const accountA = "91000000-0000-4000-8000-000000000001";
const accountB = "91000000-0000-4000-8000-000000000002";
const listingA = "92000000-0000-4000-8000-000000000001";
const listingB = "92000000-0000-4000-8000-000000000002";
const docId = "93000000-0000-4000-8000-000000000001";
const ok: Outcome = { error: null };
const clients: QueryClient[] = [];
const document = {
  id: docId,
  doc_type: "cr",
  storage_path: `${accountA}/old-cr.jpg`,
  mime_type: "image/jpeg",
  file_size: 2048,
  uploaded_at: "2026-10-18T00:00:00.000Z",
};
const result = (documents: unknown[] = [], verification: unknown = null) => ({
  documents,
  verification,
});
const envelope = (value: unknown, accountId = accountA, listingId = listingA) => ({
  accountId,
  listingId,
  value,
});
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function show(initial: string | null = listingA) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: 3, staleTime: Infinity, gcTime: Infinity },
      mutations: { retry: 3 },
    },
  });
  clients.push(client);
  const view = (listingId: string | null = initial) => (
    <QueryClientProvider client={client}>
      <LtoVerificationSection listingId={listingId} />
    </QueryClientProvider>
  );
  return { ...render(view()), client, view };
}
const fileInput = (kind: "cr" | "or" = "cr") =>
  screen.getByLabelText(
    kind === "cr" ? "Certificate of Registration (CR) file" : "Official Receipt (OR) file",
  ) as HTMLInputElement;
async function ready() {
  await screen.findByLabelText("Certificate of Registration (CR) file");
}
function query(client: QueryClient, listingId = listingA, accountId = state.accountId) {
  const found = client
    .getQueryCache()
    .findAll({ queryKey: ["listing-verification", listingId, accountId] });
  expect(found).toHaveLength(1);
  return found[0];
}
function captured(element: HTMLElement, name: "onClick" | "onChange") {
  const key = Object.getOwnPropertyNames(element).find((value) =>
    value.startsWith("__reactProps$"),
  );
  if (!key) throw new Error("Missing synthetic React props.");
  const handler: unknown = Reflect.get(Reflect.get(element, key) as object, name);
  if (typeof handler !== "function") throw new Error("Missing synthetic React callback.");
  return handler as (event?: unknown) => unknown;
}
async function settle(work: () => void) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((yes) => setTimeout(yes, 0));
  });
}
function noFeedback() {
  for (const mock of [state.success, state.error, state.warning, state.info])
    expect(mock).not.toHaveBeenCalled();
}
function noWrites() {
  for (const mock of [
    state.upload,
    state.storageRemove,
    state.rowDelete,
    state.insert,
    state.verify,
    state.remove,
  ]) {
    expect(mock).not.toHaveBeenCalled();
  }
}
beforeEach(() => {
  for (const value of Object.values(state))
    if (typeof value === "function" && "mockReset" in value) value.mockReset();
  state.accountId = accountA;
  state.loading = false;
  state.read.mockResolvedValue(result());
  state.verify.mockResolvedValue({ status: "lto_verified" });
  state.remove.mockResolvedValue({ ok: true });
  state.upload.mockResolvedValue(ok);
  state.storageRemove.mockResolvedValue(ok);
  state.rowDelete.mockResolvedValue(ok);
  state.insert.mockResolvedValue(ok);
});
afterEach(() => {
  cleanup();
  for (const client of clients.splice(0)) client.clear();
  vi.restoreAllMocks();
});

describe("LTO document client private lifetimes (synthetic transports only)", () => {
  it.each(["loading", "signed-out", "blank", "unsaved"])(
    "does not read or write while %s",
    (mode) => {
      state.loading = mode === "loading";
      if (mode === "signed-out") state.accountId = null;
      if (mode === "blank") state.accountId = "   ";
      show(mode === "unsaved" ? null : listingA);
      expect(
        screen.queryByLabelText("Certificate of Registration (CR) file"),
      ).not.toBeInTheDocument();
      expect(state.read).not.toHaveBeenCalled();
      noWrites();
    },
  );
  it("uses the exact read DTO, consumed signal, account/listing/reader key and private options", async () => {
    const shown = show();
    await ready();
    const q = query(shown.client);
    expect(q.queryKey).toEqual(["listing-verification", listingA, accountA, expect.any(String)]);
    expect(q.options).toMatchObject({
      staleTime: 0,
      gcTime: 0,
      refetchOnMount: "always",
      retry: false,
      placeholderData: undefined,
      structuralSharing: false,
    });
    expect(state.read).toHaveBeenCalledTimes(1);
    expect(state.read).toHaveBeenCalledWith({
      data: { listingId: listingA },
      signal: expect.any(AbortSignal),
    });
    expect(q.state.data).toEqual(envelope(result()));
    shown.unmount();
    noWrites();
  });
  it("does not display injected cached data during a pending fresh read or after its error", async () => {
    const pending = deferred<unknown>();
    state.read.mockReturnValue(pending.promise);
    const shown = show();
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(1));
    act(() => {
      shown.client.setQueryData(query(shown.client).queryKey, envelope(result([document])));
    });
    expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
    await settle(() => pending.reject(new Error("PRIVATE PROVIDER FAILURE")));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Document verification could not be loaded.",
    );
    expect(screen.queryByText("PRIVATE PROVIDER FAILURE")).not.toBeInTheDocument();
    noWrites();
  });
  it.each([
    null,
    result([{ ...document, doc_type: "passport" }]),
    result([], { status: "unknown", checked_at: null, mismatches_json: [] }),
  ])("rejects malformed selected source shape %# without controls", async (value) => {
    state.read.mockResolvedValue(value);
    show();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Document verification could not be loaded.",
    );
    expect(
      screen.queryByLabelText("Certificate of Registration (CR) file"),
    ).not.toBeInTheDocument();
    expect(state.read).toHaveBeenCalledTimes(1);
    noWrites();
  });
  it.each(["account", "listing"])("rejects an invalid current cache envelope %s", async (field) => {
    const shown = show();
    await ready();
    const value = envelope(result());
    act(() => {
      shown.client.setQueryData(
        query(shown.client).queryKey,
        field === "account" ? { ...value, accountId: accountB } : { ...value, listingId: listingB },
      );
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Document verification could not be loaded.",
    );
    noWrites();
  });
  it("retains mismatch presentation and string/null field-check values", async () => {
    state.read.mockResolvedValue(
      result([document], {
        status: "mismatch",
        checked_at: null,
        mismatches_json: [
          {
            field: "vin",
            label: "Synthetic VIN",
            listingValue: "LISTING-VIN",
            documentValue: null,
            match: "missing",
          },
        ],
      }),
    );
    show();
    await ready();
    expect(screen.getByText("Mismatch found")).toBeInTheDocument();
    expect(screen.getByText("Synthetic VIN")).toBeInTheDocument();
    expect(screen.getByText("LISTING-VIN")).toBeInTheDocument();
    noWrites();
  });
  it.each(["invalidated", "paused", "error"])(
    "masks controls in %s state and fences old file callbacks",
    async (mode) => {
      const shown = show();
      await ready();
      const old = captured(fileInput(), "onChange");
      const q = query(shown.client);
      act(() => {
        if (mode === "invalidated")
          void shown.client.invalidateQueries({
            queryKey: q.queryKey,
            exact: true,
            refetchType: "none",
          });
        else
          q.setState(
            mode === "paused"
              ? { fetchStatus: "paused" }
              : { status: "error", error: new Error("private") },
          );
      });
      expect(
        screen.queryByLabelText("Certificate of Registration (CR) file"),
      ).not.toBeInTheDocument();
      await settle(() => {
        void old({ target: { files: [new File(["x"], "stale.jpg")] } });
      });
      noWrites();
      if (mode === "invalidated") {
        fireEvent.click(screen.getByRole("button", { name: "Refresh verification" }));
        await ready();
      }
    },
  );
  it("retires callbacks on same-data whole QueryState replacement while current controls work", async () => {
    state.read.mockResolvedValue(result([document]));
    const shown = show();
    await ready();
    const old = captured(screen.getByRole("button", { name: "Verify documents" }), "onClick");
    const q = query(shown.client);
    act(() => {
      q.setState({ data: q.state.data });
    });
    await ready();
    await settle(() => {
      void old();
    });
    expect(state.verify).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Verify documents" }));
    await waitFor(() =>
      expect(state.verify).toHaveBeenCalledWith({ data: { listingId: listingA } }),
    );
  });
  it.each(["account ABA", "listing ABA", "loading", "sign-out", "unmount"])(
    "retires captured input/delete/verify on %s",
    async (mode) => {
      state.read.mockResolvedValue(result([document]));
      const shown = show();
      await ready();
      const oldInput = captured(fileInput(), "onChange");
      const oldDelete = captured(screen.getByRole("button", { name: "Remove" }), "onClick");
      const oldVerify = captured(
        screen.getByRole("button", { name: "Verify documents" }),
        "onClick",
      );
      if (mode === "unmount") shown.unmount();
      else {
        flushSync(() => {
          state.accountId =
            mode === "account ABA" ? accountB : mode === "sign-out" ? null : accountA;
          state.loading = mode === "loading";
          shown.rerender(shown.view(mode === "listing ABA" ? listingB : listingA));
        });
        if (mode.endsWith("ABA")) {
          await ready();
          flushSync(() => {
            state.accountId = accountA;
            shown.rerender(shown.view(listingA));
          });
          await ready();
        }
      }
      await settle(() => {
        void oldInput({ target: { files: [new File(["x"], "retired.jpg")] } });
        void oldDelete();
        void oldVerify();
      });
      noWrites();
      noFeedback();
    },
  );
  it("preserves full upload DTO, sanitized path, type/upsert and optional MIME fallback", async () => {
    vi.spyOn(Date, "now").mockReturnValue(123456);
    const shown = show();
    await ready();
    const file = new File(["CR"], "my CR (front).JPG", { type: "image/jpeg" });
    fireEvent.change(fileInput(), { target: { files: [file] } });
    await waitFor(() => expect(state.insert).toHaveBeenCalledTimes(1));
    const path = `${accountA}/${listingA}/cr_123456_my_CR_front_.JPG`;
    expect(state.upload).toHaveBeenCalledWith(path, file, {
      contentType: "image/jpeg",
      upsert: true,
    });
    expect(state.storageFrom).toHaveBeenCalledWith("listing-documents");
    expect(state.from).toHaveBeenCalledWith("listing_documents");
    expect(state.insert).toHaveBeenCalledWith({
      listing_id: listingA,
      user_id: accountA,
      doc_type: "cr",
      storage_path: path,
      mime_type: "image/jpeg",
      file_size: 2,
    });
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(2));
    await ready();
    const orFile = new File(["OR"], "receipt", { type: "" });
    fireEvent.change(fileInput("or"), { target: { files: [orFile] } });
    await waitFor(() => expect(state.insert).toHaveBeenCalledTimes(2));
    expect(state.upload).toHaveBeenLastCalledWith(
      `${accountA}/${listingA}/or_123456_receipt`,
      orFile,
      { contentType: "", upsert: true },
    );
    expect(state.insert).toHaveBeenLastCalledWith({
      listing_id: listingA,
      user_id: accountA,
      doc_type: "or",
      storage_path: `${accountA}/${listingA}/or_123456_receipt`,
      mime_type: "application/octet-stream",
      file_size: 2,
    });
  });
  it("retains selected replacement remove/delete bindings before insert", async () => {
    state.read.mockResolvedValue(result([document]));
    show();
    await ready();
    fireEvent.change(fileInput(), { target: { files: [new File(["x"], "replace.jpg")] } });
    await waitFor(() => expect(state.insert).toHaveBeenCalledTimes(1));
    expect(state.storageRemove).toHaveBeenCalledWith([document.storage_path]);
    expect(state.rowDelete).toHaveBeenCalledWith("id", docId);
    expect(state.upload.mock.invocationCallOrder[0]).toBeLessThan(
      state.storageRemove.mock.invocationCallOrder[0],
    );
    expect(state.storageRemove.mock.invocationCallOrder[0]).toBeLessThan(
      state.rowDelete.mock.invocationCallOrder[0],
    );
    expect(state.rowDelete.mock.invocationCallOrder[0]).toBeLessThan(
      state.insert.mock.invocationCallOrder[0],
    );
  });
  it.each(["upload", "storageRemove", "rowDelete", "insert"] as const)(
    "retirement after awaited %s prevents remaining phases/feedback",
    async (phase) => {
      state.read.mockResolvedValue(result([document]));
      const pending = deferred<Outcome>();
      state[phase].mockReturnValue(pending.promise);
      const shown = show();
      await ready();
      const invalidation = vi.spyOn(shown.client, "invalidateQueries");
      fireEvent.change(fileInput(), { target: { files: [new File(["x"], "late.jpg")] } });
      await waitFor(() => expect(state[phase]).toHaveBeenCalledTimes(1));
      flushSync(() => {
        state.accountId = accountB;
        shown.rerender(shown.view(listingB));
      });
      await ready();
      await settle(() => pending.resolve(ok));
      expect(state.upload).toHaveBeenCalledTimes(1);
      if (phase === "upload") expect(state.storageRemove).not.toHaveBeenCalled();
      if (phase === "upload" || phase === "storageRemove")
        expect(state.rowDelete).not.toHaveBeenCalled();
      if (phase !== "insert") expect(state.insert).not.toHaveBeenCalled();
      noFeedback();
      expect(invalidation).not.toHaveBeenCalled();
    },
  );
  it.each(["storageRemove", "rowDelete"] as const)(
    "stops replacement after returned %s error and blocks same-form replay",
    async (phase) => {
      state.read.mockResolvedValue(result([document]));
      state[phase].mockResolvedValue({ error: { message: "private" } });
      show();
      await ready();
      const oldInput = captured(fileInput("or"), "onChange");
      const oldVerify = captured(
        screen.getByRole("button", { name: "Verify documents" }),
        "onClick",
      );
      const oldDelete = captured(screen.getByRole("button", { name: "Remove" }), "onClick");
      fireEvent.change(fileInput(), { target: { files: [new File(["x"], "uncertain.jpg")] } });
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Reconcile document history and Storage records",
      );
      await settle(() => {
        void oldInput({ target: { files: [new File(["x"], "second.jpg")] } });
        void oldVerify();
        void oldDelete();
      });
      expect(state.upload).toHaveBeenCalledTimes(1);
      expect(state.insert).not.toHaveBeenCalled();
      expect(state.remove).not.toHaveBeenCalled();
      expect(state.verify).not.toHaveBeenCalled();
      if (phase === "storageRemove") expect(state.rowDelete).not.toHaveBeenCalled();
    },
  );
  it("rejects over-size input before writes without consuming the current form", async () => {
    show();
    await ready();
    const file = new File(["x"], "large.jpg");
    Object.defineProperty(file, "size", { value: 10 * 1024 * 1024 + 1 });
    fireEvent.change(fileInput(), { target: { files: [file] } });
    expect(state.error).toHaveBeenCalledWith("File too large (max 10 MB)");
    noWrites();
    fireEvent.change(fileInput(), { target: { files: [new File(["x"], "small.jpg")] } });
    await waitFor(() => expect(state.insert).toHaveBeenCalledTimes(1));
  });
  it("shares synchronous busy admission across upload/delete/verify callbacks", async () => {
    state.read.mockResolvedValue(result([document]));
    const pending = deferred<{ status: string }>();
    state.verify.mockReturnValue(pending.promise);
    show();
    await ready();
    const input = captured(fileInput(), "onChange");
    const remove = captured(screen.getByRole("button", { name: "Remove" }), "onClick");
    const verify = captured(screen.getByRole("button", { name: "Verify documents" }), "onClick");
    act(() => {
      void verify();
      void verify();
      void remove();
      void input({ target: { files: [new File(["x"], "busy.jpg")] } });
    });
    expect(state.verify).toHaveBeenCalledTimes(1);
    expect(state.upload).not.toHaveBeenCalled();
    expect(state.remove).not.toHaveBeenCalled();
    await settle(() => pending.resolve({ status: "lto_verified" }));
  });
  it.each(["verify resolve", "delete reject"])(
    "suppresses late %s after account/listing retirement",
    async (mode) => {
      state.read.mockResolvedValue(result([document]));
      const pending = deferred<{ status: string }>();
      if (mode.startsWith("verify")) state.verify.mockReturnValue(pending.promise);
      else state.remove.mockReturnValue(pending.promise);
      const shown = show();
      await ready();
      const invalidation = vi.spyOn(shown.client, "invalidateQueries");
      fireEvent.click(
        screen.getByRole("button", {
          name: mode.startsWith("verify") ? "Verify documents" : "Remove",
        }),
      );
      if (mode.startsWith("verify"))
        expect(state.verify).toHaveBeenCalledWith({ data: { listingId: listingA } });
      else expect(state.remove).toHaveBeenCalledWith({ data: { documentId: docId } });
      flushSync(() => {
        state.accountId = accountB;
        shown.rerender(shown.view(listingB));
      });
      await ready();
      await settle(() => {
        if (mode.endsWith("reject")) pending.reject(new Error("private"));
        else pending.resolve({ status: "lto_verified" });
      });
      noFeedback();
      expect(invalidation).not.toHaveBeenCalled();
    },
  );
  it.each(["upload", "verify"])(
    "rechecks scope after a reentrant %s result getter",
    async (writer) => {
      state.read.mockResolvedValue(result([document]));
      const shown = show();
      await ready();
      const key = query(shown.client).queryKey;
      const retire = () => {
        void shown.client.invalidateQueries({ queryKey: key, exact: true, refetchType: "none" });
      };
      if (writer === "upload") {
        const value = {} as Outcome;
        Object.defineProperty(value, "error", {
          get: () => {
            retire();
            return null;
          },
        });
        state.upload.mockResolvedValue(value);
        fireEvent.change(fileInput(), { target: { files: [new File(["x"], "getter.jpg")] } });
      } else {
        const value = {} as { status: string };
        Object.defineProperty(value, "status", {
          get: () => {
            retire();
            return "lto_verified";
          },
        });
        state.verify.mockResolvedValue(value);
        fireEvent.click(screen.getByRole("button", { name: "Verify documents" }));
      }
      await waitFor(() =>
        expect(
          screen.queryByLabelText("Certificate of Registration (CR) file"),
        ).not.toBeInTheDocument(),
      );
      expect(state.storageRemove).not.toHaveBeenCalled();
      expect(state.rowDelete).not.toHaveBeenCalled();
      expect(state.insert).not.toHaveBeenCalled();
      noFeedback();
    },
  );
});
