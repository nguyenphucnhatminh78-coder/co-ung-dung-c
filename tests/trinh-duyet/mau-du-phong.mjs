/* Kiểm thử trên trình duyệt (sửa 24/12/2026, việc 2): giả lập trình duyệt chưa có color-mix().
 * Mỗi dòng có color-mix đổi thành "unset" (đúng như trình duyệt cũ làm với dòng có var()), khối @supports not (color-mix) luôn áp dụng.
 * Màu chữ, nền, viền, bóng, tô của mọi phần tử ở 6 trang phải trùng với trình duyệt mới.
 * Rà soát độc lập 24/12 (B8): in thêm số phần tử sai màu nếu chỉ dựa vào dòng màu thường đặt ngay trước (không có khối @supports).
 * Cần Playwright. Chạy: node tests/trinh-duyet/mau-du-phong.mjs [http://127.0.0.1:8080]
 */
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const BASE = process.argv[2] || "http://127.0.0.1:8080";
const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
let fails = 0;
function expect(name, ok, extra) { if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + name + (ok ? "" : "  " + (extra || ""))); }
function oldCss(s, onlyBefore) {
  // onlyBefore: bỏ khối @supports, chỉ còn dòng màu thường đặt ngay trước dòng color-mix (để thấy vì sao cần khối @supports)
  if (onlyBefore) s = s.replace(/ @supports not \(color: color-mix\(in srgb, red 50%, blue\)\) \{[^\n]*?\} \/\* dự phòng \*\//g, "");
  s = s.replace(/@supports not \(color: color-mix\(in srgb, red 50%, blue\)\)/g, "@supports (color: red)");
  return s.replace(/([{;]\s*(?:\/\*[^*]*\*\/\s*)*)([-a-z]+)\s*:([^;{}]*color-mix\([^;{}]*)(?=[;}])/g, (m, a, k) => a + k + ": unset");
}
const grab = (p) => p.evaluate(() => {
  const n = (c) => c.replace(/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.e-]+))?\)/g, (m, r, g, bb, a) => `rgba(${[r, g, bb].map((t) => Math.round(t * 255)).join(", ")}, ${a === undefined ? "1.00" : (+a).toFixed(2)})`)
    .replace(/rgb\((\d+), (\d+), (\d+)\)/g, "rgba($1, $2, $3, 1.00)").replace(/rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/g, (m, r, g, bb, a) => `rgba(${r}, ${g}, ${bb}, ${(+a).toFixed(2)})`);
  return [...document.querySelectorAll("body *")].map((e) => { const c = getComputedStyle(e);
    return [e.tagName + "." + (e.className.baseVal ?? e.className), n(c.color), n(c.backgroundColor), n(c.borderTopColor), n(c.outlineColor), n(c.backgroundImage), n(c.boxShadow), n(c.fill)].join("|"); }).sort();
});
for (const pg of ["index", "tinh-hoc", "keo-nen", "xoan", "uon", "bang-dau"]) {
  const res = [];
  for (const old of [false, true, "truoc"]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    if (old) await ctx.route(/\/css\/(style|theme|khung)\.css/, (r) => {
      const f = join(ROOT, "css", r.request().url().split("/css/")[1].split("?")[0]);
      r.fulfill({ contentType: "text/css", body: oldCss(readFileSync(f, "utf8"), old === "truoc") });
    });
    const p = await ctx.newPage();
    await p.addInitScript(() => { Math.random = () => 0.5; });       // thứ tự phương án trắc nghiệm giống nhau ở hai lần
    await p.goto(`${BASE}/${pg}.html`, { waitUntil: "networkidle" }); await p.waitForTimeout(400);
    res.push(await grab(p)); await ctx.close();
  }
  const [A, B, C] = res; let diff = 0, ex = "", diffC = 0;
  for (let i = 0; i < Math.max(A.length, C.length); i++) if (A[i] !== C[i]) diffC++;
  for (let i = 0; i < Math.max(A.length, B.length); i++) if (A[i] !== B[i]) { diff++; if (!ex) ex = (A[i] || "").slice(0, 160) + " ⇒ " + (B[i] || "").slice(0, 160); }
  expect(`${pg}: trình duyệt cũ (không có color-mix) ra cùng màu như trình duyệt mới ở ${A.length} phần tử`, diff === 0, diff + " chỗ khác; " + ex);
  console.log(`     ${pg}: nếu chỉ có dòng màu thường đặt ngay trước (bỏ khối @supports), trình duyệt cũ khác màu ở ${diffC} phần tử`);
}
await b.close();
console.log(fails ? `${fails} kiểm tra SAI` : "Tất cả kiểm tra đạt");
process.exit(fails ? 1 : 0);
