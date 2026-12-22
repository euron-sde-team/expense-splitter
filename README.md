<p align="center">
  <img src="docs/assets/banner.svg" alt="expense-splitter: split shared bills between friends — see who owes whom in one screen" width="100%">
</p>

<p align="center">
  <h1>💸 Expense Splitter</h1>
</p>

<p align="center">
  <img alt="Open source" src="https://img.shields.io/badge/open_source-%E2%9D%A4-059669?style=flat">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-0e7490?style=flat"></a>
  <img alt="React" src="https://img.shields.io/badge/React-19-61dafb?style=flat&logo=react&logoColor=white">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-18+-339933?style=flat&logo=nodedotjs&logoColor=white">
  <img alt="Tests" src="https://img.shields.io/badge/tests-32_passing-34d399?style=flat">
  <br>
  <a href="https://github.com/euron-sde-team/expense-splitter/stargazers"><img alt="Star this repo" src="https://img.shields.io/github/stars/euron-sde-team/expense-splitter?style=social&label=Star%20this%20repo"></a>
  <a href="https://github.com/euron-sde-team/expense-splitter/issues"><img alt="Open issues" src="https://img.shields.io/github/issues/euron-sde-team/expense-splitter?style=flat&color=059669"></a>
  <a href="https://github.com/euron-sde-team/expense-splitter/pulls"><img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-34d399?style=flat"></a>
  <a href="https://euron.one/code-agent"><img alt="Built with Euron Code" src="https://img.shields.io/badge/built_with-Euron_Code-6d28d9?style=flat"></a>
</p>

<p align="center">
  <b><a href="#-quickstart">Quickstart</a></b> ·
  <b><a href="#-what-it-does">What it does</a></b> ·
  <b><a href="#%EF%B8%8F-screenshots">Screenshots</a></b> ·
  <b><a href="#-how-it-works">How it works</a></b> ·
  <b><a href="#-tests">Tests</a></b> ·
  <b><a href="#-architecture">Architecture</a></b>
</p>

**Expense Splitter** splits shared bills between friends — see who owes whom in
one screen. Add people, track expenses, and get a minimal settlement plan (fewest
transfers possible). It is 100% client-side: your data stays in `localStorage`,
nothing goes to a server.

## ⚡ Quickstart

```bash
git clone https://github.com/euron-sde-team/expense-splitter.git
cd expense-splitter
npm install
npm run dev    # http://localhost:5175
npm run build  # dist/
npm test       # 32 unit tests (vitest)
```

## ✨ What it does

- 💸 **Track expenses** — who paid, how much, who shares it
- 📊 **Real-time balances** — each person sees if they owe or get back
- ⚡ **Minimal settlement plan** — greedy algorithm finds the fewest transfers to settle up
- 🔒 **100% client-side** — your data stays in localStorage, nothing goes to a server

## 🧩 Features

- 👥 **People** — add/rename/remove group members
- 💰 **Expenses** — label, amount, payer, participant subset
- 💱 **Multi-currency** — switch between $, €, £, ₹, ¥
- 📱 **Responsive** — works on mobile and desktop
- ⚡ **Fast** — no backend, no network, instant recalculation

## 🖼️ Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/01-empty.png" alt="Empty state"><br><sub><b>Empty state.</b> Add your first people to start splitting — everything runs client-side in localStorage.</sub></td>
    <td width="50%"><img src="docs/assets/screenshots/02-with-data.png" alt="People, expenses and settlement plan"><br><sub><b>With data.</b> People, an expense split between them, live net balances and the minimal settlement plan.</sub></td>
  </tr>
</table>

## 🔁 How it works

1. Add at least two people
2. Record each expense: label, amount, who paid, who shares it (default: everyone)
3. The app computes each person's net balance (positive = gets back, negative = owes)
4. A greedy settlement algorithm matches the largest debtor with the largest creditor until everyone is even — typically 1–2 transfers per person

