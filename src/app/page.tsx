import { LandingExperience } from "@/components/LandingExperience";
import { getProviderHealthSummary } from "@/lib/ai/status.server";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const { primaryProvider } = getProviderHealthSummary();
  return <LandingExperience primaryProvider={primaryProvider} />;
}
