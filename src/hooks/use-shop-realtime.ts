import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Subscribes to realtime changes on shop_manager tables and invalidates
 * the matching TanStack Query keys so UI reflects live updates.
 */
export function useShopRealtime(
  tables: string[] = [
    "work_orders",
    "invoices",
    "expenses",
    "inventory_items",
    "customer_communications",
    "technician_schedules",
    "customer_reminders",
    "customer_segments",
    "customer_segment_assignments",
    "service_reminders",
    "customer_loyalty",
    "discount_codes",
    "shift_templates",
    "shift_swap_requests",
    "stock_alerts",
    "service_automation_rules",
    "staff_certificates",
    "staff_certificate_types",
    "employee_leave_balances",
    "leave_types",
    "leave_requests",
    "journal_entries",
    "journal_entry_lines",
    "chart_of_accounts",
  ],
  scope?: { id: string; invalidate: () => void },
) {
  const qc = useQueryClient();
  useEffect(() => {
    let active = true;
    const channel = supabase.channel(scope ? `shop-manager-home:${scope.id}` : "shop-manager-live");
    for (const t of tables) {
      channel.on(
        "postgres_changes" as any,
        { event: "*", schema: "shop_manager", table: t },
        () => {
          if (!active) return;
          if (scope) {
            scope.invalidate();
            return;
          }
          qc.invalidateQueries({ queryKey: ["shop-manager", t] });
          qc.invalidateQueries({ queryKey: ["shop-manager", "dashboard"] });
        },
      );
    }
    channel.subscribe();
    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [qc, tables.join(","), scope]);
}