All amounts use integer cents to avoid float errors. Remainder cents from uneven
splits go to the first participants.

## 🧪 Tests

```bash
npm test    # 32 unit tests (vitest)
```

Covering equal and uneven splits with remainder distribution, net balance
computation, greedy transfer plans (minimality and the zero-sum invariant),
currency formatting including zero-decimal currencies, and edge cases (empty
groups, settled states). The expense-form selection logic is covered too:
people added while the form is open are ticked by default, removed people
drop out of the split, deliberate unticks are preserved, and the payer falls
back when the chosen payer is removed.

## 🛠️ Built with

- [React 19](https://react.dev)
- [TypeScript](https://typescriptlang.org)
- [Vite](https://vite.dev)
- [Tailwind CSS v4](https://tailwindcss.com)
- [Vitest](https://vitest.dev)

## 🏗️ Architecture

The app is 100% client-side: `App.tsx` owns a single persisted state in
`localStorage` and derives everything else. All money maths lives in a pure
library (`src/lib/split.ts`) — integer cents throughout, equal splits with
deterministic remainder handling, net balances per person, and a greedy
largest-debtor/largest-creditor settlement that produces a near-minimal transfer
plan. React components are thin views over that core, so the financial logic is
fully unit-tested without a DOM.

Full architecture document → [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

### Design decisions

- **100% client-side** — your data stays in `localStorage`, nothing goes to a server. No backend, no auth, no network. The app works offline.
- **Integer cents throughout** — all money maths uses integer cents to avoid float errors. Remainder cents from uneven splits go to the first participants (deterministic).
- **Greedy settlement algorithm** — matches the largest debtor with the largest creditor until everyone is even. Produces a near-minimal transfer plan (typically 1–2 transfers per person), not provably minimal but fast and intuitive.
- **Pure library** — all financial logic lives in `src/lib/split.ts` (balance computation, settlement plan, currency formatting) and `src/lib/expense-form.ts` (which participants/payer the form shows, kept in sync with the current people list). React components are thin views over that core; the logic is fully unit-tested without a DOM.

<h3 align="center">Built with Euron Code</h3>

<p align="center">This repository was built with <b><a href="https://euron.one/code-agent">Euron Code</a></b>, the terminal coding agent for Euron students — from the people who build these platforms. If you like how this repository is built, come and see what we build with it.</p>

<p align="center">
  <a href="https://euron.one"><img src="https://img.shields.io/badge/Euron-learn_with_industry_experts-6d28d9?style=flat" alt="Euron"></a>
  <a href="https://www.instagram.com/euron_official"><img src="https://img.shields.io/badge/Instagram-E4405F?style=flat-square&logo=instagram&logoColor=white" alt="Instagram"></a>
  <a href="https://www.linkedin.com/company/euronone/posts/"><img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white" alt="LinkedIn"></a>
  <a href="https://x.com/euron712"><img src="https://img.shields.io/badge/X-000000?style=flat-square&logo=x&logoColor=white" alt="X"></a>
  <a href="https://www.youtube.com/@Euron-official"><img src="https://img.shields.io/badge/YouTube-FF0000?style=flat-square&logo=youtube&logoColor=white" alt="YouTube"></a>
</p>

---

## 📚 Table of contents

- [Quickstart](#-quickstart)
- [What it does](#-what-it-does)
- [Features](#-features)
- [Screenshots](#️-screenshots)
- [How it works](#-how-it-works)
- [Tests](#-tests)
- [Built with](#️-built-with)
- [Architecture](docs/ARCHITECTURE.md)
- [Contributing](#-contributing)
- [License](#-license)

## 🤝 Contributing

Issues and pull requests are welcome. Please run `npm test` before opening a
PR — the suite must stay green (it runs fully offline, no network needed).

## 📄 License

[MIT](LICENSE) © ENGAGESPHERE TECHNOLOGY PRIVATE LIMITED