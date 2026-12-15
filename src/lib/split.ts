/**
 * Expense splitting core: people, expenses, per-person balances,
 * and a minimal-transaction settlement plan (greedy largest-debt match).
 * All amounts are integer cents to avoid float errors.
 */

export interface Person {
  id: string;
  name: string;
}

export interface Expense {
  id: string;
  /** who paid (person id) */
  payerId: string;
  /** amount in cents */
  amountCents: number;
  label: string;
  /** who shares it (person ids); empty = everyone */
  participantIds: string[];
}

export interface Balance {
  personId: string;
  /** positive = should receive, negative = should pay */
  cents: number;
}

export interface Transfer {
  fromId: string;
  toId: string;
  cents: number;
}

/** Split an amount (cents) equally among participants; remainder cents go to the first participants. */
export function splitAmount(amountCents: number, count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(amountCents / count);
  const remainder = amountCents - base * count;
  return Array.from({ length: count }, (_, i) => base + (i < remainder ? 1 : 0));
}

/** Compute each person's net balance across all expenses. */
export function computeBalances(people: Person[], expenses: Expense[]): Balance[] {
  const net = new Map<string, number>();
  for (const p of people) net.set(p.id, 0);

  for (const e of expenses) {
    const participants =
      e.participantIds.length > 0 ? e.participantIds : people.map((p) => p.id);
    // payer is credited the full amount
    net.set(e.payerId, (net.get(e.payerId) ?? 0) + e.amountCents);
    const shares = splitAmount(e.amountCents, participants.length);
    participants.forEach((pid, i) => {
      net.set(pid, (net.get(pid) ?? 0) - shares[i]);
    });
  }

  return people.map((p) => ({ personId: p.id, cents: net.get(p.id) ?? 0 }));
}

/**
 * Minimal settlement plan: repeatedly match the largest debtor with the
 * largest creditor. Greedy — near-minimal transaction count, deterministic.
 */
export function computeTransfers(balances: Balance[], people: Person[]): Transfer[] {
  const debtors = balances
    .filter((b) => b.cents < 0)
    .map((b) => ({ ...b }))
    .sort((a, b) => a.cents - b.cents);
  const creditors = balances
    .filter((b) => b.cents > 0)
    .map((b) => ({ ...b }))
    .sort((a, b) => b.cents - a.cents);

  const transfers: Transfer[] = [];
  let di = 0;
  let ci = 0;
  let guard = 0;
  const maxSteps = debtors.length + creditors.length + people.length;

  while (di < debtors.length && ci < creditors.length && guard++ < maxSteps) {
    const pay = Math.min(-debtors[di].cents, creditors[ci].cents);
    if (pay > 0) {
      transfers.push({ fromId: debtors[di].personId, toId: creditors[ci].personId, cents: pay });
      debtors[di].cents += pay;
      creditors[ci].cents -= pay;
    }
    if (debtors[di].cents === 0) di++;
    if (creditors[ci].cents === 0) ci++;
  }

  return transfers;
}

/** Format cents as "$12.50" (or the configured currency symbol). */
export function formatMoney(cents: number, symbol = "$"): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}${symbol}${(abs / 100).toFixed(2)}`;
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}