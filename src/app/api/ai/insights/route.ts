import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { InsightsService } from "@/server/services/insights-service";

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const insights = await InsightsService.getExecutiveProductivityInsights(
      session.user.id
    );

    return NextResponse.json({ success: true, data: insights });
  } catch (error: unknown) {
    console.error("[GET /api/ai/insights] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load insights" },
      { status: 500 }
    );
  }
}
