# Architecture

## Overview

Expense Splitter is a 100% client-side app (React 19 + Vite + TypeScript + Tailwind CSS 4) that tracks shared expenses and computes a minimal settlement plan. All state lives in `localStorage` — there is no backend, no account, and no network traffic. The money logic is a pure, fully-tested library (`src/lib/split.ts`) separated from the React UI, which keeps balances and the greedy transfer algorithm deterministic and unit-testable.

## Component diagram

```mermaid
flowchart LR
  LS["localStorage (expense-splitter-data-v1)"] <-->|"loadState / persist"| App["App.tsx (state owner)"]
  App --> People["PeoplePanel"]
  App --> Form["ExpenseForm"]
  App --> List["ExpenseList"]
  App --> Cur["CurrencyPicker"]
  App -->|"people + expenses"| Core["computeBalances + computeTransfers (src/lib/split.ts)"]
  Core --> Bal["BalanceTable"]
  Core --> Trans["TransferList"]
```

## Module map

| File | Responsibility |
| --- | --- |
| `src/lib/split.ts` | Pure money core: `Person`/`Expense`/`Balance`/`Transfer` types, 18-currency table (`CURRENCIES`), `formatMoney` (locale-aware, zero-decimal handling for JPY/KRW), `splitAmount` (equal split, remainder cents to first participants), `computeBalances` (payer credited, shares debited), `computeTransfers` (greedy largest-debtor ↔ largest-creditor matching), `newId` |
| `src/App.tsx` | Owns the persisted state (`loadState`/`persist` around one `useState`), the CRUD handlers (add/remove/rename person, add/remove expense, reset), and derives balances + transfers with `useMemo`; renders header, balance table and settlement plan |
| `src/components/PeoplePanel.tsx` | Add/rename/remove group members |
| `src/components/ExpenseForm.tsx` | New expense: label, amount, payer, participants (default: everyone) |
| `src/components/ExpenseList.tsx` | Expense list with removal |
| `src/components/CurrencyPicker.tsx` | Currency selector driving `formatMoney` |
| `src/lib/expense-form.ts` | Expense-form selection: derives who pays / who shares from the live people list (new people ticked by default, removed people dropped, removed payer falls back) so the form can never hold a stale participant or payer |
| `src/lib/split.test.ts` | vitest suite for the money core |
| `src/lib/expense-form.test.ts` | vitest suite for the expense-form selection logic |

## Key design decisions

- **Integer cents everywhere.** Amounts are stored as `amountCents` to avoid float errors; uneven splits push remainder cents onto the first participants so the totals always reconcile (`split.ts:76`).
- **Greedy near-minimal settlement.** `computeTransfers` repeatedly matches the largest debtor with the largest creditor until everyone is even — deterministic, O(n log n), typically 1–2 transfers per person, with a step guard so it can never loop forever (`split.ts:106`).
- **Client-only persistence.** One `localStorage` key (`expense-splitter-data-v1`) holding people, expenses and currency; corrupted or full storage degrades to in-memory state instead of crashing (`App.tsx:25`).
- **Deletion consistency.** Removing a person also removes every expense they paid or share, because orphaned references would break the balance maths (`App.tsx:60`).
- **Derived state, never stored.** Balances and transfers are recomputed with `useMemo` from people + expenses; no cached totals can drift out of sync. The expense form follows the same rule: it stores only deliberate unticks and the last explicit payer, and derives participants/payer from the current people list — so changing the people list while the form is open is reflected immediately instead of leaving stale selections behind.
- **Pure core / thin UI split.** All arithmetic lives in `src/lib/split.ts` with no React import, so the entire financial layer is testable without a DOM.

## Testing strategy

vitest (`npm test`), 32 tests in `src/lib/split.test.ts` and `src/lib/expense-form.test.ts` covering: equal and uneven splits with remainder distribution, net balance computation across multi-expense scenarios, greedy transfer plans (minimality, zero-sum invariant), currency formatting including zero-decimal currencies, and edge cases (empty groups, settled states). `expense-form.test.ts` covers the form's people-list tracking: additions ticked by default, removals dropped from the split, deliberate unticks preserved, and payer fallback when the payer is removed. Linting via oxlint (`npm run lint`).
