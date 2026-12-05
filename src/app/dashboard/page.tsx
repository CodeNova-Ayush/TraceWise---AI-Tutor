import { DashboardView } from "@/components/DashboardView";
import { getProviderHealthSummary } from "@/lib/ai/status.server";
import { readServerSessionSnapshot } from "@/lib/tutoring/server-session";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const snapshot = await readServerSessionSnapshot();
  const { primaryProvider } = getProviderHealthSummary();
  return <DashboardView snapshot={snapshot} primaryProvider={primaryProvider} />;
}
