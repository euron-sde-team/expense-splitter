import { useState } from "react";
import { CURRENCIES } from "../lib/split";

export default function CurrencyPicker({
  currency,
  onChange,
}: {
  currency: string;
  onChange: (code: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = CURRENCIES[currency] ?? CURRENCIES.USD;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="card flex items-center gap-2 px-3 py-2 text-sm font-medium hover:border-accent"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="text-muted">Currency</span>
        <span>{current.label}</span>
        <span className="text-muted">▾</span>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <ul
            className="card absolute right-0 z-20 mt-1 max-h-72 w-56 overflow-auto py-1"
            role="listbox"
          >
            {Object.entries(CURRENCIES).map(([code, { label }]) => (
              <li key={code}>
                <button
                  onClick={() => {
                    onChange(code);
                    setOpen(false);
                  }}
                  className={`w-full px-3 py-1.5 text-left text-sm hover:bg-accent-soft ${
                    code === currency ? "font-semibold text-accent" : ""
                  }`}
                >
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}