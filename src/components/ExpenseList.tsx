import { type Expense, type Person, formatMoney } from "../lib/split";

export default function ExpenseList({
  expenses,
  people,
  onRemove,
  symbol,
}: {
  expenses: Expense[];
  people: Person[];
  onRemove: (id: string) => void;
  symbol: string;
}) {
  if (expenses.length === 0) return null;
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? "?";

  return (
    <div className="mt-4">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
        Expenses ({expenses.length})
      </h3>
      <ul className="divide-y divide-line rounded-lg border border-line bg-panel">
        {[...expenses].reverse().map((e) => {
          const participants =
            e.participantIds.length > 0 ? e.participantIds : people.map((p) => p.id);
          return (
            <li key={e.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="truncate">{e.label}</p>
                <p className="text-xs text-muted">
                  {nameOf(e.payerId)} paid · shared by{" "}
                  {participants.length === people.length
                    ? "everyone"
                    : participants.map(nameOf).join(", ")}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-medium">{formatMoney(e.amountCents, symbol)}</span>
                <button
                  onClick={() => onRemove(e.id)}
                  className="flex h-5 w-5 items-center justify-center rounded-full text-muted hover:bg-rose-500/20 hover:text-rose-400"
                  aria-label={`Remove ${e.label}`}
                >
                  ×
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}