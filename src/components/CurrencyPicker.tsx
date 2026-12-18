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
        className="flex items-center gap-2 rounded-lg border border-line bg-panel px-3 py-1.5 text-sm font-medium transition-all duration-200 hover:border-accent/50 hover:shadow-sm"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="text-ink-dim">Currency</span>
        <span>{current.label}</span>
        <svg className="h-3.5 w-3.5 text-ink-dimmer" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <ul
            className="absolute right-0 z-20 mt-1.5 w-56 overflow-hidden rounded-xl border border-line bg-panel py-1 shadow-lg shadow-black/5"
            role="listbox"
          >
            {Object.entries(CURRENCIES).map(([code, { label }]) => (
              <li key={code}>
                <button
                  onClick={() => {
                    onChange(code);
                    setOpen(false);
                  }}
                  className={`w-full px-4 py-2 text-left text-sm transition-colors duration-100 hover:bg-accent-soft ${
                    code === currency ? "font-semibold text-accent bg-accent-soft/50" : ""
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