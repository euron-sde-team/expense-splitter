# Expense Splitter

Split shared bills between friends — see who owes whom in one screen. Add people, track expenses, and get a minimal settlement plan (fewest transfers possible).

![banner](docs/assets/banner.svg)

[![Built with Euron Code](https://img.shields.io/badge/built%20with-Euron%20Code-7c3aed)](https://euron.one/code-agent)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

---

## What it does

- 💸 **Track expenses** — who paid, how much, who shares it
- 📊 **Real-time balances** — each person sees if they owe or get back
- ⚡ **Minimal settlement plan** — greedy algorithm finds the fewest transfers to settle up
- 🔒 **100% client-side** — your data stays in localStorage, nothing goes to a server

## Features

- 👥 **People** — add/rename/remove group members
- 💰 **Expenses** — label, amount, payer, participant subset
- 💱 **Multi-currency** — switch between $, €, £, ₹, ¥
- 📱 **Responsive** — works on mobile and desktop
- ⚡ **Fast** — no backend, no network, instant recalculation

## Quickstart

```bash
npm install
npm run dev    # http://localhost:5175
npm run build  # dist/
npm test       # 15 unit tests (vitest)
```

## Screenshots

| Empty state | With people and expenses |
| --- | --- |
| ![empty](docs/assets/screenshots/01-empty.png) | ![with data](docs/assets/screenshots/02-with-data.png) |

## How it works

1. Add at least two people
2. Record each expense: label, amount, who paid, who shares it (default: everyone)
3. The app computes each person's net balance (positive = gets back, negative = owes)
4. A greedy settlement algorithm matches the largest debtor with the largest creditor until everyone is even — typically 1–2 transfers per person

All amounts use integer cents to avoid float errors. Remainder cents from uneven splits go to the first participants.

## Built with

- [React 19](https://react.dev)
- [TypeScript](https://typescriptlang.org)
- [Vite](https://vite.dev)
- [Tailwind CSS v4](https://tailwindcss.com)
- [Vitest](https://vitest.dev)

## License

MIT — see [LICENSE](LICENSE)

Built with [Euron Code](https://euron.one/code-agent)