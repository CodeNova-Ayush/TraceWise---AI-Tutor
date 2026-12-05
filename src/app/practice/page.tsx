import { TraceWiseApp } from "@/components/TraceWiseApp";
import type { StudioTabMode } from "@/lib/guide/feature-guide";
import { getPracticeInitialSnapshot } from "@/lib/tutoring/server-session";

export const dynamic = "force-dynamic";

function parseInitialTab(raw?: string): StudioTabMode {
  if (raw === "table" || raw === "code" || raw === "pad") return raw;
  return "text";
}

export default async function PracticePage({
  searchParams,
}: {
  searchParams: Promise<{ problem?: string; tab?: string }>;
}) {
  const params = await searchParams;
  const requestedProblem = params.problem?.trim() || "bs-canonical";
  const initialTab = parseInitialTab(params.tab);
  const initialSnapshot = await getPracticeInitialSnapshot(requestedProblem);
  return <TraceWiseApp initialSnapshot={initialSnapshot} initialTab={initialTab} />;
}
