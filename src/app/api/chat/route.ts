import { NextResponse } from "next/server";
import { OpenChatRequestSchema, runLiveOpenChat } from "@/lib/ai/chat.server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = OpenChatRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a clear question under 2000 characters." },
      { status: 400 },
    );
  }

  const result = await runLiveOpenChat(parsed.data);
  return NextResponse.json(result, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
