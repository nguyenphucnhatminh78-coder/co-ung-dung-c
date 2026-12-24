/* Rà soát độc lập 24/12, B1: dấu "·" chỉ là dấu nhân, không dùng để ngăn hai công thức trong cùng một công thức LaTeX.
 * Ví dụ sai: "N_z = +10 kN · L = 50 cm" hay "τ_max = 3,2 kN/cm² · [τ] = 5 kN/cm²" (KaTeX in "·" như phép nhân).
 * Cách dò: trong mỗi công thức đã vẽ, cắt tại \to và tại dấu "·" (\cdot); "·" là dấu ngăn khi phần trước đã có dấu =, ≈, ≤, ≥
 * và kết thúc bằng một trị số (số hoặc đơn vị), còn phần sau bắt đầu bằng một ký hiệu rồi tới dấu quan hệ trước khi có chữ số.
 * Chạy: node tests/trinh-duyet/dau-ngan.mjs [base] */
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://127.0.0.1:8080";
const PAGES = (process.env.PG || "xoan").split(",");
let fails = 0;
const say = (ok, m) => { if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + m); };
const browser = await chromium.launch();
const sleep = (p, ms) => p.waitForTimeout(ms);
const REL = /=|\\approx|\\le(?![a-z])|\\ge(?![a-z])|\\leq|\\geq|≤|≥|≈/;
function badSep(tex) {
  const out = [];
  // "{\cdot}" là dấu nhân trong đơn vị (kN·m, kN·cm): không phải chỗ cắt
  tex.replace(/\{\\cdot\}/g, "{u}").split(/\\to(?![a-z])|\\rightarrow|\\Rightarrow|;|\\text\{;\}|\\quad/).forEach((part) => {
    const segs = part.split(/\\cdot(?![a-z])|·/);
    for (let i = 1; i < segs.length; i++) {
      const before = segs.slice(0, i).join("·").trim(), after = segs[i].replace(/^[\s{}]+/, "");
      // Phần trước kết thúc bằng một trị số có đơn vị (hoặc số in đậm); số trơn chỉ tính khi phần sau là [τ], [σ], [θ]
      const unitEnd = /(\\mathrm\{[^}]*\}(\^\{?\d\}?)?|\\boldsymbol\{[^}]*\})\s*\}*$/.test(before);
      const bracketAfter = /^(\{\s*)?(\\lbrack|\[)/.test(after);
      const numEnd = /\d\}*$/.test(before);
      const startSym = /^(\\?[A-Za-z]|\[|\\lbrack|\\vert|\|)/.test(after);
      const relIdx = after.search(REL), digIdx = after.search(/\d/);
      // Phần trước đóng ngoặc ")" (… (rad), (F = … cm²)) mà phần sau là "một ký hiệu =": cũng là dấu ngăn
      const parenEnd = /\)\s*\}*$/.test(before) && /^(\\?[A-Za-z]+|\\[a-zA-Z]+\s*[A-Za-z]*)(_\{[^}]*\}|_[A-Za-z0-9])?\s*\}*\s*(=|\\approx)/.test(after);
      if (REL.test(before) && (unitEnd || (numEnd && bracketAfter) || parenEnd) && startSym && relIdx > 0 && (digIdx < 0 || relIdx < digIdx)) out.push(tex);
    }
  });
  return out;
}
const COLLECT = () => {
  const t = [];
  document.querySelectorAll('annotation[encoding="application/x-tex"]').forEach((a) => t.push(a.textContent));
  document.querySelectorAll("[data-kh-tex]").forEach((e) => t.push(e.getAttribute("data-kh-tex")));
  return t;
};
for (const pg of PAGES) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  const all = new Set();
  const grab = async () => (await p.evaluate(COLLECT)).forEach((x) => all.add(x));
  await p.goto(`${BASE}/${pg}.html?ve-ngay`, { waitUntil: "networkidle" }); await sleep(p, 500);
  // Học: đi hết Lộ trình (tính với số liệu mẫu)
  const nPath = await p.locator("#hoc-path .hoc-path-btn").count();
  for (let i = 0; i < nPath; i++) { await p.locator("#hoc-path .hoc-path-btn").nth(i).click().catch(() => {}); await sleep(p, 300); await grab(); }
  // Bấm mọi nút tính đang hiện trong Học
  for (const id of await p.$$eval("#tab-hoc button[id$='-go'], #tab-hoc button[id$='-btn']", (b) => b.map((x) => x.id))) { await p.evaluate((id) => { const b = document.getElementById(id); if (b && b.offsetParent) b.click(); }, id); await sleep(p, 150); }
  await grab();
  // Làm bài: mở lời giải từng bài
  await p.evaluate(() => { const t = document.getElementById("tab-lam-btn"); if (t) t.click(); }); await sleep(p, 300);
  const cards = await p.$$eval(".lt-card", (x) => x.length);
  for (let k = 0; k < cards; k++) {
    await p.evaluate((k) => { const s = document.querySelector(".lt-pick select"); if (s) { s.value = String(k); s.dispatchEvent(new Event("change", { bubbles: true })); }
      const c = document.querySelectorAll(".lt-card")[k]; const tg = c.querySelector(".lt-toggle"); if (tg && tg.getAttribute("aria-expanded") !== "true") tg.click();
      const sh = c.querySelector(".lt-show"); if (sh && c.querySelector(".lt-solution").hidden) sh.click();
      c.querySelectorAll("details").forEach((d) => { d.open = true; }); }, k);
    await sleep(p, 120); await grab();
  }
  // Tra cứu
  await p.evaluate(() => { const t = document.getElementById("tab-tra-btn"); if (t) t.click(); }); await sleep(p, 300); await grab();
  const bad = [...all].filter((t) => new RegExp(process.env.PAT).test(t));
  say(bad.length === 0, `${pg}: ${all.size} công thức, "·" làm dấu ngăn: ${bad.length}${bad.length ? "  " + [...new Set(bad)].slice(0, 30).join("  ‖  ") : ""}`);
  say(errs.length === 0, `${pg}: không lỗi JavaScript ${errs.slice(0, 2).join("; ")}`);
  await ctx.close();
}
await browser.close();
console.log(fails ? fails + " kiểm tra SAI" : "Tất cả kiểm tra đạt");
process.exit(fails ? 1 : 0);
