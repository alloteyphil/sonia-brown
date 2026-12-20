import { describe, expect, it } from "vitest";
import { hasClash } from "../../src/lib/domain/availability";
import { buildIcs } from "../../src/lib/domain/ics";
import { balanceDue } from "../../src/lib/domain/money";
import { addMinutesToTime, formatTime12, isValidDate, isValidTime } from "../../src/lib/domain/time";
import { renderEmail, type EmailData } from "../../convex/emailTemplates";

describe("bookings past midnight", () => {
  it("wrap the end time and still format older rows", () => {
    expect(addMinutesToTime("19:00", 300)).toBe("00:00");
    expect(addMinutesToTime("20:00", 480)).toBe("04:00");
    expect(formatTime12("24:00")).toBe("12:00 AM");
    expect(formatTime12("28:00")).toBe("4:00 AM");
  });

  it("end on the next day in calendar files", () => {
    const base = { reference: "SB-1", title: "", description: "", location: "", date: "2026-12-07", startTime: "20:00" };
    for (const endTime of ["04:00", "28:00"]) expect(buildIcs({ ...base, endTime })).toContain("DTEND:20261208T040000Z");
  });

  it("block the early hours of the next day only", () => {
    const late = [{ date: "2026-12-07", startTime: "20:00", endTime: "04:00" }];
    expect(hasClash("2026-12-08", 5 * 60, 8 * 60, late, 90)).toBe(true);
    expect(hasClash("2026-12-08", 6 * 60, 8 * 60, late, 90)).toBe(false);
    const evening = [{ date: "2026-12-07", startTime: "20:00", endTime: "23:30" }];
    expect(hasClash("2026-12-08", 0, 60, evening, 90)).toBe(false);
  });
});

describe("validation", () => {
  it("rejects empty and impossible values", () => {
    expect([isValidDate(""), isValidDate("2026-02-31"), isValidDate("2026-02-28")]).toEqual([false, false, true]);
    expect([isValidTime(""), isValidTime("24:00"), isValidTime("23:59")]).toEqual([false, false, true]);
  });
});

describe("balanceDue", () => {
  const b = { status: "confirmed", total: 1000, amountPaid: 1000, amountRefunded: 100 };
  it("doesn't bill a refund back to a client who paid in full", () => expect(balanceDue(b)).toBe(0));
  it("puts a refunded deposit back on the balance", () => expect(balanceDue({ ...b, amountPaid: 300, amountRefunded: 300 })).toBe(1000));
  it("is zero once cancelled", () => expect(balanceDue({ ...b, status: "cancelled", amountPaid: 0, amountRefunded: 0 })).toBe(0));
});

it("escapes guest input in email HTML but not in subjects", () => {
  const data = {
    reference: "SB-1", serviceName: "Dinner & Drinks", date: "2026-12-07", startTime: "18:00", endTime: "23:00", guests: 2,
    address: "<img src=x>", dietaryNotes: '<a href="https://evil.example">x</a>', total: 1, amountPaid: 0, balance: 1, status: "pending",
    customerName: "<b>Eve</b>", customerEmail: "e@example.com", customerPhone: "024", confirmationUrl: "https://s.example/c?t=1",
    icsUrl: "https://s.example/i", dashboardUrl: "https://s.example/d", whatsapp: "233", cancellationPolicy: "",
  } satisfies EmailData;
  const { html, subject } = renderEmail("owner_new_booking", data);
  expect(html).not.toMatch(/<img src=x>|evil\.example">|<b>Eve/);
  expect(html).toContain("&lt;b&gt;Eve");
  expect(subject).toContain("Dinner & Drinks");
});
