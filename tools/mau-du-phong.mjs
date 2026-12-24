/* Màu dự phòng cho color-mix() (sửa 24/12/2026, việc 2).
 * Trình duyệt cũ (Chrome < 111, Safari < 16.2, Firefox < 113) không hiểu color-mix(). Các dòng color-mix của website đều có var(),
 * nên trình duyệt cũ coi dòng đó hợp lệ lúc đọc rồi bỏ trống lúc tính: một dòng màu thường đặt ngay trước trong cùng quy tắc sẽ bị
 * dòng color-mix xóa mất. Vì vậy công cụ này đặt ngay sau mỗi quy tắc có color-mix một dòng
 *   @supports not (color: color-mix(in srgb, red 50%, blue)) { <cùng bộ chọn> { <thuộc tính>: <màu thường>; } }  kèm chú thích "dự phòng"
 * Dòng đó đứng đúng chỗ của quy tắc gốc (trước mọi quy tắc phía sau), nên thứ tự ưu tiên CSS giữ như cũ.
 * Rà soát độc lập 24/12 (B8): thêm cả dòng màu thường ngay trước mỗi dòng color-mix (chú thích "màu thường trước color-mix").
 * Dòng này một mình không đủ (giả lập trình duyệt cũ: sai màu ở 5.762 phần tử của 6 trang), nên vẫn giữ khối @supports.
 * Trình duyệt mới bỏ qua các dòng này: giao diện hiện tại không đổi.
 * Màu được tính bằng chính trình duyệt từ biến màu ở :root (biến --card-accent của thẻ chương lấy màu mặc định).
 * Chạy lại sau mỗi lần sửa CSS:  node tools/mau-du-phong.mjs [http://127.0.0.1:8080]   (cần máy chủ tĩnh ở thư mục gốc và Playwright)
 * Kiểm thử: tests/mau-du-phong.test.js.
 */
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = process.argv[2] || "http://127.0.0.1:8080";
const FILES = ["css/style.css", "css/theme.css", "css/khung.css"];
const SUP = "@supports not (color: color-mix(in srgb, red 50%, blue))";
const TAG = "/* dự phòng */";
const OLD = / @supports not \(color: color-mix\(in srgb, red 50%, blue\)\) \{[^\n]*?\} \/\* dự phòng \*\//g;
// Rà soát độc lập 24/12 (B8): thêm cả dòng màu thường đặt NGAY TRƯỚC mỗi dòng color-mix trong cùng quy tắc, đúng như yêu cầu.
// Trình duyệt mới: dòng color-mix phía sau thắng, giao diện không đổi. Trình duyệt cũ: dòng color-mix có var() nên vẫn được nhận lúc đọc
// và xóa dòng trước lúc tính, vì vậy vẫn giữ khối @supports ở sau quy tắc (khối này mới thật sự cho màu ở trình duyệt cũ).
const TAGB = "/* màu thường trước color-mix */";
const OLDB = /[a-z-]+: [^;{}\n]*; \/\* màu thường trước color-mix \*\/ /g;

