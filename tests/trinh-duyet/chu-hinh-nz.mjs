/* Rà soát độc lập 24/12, B7: chữ trên hình Kéo – nén (#nz-svg) ở khung 320 px (và 390 px) không nhỏ hơn 11 px.
 * Đo cỡ chữ thật trên màn hình = cỡ chữ của <text> (và tspan chữ thường, chữ Việt) × tỉ lệ thu của hình. Chỉ số dưới (N_z, P_1) không tính.
 * Kèm: nhãn không ra ngoài hình, không đè nhau quá 18%, trang không tràn ngang (hình rộng thì cuộn trong khung hình).
 * Chạy: node tests/trinh-duyet/chu-hinh-nz.mjs [base] */
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://127.0.0.1:8080";
let fails = 0;
const say = (ok, m) => { if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + m); };
const browser = await chromium.launch();
const MEAS = () => {
  const svg = document.getElementById("nz-svg");
  if (!svg || !svg.getClientRects().length || !svg.querySelector("text")) return null;
  const sc = svg.getScreenCTM().a, box = svg.getBoundingClientRect();
  const sizes = [];
  svg.querySelectorAll("text").forEach((t) => {
    if (!t.textContent.trim() || !t.getClientRects().length) return;
    const parts = t.querySelectorAll("tspan").length ? [...t.querySelectorAll("tspan")].filter((s) => !/\btz-s\b|sub/.test(s.getAttribute("class") || "") && s.textContent.trim()) : [t];
    parts.forEach((e) => sizes.push({ t: e.textContent.trim().slice(0, 16), px: parseFloat(getComputedStyle(e).fontSize) * sc }));
  });
  sizes.sort((a, b) => a.px - b.px);
  const labs = [...svg.querySelectorAll("text")].filter((t) => t.textContent.trim() && t.getClientRects().length).map((t) => { const r = t.getBoundingClientRect(); return { t: t.textContent.trim().slice(0, 14), x1: r.left, y1: r.top, x2: r.right, y2: r.bottom }; });
  const cut = labs.filter((a) => a.x1 < box.left - 0.5 || a.x2 > box.right + 0.5 || a.y1 < box.top - 0.5 || a.y2 > box.bottom + 0.5).map((a) => a.t);
  const over = [];
  for (let i = 0; i < labs.length; i++) for (let j = i + 1; j < labs.length; j++) {
    const a = labs[i], c = labs[j], w = Math.min(a.x2, c.x2) - Math.max(a.x1, c.x1), h = Math.min(a.y2, c.y2) - Math.max(a.y1, c.y1);
    if (w > 0 && h > 0 && w * h > 0.18 * Math.min((a.x2 - a.x1) * (a.y2 - a.y1), (c.x2 - c.x1) * (c.y2 - c.y1))) over.push(a.t + " ↔ " + c.t);
  }
  return { min: sizes[0], cut, over, sw: document.documentElement.scrollWidth };
};
for (const W of [320, 390]) {
  const ctx = await browser.newContext({ viewport: { width: W, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`${BASE}/keo-nen.html`, { waitUntil: "networkidle" }); await p.waitForTimeout(400);
  let worst = null; const bad = [];
  const look = async (tag) => {
    const r = await p.evaluate(MEAS); if (!r) return;
    if (!worst || r.min.px < worst.px) worst = { ...r.min, tag };
    if (r.cut.length || r.over.length || r.sw > W) bad.push(`${tag}: ${r.cut.length ? "ra ngoài [" + r.cut.slice(0, 3).join("; ") + "] " : ""}${r.over.length ? "đè [" + r.over.slice(0, 3).join("; ") + "] " : ""}${r.sw > W ? "trang tràn " + r.sw : ""}`);
  };
  const nPath = await p.locator("#hoc-path .hoc-path-btn").count();
  for (let i = 0; i < nPath; i++) { await p.locator("#hoc-path .hoc-path-btn").nth(i).click().catch(() => {}); await p.waitForTimeout(300); await look("Học " + (i + 1)); }
  // Ví dụ giáo trình
  const nEx = await p.evaluate(() => { const s = document.querySelector(".tb-pick select"); return s ? s.options.length : 0; });
  for (let k = 1; k < nEx; k++) { await p.evaluate((k) => { const s = document.querySelector(".tb-pick select"); s.value = s.options[k].value; s.dispatchEvent(new Event("change", { bubbles: true })); }, k); await p.waitForTimeout(350); await look("Ví dụ " + k); }
  say(worst && worst.px >= 11 - 1e-6, `${W} px: chữ nhỏ nhất trên #nz-svg ${worst ? worst.px.toFixed(1) + " px (" + worst.t + ", " + worst.tag + ")" : "?"} ≥ 11 px`);
  say(bad.length === 0, `${W} px: nhãn trong hình, không đè nhau, trang không tràn ngang  ${bad.slice(0, 3).join(" | ")}`);
  say(errs.length === 0, `${W} px: không lỗi JavaScript ${errs.slice(0, 2).join("; ")}`);
  await ctx.close();
}
await browser.close();
console.log(fails ? fails + " kiểm tra SAI" : "Tất cả kiểm tra đạt");
process.exit(fails ? 1 : 0);
