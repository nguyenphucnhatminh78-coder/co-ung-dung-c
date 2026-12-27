/* Sửa 24/12 chiều (việc 4): mọi phép tính thuần số in trong lời giải ("a − b = c", "a · b ≈ c", "a / b ≈ c")
 * phải đúng khi bấm máy với a, b như đã in (sai số nửa đơn vị chữ số cuối của c). Đáp số không đổi.
 * Ví dụ thầy nêu (Tĩnh học): P₁ = 12 kN xiên 30° tại 2 m, P₂ = 15 kN xiên 45° tại 4 m: bản cũ in "−10,392 + 10,607 = 0,214" (bấm máy 0,215).
 * Quét 500 đề ngẫu nhiên mỗi chương (Tĩnh học, Uốn; bộ sinh đề tests/ngau-nhien/sinh-de.mjs, seed 0–499).
 * Tầng trình duyệt (mã LaTeX của KaTeX, cả 4 chương) nằm trong tests/ngau-nhien (kiem-so.mjs, kiemSoHoc).
 * Chạy: node tests/lam-tron-trung-gian.test.mjs */
import { createRequire } from "node:module";
import { sinhDe } from "./ngau-nhien/sinh-de.mjs";
const require = createRequire(import.meta.url);
const T = require("../js/bai-toan.js"), U = require("../js/uon.js");
let fails = 0, n = 0;
const expect = (name, ok, extra) => { n++; if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + n + ". " + name + (ok ? "" : "  " + (extra || ""))); };
const num = "[−-]?\\(?[−-]?\\d+(?:,\\d+)?\\)?";
const EXPR = new RegExp("(?<![\\w,)\\]+−·/×(_-]\\s*)((?:" + num + ")(?:\\s*[+−·/×-]\\s*(?:" + num + "))+)\\s*(=|≈)\\s*([−-]?\\d+(?:,\\d+)?)(?![\\d,·])", "g");
const ev = (e) => { const s = e.replace(/−/g, "-").replace(/,/g, ".").replace(/·|×/g, "*"); if (!/^[\d.+\-*/()\s]+$/.test(s)) return null; try { return Function("return (" + s + ")")(); } catch { return null; } };
function sai(html) {
  const txt = String(html).replace(/<sub>(.*?)<\/sub>/g, "_$1").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ");
  const out = []; let m;
  while ((m = EXPR.exec(txt))) {
    const v = ev(m[1]); if (v === null) continue;
    const dec = (m[3].split(",")[1] || "").length, lit = Number(m[3].replace("−", "-").replace(",", "."));
    if (Math.abs(v - lit) > 0.5 * 10 ** -dec * (1 + 1e-4) + 1e-9) out.push(`${m[0].trim()} (bấm máy ${+v.toFixed(6)})`);
  }
  return out;
}
const loiGiai = (M, de, ch) => { const v = M.validate(JSON.parse(JSON.stringify(de))); if (!v.ok) return null; const r = M.solve(v.model);
  return ch === "tinh-hoc" ? JSON.stringify(M.buildSolution(r)) : JSON.stringify(M.buildGuide(r)); };

// Ví dụ thầy nêu
const vd = { L: "6", support: { type: "goi", pin: "0", roller: "5" }, loads: [{ kind: "P", x: "2", x2: "", val: "12", dir: "dr", ang: "30" }, { kind: "P", x: "4", x2: "", val: "15", dir: "ul", ang: "45" }] };
const h = loiGiai(T, vd, "tinh-hoc");
expect("Ví dụ: không còn \"−10,392 + 10,607 = 0,214\"", !/10,392 \+ 10,607 = 0,214/.test(h.replace(/<[^>]+>/g, "")));
expect("Ví dụ: mọi phép tính trong lời giải đúng khi bấm máy", sai(h).length === 0, sai(h).join(" | "));
expect("Ví dụ: đáp số X_A vẫn 0,214 kN", /X<sub>A<\/sub> ≈ 0,214 kN/.test(h));
for (const [ch, M] of [["tinh-hoc", T], ["uon", U]]) {
  let bad = [], dem = 0;
  for (let s = 0; s < 500; s++) { const x = loiGiai(M, sinhDe(ch, s).de, ch); if (x === null) continue; dem++; for (const e of sai(x)) bad.push(`seed ${s}: ${e}`); }
  expect(`${ch}: ${dem} đề ngẫu nhiên, mọi phép tính thuần số đúng khi bấm máy`, bad.length === 0, bad.length + " chỗ: " + bad.slice(0, 4).join(" | "));
}
console.log(fails ? fails + " / " + n + " ca SAI" : "Tất cả " + n + " ca đạt");
process.exit(fails ? 1 : 0);
