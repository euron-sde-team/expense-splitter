/**
 * Expense-form selection state: who pays and who shares an expense.
 *
 * The form must track the *current* people list, not a snapshot taken when
 * it mounted: adding a person while the form is open should tick them by
 * default, removing one should drop them from the split, and removing the
 * chosen payer must not leave a payer who no longer exists.
 *
 * To make that possible the stored state only records deliberate choices:
 * `excludedIds` (people the user explicitly unticked) and the last payer
 * the user explicitly picked. Everything the UI renders is derived from
 * those plus the live people list, so a change to the people list can
 * never leave a stale participant or payer behind. Pure — no React — so
 * it is unit-tested without a DOM.
 */

import type { Person } from "./split";

export interface ExpenseFormSelection {
  /** Last payer explicitly chosen by the user; "" until they pick one. May be stale. */
  payerId: string;
  /** Person ids the user deliberately unticked. May contain stale ids. */
  excludedIds: string[];
}

export function initialExpenseFormSelection(): ExpenseFormSelection {
  return { payerId: "", excludedIds: [] };
}

/** Flip one person's ticked state: ticking removes them from `excludedIds`. */
export function toggleParticipant(
  selection: ExpenseFormSelection,
  id: string,
): ExpenseFormSelection {
  return selection.excludedIds.includes(id)
    ? { ...selection, excludedIds: selection.excludedIds.filter((x) => x !== id) }
    : { ...selection, excludedIds: [...selection.excludedIds, id] };
}

/**
 * Drop references to people who no longer exist, so stored state cannot
 * resurrect a removed person if their id ever reappears. A stale payer
 * is cleared ("" = no explicit choice); {@link resolvedPayerId} then
 * falls back to the first person.
 */
export function reconcileExpenseFormSelection(
  people: Person[],
  selection: ExpenseFormSelection,
): ExpenseFormSelection {
  const ids = new Set(people.map((p) => p.id));
  return {
    payerId: ids.has(selection.payerId) ? selection.payerId : "",
    excludedIds: selection.excludedIds.filter((id) => ids.has(id)),
  };
}

/**
 * Who shares the expense: everyone currently in the list except the
 * people the user deliberately unticked. New people are therefore
 * included by default, removed people drop out automatically, and a
 * deliberate untick survives unrelated people-list changes.
 */
export function selectedParticipants(
  people: Person[],
  selection: ExpenseFormSelection,
): string[] {
  const excluded = new Set(selection.excludedIds);
  return people.filter((p) => !excluded.has(p.id)).map((p) => p.id);
}

/** The payer to show/use: the explicit choice if they still exist, else the first person. */
export function resolvedPayerId(people: Person[], selection: ExpenseFormSelection): string {
  if (people.some((p) => p.id === selection.payerId)) return selection.payerId;
  return people[0]?.id ?? "";
}

export interface SanitizedExpenseSelection {
  payerId: string;
  participantIds: string[];
}

/**
 * Last line of defence before an expense is saved: keep only participants
 * who still exist and guarantee a payer who still exists (falling back to
 * the first person). Returns null when nothing valid can be saved — no
 * people at all, or no valid participants.
 */
export function sanitizeExpenseSelection(
  people: Person[],
  payerId: string,
  participantIds: string[],
): SanitizedExpenseSelection | null {
  const ids = new Set(people.map((p) => p.id));
  const validParticipants = participantIds.filter((id) => ids.has(id));
  if (people.length === 0 || validParticipants.length === 0) return null;
  return {
    payerId: ids.has(payerId) ? payerId : people[0].id,
    participantIds: validParticipants,
  };
}
