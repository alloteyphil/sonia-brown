import { addDays, format, parse } from "date-fns";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import type { AvailabilityInput } from "../../src/lib/domain/availability";
import { getRules, getSettings } from "./settings";

/** Reasons the system gives when an online checkout ends without payment. */
export const HOLD_EXPIRED_REASON = "Payment not completed within 15 minutes";
export const CHECKOUT_FAILED_REASON = "Payment could not be started";

/** An unpaid "pay later" request stops blocking its slot this long after it was made or rescheduled. */
export const REQUEST_HOLD_MS = 48 * 60 * 60_000;

/** An online checkout that was never paid. Anything with money or a flag on it is not abandoned. */
export function isAbandonedCheckout(b: Doc<"bookings">): boolean {
  return (
    b.status === "cancelled" &&
    b.cancellationReason === HOLD_EXPIRED_REASON &&
    b.amountPaid === 0 &&
    !b.needsAttention
  );
}

/** A booking blocks the calendar if it's confirmed, or pending and neither an expired hold nor a stale request. */
export function occupiesSlot(b: Doc<"bookings">, now: number): boolean {
  if (b.status !== "pending" && b.status !== "confirmed") return false;
  // Not `updatedAt`: saving a note mustn't take back a slot someone else may have booked.
  const requestedAt = b.slotRequestedAt ?? b.createdAt;
  if (b.status === "pending" && b.paymentChoice === "later" && b.amountPaid === 0 && requestedAt + REQUEST_HOLD_MS < now) {
    return false;
  }
  if (b.holdExpiresAt !== undefined && b.holdExpiresAt < now && b.amountPaid === 0) return false;
  return true;
}

export async function buildAvailabilityInput(
  ctx: QueryCtx,
  args: { durationMinutes: number; fromDate: string; toDate: string; excludeBookingId?: Doc<"bookings">["_id"] },
): Promise<AvailabilityInput> {
  const now = Date.now();
  const shift = (date: string, days: number) => format(addDays(parse(date, "yyyy-MM-dd", new Date()), days), "yyyy-MM-dd");
  const [settings, rules, blocked, bookings] = await Promise.all([
    getSettings(ctx),
    getRules(ctx),
    ctx.db
      .query("blockedDates")
      .withIndex("by_date", (q) => q.gte("date", args.fromDate).lte("date", args.toDate))
      .collect(),
    ctx.db
      .query("bookings")
      // One day either side, for bookings that run past midnight.
      .withIndex("by_date", (q) => q.gte("date", shift(args.fromDate, -1)).lte("date", shift(args.toDate, 1)))
      .collect(),
  ]);
  return {
    rules,
    blockedDates: blocked.map((b) => b.date),
    settings: {
      leadTimeHours: settings.leadTimeHours,
      maxBookingsPerDay: settings.maxBookingsPerDay,
      bufferMinutes: settings.bufferMinutes,
      slotIntervalMinutes: settings.slotIntervalMinutes,
      maxAdvanceDays: settings.maxAdvanceDays,
    },
    bookings: bookings
      .filter((b) => b._id !== args.excludeBookingId && occupiesSlot(b, now))
      .map((b) => ({ date: b.date, startTime: b.startTime, endTime: b.endTime })),
    durationMinutes: args.durationMinutes,
    now,
  };
}
