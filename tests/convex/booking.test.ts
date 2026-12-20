// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import schema from "../../convex/schema";
import { api, internal } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

const modules = import.meta.glob("../../convex/**/*.ts");

async function setup() {
  const t = convexTest(schema, modules);
  await t.mutation(internal.seed.run, {});
  const services = await t.query(api.public.services, {});
  const dinner = services.find((s) => s.name === "Private Dinner")!;
  const days = await t.query(api.public.availableDays, { serviceId: dinner._id, days: 60 });
  const date = days[3];
  const slots = await t.query(api.public.slots, { serviceId: dinner._id, date });
  return { t, dinner, date, time: slots[0].start };
}

const guest = (overrides: Record<string, unknown> = {}) => ({
  guests: 4,
  address: "12 Test Street, Osu, Accra",
  name: "Test Client",
  phone: "024 123 4567",
  email: "client@example.com",
  paymentChoice: "later" as const,
  ...overrides,
});

beforeEach(() => {
  vi.stubEnv("OWNER_EMAILS", "sonia@example.com");
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("booking flow", () => {
  it("prevents double-booking the same slot", async () => {
    const { t, dinner, date, time } = await setup();
    await t.mutation(internal.bookings.createBooking, { serviceId: dinner._id, date, startTime: time, ...guest() });
    await expect(
      t.mutation(internal.bookings.createBooking, {
        serviceId: dinner._id, date, startTime: time, ...guest({ email: "other@example.com" }),
      }),
    ).rejects.toThrow(/taken|no longer available/);
    const slots = await t.query(api.public.slots, { serviceId: dinner._id, date });
    expect(slots.some((s) => s.start === time)).toBe(false);
  });

  it("prices on the server and rejects bad guest counts", async () => {
    const { t, dinner, date, time } = await setup();
    await expect(
      t.mutation(internal.bookings.createBooking, { serviceId: dinner._id, date, startTime: time, ...guest({ guests: 1 }) }),
    ).rejects.toThrow(/at least 2/);
    const r = await t.mutation(internal.bookings.createBooking, { serviceId: dinner._id, date, startTime: time, ...guest({ paymentChoice: "deposit" }) });
    const b = await t.run((ctx) => ctx.db.get(r.bookingId));
    expect(b!.total).toBe(dinner.basePrice + dinner.pricePerGuest * 4);
    expect(r.chargeAmount).toBe(b!.depositDue);
    expect(b!.holdExpiresAt).toBeGreaterThan(Date.now());
  });

  it("releases an unpaid hold after it expires", async () => {
    const { t, dinner, date, time } = await setup();
    const r = await t.mutation(internal.bookings.createBooking, { serviceId: dinner._id, date, startTime: time, ...guest({ paymentChoice: "deposit" }) });
    await t.run((ctx) => ctx.db.patch(r.bookingId, { holdExpiresAt: Date.now() - 1000 }));
    await t.mutation(internal.bookings.expireHold, { bookingId: r.bookingId });
    const b = await t.run((ctx) => ctx.db.get(r.bookingId));
    expect(b!.status).toBe("cancelled");
    const slots = await t.query(api.public.slots, { serviceId: dinner._id, date });
    expect(slots.some((s) => s.start === time)).toBe(true);
  });

  it("applies a verified charge exactly once and auto-confirms", async () => {
    const { t, dinner, date, time } = await setup();
    const r = await t.mutation(internal.bookings.createBooking, { serviceId: dinner._id, date, startTime: time, ...guest({ paymentChoice: "deposit" }) });
    await t.mutation(internal.bookings.recordInitiatedPayment, { bookingId: r.bookingId, providerRef: "REF-1", amount: r.chargeAmount });
    const charge = { providerRef: "REF-1", amount: r.chargeAmount, currency: "GHS", channel: "mobile_money", paidAt: Date.now() };
    const first = await t.mutation(internal.bookings.applyVerifiedCharge, { ...charge, eventKey: "charge.success:1" });
    const replay = await t.mutation(internal.bookings.applyVerifiedCharge, { ...charge, eventKey: "charge.success:1" });
    const redirect = await t.mutation(internal.bookings.applyVerifiedCharge, charge);
    expect(first.applied).toBe(true);
    expect(replay.applied).toBe(false);
    expect(redirect.applied).toBe(false);
    const b = await t.run((ctx) => ctx.db.get(r.bookingId));
    expect(b!.amountPaid).toBe(r.chargeAmount);
    expect(b!.paymentStatus).toBe("deposit_paid");
    expect(b!.status).toBe("confirmed");
    expect(b!.holdExpiresAt).toBeUndefined();
  });

  it("rejects a charge in the wrong currency", async () => {
    const { t, dinner, date, time } = await setup();
    const r = await t.mutation(internal.bookings.createBooking, { serviceId: dinner._id, date, startTime: time, ...guest({ paymentChoice: "full" }) });
    await t.mutation(internal.bookings.recordInitiatedPayment, { bookingId: r.bookingId, providerRef: "REF-2", amount: r.chargeAmount });
    const res = await t.mutation(internal.bookings.applyVerifiedCharge, { providerRef: "REF-2", amount: r.chargeAmount, currency: "NGN", channel: "card", paidAt: null });
    expect(res.applied).toBe(false);
  });

  it("guest lookup needs the secret token", async () => {
    const { t, dinner, date, time } = await setup();
    const r = await t.mutation(internal.bookings.createBooking, { serviceId: dinner._id, date, startTime: time, ...guest() });
    expect(await t.query(api.public.bookingByReference, { reference: r.reference, token: "wrong" })).toBeNull();
    const ok = await t.query(api.public.bookingByReference, { reference: r.reference, token: r.accessToken });
    expect(ok?.status).toBe("pending");
  });
});

describe("owner dashboard", () => {
  it("blocks anyone who isn't the owner", async () => {
    const { t } = await setup();
    await expect(t.query(api.dashboard.overview, {})).rejects.toThrow(/sign in/);
    await expect(t.withIdentity({ email: "stranger@example.com" }).query(api.dashboard.overview, {})).rejects.toThrow(/only owner accounts/);
  });

  it("returns null for a booking id that's malformed or from another table", async () => {
    const { t, dinner } = await setup();
    const sonia = t.withIdentity({ email: "sonia@example.com", email_verified: true });
    expect(await sonia.query(api.dashboard.bookingDetail, { id: "not-a-real-id" })).toBeNull();
    expect(await sonia.query(api.dashboard.bookingDetail, { id: dinner._id })).toBeNull();
  });

  it("lets Sonia confirm a request, record cash and see the balance", async () => {
    const { t, dinner, date, time } = await setup();
    const sonia = t.withIdentity({ email: "sonia@example.com", email_verified: true });
    const r = await t.mutation(internal.bookings.createBooking, { serviceId: dinner._id, date, startTime: time, ...guest() });
    const id = r.bookingId as Id<"bookings">;

    await sonia.mutation(api.dashboard.setStatus, { id, status: "confirmed" });
    await expect(sonia.mutation(api.dashboard.setStatus, { id, status: "declined" })).rejects.toThrow(/can't be moved/);

    await sonia.mutation(api.dashboard.recordPayment, { id, kind: "charge", amount: 50000, method: "cash", paidAt: Date.now() });
    const d = await sonia.query(api.dashboard.bookingDetail, { id });
    expect(d!.status).toBe("confirmed");
    expect(d!.amountPaid).toBe(50000);
    expect(d!.balance).toBe(d!.total - 50000);
    expect(d!.payments[0].recordedBy).toBe("sonia@example.com");

    const overview = await sonia.query(api.dashboard.overview, {});
    expect(overview.stats.upcomingCount).toBeGreaterThan(0);
  });

  it("blocked dates disappear from the public calendar", async () => {
    const { t, dinner, date } = await setup();
    const sonia = t.withIdentity({ email: "sonia@example.com", email_verified: true });
    await sonia.mutation(api.admin.blockDate, { date });
    const days = await t.query(api.public.availableDays, { serviceId: dinner._id, days: 60 });
    expect(days).not.toContain(date);
  });
});

const SONIA = { email: "sonia@example.com", email_verified: true };
type Ctx = Awaited<ReturnType<typeof setup>>;

async function paidLink({ t, dinner, date, time }: Ctx, overrides: Record<string, unknown> = {}) {
  const r = await t.mutation(internal.bookings.createBooking, {
    serviceId: dinner._id, date, startTime: time, ...guest({ paymentChoice: "deposit", ...overrides }),
  });
  await t.mutation(internal.bookings.recordInitiatedPayment, { bookingId: r.bookingId, providerRef: "REF", amount: r.chargeAmount });
  const pay = () => t.mutation(internal.bookings.applyVerifiedCharge, { providerRef: "REF", amount: r.chargeAmount, currency: "GHS", channel: "card", paidAt: Date.now() });
  const get = () => t.run(async (ctx) => (await ctx.db.get(r.bookingId))!);
  const lapse = () => t.run((ctx) => ctx.db.patch(r.bookingId, { holdExpiresAt: Date.now() - 1000 }));
  return { ...r, pay, get, lapse };
}

describe("late and misplaced payments", () => {
  it("doesn't double-book when payment lands on a lapsed hold that is still pending", async () => {
    const s = await setup();
    const a = await paidLink(s);
    await a.lapse();
    await s.t.mutation(internal.bookings.createBooking, { serviceId: s.dinner._id, date: s.date, startTime: s.time, ...guest({ email: "b@example.com" }) });
    await a.pay();
    expect((await a.get()).status).toBe("cancelled");
    expect((await a.get()).needsAttention).toBeTruthy();

    const sonia = s.t.withIdentity(SONIA);
    expect((await sonia.query(api.dashboard.overview, {})).attention.map((b) => b._id)).toContain(a.bookingId);
    expect((await sonia.query(api.dashboard.listBookings, {})).map((b) => b._id)).toContain(a.bookingId);
    const range = await sonia.query(api.dashboard.bookingsInRange, { from: s.date, to: s.date });
    expect(range.bookings.map((b) => b._id)).toContain(a.bookingId);
    const seen = await s.t.query(api.public.bookingByReference, { reference: a.reference, token: a.accessToken });
    expect(seen).toMatchObject({ needsAttention: true, balance: 0 });
  });

  it("revives a released booking when the slot is free, but not on a blocked date", async () => {
    for (const blocked of [false, true]) {
      const s = await setup();
      const a = await paidLink(s);
      await a.lapse();
      await s.t.mutation(internal.bookings.expireHold, { bookingId: a.bookingId });
      if (blocked) await s.t.withIdentity(SONIA).mutation(api.admin.blockDate, { date: s.date });
      await a.pay();
      expect((await a.get()).status).toBe(blocked ? "cancelled" : "confirmed");
    }
  });

  it("keeps the travel buffer when reviving", async () => {
    const s = await setup();
    const a = await paidLink(s);
    await a.lapse();
    await s.t.mutation(internal.bookings.expireHold, { bookingId: a.bookingId });
    const b = await s.t.mutation(internal.bookings.createBooking, { serviceId: s.dinner._id, date: s.date, startTime: s.time, ...guest({ email: "b@example.com" }) });
    const end = (await a.get()).endTime;
    await s.t.run((ctx) => ctx.db.patch(b.bookingId, { startTime: end, endTime: "23:30" }));
    await a.pay();
    expect((await a.get()).status).toBe("cancelled");
  });

  it("flags a payment on a declined booking", async () => {
    const s = await setup();
    const a = await paidLink(s);
    await s.t.withIdentity(SONIA).mutation(api.dashboard.setStatus, { id: a.bookingId, status: "declined" });
    await a.pay();
    expect((await a.get()).status).toBe("declined");
    expect((await a.get()).needsAttention).toMatch(/declined/);
  });
});

describe("booking requests", () => {
  it("limits bookings per IP address", async () => {
    const s = await setup();
    const caller = s.t.withRequestMetadata({ ip: "203.0.113.9" });
    const attempt = (i: number) =>
      caller.mutation(internal.bookings.createBooking, {
        serviceId: s.dinner._id, date: s.date, startTime: s.time, ...guest({ email: `g${i}@example.com` }),
      });
    const first = await attempt(0);
    for (let i = 1; i < 15; i++) {
      await s.t.run(async (ctx) => {
        const row = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", "book:ip:203.0.113.9")).first();
        await ctx.db.patch(row!._id, { count: i + 1 });
      });
    }
    await s.t.run((ctx) => ctx.db.delete(first.bookingId));
    await expect(attempt(99)).rejects.toThrow(/Too many requests/);
  });

  it("reopens a request's slot after 48 hours and re-checks it on confirm", async () => {
    const s = await setup();
    const old = await s.t.mutation(internal.bookings.createBooking, { serviceId: s.dinner._id, date: s.date, startTime: s.time, ...guest() });
    await s.t.run((ctx) => ctx.db.patch(old.bookingId, { slotRequestedAt: Date.now() - 49 * 60 * 60_000 }));
    await s.t.mutation(internal.bookings.createBooking, { serviceId: s.dinner._id, date: s.date, startTime: s.time, ...guest({ email: "b@example.com" }) });
    await expect(s.t.withIdentity(SONIA).mutation(api.dashboard.setStatus, { id: old.bookingId, status: "confirmed" })).rejects.toThrow(/overlaps/);
  });

  it("doesn't take a stale request's slot back when Sonia edits it", async () => {
    const s = await setup();
    const sonia = s.t.withIdentity(SONIA);
    const { bookingId: id } = await s.t.mutation(internal.bookings.createBooking, { serviceId: s.dinner._id, date: s.date, startTime: s.time, ...guest() });
    await s.t.run((ctx) => ctx.db.patch(id, { slotRequestedAt: Date.now() - 49 * 60 * 60_000 }));
    await s.t.mutation(internal.bookings.createBooking, { serviceId: s.dinner._id, date: s.date, startTime: s.time, ...guest({ email: "b@example.com" }) });

    await sonia.mutation(api.dashboard.updateNotes, { id, internalNotes: "Call back" });
    await expect(sonia.mutation(api.dashboard.setStatus, { id, status: "confirmed" })).rejects.toThrow(/overlaps/);
    // Nor when money is recorded on it, which does make it hold its slot.
    await sonia.mutation(api.dashboard.recordPayment, { id, kind: "charge", amount: 1000, method: "cash", paidAt: Date.now() });
    await expect(sonia.mutation(api.dashboard.setStatus, { id, status: "confirmed" })).rejects.toThrow(/overlaps/);

    await sonia.mutation(api.dashboard.setStatus, { id, status: "confirmed", allowOverlap: true });
    expect((await sonia.query(api.dashboard.bookingDetail, { id }))!.status).toBe("confirmed");
  });

  it("turns a 0% deposit into a normal request", async () => {
    const s = await setup();
    await s.t.run(async (ctx) => ctx.db.patch((await ctx.db.query("settings").first())!._id, { depositPercent: 0 }));
    const r = await s.t.mutation(internal.bookings.createBooking, { serviceId: s.dinner._id, date: s.date, startTime: s.time, ...guest({ paymentChoice: "deposit" }) });
    expect(r.chargeAmount).toBe(0);
    const b = await s.t.run((ctx) => ctx.db.get(r.bookingId));
    expect(b).toMatchObject({ paymentChoice: "later" });
    expect(b!.holdExpiresAt).toBeUndefined();
  });

  it("doesn't let a booking change an existing client's details", async () => {
    const s = await setup();
    const r = await s.t.mutation(internal.bookings.createBooking, {
      serviceId: s.dinner._id, date: s.date, startTime: s.time, ...guest({ email: "ama.owusu@example.com", name: "Mallory", phone: "024 999 9999" }),
    });
    const sonia = s.t.withIdentity(SONIA);
    const list = await sonia.query(api.dashboard.listBookings, {});
    expect(list.find((b) => b._id === r.bookingId)!.customerName).toBe("Mallory");
    expect(list.filter((b) => b.customerEmail === "ama.owusu@example.com" && b._id !== r.bookingId).every((b) => b.customerName === "Ama Owusu")).toBe(true);
  });
});

describe("owner tools", () => {
  it("needs a verified email", async () => {
    const { t } = await setup();
    await expect(t.withIdentity({ email: "sonia@example.com", email_verified: false }).query(api.dashboard.overview, {})).rejects.toThrow(/verify/);
    await expect(t.withIdentity({ email: "sonia@example.com" }).query(api.dashboard.overview, {})).rejects.toThrow(/verify/);
  });

  it("validates an override reschedule and wraps past midnight", async () => {
    const s = await setup();
    const sonia = s.t.withIdentity(SONIA);
    const { bookingId: id } = await s.t.mutation(internal.bookings.createBooking, { serviceId: s.dinner._id, date: s.date, startTime: s.time, ...guest() });
    await expect(sonia.mutation(api.dashboard.reschedule, { id, date: s.date, startTime: "", override: true })).rejects.toThrow(/Pick a date/);
    await expect(sonia.mutation(api.dashboard.reschedule, { id, date: "2027-02-31", startTime: "10:00", override: true })).rejects.toThrow(/Pick a date/);
    await sonia.mutation(api.dashboard.reschedule, { id, date: s.date, startTime: "22:00", override: true });
    expect((await sonia.query(api.dashboard.bookingDetail, { id }))!.endTime).toBe("03:00");
  });

  it("keeps a service's slug when renamed and makes new ones unique", async () => {
    const { t, dinner } = await setup();
    const sonia = t.withIdentity(SONIA);
    const fields = { description: "", basePrice: 1, pricePerGuest: 1, minGuests: 1, maxGuests: 2, durationMinutes: 60, sortOrder: 9 };
    await sonia.mutation(api.admin.saveService, { id: dinner._id, name: "Dinner at Home", ...fields });
    await sonia.mutation(api.admin.saveService, { name: "Private Dinner", ...fields });
    const rows = await t.query(api.public.services, {});
    expect(rows.find((x) => x._id === dinner._id)!.slug).toBe("private-dinner");
    expect(rows.map((x) => x.slug)).toContain("private-dinner-2");
  });

  it("shows a client's newest phone number once Sonia has taken the booking", async () => {
    const s = await setup();
    const sonia = s.t.withIdentity(SONIA);
    const phone = async () => (await sonia.query(api.admin.listClients, {})).find((c) => c.email === "ama.owusu@example.com")!.phone;
    const { bookingId: id } = await s.t.mutation(internal.bookings.createBooking, {
      serviceId: s.dinner._id, date: s.date, startTime: s.time, ...guest({ email: "ama.owusu@example.com", name: "Ama Owusu", phone: "024 999 9999" }),
    });
    expect(await phone()).toBe("024 555 0101");
    await sonia.mutation(api.dashboard.setStatus, { id, status: "confirmed" });
    expect(await phone()).toBe("024 999 9999");
  });

  it("only accepts whole numbers for guest limits", async () => {
    const { t, dinner } = await setup();
    const fields = { name: "Dinner", description: "", basePrice: 1, pricePerGuest: 1, minGuests: 4.5, maxGuests: 8, durationMinutes: 60, sortOrder: 9 };
    await expect(t.withIdentity(SONIA).mutation(api.admin.saveService, { id: dinner._id, ...fields })).rejects.toThrow(/whole numbers/);
  });

  it("lets Sonia clear Instagram and open a longer booking window", async () => {
    const { t, dinner } = await setup();
    const sonia = t.withIdentity(SONIA);
    const current = await sonia.query(api.admin.getSettingsForOwner, {});
    await sonia.mutation(api.admin.saveSettings, { ...current, instagram: "" });
    expect((await t.query(api.public.businessInfo, {})).instagram).toBeUndefined();

    const a = await sonia.query(api.admin.getAvailability, {});
    const { rules, leadTimeHours, maxBookingsPerDay, bufferMinutes, slotIntervalMinutes } = a;
    await sonia.mutation(api.admin.saveAvailability, { rules, leadTimeHours, maxBookingsPerDay, bufferMinutes, slotIntervalMinutes, maxAdvanceDays: 365 });
    const days = await t.query(api.public.availableDays, { serviceId: dinner._id });
    const last = new Date(days.at(-1)!).getTime();
    expect(last - Date.now()).toBeGreaterThan(355 * 86400_000);
  });
});
