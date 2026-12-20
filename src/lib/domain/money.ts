/** Money is always stored as integer pesewas (1 GHS = 100 pesewas). */
export const CURRENCY = "GHS" as const;

export function cedisToPesewas(cedis: number): number {
  return Math.round(cedis * 100);
}

export function pesewasToCedis(pesewas: number): number {
  return pesewas / 100;
}

export function formatMoney(pesewas: number, opts: { showDecimals?: boolean } = {}): string {
  const cedis = pesewas / 100;
  const showDecimals = opts.showDecimals ?? pesewas % 100 !== 0;
  return `GH₵${cedis.toLocaleString("en-GH", {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * What the client still owes. Nothing once a booking is cancelled or declined,
 * or once it has been paid in full: a refund after that is a price adjustment.
 * Refunding part of an unfinished payment puts that amount back on the balance.
 */
export function balanceDue(b: { status: string; total: number; amountPaid: number; amountRefunded: number }): number {
  if (b.status === "cancelled" || b.status === "declined") return 0;
  if (b.amountPaid >= b.total) return 0;
  return Math.max(0, b.total - b.amountPaid + b.amountRefunded);
}
