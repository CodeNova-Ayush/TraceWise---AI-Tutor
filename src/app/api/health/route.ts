import { NextResponse } from "next/server";
import { getProviderHealthSummary } from "@/lib/ai/status.server";

export async function GET() {
  const health = getProviderHealthSummary();
  return NextResponse.json({
    ok: true,
    product: "TraceWise",
    ...health,
  });
}
