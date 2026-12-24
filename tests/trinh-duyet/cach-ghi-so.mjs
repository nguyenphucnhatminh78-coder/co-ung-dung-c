/* Rà soát độc lập 24/12, B4: cách ghi số ở Xoắn (và bảng Kéo – nén).
 *  - không ghi số 0 thừa ở cuối phần thập phân (38,400 → 38,4; 1000,000 → 1000)
 *  - mỗi bảng chỉ dùng một kiểu chữ số (không trộn chữ số KaTeX với chữ số của font chữ thường)
 *  - số đổi đơn vị giữ cùng số chữ số có nghĩa với số gốc (0,022 rad/m ≈ 1,3 độ/m, không ghi 1,26051)
 * Chạy: node tests/trinh-duyet/cach-ghi-so.mjs [base] */
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://127.0.0.1:8080";
let fails = 0;
const say = (ok, m) => { if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + m); };
const browser = await chromium.launch();
const SCAN = () => {
  const zeros = [], tables = [];
  // Chữ thường (ngoài KaTeX)
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let x;
  while ((x = w.nextNode())) {
    const el = x.parentElement;
    if (!el || el.closest(".katex, .visually-hidden, script, style, [hidden], option, input, textarea") || !el.getClientRects().length) continue;
    (x.data.match(/(?<![\d,.])\d+,\d*0(?![\d,])/g) || []).forEach((m) => zeros.push(m + " … " + x.data.trim().slice(0, 50)));
  }
  // Công thức KaTeX đang hiện
  document.querySelectorAll(".katex").forEach((k) => {
    if (!k.getClientRects().length || k.closest("[hidden]")) return;
    const a = k.querySelector('annotation[encoding="application/x-tex"]');
    const t = a ? a.textContent : "";
    (t.match(/(?<![\d}])\d+\{,\}\d*0(?![\d])/g) || []).forEach((m) => zeros.push(m.replace("{,}", ",") + " … " + t.slice(0, 60)));
  });
  // Kiểu chữ số trong từng bảng
  document.querySelectorAll("table").forEach((tb, i) => {
    if (!tb.getClientRects().length) return;
    const fonts = new Set();
    const tw = document.createTreeWalker(tb, NodeFilter.SHOW_TEXT);
    let y;
    while ((y = tw.nextNode())) {
      const el = y.parentElement;
      if (!/\d/.test(y.data) || !el || el.closest(".katex-mathml, .visually-hidden") || !el.getClientRects().length) continue;
      if (el.closest("thead, th")) continue;     // tiêu đề cột: chỉ số mũ đơn vị
      fonts.add(/KaTeX/.test(getComputedStyle(el).fontFamily) ? "KaTeX" : getComputedStyle(el).fontFamily.split(",")[0]);
    }
    tables.push({ i, fonts: [...fonts] });
  });
  return { zeros, tables, text: document.body.innerText };
};
for (const pg of ["xoan", "keo-nen"]) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`${BASE}/${pg}.html?ve-ngay`, { waitUntil: "networkidle" }); await p.waitForTimeout(400);
  const zeros = new Set(), mixed = new Set();
  let nTab = 0, text = "";
  const scan = async (tag) => { const r = await p.evaluate(SCAN); r.zeros.forEach((z) => zeros.add(tag + ": " + z)); r.tables.forEach((t) => { nTab++; if (t.fonts.length > 1) mixed.add(tag + " bảng " + t.i + ": " + t.fonts.join(" + ")); }); text += r.text; };
  const nPath = await p.locator("#hoc-path .hoc-path-btn").count();
  for (let i = 0; i < nPath; i++) { await p.locator("#hoc-path .hoc-path-btn").nth(i).click().catch(() => {}); await p.waitForTimeout(300); await scan("Học " + (i + 1)); }
  await p.evaluate(() => { const t = document.getElementById("tab-lam-btn"); if (t) t.click(); }); await p.waitForTimeout(300);
  const cards = await p.$$eval(".lt-card", (x) => x.length);
  for (let k = 0; k < cards; k++) {
    await p.evaluate((k) => { const s = document.querySelector(".lt-pick select"); if (s) { s.value = String(k); s.dispatchEvent(new Event("change", { bubbles: true })); }
      const c = document.querySelectorAll(".lt-card")[k]; const tg = c.querySelector(".lt-toggle"); if (tg && tg.getAttribute("aria-expanded") !== "true") tg.click();
      const sh = c.querySelector(".lt-show"); if (sh && c.querySelector(".lt-solution").hidden) sh.click();
      c.querySelectorAll("details").forEach((d) => { d.open = true; }); }, k);
    await p.waitForTimeout(120); await scan("Làm bài " + (k + 1));
  }
  if (pg === "xoan") say(zeros.size === 0, `${pg}: không có số 0 thừa ở cuối phần thập phân (${zeros.size})  ${[...zeros].slice(0, 5).join("  ‖  ")}`);
  say(nTab > 0 && mixed.size === 0, `${pg}: ${nTab} lần xem bảng, mỗi bảng một kiểu chữ số (${mixed.size} bảng trộn)  ${[...mixed].slice(0, 3).join("  ‖  ")}`);
  if (pg === "xoan") {
    const m = text.match(/0,022 rad\/m ≈ ([\d,]+) độ\/m/);
    const sig = m ? m[1].replace(",", "").replace(/^0+/, "").length : -1;
    say(m && sig === 2, `xoan: ví dụ đổi đơn vị [θ] giữ 2 chữ số có nghĩa như 0,022 (đang ghi ${m ? m[1] : "không thấy"})`);
  }
  say(errs.length === 0, `${pg}: không lỗi JavaScript ${errs.slice(0, 2).join("; ")}`);
  await ctx.close();
}
await browser.close();
console.log(fails ? fails + " kiểm tra SAI" : "Tất cả kiểm tra đạt");
process.exit(fails ? 1 : 0);
