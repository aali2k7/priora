import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { CalendarService } from "@/server/services/calendar-service";
import { calendarAvailabilitySchema } from "@/lib/validators";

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

    const rawBody = await request.json().catch(() => ({}));
    const parsed = calendarAvailabilitySchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid availability parameters" },
        { status: 400 }
      );
    }

    const slots = await CalendarService.findAvailableMeetingSlots(
      session.user.id,
      parsed.data
    );

    return NextResponse.json({
      success: true,
      slots,
    });
  } catch (error: unknown) {
    console.error("[POST /api/calendar/availability] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to check calendar availability" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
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

    const { searchParams } = new URL(request.url);
    const parsed = calendarAvailabilitySchema.safeParse({
      durationMinutes: searchParams.get("durationMinutes") ?? undefined,
      maxSlots: searchParams.get("maxSlots") ?? undefined,
      daysAhead: searchParams.get("daysAhead") ?? undefined,
      userTimezone: searchParams.get("userTimezone") ?? undefined,
      recipientTimezone: searchParams.get("recipientTimezone") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid query parameters" },
        { status: 400 }
      );
    }

    const slots = await CalendarService.findAvailableMeetingSlots(
      session.user.id,
      parsed.data
    );

    return NextResponse.json({
      success: true,
      slots,
    });
  } catch (error: unknown) {
    console.error("[GET /api/calendar/availability] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to check calendar availability" },
      { status: 500 }
    );
  }
}
