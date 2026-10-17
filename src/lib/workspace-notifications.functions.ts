import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Returns notification counts + recent items for a business workspace.
 * "Unread" is derived from existing status fields:
 *  - tow_requests:      status in ('open','accepted') and created in last 7d
 *  - business_inquiries: status = 'new'
 *  - business_bookings:  status = 'pending'
 *  - messages:           recipient_id = owner and read_at IS NULL
 */
export const getWorkspaceNotifications = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { businessId: string }) => d)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const businessId = data.businessId;
    const forbidden = new Error("Forbidden");

    try {
      const memberResult = await supabase.rpc("is_business_member", {
        _user: userId,
        _business: businessId,
      });
      if (
        !memberResult ||
        Array.isArray(memberResult) ||
        memberResult.error ||
        typeof memberResult.data !== "boolean"
      )
        throw new Error();
      if (!memberResult.data) throw forbidden;

      const ownerResult = await supabase
        .from("businesses")
        .select("owner_id")
        .eq("id", businessId)
        .maybeSingle();
      if (!ownerResult || Array.isArray(ownerResult) || ownerResult.error) throw new Error();
      const biz = ownerResult.data;
      if (
        biz !== null &&
        (!biz ||
          typeof biz !== "object" ||
          Array.isArray(biz) ||
          !Object.prototype.hasOwnProperty.call(biz, "owner_id") ||
          (biz.owner_id !== null &&
            (typeof biz.owner_id !== "string" || biz.owner_id.trim().length === 0)))
      )
        throw new Error();
      const ownerId = biz?.owner_id ?? null;

      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

      const [towRes, inqRes, bookRes, msgRes] = await Promise.all([
        ownerId
          ? supabase
              .from("tow_requests")
              .select("id,vehicle_summary,pickup_city,status,urgency,created_at")
              .eq("provider_id", ownerId)
              .in("status", ["open", "accepted"])
              .gte("created_at", sevenDaysAgo)
              .order("created_at", { ascending: false })
              .limit(10)
          : Promise.resolve({ data: [] }),
        supabase
          .from("business_inquiries")
          .select("id,name,message,created_at,status")
          .eq("business_id", businessId)
          .eq("status", "new")
          .order("created_at", { ascending: false })
          .limit(10),
        supabase
          .from("business_bookings")
          .select("id,customer_name,starts_at,created_at,status")
          .eq("business_id", businessId)
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(10),
        ownerId
          ? supabase
              .from("messages")
              .select("id,body,created_at,listing_id,sender_id")
              .eq("recipient_id", ownerId)
              .is("read_at", null)
              .order("created_at", { ascending: false })
              .limit(10)
          : Promise.resolve({ data: [] }),
      ]);
      if (
        [towRes, inqRes, bookRes, msgRes].some(
          (result) =>
            !result ||
            Array.isArray(result) ||
            ("error" in result && result.error) ||
            !Array.isArray(result.data),
        )
      )
        throw new Error();

      return {
        tow: towRes.data!,
        inquiries: inqRes.data!,
        bookings: bookRes.data!,
        messages: msgRes.data!,
        ownerId,
      };
    } catch (error) {
      if (error === forbidden) throw forbidden;
      throw new Error("Workspace notifications could not be loaded.");
    }
  });
