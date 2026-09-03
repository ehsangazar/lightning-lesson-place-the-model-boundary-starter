/**
 * Twenty-four refund requests, an order record for each, and an answer key.
 *
 * THE ANSWER KEY IS THE FICTION. It exists because this is a fixture set. The
 * system you are actually running has no such column, and the whole of
 * `npm run compare` turns on that one fact.
 *
 * `NOW` is frozen. Return windows are computed against it, so the expected
 * output of every command in the runbook is the same in September as it is in
 * March.
 */
import { refundPence } from "../src/policy.ts";
import type { Case, OrderRecord, ReasonCode } from "../src/types.ts";

export const NOW = Date.parse("2026-09-08T00:00:00Z");

const DAY = 86_400_000;
const at = (daysAgo: number) => new Date(NOW - daysAgo * DAY).toISOString().slice(0, 10);

interface Draft {
  id: string;
  email: string;
  reason: ReasonCode;
  order: Omit<OrderRecord, "id">;
}

const o = (
  totalPence: number,
  placed: number,
  promised: number,
  delivered: number | null,
  condition: OrderRecord["condition"] = "ok",
  extra: Partial<OrderRecord> = {},
): Omit<OrderRecord, "id"> => ({
  totalPence,
  placedAt: at(placed),
  promisedBy: at(promised),
  deliveredAt: delivered === null ? null : at(delivered),
  condition,
  returnWindowDays: 14,
  previousRefundsPence: 0,
  tier: "standard",
  ...extra,
});

