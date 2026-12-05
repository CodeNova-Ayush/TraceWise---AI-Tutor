import "server-only";

import { cookies } from "next/headers";
import {
  registerFreshRunGuard,
  sealRunState,
  unsealRunState,
} from "@/lib/tutoring/session-store";
import {
  createInitialRunState,
  toPublicSnapshot,
} from "@/lib/tutoring/state-machine";
import type { PublicRunSnapshot } from "@/types/tutoring";

export const RUN_COOKIE_NAME = "tracewise_run";

export async function readServerSessionSnapshot(): Promise<PublicRunSnapshot | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(RUN_COOKIE_NAME)?.value;
    if (!token) return null;
    const state = unsealRunState(token);
    if (!state) return null;
    return toPublicSnapshot(state, token);
  } catch {
    return null;
  }
}

export async function getPracticeInitialSnapshot(
  requestedProblemId = "bs-canonical",
): Promise<PublicRunSnapshot> {
  const existing = await readServerSessionSnapshot();
  if (existing && existing.problemId === requestedProblemId) {
    return existing;
  }
  const fresh = createInitialRunState("en", requestedProblemId);
  registerFreshRunGuard(fresh.runId);
  const runToken = sealRunState(fresh);
  return toPublicSnapshot(fresh, runToken);
}
