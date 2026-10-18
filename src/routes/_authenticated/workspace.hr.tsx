import { createFileRoute } from "@tanstack/react-router";
import { useId } from "react";
import { SiteLayout } from "@/components/site-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { CertificatesContent } from "./workspace.certificates";
import { LeaveBalancesContent } from "./workspace.leave";
import { LeaveRequestsContent } from "./workspace.leave-requests";

export const Route = createFileRoute("/_authenticated/workspace/hr")({
  head: () => ({
    meta: [{ title: "HR & Leave — Shop Manager" }, { name: "robots", content: "noindex" }],
  }),
  component: HrPage,
});

function HrPage() {
  const { user, loading } = useAuth();
  const accountId = typeof user?.id === "string" ? user.id : "";

  return (
    <SiteLayout>
      {loading ? (
        <p role="status" className="px-4 py-10 text-center text-muted-foreground">
          Loading your workspace…
        </p>
      ) : accountId.trim() ? (
        <HrWorkspace key={accountId} />
      ) : (
        <p role="status" className="px-4 py-10 text-center text-muted-foreground">
          Sign in to use HR & leave management.
        </p>
      )}
    </SiteLayout>
  );
}

function HrWorkspace() {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="mx-auto max-w-6xl py-8">
      <div className="px-4">
        <h1 id={headingId} className="text-2xl font-bold">
          HR & leave management
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage staff requests, leave balances and certificates in one workspace.
        </p>
      </div>
      <Tabs defaultValue="requests" className="mt-6">
        <div className="overflow-x-auto px-4 pb-1">
          <TabsList aria-label="HR workflows">
            <TabsTrigger value="requests">Leave requests</TabsTrigger>
            <TabsTrigger value="balances">Leave balances</TabsTrigger>
            <TabsTrigger value="certificates">Certificates</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="requests">
          <LeaveRequestsContent />
        </TabsContent>
        <TabsContent value="balances">
          <LeaveBalancesContent />
        </TabsContent>
        <TabsContent value="certificates">
          <CertificatesContent />
        </TabsContent>
      </Tabs>
    </section>
  );
}
