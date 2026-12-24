/* Rà soát độc lập 24/12, C4: chữ ẩn cho trình đọc màn hình (.visually-hidden, aria-label) không chứa mã LaTeX (\dfrac, \boldsymbol, _{…}).
 * Đọc ở cả hai cách vẽ công thức: vẽ ngay (?ve-ngay) và vẽ khi phần đó hiện ra (mặc định, vẽ hết rồi mới đọc).
 * Chạy: node tests/trinh-duyet/chu-doc.mjs [base] */
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://127.0.0.1:8080";
let fails = 0;
const say = (ok, m) => { if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + m); };
const browser = await chromium.launch();
const SCAN = () => {
  const out = [];
  document.querySelectorAll(".visually-hidden, .sr-only, [aria-label]").forEach((e) => {
    const t = (e.getAttribute("aria-label") || "") + " " + (e.matches(".visually-hidden, .sr-only") ? e.textContent : "");
    if (/\\[a-zA-Z]+|[_^]\{|\{,\}/.test(t)) out.push(t.trim().slice(0, 90));
  });
  return out;
};
let total = 0;
for (const q of ["?ve-ngay", ""]) {
  for (const pg of ["index", "tinh-hoc", "keo-nen", "xoan", "uon", "bang-dau"]) {
    const p = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(`${BASE}/${pg}.html${q}`, { waitUntil: "networkidle" }); await p.waitForTimeout(300);
    for (const t of ["tab-hoc-btn", "tab-lam-btn", "tab-tra-btn"]) { await p.evaluate((t) => { const b = document.getElementById(t); if (b) b.click(); }, t); await p.waitForTimeout(150); }
    await p.evaluate(() => { if (window.KyHieu && window.KyHieu.paintAll) window.KyHieu.paintAll(); });
    const bad = [...new Set(await p.evaluate(SCAN))];
    total += bad.length;
    say(bad.length === 0, `${pg}${q ? " (vẽ ngay)" : ""}: chữ cho trình đọc màn hình không có mã LaTeX (${bad.length})  ${bad.slice(0, 3).join("  ‖  ")}`);
    if (errs.length) say(false, `${pg}: lỗi JavaScript ${errs.slice(0, 2).join("; ")}`);
    await p.close();
  }
}
await browser.close();
console.log(fails ? fails + " kiểm tra SAI (" + total + " chỗ)" : "Tất cả kiểm tra đạt");
process.exit(fails ? 1 : 0);
