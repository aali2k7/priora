import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { RelationshipService } from "@/server/services/relationship-service";
import { safeIdSchema } from "@/lib/validators";

export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const idCheck = safeIdSchema.safeParse(searchParams.get("threadId") || "");

    if (!idCheck.success) {
      return NextResponse.json(
        { error: "Valid threadId query parameter is required" },
        { status: 400 }
      );
    }

    const context = await RelationshipService.getThreadRelationshipContext(
      session.user.id,
      idCheck.data
    );

    return NextResponse.json({ success: true, data: context });
  } catch (error: unknown) {
    console.error("[GET /api/ai/relationship-context] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load relationship context" },
      { status: 500 }
    );
  }
}
