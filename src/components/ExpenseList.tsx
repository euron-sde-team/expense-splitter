import { type Expense, type Person, formatMoney } from "../lib/split";

export default function ExpenseList({
  expenses,
  people,
  onRemove,
  currency,
}: {
  expenses: Expense[];
  people: Person[];
  onRemove: (id: string) => void;
  currency: string;
}) {
  if (expenses.length === 0) return null;
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? "?";

  return (
    <div className="mt-5">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-dim">
        Expenses ({expenses.length})
      </h3>
      <ul className="card divide-y divide-line overflow-hidden">
        {[...expenses].reverse().map((e) => {
          const participants =
            e.participantIds.length > 0 ? e.participantIds : people.map((p) => p.id);
          return (
            <li
              key={e.id}
              className="group flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors duration-150 hover:bg-panel-2/50"
            >
              <div className="min-w-0">
                <p className="font-medium truncate">{e.label}</p>
                <p className="text-xs text-ink-dim mt-0.5">
                  {nameOf(e.payerId)} paid · shared by{" "}
                  {participants.length === people.length
                    ? "everyone"
                    : participants.map(nameOf).join(", ")}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-ink">{formatMoney(e.amountCents, currency)}</span>
                <button
                  onClick={() => onRemove(e.id)}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-ink-dimmer opacity-0 transition-all duration-150 hover:bg-negative/10 hover:text-negative group-hover:opacity-100"
                  aria-label={`Remove ${e.label}`}
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}