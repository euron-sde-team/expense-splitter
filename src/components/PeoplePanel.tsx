import { useState } from "react";
import type { Person } from "../lib/split";

export default function PeoplePanel({
  people,
  onAdd,
  onRemove,
  onRename,
}: {
  people: Person[];
  onAdd: (name: string) => void;
  onRemove: (id: string) => void;
  onRename: (id: string, name: string) => void;
}) {
  const [name, setName] = useState("");

  const submit = () => {
    if (!name.trim()) return;
    onAdd(name);
    setName("");
  };

  return (
    <section>
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-dim">People</h2>
      <div className="flex gap-2">
        <input
          className="flex-1 rounded-xl border border-line bg-panel px-4 py-2.5 text-sm placeholder:text-ink-dimmer focus:border-accent/50 focus:ring-2 focus:ring-accent/15 transition-all duration-200 outline-none"
          placeholder="Name (e.g. Alice)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
        />
        <button
          onClick={submit}
          disabled={!name.trim()}
          className="rounded-xl bg-gradient-to-r from-accent to-accent-hover px-5 py-2.5 text-sm font-medium text-white shadow-sm shadow-accent/20 transition-all duration-200 hover:shadow-md hover:shadow-accent/30 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100"
        >
          Add
        </button>
      </div>
      {people.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {people.map((p) => (
            <li
              key={p.id}
              className="group flex items-center gap-2 rounded-full border border-line bg-panel py-1.5 pl-3 pr-1.5 text-sm shadow-sm transition-all duration-200 hover:shadow-md hover:border-accent/30"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent">
                {p.name.charAt(0).toUpperCase()}
              </div>
              <input
                className="w-24 bg-transparent text-sm focus:outline-none border-none focus:ring-0"
                defaultValue={p.name}
                onBlur={(e) => e.target.value !== p.name && onRename(p.id, e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                aria-label={`Rename ${p.name}`}
              />
              <button
                onClick={() => onRemove(p.id)}
                className="flex h-6 w-6 items-center justify-center rounded-full text-ink-dimmer opacity-0 transition-all duration-150 hover:bg-negative/10 hover:text-negative group-hover:opacity-100"
                aria-label={`Remove ${p.name}`}
                title="Remove (their expenses go too)"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}