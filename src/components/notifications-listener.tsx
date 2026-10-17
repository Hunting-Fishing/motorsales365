import { useId, useLayoutEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

type ToastTicket = {
  id: string;
  active: boolean;
  publishing: boolean;
  dismissed: boolean;
  registered: boolean;
  used: boolean;
};

/** Client callback/resource custody only, not fresh server authority or durable delivery. */
export function NotificationsListener() {
  const { user, loading } = useAuth();
  if (loading || !user?.id || !user.id.trim()) return null;
  return <NotificationSubscription key={user.id} accountId={user.id} />;
}

function NotificationSubscription({ accountId }: { accountId: string }) {
  const qc = useQueryClient();
  const instanceId = useId();
  const generation = useRef(0);

  useLayoutEffect(() => {
    const epoch = ++generation.current;
    let active = true;
    let registering = true;
    let removed = false;
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let sequence = 0;
    const seen = new Set<string>();
    const owned = new Map<string, ToastTicket>();
    const current = () => active;
    const dismissOwned = (ticket: ToastTicket) => {
      if (ticket.publishing || ticket.dismissed) return;
      ticket.dismissed = true;
      try {
        // Known nonempty instance/epoch-owned IDs; never dismiss all.
        toast.dismiss(ticket.id);
      } catch {
        // Best effort only; no retry of an unknown UI-resource outcome.
      }
    };
    const removeOwned = () => {
      if (registering || removed || !channel) return;
      removed = true;
      try {
        void supabase.removeChannel(channel).catch(() => {
          // An attempt is not verified transport teardown; no retry.
        });
      } catch {
        // Captured callbacks remain retired even if transport cleanup fails.
      }
    };
    const retire = () => {
      active = false;
      seen.clear();
      const tickets = [...owned.values()];
      owned.clear();
      for (const ticket of tickets) ticket.active = false;
      for (const ticket of tickets) dismissOwned(ticket);
      removeOwned();
    };

    try {
      // Supabase reuses matching topics, so each committed lease needs its own.
      channel = supabase.channel(`notif-${accountId}-${instanceId}-${epoch}`);
      if (current())
        channel.on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "user_notifications",
            filter: `user_id=eq.${accountId}`,
          },
          (payload) => {
            if (!current()) return;
            try {
              const row: unknown = payload.new;
              if (!current() || !row || typeof row !== "object") return;
              const record = row as Record<string, unknown>;
              const target = record.user_id;
              if (!current() || target !== accountId) return;
              const id = record.id;
              if (!current() || typeof id !== "string" || !id.trim() || seen.has(id)) return;
              const title = record.title;
              if (!current()) return;
              const body = record.body;
              if (!current()) return;
              const link = record.link_url;
              if (
                !current() ||
                (title != null && typeof title !== "string") ||
                (body != null && typeof body !== "string") ||
                (link != null && typeof link !== "string")
              )
                return;
              seen.add(id);
              const ticket: ToastTicket = {
                id: `personal-notification-${instanceId}-${epoch}-${++sequence}`,
                active: true,
                publishing: true,
                dismissed: false,
                registered: false,
                used: false,
              };
              const release = () => {
                ticket.active = false;
                owned.delete(ticket.id);
              };
              owned.set(ticket.id, ticket);
              let returnedId: string | number;
              try {
                returnedId = toast(title ?? "New notification", {
                  id: ticket.id,
                  description: body ?? undefined,
                  onDismiss: release,
                  onAutoClose: release,
                  action: link
                    ? {
                        label: "Open",
                        onClick: (event) => {
                          if (!current() || !ticket.active || !ticket.registered || ticket.used) {
                            event.preventDefault();
                            return;
                          }
                          ticket.used = true;
                          try {
                            const location = window.location;
                            if (!current() || !ticket.active) {
                              event.preventDefault();
                              return;
                            }
                            location.href = link;
                          } catch {
                            // Unknown navigation result: contain it, never replay.
                            event.preventDefault();
                          }
                        },
                      }
                    : undefined,
                });
              } catch {
                ticket.publishing = false;
                release();
                dismissOwned(ticket);
                return;
              }
              ticket.publishing = false;
              if (!current() || !ticket.active || returnedId !== ticket.id) {
                release();
                dismissOwned(ticket);
                return;
              }
              ticket.registered = true;
              if (!current()) return;
              void qc
                .invalidateQueries({ queryKey: ["user-notifications", accountId] })
                .catch(() => {
                  // Read invalidation is not delivery/recovery acknowledgement.
                });
            } catch {
              // Malformed/reentrant event data cannot expose a retired private row.
            }
          },
        );
      if (current()) channel.subscribe();
    } catch {
      // Failed setup retires this lease; no automatic resubscription/fallback.
      retire();
    } finally {
      registering = false;
      if (!current()) removeOwned();
    }

    return retire;
  }, [accountId, instanceId, qc]);

  return null;
}
