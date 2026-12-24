/* Rà soát độc lập 24/12, B5: đơn vị viết đứng.
 *  - "10⁷ N/m²", "N·m" là đơn vị (\mathrm{N}), không in nghiêng như ký hiệu N, m.
 *  - Dòng "Đơn vị: …" ở Kéo – nén, Xoắn ghi dạng "N_z (kN), L_i (cm), …" (đơn vị trong ngoặc), không ghi "N_z kN, L_i cm".
 * Chạy: node tests/trinh-duyet/don-vi.mjs [base] */
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://127.0.0.1:8080";
let fails = 0;
const say = (ok, m) => { if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + m); };
const browser = await chromium.launch();
for (const pg of ["xoan", "keo-nen"]) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`${BASE}/${pg}.html?ve-ngay`, { waitUntil: "networkidle" }); await p.waitForTimeout(400);
  const tex = new Set(), lines = new Set();
  const grab = async () => {
    const r = await p.evaluate(() => ({
      tex: [...document.querySelectorAll('annotation[encoding="application/x-tex"]')].map((a) => { const e = a.closest("p, li, dd, td, label, h3, h4") || a.parentElement; return a.textContent + "  ⟵ " + (window.chuDoc ? window.chuDoc(e) : e.textContent).replace(/\s+/g, " ").slice(0, 90); }),
      lines: [...document.querySelectorAll("p, li, dd")].filter((e) => /Đơn vị( trên website)?:/.test(e.textContent) && !e.querySelector("p, li")).map((e) => (window.chuDoc ? window.chuDoc(e) : e.textContent).replace(/\s+/g, " ").trim())
    }));
    r.tex.forEach((t) => tex.add(t)); r.lines.forEach((l) => lines.add(l));
  };
  const nPath = await p.locator("#hoc-path .hoc-path-btn").count();
  for (let i = 0; i < nPath; i++) { await p.locator("#hoc-path .hoc-path-btn").nth(i).click().catch(() => {}); await p.waitForTimeout(250); await grab(); }
  for (const t of ["tab-lam-btn", "tab-tra-btn"]) { await p.click("#" + t); await p.waitForTimeout(250); await p.evaluate(() => document.querySelectorAll("details").forEach((d) => { d.open = true; })); await grab(); }
  // Ví dụ giáo trình (ô chọn ví dụ): nạp từng ví dụ để thấy ghi chú
  const nEx = await p.evaluate(() => { const s = document.querySelector(".tb-pick select"); return s ? s.options.length : 0; });
  for (let k = 0; k < nEx; k++) { await p.evaluate((k) => { const s = document.querySelector(".tb-pick select"); s.value = s.options[k].value; s.dispatchEvent(new Event("change", { bubbles: true })); }, k); await p.waitForTimeout(250); await grab(); }
  const italic = [...tex].map((t) => t.split("  ⟵ ")).filter(([t]) => /(\{N\}|(^|[^\\a-zA-Z{])N)\s*(\/|\\cdot)\s*\{?m\b/.test(t) || /10\^\{7\}\\?\s*\\?\s*\{?N\}?\//.test(t) && !/10\^\{7\}\\,\\mathrm\{N\}/.test(t)).map((x) => x.join("  ⟵ "));
  if (pg === "xoan") {
    const n7 = [...tex].filter((t) => /10\^\{7\}/.test(t.split("  ⟵ ")[0]) && /N/.test(t.split("  ⟵ ")[0]));
    say(n7.length > 0 && italic.length === 0, `${pg}: ${n7.length} công thức có 10⁷ N/m², N·m viết đứng (\\mathrm{N}); in nghiêng: ${italic.length}  ${italic.slice(0, 3).join("  ‖  ")}`);
  }
  const UNIT = "(kN·m|kN·cm|kN/cm²|kN|cm⁴|cm³|cm²|cm|rad/m|rad|độ/m)";
  const badLine = [...lines].filter((l) => new RegExp("(N_?z|Nz|L_?i|Li|E|F|G|l|Jρ|J_ρ|M_?z|Mz|σ|τ|θ|φ|D)\\s+" + UNIT + "(?![)\\w])").test(l.replace(/^.*?Đơn vị[^:]*:/, "")));
  say(lines.size > 0 && badLine.length === 0, `${pg}: ${lines.size} dòng "Đơn vị", đơn vị ghi trong ngoặc; còn ghi "ký hiệu đơn vị": ${badLine.length}  ${badLine.slice(0, 3).join("  ‖  ")}`);
  say(errs.length === 0, `${pg}: không lỗi JavaScript ${errs.slice(0, 2).join("; ")}`);
  await ctx.close();
}
await browser.close();
console.log(fails ? fails + " kiểm tra SAI" : "Tất cả kiểm tra đạt");
process.exit(fails ? 1 : 0);
