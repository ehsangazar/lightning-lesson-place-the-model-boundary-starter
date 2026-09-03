/**
 * The refund policy. Ordinary, boring, deterministic code.
 *
 * Every rule here is one somebody wrote down, argued about in a meeting and can
 * point at in a ticket. None of it is judgement about language. It is the
 * clearest example in the repo of a step that must never be a model call: it
 * has to give the same answer twice, it makes a fact true by saying it, and
 * getting it wrong moves money.
 *
 * `now` is a parameter and never `Date.now()`. A fixture set whose answers
 * change with the wall clock is a demo that breaks on a Tuesday.
 */
import type { OrderRecord, ReasonCode } from "./types.ts";

const DAY_MS = 86_400_000;

export function refundPence(
  reason: ReasonCode,
  o: OrderRecord,
  now: number,
): number {
  const gross = grossFor(reason, o, now);
  // Prior refunds come off, and we never pay out below zero.
  return Math.max(0, gross - o.previousRefundsPence);
}

function grossFor(reason: ReasonCode, o: OrderRecord, now: number): number {
  switch (reason) {
    case "NEVER_ARRIVED":
      return o.totalPence;
    case "WRONG_ITEM":
      return o.totalPence;
    case "DAMAGED":
      // Only inside the return window, measured from actual delivery.
      return withinWindow(o, now) ? o.totalPence : 0;
    case "LATE_DELIVERY": {
      if (!wasLate(o)) return 0;
      // The bit a model reliably fumbles: a rate, a cap and a tier, together.
      const rate = o.tier === "priority" ? 0.5 : 0.25;
      const cap = o.tier === "priority" ? 4000 : 2000;
      return Math.min(Math.round(o.totalPence * rate), cap);
    }
    case "CHANGED_MIND":
      return withinWindow(o, now) && o.condition === "ok" ? o.totalPence : 0;
    case "NOT_ELIGIBLE":
      return 0;
  }
}

export function wasLate(o: OrderRecord): boolean {
  if (o.deliveredAt === null) return false;
  return Date.parse(o.deliveredAt) > Date.parse(o.promisedBy);
}

export function withinWindow(o: OrderRecord, now: number): boolean {
  if (o.deliveredAt === null) return false;
  return now - Date.parse(o.deliveredAt) <= o.returnWindowDays * DAY_MS;
}
