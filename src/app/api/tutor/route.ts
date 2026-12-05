import { NextResponse } from "next/server";
import { evaluateLearnerTurn } from "@/lib/ai/provider";
import { MAX_LEARNER_TURNS } from "@/lib/tutoring/concept-card.public";
import { SubmitTurnRequestSchema } from "@/lib/tutoring/schemas";
import {
  sealRunState,
  unsealRunState,
  withRunLock,
} from "@/lib/tutoring/session-store";
import { applyTurnTransition, toPublicSnapshot } from "@/lib/tutoring/state-machine";

export async function POST(request: Request) {
  try {
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const parsed = SubmitTurnRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid tutoring request parameters." },
        { status: 400 },
      );
    }

    const { runId, revision, runToken, action, message, language } = parsed.data;
    const state = unsealRunState(runToken);

    if (!state || state.runId !== runId || state.revision !== revision) {
      return NextResponse.json(
        { error: "Session state is invalid or out of sync. Please start a new run." },
        { status: 409 },
      );
    }

    if (state.status === "COMPLETED" || state.learnerTurns >= MAX_LEARNER_TURNS) {
      return NextResponse.json(
        { error: "This run has already completed. Start a new run to continue." },
        { status: 409 },
      );
    }

    const updatedState = await withRunLock(runId, revision, async () => {
      const stateWithLanguage =
        state.language === language ? state : { ...state, language };

      const isExplicitShowSolution = action === "show_solution";
      const effectiveMessage = isExplicitShowSolution
        ? "Show me the worked solution."
        : message;

      const outcome = await evaluateLearnerTurn({
        state: stateWithLanguage,
        learnerMessage: effectiveMessage,
        isExplicitShowSolution,
      });

      const nextState = applyTurnTransition({
        state: stateWithLanguage,
        learnerMessage: effectiveMessage,
        confidence: isExplicitShowSolution ? undefined : parsed.data.confidence,
        evaluation: outcome.evaluation,
        claims: outcome.claims,
        tutorMessage: outcome.tutorMessage,
        isExplicitShowSolution,
        providerMode: outcome.providerMode,
        fallbackNotice: outcome.fallbackNotice,
      });

      return { result: nextState, newRevision: nextState.revision };
    });

    const nextToken = sealRunState(updatedState);
    const snapshot = toPublicSnapshot(updatedState, nextToken);

    const proto = request.headers.get("x-forwarded-proto");
    const isHttps = proto
      ? proto.split(",")[0].trim() === "https"
      : request.url.startsWith("https://");

    const response = NextResponse.json(snapshot, { status: 200 });
    response.cookies.set("tracewise_run", nextToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 3,
    });
    return response;
  } catch (err) {
    const code = err instanceof Error ? err.message : "";
    if (code === "STALE_REVISION" || code === "RUN_ALREADY_COMPLETED") {
      return NextResponse.json(
        { error: "Request superseded or run already completed." },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { error: "Unable to process tutoring turn right now." },
      { status: 500 },
    );
  }
}
