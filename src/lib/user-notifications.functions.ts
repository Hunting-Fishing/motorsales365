import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const listMyNotifications = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { limit?: number; unreadOnly?: boolean; category?: string }) =>
    z
      .object({
        limit: z.number().int().min(1).max(100).optional(),
        unreadOnly: z.boolean().optional(),
        category: z.string().min(1).max(64).optional(),
      })
      .parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    try {
      let q = supabase
        .from("user_notifications")
        .select(
          "id, category, title, body, link_url, entity_type, entity_id, metadata, read_at, created_at",
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(data.limit ?? 20);
      if (data.unreadOnly) q = q.is("read_at", null);
      if (data.category) q = q.eq("category", data.category);
      const itemsResult = await q;
      if (
        !itemsResult ||
        Array.isArray(itemsResult) ||
        itemsResult.error ||
        !Array.isArray(itemsResult.data)
      )
        throw new Error();

      let unreadCountQuery = supabase
        .from("user_notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .is("read_at", null);
      if (data.category) unreadCountQuery = unreadCountQuery.eq("category", data.category);
      const countResult = await unreadCountQuery;
      if (
        !countResult ||
        Array.isArray(countResult) ||
        countResult.error ||
        typeof countResult.count !== "number" ||
        !Number.isSafeInteger(countResult.count) ||
        countResult.count < 0
      )
        throw new Error();

      return { items: itemsResult.data, unreadCount: countResult.count };
    } catch {
      throw new Error("Notifications could not be loaded.");
    }
  });

export const markNotificationRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    const { error } = await supabase
      .from("user_notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", data.id)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const markAllNotificationsRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    const { error } = await supabase
      .from("user_notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", userId)
      .is("read_at", null);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
