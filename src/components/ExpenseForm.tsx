import { useState } from "react";
import type { Expense, Person } from "../lib/split";

export default function ExpenseForm({
  people,
  onSubmit,
  symbol,
}: {
  people: Person[];
  onSubmit: (expense: Omit<Expense, "id">) => void;
  symbol: string;
}) {
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [payerId, setPayerId] = useState(people[0]?.id ?? "");
  const [participantIds, setParticipantIds] = useState<string[]>(
    people.map((p) => p.id),
  );

  const toggle = (id: string) =>
    setParticipantIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );

  const amountCents = Math.round(parseFloat(amount) * 100);
  const valid =
    label.trim() !== "" &&
    Number.isFinite(amountCents) &&
    amountCents > 0 &&
    payerId !== "" &&
    participantIds.length > 0;

  const submit = () => {
    if (!valid) return;
    onSubmit({ label: label.trim(), amountCents, payerId, participantIds });
    setLabel("");
    setAmount("");
  };

  const perPerson =
    participantIds.length > 0 && amountCents > 0
      ? (amountCents / participantIds.length / 100).toFixed(2)
      : null;

  return (
    <form
      className="space-y-3 rounded-lg border border-line bg-panel p-4"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <input
        className="w-full rounded-md border border-line bg-slate-950 px-3 py-2 text-sm placeholder:text-muted focus:border-brand-500 focus:outline-none"
        placeholder="What was it? (e.g. Dinner)"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
      />
      <div className="flex gap-2">
        <input
          className="w-28 rounded-md border border-line bg-slate-950 px-3 py-2 text-sm placeholder:text-muted focus:border-brand-500 focus:outline-none"
          placeholder={symbol + " amount"}
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <select
          className="flex-1 rounded-md border border-line bg-slate-950 px-3 py-2 text-sm"
          value={payerId}
          onChange={(e) => setPayerId(e.target.value)}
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
        <legend className="mb-1 text-xs text-muted">Shares it</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {people.map((p) => (
            <label key={p.id} className="flex items-center gap-1.5 text-sm">
              <input
                type="checkbox"
                checked={participantIds.includes(p.id)}
                onChange={() => toggle(p.id)}
              />
              {p.name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted">
          {perPerson ? `${symbol}${perPerson} each` : ""}
        </span>
        <button
          type="submit"
          disabled={!valid}
          className="rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-40"
        >
          Add expense
        </button>
      </div>
    </form>
  );
}