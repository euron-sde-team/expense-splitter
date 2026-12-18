import { useMemo, useState } from "react";
import {
  type Balance,
  type Expense,
  type Person,
  type Transfer,
  computeBalances,
  computeTransfers,
  formatMoney,
  newId,
} from "./lib/split";
import PeoplePanel from "./components/PeoplePanel";
import ExpenseForm from "./components/ExpenseForm";
import ExpenseList from "./components/ExpenseList";
import CurrencyPicker from "./components/CurrencyPicker";

const STORAGE_KEY = "expense-splitter-data-v1";

interface Persisted {
  people: Person[];
  expenses: Expense[];
  currency: string;
}

function loadState(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Persisted>;
      return {
        people: Array.isArray(p.people) ? p.people : [],
        expenses: Array.isArray(p.expenses) ? p.expenses : [],
        currency: typeof p.currency === "string" ? p.currency : "USD",
      };
    }
  } catch {
    // corrupted storage — start fresh
  }
  return { people: [], expenses: [], currency: "USD" };
}

export default function App() {
  const [state, setState] = useState<Persisted>(loadState);

  const persist = (next: Persisted) => {
    setState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // storage full — app still works in-memory
    }
  };

  const addPerson = (name: string) => {
    const person: Person = { id: newId(), name: name.trim() };
    if (!person.name) return;
    persist({ ...state, people: [...state.people, person] });
  };

  const removePerson = (id: string) => {
    persist({
      ...state,
      people: state.people.filter((p) => p.id !== id),
      // drop expenses the person is involved in — otherwise balances break
      expenses: state.expenses.filter((e) => e.payerId !== id && !e.participantIds.includes(id)),
    });
  };

  const renamePerson = (id: string, name: string) => {
    persist({
      ...state,
      people: state.people.map((p) => (p.id === id ? { ...p, name: name.trim() || p.name } : p)),
    });
  };

  const addExpense = (expense: Omit<Expense, "id">) => {
    persist({ ...state, expenses: [...state.expenses, { ...expense, id: newId() }] });
  };

  const removeExpense = (id: string) => {
    persist({ ...state, expenses: state.expenses.filter((e) => e.id !== id) });
  };

  const resetAll = () => {
    if (!window.confirm("Remove everyone and every expense?")) return;
    persist({ people: [], expenses: [], currency: state.currency });
  };

  const { balances, transfers } = useMemo(() => {
    const balances = computeBalances(state.people, state.expenses);
    const transfers = computeTransfers(balances, state.people);
    return { balances, transfers };
  }, [state.people, state.expenses]);

  const nameOf = (id: string) => state.people.find((p) => p.id === id)?.name ?? "?";
  const currency = state.currency;
  const settled = state.expenses.length > 0 && transfers.length === 0;

  return (
    <div className="min-h-screen bg-surface">
      {/* Header with glass effect */}
      <header className="glass sticky top-0 z-50">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-accent-hover text-xl font-bold text-white shadow-lg shadow-accent/20">
              ÷
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Expense Splitter</h1>
              <p className="text-xs text-ink-dim">Split shared bills — see who owes whom</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-ink-dim">
            <CurrencyPicker currency={currency} onChange={(code) => persist({ ...state, currency: code })} />
            {state.people.length > 0 && (
              <button
                onClick={resetAll}
                className="rounded-lg border border-line px-3 py-1.5 font-medium transition-all duration-200 hover:border-accent/50 hover:bg-accent-soft hover:text-accent"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <PeoplePanel
          people={state.people}
          onAdd={addPerson}
          onRemove={removePerson}
          onRename={renamePerson}
        />

        {state.people.length < 2 ? (
          <div className="mt-6 rounded-xl border border-dashed border-line bg-panel p-10 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-panel-2">
              <svg className="h-7 w-7 text-ink-dimmer" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <p className="text-sm text-ink-dim">
              Add at least two people to start splitting expenses.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-8 md:grid-cols-2">
              <section>
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-dim">
                  Add expense
                </h2>
                <ExpenseForm people={state.people} onSubmit={addExpense} currency={currency} />
                <ExpenseList expenses={state.expenses} people={state.people} onRemove={removeExpense} currency={currency} />
              </section>

              <section className="space-y-6">
                <div>
                  <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-dim">
                    Balances
                  </h2>
                  <BalanceTable balances={balances} people={state.people} currency={currency} />
                </div>
                <div>
                  <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-dim">
                    Settlement plan
                  </h2>
                  {settled ? (
                    <div className="rounded-xl border border-positive/30 bg-positive-soft p-5 text-sm text-positive">
                      <p className="flex items-center gap-2 font-medium">
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Everyone is settled up — no transfers needed.
                      </p>
                    </div>
                  ) : transfers.length === 0 ? (
                    <p className="text-sm text-ink-dim">Add an expense to see who pays whom.</p>
                  ) : (
                    <TransferList
                      transfers={transfers}
                      nameOf={nameOf}
                      currency={currency}
                    />
                  )}
                </div>
              </section>
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-line py-6 text-center text-xs text-ink-dimmer">
        Everything stays in your browser · Built with Euron Code
      </footer>
    </div>
  );
}

function BalanceTable({
  balances,
  people,
  currency,
}: {
  balances: Balance[];
  people: Person[];
  currency: string;
}) {
  return (
    <ul className="card divide-y divide-line overflow-hidden">
      {balances.map((b) => {
        const person = people.find((p) => p.id === b.personId);
        const cls =
          b.cents > 0
            ? "text-positive bg-positive-soft"
            : b.cents < 0
              ? "text-negative bg-negative-soft"
              : "text-ink-dim";
        const label =
          b.cents > 0
            ? "gets back"
            : b.cents < 0
              ? "owes"
              : "settled";
        return (
          <li key={b.personId} className="flex items-center justify-between px-4 py-3 text-sm transition-colors duration-150 hover:bg-panel-2/50">
            <div className="flex items-center gap-2.5">
              <div className={`h-2 w-2 rounded-full ${b.cents > 0 ? "bg-positive" : b.cents < 0 ? "bg-negative" : "bg-ink-dimmer"}`} />
              <span className="font-medium">{person?.name}</span>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>
              {label} {formatMoney(Math.abs(b.cents), currency)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function TransferList({
  transfers,
  nameOf,
  currency,
}: {
  transfers: Transfer[];
  nameOf: (id: string) => string;
  currency: string;
}) {
  return (
    <ol className="space-y-2.5">
      {transfers.map((t, i) => (
        <li
          key={i}
          className="card flex items-center justify-between px-4 py-3.5 text-sm"
        >
          <span className="flex items-center gap-2">
            <span className="font-semibold">{nameOf(t.fromId)}</span>
            <svg className="h-4 w-4 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
            <span className="font-semibold">{nameOf(t.toId)}</span>
          </span>
          <span className="rounded-lg bg-accent-soft px-3 py-1 text-sm font-bold text-accent">
            {formatMoney(t.cents, currency)}
          </span>
        </li>
      ))}
    </ol>
  );
}