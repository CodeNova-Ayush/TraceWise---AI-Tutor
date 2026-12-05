import "server-only";

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import type { RunState } from "@/types/tutoring";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const TAG_BYTES = 16;

// Deterministic deployment-scoped key when custom secret is omitted so
// multi-lambda serverless SSR and API routes always share the same encryption key.
function getEncryptionKey(): Buffer {
  const secretMaterial =
    process.env.TRACEWISE_SESSION_SECRET?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    process.env.MISTRAL_API_KEY?.trim() ||
    process.env.OPENROUTER_API_KEY?.trim() ||
    [
      process.env.VERCEL_PROJECT_ID || "",
      process.env.VERCEL_GIT_COMMIT_SHA || "",
      "tracewise-default-deployment-cookie-key-v1",
    ].join(":");

  return createHash("sha256").update(secretMaterial).digest();
}

export function sealRunState(state: RunState): string {
  const key = getEncryptionKey();
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const rawJson = Buffer.from(JSON.stringify(state), "utf8");
  const compressed = deflateRawSync(rawJson);
  const encrypted = Buffer.concat([cipher.update(compressed), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

export function unsealRunState(token: string): RunState | null {
  try {
    const raw = Buffer.from(token, "base64url");
    if (raw.length <= IV_BYTES + TAG_BYTES) {
      return null;
    }
    const iv = raw.subarray(0, IV_BYTES);
    const tag = raw.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
    const ciphertext = raw.subarray(IV_BYTES + TAG_BYTES);

    const key = getEncryptionKey();
    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    const jsonText =
      decrypted[0] === 0x7b
        ? decrypted.toString("utf8")
        : inflateRawSync(decrypted).toString("utf8");
    const parsed = JSON.parse(jsonText) as RunState;
    if (!parsed || typeof parsed.runId !== "string" || typeof parsed.revision !== "number") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

interface GuardEntry {
  highestRevision: number;
  pending: Promise<unknown>;
  updatedAt: number;
}

const RUN_GUARDS = new Map<string, GuardEntry>();
const GUARD_TTL_MS = 1000 * 60 * 60 * 3; // 3 hours

function pruneExpiredGuards(): void {
  const cutoff = Date.now() - GUARD_TTL_MS;
  for (const [id, entry] of RUN_GUARDS.entries()) {
    if (entry.updatedAt < cutoff) {
      RUN_GUARDS.delete(id);
    }
  }
}

/**
 * Serializes mutations for the same runId and rejects stale revisions
 * (protects against rapid double-clicks, concurrent tabs, and replay).
 */
export async function withRunLock<T>(
  runId: string,
  expectedRevision: number,
  fn: () => Promise<{ result: T; newRevision: number }>,
): Promise<T> {
  pruneExpiredGuards();

  let guard = RUN_GUARDS.get(runId);
  if (!guard) {
    guard = {
      highestRevision: expectedRevision,
      pending: Promise.resolve(),
      updatedAt: Date.now(),
    };
    RUN_GUARDS.set(runId, guard);
  }

  let release!: () => void;
  const currentMutex = new Promise<void>((resolve) => {
    release = resolve;
  });
  const previous = guard.pending;
  guard.pending = previous.then(() => currentMutex).catch(() => currentMutex);

  await previous.catch(() => undefined);

  try {
    guard.updatedAt = Date.now();
    if (expectedRevision < guard.highestRevision) {
      throw new Error("STALE_REVISION");
    }
    const { result, newRevision } = await fn();
    guard.highestRevision = Math.max(guard.highestRevision, newRevision);
    return result;
  } finally {
    release();
  }
}

export function registerFreshRunGuard(runId: string): void {
  pruneExpiredGuards();
  RUN_GUARDS.set(runId, {
    highestRevision: 0,
    pending: Promise.resolve(),
    updatedAt: Date.now(),
  });
}
