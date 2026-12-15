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
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">People</h2>
      <div className="flex gap-2">
        <input
          className="card flex-1 px-3 py-2 text-sm placeholder:text-muted focus:border-accent focus:outline-none"
          placeholder="Name (e.g. Alice)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
        />
        <button
          onClick={submit}
          disabled={!name.trim()}
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-40"
        >
          Add
        </button>
      </div>
      {people.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {people.map((p) => (
            <li
              key={p.id}
              className="card flex items-center gap-2 rounded-full py-1 pl-3 pr-1.5 text-sm"
            >
              <input
                className="w-24 bg-transparent focus:outline-none"
                defaultValue={p.name}
                onBlur={(e) => e.target.value !== p.name && onRename(p.id, e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                aria-label={`Rename ${p.name}`}
              />
              <button
                onClick={() => onRemove(p.id)}
                className="flex h-5 w-5 items-center justify-center rounded-full text-muted hover:bg-negative/20 hover:text-negative"
                aria-label={`Remove ${p.name}`}
                title="Remove (their expenses go too)"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}