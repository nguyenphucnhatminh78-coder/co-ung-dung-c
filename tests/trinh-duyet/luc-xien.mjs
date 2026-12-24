/* Rà soát độc lập 24/12, B3: phương trình hình chiếu có lực xiên là MỘT công thức KaTeX: ΣX = 0: X_A + P_1 cos 45° − P_2 cos 30° = 0.
 * Bản cũ ghi "P₁·cos45°": chữ "cos45°" không được nhận là hàm nên công thức bị cắt thành nhiều mảnh, xen chữ thường.
 * Chạy: node tests/trinh-duyet/luc-xien.mjs [base] */
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://127.0.0.1:8080";
let fails = 0;
const say = (ok, m) => { if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + m); };
const browser = await chromium.launch();
const PROBS = [
  { L: "4", support: { type: "goi", pin: "0", roller: "4" }, loads: [{ kind: "P", x: "1", x2: "", val: "20", dir: "dr", ang: "45" }, { kind: "P", x: "3", x2: "", val: "10", dir: "ul", ang: "30" }] },
  { L: "3", support: { type: "ngam-trai", pin: "", roller: "" }, loads: [{ kind: "P", x: "3", x2: "", val: "12", dir: "dl", ang: "60" }, { kind: "q", x: "0", x2: "2", val: "4", dir: "down" }] },
  { L: "5", support: { type: "ngam-phai", pin: "", roller: "" }, loads: [{ kind: "P", x: "0", x2: "", val: "8,5", dir: "ur", ang: "37,5" }] }
];
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const p = await ctx.newPage();
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(`${BASE}/tinh-hoc.html?ve-ngay#lam-bai`, { waitUntil: "networkidle" }); await p.waitForTimeout(400);
for (const [k, pr] of PROBS.entries()) {
  const rows = await p.evaluate(async (pr) => {
    window.TinhTool.load(pr);
    await new Promise((r) => setTimeout(r, 250));
    const rel = document.getElementById("btn-release"); if (rel && !rel.disabled) rel.click();
    await new Promise((r) => setTimeout(r, 150));
    const all = document.getElementById("btn-all-steps"); if (all) all.click();
    await new Promise((r) => setTimeout(r, 350));
    const out = [];
    document.querySelectorAll(".eq-line, .eq-num").forEach((e) => {
      if (e.parentElement.closest(".eq-line, .eq-num") || !e.getClientRects().length) return;
      const txt = e.textContent;
      if (!/Σ[XY]/.test(txt) || !/cos|sin/.test(txt)) return;
      // Chữ nằm ngoài công thức KaTeX (bỏ phần MathML ẩn)
      const c = e.cloneNode(true);
      c.querySelectorAll(".katex, .visually-hidden").forEach((x) => x.remove());
      const outside = c.textContent.replace(/[\s:⇔,.;]/g, "");
      const tex = [...e.querySelectorAll('annotation[encoding="application/x-tex"]')].map((a) => a.textContent);
      out.push({ outside, n: tex.length, tex: tex.join(" ‖ "), hyph: /\d\s-\s\d|\s-\s/.test(c.textContent) });
    });
    return out;
  }, pr);
  say(rows.length >= 1, `đề ${k + 1}: có phương trình hình chiếu chứa lực xiên (${rows.length})`);
  for (const r of rows) {
    const one = r.n === 1 && r.outside === "";
    const fn = /\\(cos|sin)\s*\d[\d{},]*\^\{?\\circ\}?/.test(r.tex) && !/\\cdot\s*\\(cos|sin)/.test(r.tex);
    say(one && fn && !r.hyph, `đề ${k + 1}: một công thức KaTeX, có \\cos/\\sin <góc>°: ${r.n} mảnh, chữ ngoài công thức "${r.outside}"  ${r.tex.slice(0, 160)}`);
  }
}
say(errs.length === 0, "không lỗi JavaScript " + errs.slice(0, 2).join("; "));
await browser.close();
console.log(fails ? fails + " kiểm tra SAI" : "Tất cả kiểm tra đạt");
process.exit(fails ? 1 : 0);
