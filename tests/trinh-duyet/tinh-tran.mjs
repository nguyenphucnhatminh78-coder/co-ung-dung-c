/* Kiểm thử trên trình duyệt (rà soát độc lập 24/12/2026, việc A1): Tĩnh học không được rộng hơn màn hình điện thoại.
 * 60 đề ngẫu nhiên (cố định hạt giống) 3–6 tải: lực thẳng, lực xiên, q, m, số lẻ; gối cố định + di động hoặc ngàm.
 * Nạp qua TinhTool.load ở tab Làm bài, mở "Giải phóng liên kết" và "Xem tất cả", giả lập điện thoại (isMobile) ở 390 px và 320 px.
 * Đo document.documentElement.scrollWidth so với bề rộng màn đã đặt (không so với innerWidth: trình duyệt di động tự nới innerWidth).
 * Cần Playwright. Chạy: node tests/trinh-duyet/tinh-tran.mjs [http://127.0.0.1:8080] [số đề]
 */
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://127.0.0.1:8080";
const N = Number(process.argv[3] || 60);
const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
let fails = 0;
function expect(name, ok, extra) { if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + name + (ok ? "" : "  " + (extra || ""))); }
// bộ sinh số giả ngẫu nhiên cố định (đề giống nhau mỗi lần chạy)
let seed = 24122026;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const num = (lo, hi, dec) => String((lo + rnd() * (hi - lo)).toFixed(dec)).replace(".", ",");
function problem() {
  const L = pick([4, 5, 6, 7, 8, 9, 10, 12]);
  const t = pick(["goi", "goi", "ngam-trai", "ngam-phai"]);
  const support = t === "goi" ? { type: "goi", pin: "0", roller: String(L) } : { type: t, pin: "", roller: "" };
  const n = 3 + Math.floor(rnd() * 4), loads = [];
  for (let i = 0; i < n; i++) {
    const k = pick(["P", "P", "Pxien", "q", "m"]);
    const x = num(0.5, L - 0.5, pick([0, 1, 1, 2]));
    if (k === "P") loads.push({ kind: "P", x, val: num(3, 40, pick([0, 1, 2])), dir: pick(["down", "down", "up"]) });
    else if (k === "Pxien") loads.push({ kind: "P", x, val: num(3, 40, pick([0, 1, 2])), dir: pick(["dr", "dl", "ur", "ul"]), ang: pick(["30", "45", "60", "37", "53"]) });
    else if (k === "q") { const a = Math.floor(rnd() * (L - 1)); loads.push({ kind: "q", x: String(a), x2: String(a + 1 + Math.floor(rnd() * (L - a - 1))), val: num(1, 15, pick([0, 1, 2])), dir: pick(["down", "up"]) }); }
    else loads.push({ kind: "m", x, val: num(2, 30, pick([0, 1, 2])), dir: pick(["ccw", "cw"]) });
  }
  return { L: String(L), support, loads };
}
const list = Array.from({ length: N }, problem);
for (const W of [390, 320]) {
  const ctx = await b.newContext({ viewport: { width: W, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`${BASE}/tinh-hoc.html#lam-bai`, { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  const bad = [];
  for (let i = 0; i < list.length; i++) {
    const r = await p.evaluate(async ([pr, W]) => {
      const ok = window.TinhTool.load(pr);
      const rel = document.getElementById("btn-release");
      if (rel && rel.getAttribute("aria-pressed") !== "true" && !rel.disabled) rel.click();
      const all = document.getElementById("btn-all-steps"); if (all && !all.disabled) all.click();
      document.querySelectorAll(".sol-all").forEach((x) => x.offsetParent && x.click());
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (window.KyHieu && window.KyHieu.paintAll) window.KyHieu.paintAll();
      await new Promise((r) => setTimeout(r, 30));
      const sw = document.documentElement.scrollWidth;
      // phần tử thò ra ngoài màn (để biết chỗ gây tràn)
      const wide = [...document.querySelectorAll("#tab-lam *")].filter((e) => e.getBoundingClientRect().right > W + 1 && !e.closest(".table-wrap, .eq-scroll, .fig-scroll, .katex-mathml, .visually-hidden")).slice(-2).map((e) => (e.className && e.className.baseVal === undefined ? e.className : e.tagName) + "@" + Math.round(e.getBoundingClientRect().right));
      return { ok, sw, wide };
    }, [list[i], W]);
    if (r.sw > W) bad.push(`đề ${i + 1}: rộng ${r.sw} px (${r.wide.join(", ")})`);
  }
  expect(`Tĩnh học · ${W} px: ${list.length} đề 3–6 tải, mở Giải phóng liên kết + Xem tất cả, 0 đề rộng hơn màn (scrollWidth ≤ ${W})`, bad.length === 0, bad.length + " đề tràn: " + bad.slice(0, 4).join(" | "));
  expect(`Tĩnh học · ${W} px: không lỗi JavaScript`, errs.length === 0, errs.slice(0, 3).join(" | "));
  await ctx.close();
}
await b.close();
console.log(fails ? `${fails} kiểm tra SAI` : "Tất cả kiểm tra đạt");
process.exit(fails ? 1 : 0);
