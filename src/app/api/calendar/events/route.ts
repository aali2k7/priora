import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { CalendarService } from "@/server/services/calendar-service";
import { calendarEventSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = calendarEventSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid calendar event payload" },
        { status: 400 }
      );
    }

    const result = await CalendarService.createCalendarEvent(
      session.user.id,
      parsed.data
    );

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: unknown) {
    console.error("[POST /api/calendar/events] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create calendar event" },
      { status: 500 }
    );
  }
}
