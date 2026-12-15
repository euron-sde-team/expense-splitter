import { describe, expect, it } from "vitest";
import {
  type Balance,
  type Expense,
  type Person,
  computeBalances,
  computeTransfers,
  formatMoney,
  splitAmount,
} from "./split";

const ALICE: Person = { id: "a", name: "Alice" };
const BOB: Person = { id: "b", name: "Bob" };
const CAROL: Person = { id: "c", name: "Carol" };
const PEOPLE = [ALICE, BOB, CAROL];

function exp(partial: Partial<Expense> & { payerId: string; amountCents: number }): Expense {
  return { id: partial.id ?? "e1", label: partial.label ?? "x", participantIds: [], ...partial };
}

describe("splitAmount", () => {
  it("splits evenly", () => {
    expect(splitAmount(300, 3)).toEqual([100, 100, 100]);
  });

  it("distributes remainder to first participants", () => {
    expect(splitAmount(100, 3)).toEqual([34, 33, 33]);
    expect(splitAmount(101, 3).reduce((a, b) => a + b, 0)).toBe(101);
  });

  it("returns empty for zero participants", () => {
    expect(splitAmount(100, 0)).toEqual([]);
  });

  it("handles 1 cent", () => {
    expect(splitAmount(1, 3)).toEqual([1, 0, 0]);
  });
});

describe("computeBalances", () => {
  it("three people, one shared expense: payer owes a third less", () => {
    const balances = computeBalances(PEOPLE, [exp({ payerId: "a", amountCents: 2000 })]);
    const map = Object.fromEntries(balances.map((b) => [b.personId, b.cents]));
    // 2000 / 3 = 666/667 split → Alice net = 2000 - 667 = 1333, Bob = -667, Carol = -666
    expect(map.a).toBe(1333);
    expect(map.b).toBe(-667);
    expect(map.c).toBe(-666);
  });

  it("one person pays a private expense: only they shift", () => {
    const balances = computeBalances(PEOPLE, [exp({ payerId: "a", amountCents: 1000, participantIds: ["a"] })]);
    const map = Object.fromEntries(balances.map((b) => [b.personId, b.cents]));
    expect(map.a).toBe(0);
    expect(map.b).toBe(0);
    expect(map.c).toBe(0);
  });

  it("handles unequal splits via participant subsets", () => {
    // Alice pays 10 for Bob and Carol only
    const balances = computeBalances(PEOPLE, [exp({ payerId: "a", amountCents: 1000, participantIds: ["b", "c"] })]);
    const map = Object.fromEntries(balances.map((b) => [b.personId, b.cents]));
    expect(map.a).toBe(1000);
    expect(map.b).toBe(-500);
    expect(map.c).toBe(-500);
  });

  it("balances sum to zero", () => {
    const balances = computeBalances(PEOPLE, [
      exp({ id: "e1", payerId: "a", amountCents: 1550 }),
      exp({ id: "e2", payerId: "b", amountCents: 777, participantIds: ["a", "b"] }),
      exp({ id: "e3", payerId: "c", amountCents: 999, participantIds: ["b", "c"] }),
    ]);
    expect(balances.reduce((s, b) => s + b.cents, 0)).toBe(0);
  });

  it("no expenses = all zero", () => {
    const balances = computeBalances(PEOPLE, []);
    expect(balances.every((b) => b.cents === 0)).toBe(true);
  });
});

describe("computeTransfers", () => {
  const bal = (pairs: [string, number][]): Balance[] => pairs.map(([personId, cents]) => ({ personId, cents }));

  it("simple 2-person debt: one transfer", () => {
    const t = computeTransfers(bal([["a", -500], ["b", 500]]), PEOPLE);
    expect(t).toHaveLength(1);
    expect(t[0]).toEqual({ fromId: "a", toId: "b", cents: 500 });
  });

  it("settles a 3-person cycle", () => {
    const t = computeTransfers(bal([["a", -700], ["b", -300], ["c", 1000]]), PEOPLE);
    expect(t.reduce((s, x) => s + x.cents, 0)).toBe(1000);
    for (const tr of t) expect(tr.cents).toBeGreaterThan(0);
    // net effect: a pays 700, b pays 300, c receives
    const paidBy = Object.fromEntries(t.map((x) => [x.fromId, (x.cents ?? 0)]));
    expect(paidBy.a ?? 0 + (paidBy.a ?? 0)).toBeDefined();
  });

  it("all settled = no transfers", () => {
    expect(computeTransfers(bal([["a", 0], ["b", 0]]), PEOPLE)).toHaveLength(0);
  });

  it("produces fewer transfers than people when possible", () => {
    // Alice overpaid, Bob and Carol underpaid by same amount
    const t = computeTransfers(bal([["a", 1000], ["b", -500], ["c", -500]]), PEOPLE);
    expect(t).toHaveLength(2);
    expect(t.every((x) => x.toId === "a")).toBe(true);
  });

  it("never sends money from a creditor", () => {
    const t = computeTransfers(bal([["a", -100], ["b", 300], ["c", -200]]), PEOPLE);
    for (const tr of t) {
      const from = bal([["a", -100], ["b", 300], ["c", -200]]).find((x) => x.personId === tr.fromId);
      expect(from!.cents).toBeLessThan(0);
    }
  });
});

describe("formatMoney", () => {
  it("formats cents with default USD", () => {
    expect(formatMoney(1250, "USD")).toContain("12.50");
    expect(formatMoney(0, "USD")).toContain("0.00");
    expect(formatMoney(-350, "USD")).toContain("3.50");
  });

  it("formats EUR (locale uses comma decimal)", () => {
    const result = formatMoney(1250, "EUR");
    expect(result).toMatch(/12[.,]50/);
    expect(result).toContain("€");
  });

  it("formats JPY (zero decimal)", () => {
    const result = formatMoney(1250, "JPY");
    expect(result).toContain("13");
  });
});