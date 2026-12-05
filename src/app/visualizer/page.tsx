import { VisualizerLabView } from "@/components/VisualizerLabView";
import { getProblemPedagogy } from "@/lib/dsa/solutions.server";
import { DSA_PROBLEM_CATALOG } from "@/lib/dsa/problems.public";

export default async function VisualizerPage({
  searchParams,
}: {
  searchParams: Promise<{ problem?: string }>;
}) {
  const params = await searchParams;
  const solutionsById = Object.fromEntries(
    DSA_PROBLEM_CATALOG.map((p) => [p.id, getProblemPedagogy(p.id).solution]),
  );

  return (
    <VisualizerLabView
      initialProblemId={params.problem || "bs-canonical"}
      solutionsById={solutionsById}
    />
  );
}
