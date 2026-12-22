import { describe, expect, it } from "vitest";
import type { Person } from "./split";
import { computeBalances } from "./split";
import {
  initialExpenseFormSelection,
  reconcileExpenseFormSelection,
  resolvedPayerId,
  sanitizeExpenseSelection,
  selectedParticipants,
  toggleParticipant,
} from "./expense-form";

const ANN: Person = { id: "ann", name: "Ann" };
const BOB: Person = { id: "bob", name: "Bob" };
const CARA: Person = { id: "cara", name: "Cara" };

/** Simulate the form's stored state as the people list evolves. */
function evolve(people: Person[], selection: ReturnType<typeof initialExpenseFormSelection>) {
  const reconciled = reconcileExpenseFormSelection(people, selection);
  return {
    payerId: resolvedPayerId(people, reconciled),
    participantIds: selectedParticipants(people, reconciled),
  };
}

describe("selectedParticipants", () => {
  it("ticks everyone by default", () => {
    expect(selectedParticipants([ANN, BOB], initialExpenseFormSelection())).toEqual([
      "ann",
      "bob",
    ]);
  });

  it("includes a person added while the form is open", () => {
    const before = evolve([ANN, BOB], initialExpenseFormSelection());
    expect(before.participantIds).toEqual(["ann", "bob"]);

    // Form state is untouched by adding Cara; only the people list changes.
    const after = evolve([ANN, BOB, CARA], initialExpenseFormSelection());
    expect(after.participantIds).toEqual(["ann", "bob", "cara"]);
  });

  it("drops a removed person from the split", () => {
    const selection = initialExpenseFormSelection();
    const before = evolve([ANN, BOB, CARA], selection);
    expect(before.participantIds).toContain("bob");

    const after = evolve([ANN, CARA], selection);
    expect(after.participantIds).toEqual(["ann", "cara"]);
  });

  it("keeps a deliberate untick when another person is added", () => {
    const selection = toggleParticipant(initialExpenseFormSelection(), "bob");
    expect(selectedParticipants([ANN, BOB], selection)).toEqual(["ann"]);

    // Adding Cara must not resurrect Bob's untick.
    expect(selectedParticipants([ANN, BOB, CARA], selection)).toEqual(["ann", "cara"]);
  });

  it("re-ticking an excluded person removes them from excludedIds", () => {
    const selection = toggleParticipant(
      toggleParticipant(initialExpenseFormSelection(), "bob"),
      "bob",
    );
    expect(selection.excludedIds).toEqual([]);
    expect(selectedParticipants([ANN, BOB], selection)).toEqual(["ann", "bob"]);
  });

  it("a removed expense of 30 split among the remaining people balances to zero", () => {
    const people = [ANN, CARA];
    const { payerId, participantIds } = evolve(people, initialExpenseFormSelection());
    expect(participantIds).toEqual(["ann", "cara"]);
    expect(payerId).toBe("ann");

    const balances = computeBalances(people, [
      { id: "e1", label: "Dinner", amountCents: 3000, payerId, participantIds },
    ]);
    expect(balances.reduce((s, b) => s + b.cents, 0)).toBe(0);
    expect(Object.fromEntries(balances.map((b) => [b.personId, b.cents]))).toEqual({
      ann: 1500,
      cara: -1500,
    });
  });
});

describe("resolvedPayerId", () => {
  it("defaults to the first person", () => {
    expect(resolvedPayerId([ANN, BOB], initialExpenseFormSelection())).toBe("ann");
  });

  it("keeps an explicit choice while that person exists", () => {
    const selection = { payerId: "bob", excludedIds: [] };
    expect(resolvedPayerId([ANN, BOB, CARA], selection)).toBe("bob");
  });

  it("falls back to the first person when the payer is removed", () => {
    const selection = { payerId: "bob", excludedIds: [] };
    expect(resolvedPayerId([ANN, CARA], selection)).toBe("ann");
  });

  it("returns an empty string when there are no people", () => {
    expect(resolvedPayerId([], { payerId: "bob", excludedIds: ["bob"] })).toBe("");
  });
});

describe("reconcileExpenseFormSelection", () => {
  it("clears a stale payer and prunes stale exclusions", () => {
    const selection = { payerId: "bob", excludedIds: ["bob", "cara"] };
    const reconciled = reconcileExpenseFormSelection([ANN, CARA], selection);
    expect(reconciled.payerId).toBe("");
    expect(reconciled.excludedIds).toEqual(["cara"]);
  });

  it("preserves valid choices untouched", () => {
    const selection = { payerId: "bob", excludedIds: ["cara"] };
    expect(reconcileExpenseFormSelection([ANN, BOB, CARA], selection)).toEqual(selection);
  });
});

describe("sanitizeExpenseSelection", () => {
  it("keeps a valid payer and participants unchanged", () => {
    expect(sanitizeExpenseSelection([ANN, BOB], "bob", ["ann", "bob"])).toEqual({
      payerId: "bob",
      participantIds: ["ann", "bob"],
    });
  });

  it("drops removed participants and falls back to the first person as payer", () => {
    expect(sanitizeExpenseSelection([ANN, CARA], "bob", ["ann", "bob", "cara"])).toEqual({
      payerId: "ann",
      participantIds: ["ann", "cara"],
    });
  });

  it("returns null when no people remain or no valid participants remain", () => {
    expect(sanitizeExpenseSelection([], "ann", ["ann"])).toBeNull();
    expect(sanitizeExpenseSelection([ANN], "ann", ["bob"])).toBeNull();
    expect(sanitizeExpenseSelection([ANN], "ann", [])).toBeNull();
  });
});
