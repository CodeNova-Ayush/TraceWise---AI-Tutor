import "server-only";

export type ConfiguredAiProvider = "gemini" | "mistral" | "openrouter" | "fallback";

export function getProviderHealthSummary(): {
  providerConfigured: boolean;
  primaryProvider: ConfiguredAiProvider;
} {
  const geminiConfigured = Boolean(
    process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim(),
  );
  const mistralConfigured = Boolean(process.env.MISTRAL_API_KEY?.trim());
  const openrouterConfigured = Boolean(process.env.OPENROUTER_API_KEY?.trim());

  const primaryProvider: ConfiguredAiProvider = geminiConfigured
    ? "gemini"
    : mistralConfigured
      ? "mistral"
      : openrouterConfigured
        ? "openrouter"
        : "fallback";

  return {
    providerConfigured: primaryProvider !== "fallback",
    primaryProvider,
  };
}