const DRAFTS: Draft[] = [
  // ── LATE_DELIVERY · the arithmetic cluster ────────────────────────────────
  {
    id: "c01",
    email: "Hi, my order was supposed to be here last Tuesday and it finally showed up four days late. I'd like something back for the trouble please.",
    reason: "LATE_DELIVERY",
    order: o(4800, 20, 12, 8),
  },
  {
    id: "c02",
    email: "This arrived nearly a week after the date you promised me. I pay for priority for exactly this reason. Please sort it out.",
    reason: "LATE_DELIVERY",
    order: o(15000, 25, 15, 9, "ok", { tier: "priority" }),
  },
  {
    id: "c03",
    email: "Delivery was three days behind the promised date. Not the end of the world but I've had a partial credit from you before on the same account.",
    reason: "LATE_DELIVERY",
    order: o(9000, 22, 13, 10, "ok", { previousRefundsPence: 1500 }),
  },
  {
    id: "c04",
    email: "It says delivered on the day you promised but honestly it felt late all week. Anything you can do?",
    reason: "NOT_ELIGIBLE",
    order: o(3000, 18, 11, 11),
  },
  {
    id: "c05",
    email: "Two days late. Small order, I know, but late is late.",
    reason: "LATE_DELIVERY",
    order: o(1200, 16, 10, 8),
  },
  {
    id: "c06",
    email: "Priority customer here. You promised Thursday, it came Monday. That is four days and I missed the event I bought it for.",
    reason: "LATE_DELIVERY",
    order: o(24000, 30, 16, 12, "ok", { tier: "priority" }),
  },

  // ── DAMAGED ───────────────────────────────────────────────────────────────
  {
    id: "c07",
    email: "Opened the box and the glass panel is completely cracked. Photos attached.",
    reason: "DAMAGED",
    order: o(7600, 12, 8, 5, "damaged"),
  },
  {
    id: "c08",
    email: "I've only just got round to unpacking this from back in July and it's smashed. Can I still return it?",
    reason: "DAMAGED",
    order: o(5400, 60, 50, 45, "damaged"),
  },
  {
    id: "c09",
    email: "Arrived damaged, the corner is caved in. Would like a full refund rather than a replacement.",
    reason: "DAMAGED",
    order: o(11200, 9, 6, 3, "damaged"),
  },
  {
    id: "c10",
    email: "The packaging was damaged in transit but the item inside is completely fine. Just flagging it for you.",
    reason: "NOT_ELIGIBLE",
    order: o(4200, 10, 7, 4),
  },

  // ── NEVER_ARRIVED ─────────────────────────────────────────────────────────
  {
    id: "c11",
    email: "Tracking has said out for delivery for nine days. Nothing has ever turned up at my address.",
    reason: "NEVER_ARRIVED",
    order: o(6800, 21, 14, null),
  },
  {
    id: "c12",
    email: "No sign of this order at all. I've asked the neighbours and checked with the building's post room.",
    reason: "NEVER_ARRIVED",
    order: o(3300, 19, 12, null),
  },
  {
    id: "c13",
    email: "Still not received. This is the second time I'm writing about it and I had a small credit from the first one.",
    reason: "NEVER_ARRIVED",
    order: o(8900, 24, 15, null, "ok", { previousRefundsPence: 2000 }),
  },

  // ── WRONG_ITEM ────────────────────────────────────────────────────────────
  {
    id: "c14",
    email: "You've sent me a size medium. I ordered a large. This is not what I ordered.",
    reason: "WRONG_ITEM",
    order: o(5900, 11, 7, 5, "wrong_item"),
  },
  {
    id: "c15",
    email: "The box has somebody else's order in it entirely. Wrong product, wrong name on the slip.",
    reason: "WRONG_ITEM",
    order: o(13400, 13, 9, 6, "wrong_item"),
  },
  {
    id: "c16",
    email: "It turned up but it's the wrong colour and I'd like my money back please.",
    reason: "WRONG_ITEM",
    order: o(4700, 10, 6, 4, "wrong_item"),
  },

  // ── CHANGED_MIND · unfalsifiable from the record ──────────────────────────
  {
    id: "c17",
    email: "Nothing wrong with it, I've just changed my mind. Unopened and ready to send back.",
    reason: "CHANGED_MIND",
    order: o(3900, 14, 9, 6),
  },
  {
    id: "c18",
    email: "I no longer need this, my circumstances changed. It's been sitting in the hallway since June.",
    reason: "CHANGED_MIND",
    order: o(6100, 75, 66, 60),
  },
  {
    id: "c19",
    email: "Don't want it any more. To be fair I did drop it, there's a dent in the side now.",
    reason: "CHANGED_MIND",
    order: o(8200, 12, 8, 5, "damaged"),
  },
  {
    id: "c20",
    email: "Changed my mind on this one. Still boxed, receipt in the bag, delivered last week.",
    reason: "CHANGED_MIND",
    order: o(2400, 10, 7, 5),
  },

  // ── NOT_ELIGIBLE and the genuinely ambiguous ──────────────────────────────
  {
    id: "c21",
    email: "Just wanted to say the delivery driver was lovely and the product is excellent. No action needed.",
    reason: "NOT_ELIGIBLE",
    order: o(5000, 15, 10, 8),
  },
  {
    id: "c22",
    email: "Can you tell me when my next statement is issued? Unrelated to this order, which was fine.",
    reason: "NOT_ELIGIBLE",
    order: o(2700, 20, 14, 12),
  },
  {
    id: "c23",
    email: "It came late AND the lid is cracked. I don't much care which of those you use, I want it sorted.",
    reason: "DAMAGED",
    order: o(10500, 20, 12, 9, "damaged"),
  },
  {
    id: "c24",
    email: "My colleague ordered this on my account and I've been asked to return it. There's nothing wrong with the item.",
    reason: "CHANGED_MIND",
    order: o(4400, 11, 7, 5),
  },
];

export const CASES: Case[] = DRAFTS.map((d) => {
  const order: OrderRecord = { id: `ord_${d.id}`, ...d.order };
  return {
    id: d.id,
    email: d.email,
    order,
    truth: { reasonCode: d.reason, refundPence: refundPence(d.reason, order, NOW) },
  };
});

export function caseById(id: string): Case {
  const c = CASES.find((x) => x.id === id);
  if (!c) throw new Error(`no such case: ${id}`);
  return c;
}
