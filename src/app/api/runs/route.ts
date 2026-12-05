import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { StartRunRequestSchema } from "@/lib/tutoring/schemas";
import {
  registerFreshRunGuard,
  sealRunState,
  unsealRunState,
} from "@/lib/tutoring/session-store";
import { createInitialRunState, toPublicSnapshot } from "@/lib/tutoring/state-machine";

function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return process.env.NODE_ENV === "production";
  }
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("tracewise_run")?.value;
    if (!token) {
      return NextResponse.json({ hasRun: false, snapshot: null }, { status: 200 });
    }
    const state = unsealRunState(token);
    if (!state) {
      return NextResponse.json({ hasRun: false, snapshot: null }, { status: 200 });
    }
    return NextResponse.json(
      { hasRun: true, snapshot: toPublicSnapshot(state, token) },
      { status: 200 },
    );
  } catch {
    return NextResponse.json({ hasRun: false, snapshot: null }, { status: 200 });
  }
}

export async function POST(request: Request) {
  try {
    let body: unknown = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const parsed = StartRunRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid start run request." },
        { status: 400 },
      );
    }

    const state = createInitialRunState(parsed.data.language, parsed.data.problemId);
    registerFreshRunGuard(state.runId);
    const runToken = sealRunState(state);
    const snapshot = toPublicSnapshot(state, runToken);

    const response = NextResponse.json(snapshot, { status: 200 });
    response.cookies.set("tracewise_run", runToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttpsRequest(request),
      path: "/",
      maxAge: 60 * 60 * 3,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to start a new tutoring run." },
      { status: 500 },
    );
  }
}
