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
    <div className="mx-auto min-h-screen max-w-5xl px-4 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-xl font-bold text-white">
            ÷
          </div>
          <div>
            <h1 className="text-2xl font-bold">Expense Splitter</h1>
            <p className="text-sm text-muted">Split shared bills — see who owes whom</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted">
          <CurrencyPicker currency={currency} onChange={(code) => persist({ ...state, currency: code })} />
          {state.people.length > 0 && (
            <button
              onClick={resetAll}
              className="ml-2 rounded-md border border-line px-2 py-1 hover:bg-accent-soft"
            >
              Reset
            </button>
          )}
        </div>
      </header>

      <PeoplePanel
        people={state.people}
        onAdd={addPerson}
        onRemove={removePerson}
        onRename={renamePerson}
      />

      {state.people.length < 2 ? (
        <p className="mt-4 card border-dashed p-8 text-center text-muted">
          Add at least two people to start splitting expenses.
        </p>
      ) : (
        <>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <section>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">
                Add expense
              </h2>
              <ExpenseForm people={state.people} onSubmit={addExpense} currency={currency} />
              <ExpenseList expenses={state.expenses} people={state.people} onRemove={removeExpense} currency={currency} />
            </section>

            <section className="space-y-6">
              <div>
                <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">
                  Balances
                </h2>
                <BalanceTable balances={balances} people={state.people} currency={currency} />
              </div>
              <div>
                <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">
                  Settlement plan
                </h2>
                {settled ? (
                  <p className="card border-positive/30 bg-positive/10 p-4 text-sm text-positive">
                    Everyone is settled up — no transfers needed.
                  </p>
                ) : transfers.length === 0 ? (
                  <p className="text-sm text-muted">Add an expense to see who pays whom.</p>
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

      <footer className="mt-10 border-t border-line pt-4 text-center text-xs text-muted">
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
    <ul className="card divide-y divide-line">
      {balances.map((b) => {
        const person = people.find((p) => p.id === b.personId);
        const cls =
          b.cents > 0
            ? "text-positive"
            : b.cents < 0
              ? "text-negative"
              : "text-muted";
        const label =
          b.cents > 0
            ? "gets back"
            : b.cents < 0
              ? "owes"
              : "settled";
        return (
          <li key={b.personId} className="flex items-center justify-between px-4 py-2.5 text-sm">
            <span>{person?.name}</span>
            <span className={cls}>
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
    <ol className="space-y-2">
      {transfers.map((t, i) => (
        <li
          key={i}
          className="card flex items-center justify-between px-4 py-3 text-sm"
        >
          <span>
            <strong>{nameOf(t.fromId)}</strong>
            <span className="text-muted"> pays </span>
            <strong>{nameOf(t.toId)}</strong>
          </span>
          <span className="font-semibold text-accent">{formatMoney(t.cents, currency)}</span>
        </li>
      ))}
    </ol>
  );
}