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

const STORAGE_KEY = "expense-splitter-data-v1";

interface Persisted {
  people: Person[];
  expenses: Expense[];
  symbol: string;
}

function loadState(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Persisted>;
      return {
        people: Array.isArray(p.people) ? p.people : [],
        expenses: Array.isArray(p.expenses) ? p.expenses : [],
        symbol: typeof p.symbol === "string" ? p.symbol : "$",
      };
    }
  } catch {
    // corrupted storage — start fresh
  }
  return { people: [], expenses: [], symbol: "$" };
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
    persist({ people: [], expenses: [], symbol: state.symbol });
  };

  const { balances, transfers } = useMemo(() => {
    const balances = computeBalances(state.people, state.expenses);
    const transfers = computeTransfers(balances, state.people);
    return { balances, transfers };
  }, [state.people, state.expenses]);

  const nameOf = (id: string) => state.people.find((p) => p.id === id)?.name ?? "?";
  const symbol = state.symbol;
  const settled = state.expenses.length > 0 && transfers.length === 0;

  return (
    <div className="mx-auto min-h-screen max-w-5xl px-4 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500 text-xl font-bold text-white">
            ÷
          </div>
          <div>
            <h1 className="text-2xl font-bold">Expense Splitter</h1>
            <p className="text-sm text-muted">Split shared bills — see who owes whom</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted">
          <label htmlFor="symbol">Currency</label>
          <select
            id="symbol"
            className="rounded-md border border-line bg-panel px-2 py-1 text-sm"
            value={symbol}
            onChange={(e) => persist({ ...state, symbol: e.target.value })}
          >
            <option value="$">$</option>
            <option value="€">€</option>
            <option value="£">£</option>
            <option value="₹">₹</option>
            <option value="¥">¥</option>
          </select>
          {state.people.length > 0 && (
            <button
              onClick={resetAll}
              className="ml-2 rounded-md border border-line px-2 py-1 hover:bg-panel"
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
        <p className="mt-4 rounded-lg border border-dashed border-line p-8 text-center text-muted">
          Add at least two people to start splitting expenses.
        </p>
      ) : (
        <>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <section>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">
                Add expense
              </h2>
              <ExpenseForm people={state.people} onSubmit={addExpense} symbol={symbol} />
              <ExpenseList expenses={state.expenses} people={state.people} onRemove={removeExpense} symbol={symbol} />
            </section>

            <section className="space-y-6">
              <div>
                <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">
                  Balances
                </h2>
                <BalanceTable balances={balances} people={state.people} symbol={symbol} />
              </div>
              <div>
                <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">
                  Settlement plan
                </h2>
                {settled ? (
                  <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                    Everyone is settled up — no transfers needed.
                  </p>
                ) : transfers.length === 0 ? (
                  <p className="text-sm text-muted">Add an expense to see who pays whom.</p>
                ) : (
                  <TransferList
                    transfers={transfers}
                    nameOf={nameOf}
                    symbol={symbol}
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
  symbol,
}: {
  balances: Balance[];
  people: Person[];
  symbol: string;
}) {
  return (
    <ul className="divide-y divide-line rounded-lg border border-line bg-panel">
      {balances.map((b) => {
        const person = people.find((p) => p.id === b.personId);
        const cls =
          b.cents > 0
            ? "text-emerald-400"
            : b.cents < 0
              ? "text-rose-400"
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
              {label} {formatMoney(Math.abs(b.cents), symbol)}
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
  symbol,
}: {
  transfers: Transfer[];
  nameOf: (id: string) => string;
  symbol: string;
}) {
  return (
    <ol className="space-y-2">
      {transfers.map((t, i) => (
        <li
          key={i}
          className="flex items-center justify-between rounded-lg border border-line bg-panel px-4 py-3 text-sm"
        >
          <span>
            <strong>{nameOf(t.fromId)}</strong>
            <span className="text-muted"> pays </span>
            <strong>{nameOf(t.toId)}</strong>
          </span>
          <span className="font-semibold text-brand-500">{formatMoney(t.cents, symbol)}</span>
        </li>
      ))}
    </ol>
  );
}