// Tìm các quy tắc thường (kể cả trong @media, @supports) cùng vị trí dấu } đóng, bỏ qua chú thích
function rules(css) {
  const out = []; let i = 0;
  const skipWs = () => { for (;;) { while (i < css.length && /\s/.test(css[i])) i++; if (css.startsWith("/*", i)) { const e = css.indexOf("*/", i + 2); i = e < 0 ? css.length : e + 2; } else return; } };
  function block() {
    for (;;) {
      skipWs();
      if (i >= css.length) return;
      if (css[i] === "}") { i++; return; }
      let j = i, head = "";
      while (j < css.length && css[j] !== "{" && css[j] !== ";") { if (css.startsWith("/*", j)) { j = css.indexOf("*/", j + 2) + 2; continue; } head += css[j]; j++; }
      if (css[j] === ";") { i = j + 1; continue; }                 // @import, @charset
      i = j + 1; head = head.trim();
      if (/^@(media|supports|layer|container)/.test(head)) { block(); continue; }
      if (/^@/.test(head)) { let d = 1; while (i < css.length && d) { if (css[i] === "{") d++; else if (css[i] === "}") d--; i++; } continue; }
      const start = i; let k = i;
      while (k < css.length && css[k] !== "}") { if (css.startsWith("/*", k)) { k = css.indexOf("*/", k + 2) + 2; continue; } k++; }
      const body = css.slice(start, k).replace(/\/\*[\s\S]*?\*\//g, "");
      i = k + 1;
      const decls = body.split(/;(?![^(]*\))/).map((d) => d.trim()).filter(Boolean).map((d) => { const c = d.indexOf(":"); return [d.slice(0, c).trim(), d.slice(c + 1).trim()]; });
      out.push({ sel: head.replace(/\s+/g, " "), decls, start, end: i });
    }
  }
  block();
  return out;
}
export { rules, SUP, TAG, TAGB };

if (import.meta.url === `file://${process.argv[1]}`) {
  const src = {}; const mixes = new Set();
  const outer = (v) => { const r = []; let i = 0; while ((i = v.indexOf("color-mix(", i)) >= 0) { let d = 0, j = i + 9; for (; j < v.length; j++) { if (v[j] === "(") d++; else if (v[j] === ")" && --d === 0) break; } r.push(v.slice(i, j + 1)); i = j + 1; } return r; };
  for (const f of FILES) {
    src[f] = readFileSync(join(ROOT, f), "utf8").replace(OLD, "").replace(OLDB, "");
    writeFileSync(join(ROOT, f), src[f]);                       // trình duyệt đọc CSS gốc, không có dòng dự phòng cũ
    for (const r of rules(src[f])) for (const [, v] of r.decls) outer(v).forEach((m) => mixes.add(m));
  }
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const p = await (await b.newContext()).newPage();
  await p.goto(`${BASE}/index.html?t=${Date.now()}`, { waitUntil: "networkidle" });
  const val = await p.evaluate((list) => {
    const probe = document.createElement("div"); probe.style.setProperty("--card-accent", "var(--primary)"); document.body.appendChild(probe);
    const res = {};
    for (const m of list) {
      probe.style.color = ""; probe.style.color = m;
      const c = getComputedStyle(probe).color;
      const x = /^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.e-]+))?\)$/.exec(c);
      if (x) {
        const v = [x[1], x[2], x[3]].map((t) => Math.max(0, Math.min(255, Math.round(Number(t) * 255))));
        const a = x[4] === undefined ? 1 : Number(x[4]);
        res[m] = a >= 1 ? "#" + v.map((t) => t.toString(16).padStart(2, "0")).join("") : `rgba(${v.join(", ")}, ${Math.round(a * 1000) / 1000})`;
      } else if (/^rgba?\(/.test(c)) res[m] = c;
      else res[m] = null;
    }
    return res;
  }, [...mixes]);
  await b.close();
  for (const f of FILES) {
    let css = src[f]; const ins = []; let n = 0, bad = 0;
    for (const r of rules(css)) {
      const fb = [];
      for (const [k, v] of r.decls) {
        if (!v.includes("color-mix(")) continue;
        let x = v; for (const m of outer(v)) { n++; if (val[m]) x = x.replace(m, val[m]); else bad++; }
        if (x.includes("color-mix(")) continue;
        fb.push(`${k}: ${x.replace(/\s+/g, " ")}`);                // một dòng, để chạy lại công cụ thì gỡ được dòng cũ
      }
      if (fb.length) ins.push([r.end, ` ${SUP} { ${r.sel} { ${fb.join("; ")}; } } ${TAG}`]);
      // Dòng màu thường ngay trước từng dòng color-mix (tìm trong phần thân quy tắc gốc)
      const body = css.slice(r.start, r.end - 1);
      for (const line of fb) {
        const prop = line.slice(0, line.indexOf(":"));
        const re = new RegExp("(^|[;{\\s])(" + prop.replace(/-/g, "\\-") + "\\s*:\\s*[^;]*color-mix\\()");
        const m = re.exec(body);
        if (m) ins.push([r.start + m.index + m[1].length, `${line}; ${TAGB} `]);
      }
    }
    ins.sort((a, b) => b[0] - a[0]).forEach(([pos, t]) => { css = css.slice(0, pos) + t + css.slice(pos); });
    writeFileSync(join(ROOT, f), css);
    console.log(`${f}: ${n} chỗ color-mix, ${ins.length} dòng dự phòng${bad ? `, ${bad} chỗ chưa tính được` : ""}`);
  }
}
