// Expense Splitter screenshots via CDP
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { mkdir, writeFile } from "node:fs/promises";

const PORT = 5175;
const BIN = "/Users/aashishjha/Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const CDP = 9372;
const OUT = "/Users/aashishjha/Desktop/Euron-code-projects/euron-expense-splitter/docs/assets/screenshots/";
await mkdir(OUT, { recursive: true });

const chrome = spawn(BIN, [
  `--remote-debugging-port=${CDP}`,
  `--user-data-dir=/tmp/esplit-shots-${Date.now()}`,
  "--no-first-run", "--headless=new", "--force-color-profile=srgb",
  "--window-size=1280,900",
  `http://localhost:${PORT}/`,
], { stdio: "ignore" });

let page;
for (let i = 0; i < 40; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${CDP}/json/list`)).json();
    page = list.find((t) => t.type === "page" && t.url.includes("5175"));
    if (page) break;
  } catch {}
  await sleep(250);
}
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const pending = new Map();
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params = {}) => new Promise((res) => {
  const i = ++id;
  pending.set(i, res);
  ws.send(JSON.stringify({ id: i, method, params }));
});
const ev = async (expr) =>
  (await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;

await send("Runtime.enable");
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 2, mobile: false });

async function save(name) {
  await sleep(700);
  const r = await send("Page.captureScreenshot", { format: "png" });
  if (r.result?.data) {
    await writeFile(`${OUT}${name}.png`, Buffer.from(r.result.data, "base64"));
    console.log("saved", name);
  }
}

for (let i = 0; i < 30; i++) {
  if (await ev(`document.querySelector("h1") !== null`)) break;
  await sleep(300);
}

// 01 — empty state
await save("01-empty");

// 02 — add people + one expense (React controlled inputs need the native setter)
await ev(`(() => {
  const set = (el, value) => {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  };
  window.__set = set;
})()`);
await ev(`window.__set(document.querySelector("input[placeholder*='Name']"), "Alice")`);
await sleep(300);
await ev(`[...document.querySelectorAll("button")].find(b => b.textContent === "Add" && !b.disabled)?.click()`);
await sleep(400);
await ev(`window.__set(document.querySelector("input[placeholder*='Name']"), "Bob")`);
await sleep(300);
await ev(`[...document.querySelectorAll("button")].find(b => b.textContent === "Add" && !b.disabled)?.click()`);
await sleep(400);
await ev(`window.__set(document.querySelector("input[placeholder*='What']"), "Dinner")`);
await sleep(200);
await ev(`window.__set(document.querySelector("input[placeholder*='amount']"), "60")`);
await sleep(200);
await ev(`[...document.querySelectorAll("button")].find(b => b.textContent === "Add expense")?.click()`);
await sleep(800);
await ev(`window.scrollTo(0, 0)`);
await save("02-with-data");

ws.close();
chrome.kill();
process.exit(0);