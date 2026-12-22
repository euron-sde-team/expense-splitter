import { useMemo, useState } from "react";
import { type Expense, type Person, formatMoney } from "../lib/split";
import {
  initialExpenseFormSelection,
  reconcileExpenseFormSelection,
  resolvedPayerId,
  sanitizeExpenseSelection,
  selectedParticipants,
  toggleParticipant,
  type ExpenseFormSelection,
} from "../lib/expense-form";

export default function ExpenseForm({
  people,
  onSubmit,
  currency,
}: {
  people: Person[];
  onSubmit: (expense: Omit<Expense, "id">) => void;
  currency: string;
}) {
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  // Only deliberate choices are stored (unticked ids, last explicit payer).
  // Who is ticked and who pays are derived from the live people list, so
  // adding/removing people while the form is open is reflected at once:
  // new people are ticked by default, removed people drop out, and a
  // removed payer falls back to the first person.
  const [selection, setSelection] = useState<ExpenseFormSelection>(
    initialExpenseFormSelection,
  );
  const reconciled = useMemo(
    () => reconcileExpenseFormSelection(people, selection),
    [people, selection],
  );
  const payerId = resolvedPayerId(people, reconciled);
  const participantIds = selectedParticipants(people, reconciled);

  const toggle = (id: string) => setSelection((prev) => toggleParticipant(prev, id));

  const amountCents = Math.round(parseFloat(amount) * 100);
  const valid =
    label.trim() !== "" &&
    Number.isFinite(amountCents) &&
    amountCents > 0 &&
    payerId !== "" &&
    participantIds.length > 0;

  const submit = () => {
    if (!valid) return;
    // Defensive: never save a payer or participant who no longer exists.
    const sanitized = sanitizeExpenseSelection(people, payerId, participantIds);
    if (!sanitized) return;
    onSubmit({
      label: label.trim(),
      amountCents,
      payerId: sanitized.payerId,
      participantIds: sanitized.participantIds,
    });
    setLabel("");
    setAmount("");
  };

  const perPerson =
    valid && participantIds.length > 0
      ? formatMoney(Math.round(amountCents / participantIds.length), currency)
      : null;

  return (
    <form
      className="card space-y-4 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <input
        className="w-full rounded-xl border border-line bg-panel px-4 py-2.5 text-sm placeholder:text-ink-dimmer focus:border-accent/50 focus:ring-2 focus:ring-accent/15 transition-all duration-200 outline-none"
        placeholder="What was it? (e.g. Dinner)"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
      />
      <div className="flex gap-2">
        <input
          className="w-28 rounded-xl border border-line bg-panel px-4 py-2.5 text-sm placeholder:text-ink-dimmer focus:border-accent/50 focus:ring-2 focus:ring-accent/15 transition-all duration-200 outline-none"
          placeholder="$ amount"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <select
          className="flex-1 rounded-xl border border-line bg-panel px-4 py-2.5 text-sm transition-all duration-200 focus:border-accent/50 focus:ring-2 focus:ring-accent/15 outline-none"
          value={payerId}
          onChange={(e) => setSelection((prev) => ({ ...prev, payerId: e.target.value }))}
          aria-label="Who paid"
        >
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} paid
            </option>
          ))}
        </select>
      </div>
      <fieldset>
        <legend className="mb-2 text-xs font-medium text-ink-dim">Shares it</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {people.map((p) => (
            <label
              key={p.id}
              className={`flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-all duration-150 ${
                participantIds.includes(p.id)
                  ? "bg-accent-soft text-accent"
                  : "bg-panel-2 text-ink-dim"
              }`}
            >
              <input
                type="checkbox"
                checked={participantIds.includes(p.id)}
                onChange={() => toggle(p.id)}
                className="h-3.5 w-3.5 rounded border-line accent-accent"
              />
              {p.name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex items-center justify-between pt-1">
        <span className="text-xs text-ink-dim">
          {perPerson ? (
            <span className="rounded-md bg-panel-2 px-2 py-1 font-mono">{perPerson} each</span>
          ) : (
            ""
          )}
        </span>
        <button
          type="submit"
          disabled={!valid}
          className="rounded-xl bg-gradient-to-r from-accent to-accent-hover px-5 py-2.5 text-sm font-medium text-white shadow-sm shadow-accent/20 transition-all duration-200 hover:shadow-md hover:shadow-accent/30 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100"
        >
          Add expense
        </button>
      </div>
    </form>
  );
}