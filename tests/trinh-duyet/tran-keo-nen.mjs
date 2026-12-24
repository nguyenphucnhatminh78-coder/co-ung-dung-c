/* Đợt sửa 24/12 chiều, việc 1: Kéo – nén không làm trang rộng hơn màn hình trên điện thoại (lỗi sau việc B7).
 * 100 đề ngẫu nhiên (nút "Đề ngẫu nhiên") ở mỗi khung 320, 360, 390 px, tab Làm bài, chế độ Xem giải: vẽ, xem lời giải đầy đủ,
 * tính ứng suất, kiểm tra bền, biến dạng. Sau mỗi bước: document.documentElement.scrollWidth ≤ bề rộng khung,
 * không chữ nào (kể cả chú thích .nz-cap) ra ngoài #nz-svg, và hình nằm gọn (cuộn) trong khung .builder-figure.
 * Chạy hai lượt: trình duyệt thường và giả lập trình duyệt chưa hiểu bộ chọn :has() (Firefox trước 121, trình duyệt cũ trên điện thoại):
 * bản 3e90aac chỉ cho khung hình cuộn ngang bằng ".builder-figure:has(> #nz-svg)", nên ở trình duyệt đó hình đẩy cả trang rộng ra.
 * Chạy: node tests/trinh-duyet/tran-keo-nen.mjs [base] [số đề, mặc định 100] */
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://127.0.0.1:8080";
const N = +(process.argv[3] || 100);
let fails = 0;
const say = (ok, m) => { if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + m); };
const browser = await chromium.launch();
const STEP = async (W) => {
  const out = { sw: document.documentElement.scrollWidth, cut: [], fig: 0 };
  const svg = document.getElementById("nz-svg");
  if (svg && svg.getClientRects().length) {
    const b = svg.getBoundingClientRect();
    svg.querySelectorAll("text").forEach((t) => {
      if (!t.textContent.trim() || !t.getClientRects().length) return;
      const r = t.getBoundingClientRect();
      if (r.left < b.left - 0.5 || r.right > b.right + 0.5 || r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5) out.cut.push(t.textContent.trim().slice(0, 30));
    });
    const f = svg.closest(".builder-figure");
    if (f) out.fig = Math.round(f.getBoundingClientRect().right - W);   // khung hình lòi khỏi màn hình bao nhiêu px
  }
  return out;
};
for (const noHas of [false, true]) for (const W of [320, 360, 390]) {
  const ctx = await browser.newContext({ viewport: { width: W, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const tag = noHas ? " (trình duyệt chưa có :has)" : "";
  // Giả lập: quy tắc CSS có :has() bị bỏ qua (bộ chọn không hợp lệ thì cả quy tắc bị bỏ)
  if (noHas) await ctx.route(/\/css\/[a-z-]+\.css/, async (r) => {
    const res = await r.fetch(); const body = (await res.text()).replace(/:has\(/g, ":khong-co-has(");
    r.fulfill({ response: res, body, headers: { ...res.headers(), "content-type": "text/css" } });
  });
  const p = await ctx.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.addInitScript(() => { let s = 2412; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; });
  await p.addInitScript((src) => { window.__STEP = src; }, STEP.toString());
  await p.goto(`${BASE}/keo-nen.html#lam-bai`, { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  await p.evaluate(() => { const t = document.getElementById("tab-lam-btn"); if (t) t.click(); const m = document.querySelector('#tab-lam .mode-opt[data-mode="full"]'); if (m) m.click(); });
  await p.waitForTimeout(300);
  const bad = []; let worst = 0, maxSw = 0;
  for (let i = 0; i < N; i++) {
    const steps = await p.evaluate(async (W) => {
      const wait = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const click = async (id) => { const b = document.getElementById(id); if (b && !b.disabled && b.getClientRects().length) { b.click(); await wait(); return true; } return false; };
      const meas = new Function("W", "return (" + window.__STEP + ")(W)");
      const res = [];
      await click("nz-random"); res.push(["vẽ", await meas(W)]);
      await click("nz-btn-full"); res.push(["lời giải đầy đủ", await meas(W)]);
      await click("nz-btn-stress"); await click("nz-stress-go"); res.push(["tính ứng suất", await meas(W)]);
      await click("nz-check-go"); res.push(["kiểm tra bền", await meas(W)]);
      await click("nz-elong-go"); res.push(["biến dạng", await meas(W)]);
      return res;
    }, W).catch((e) => [["lỗi", { sw: 0, cut: [e.message.slice(0, 80)], fig: 0 }]]);
    for (const [st, r] of steps) {
      maxSw = Math.max(maxSw, r.sw); worst = Math.max(worst, r.fig);
      if (r.sw > W || r.cut.length || r.fig > 1) bad.push(`đề ${i + 1} · ${st}: trang rộng ${r.sw}${r.cut.length ? ", chữ ra ngoài hình [" + r.cut.slice(0, 2).join("; ") + "]" : ""}${r.fig > 1 ? ", khung hình lòi " + r.fig + " px" : ""}`);
    }
  }
  say(bad.length === 0, `${W} px${tag}: ${N} đề × 5 bước, trang rộng nhất ${maxSw} px (≤ ${W}), không chữ ra ngoài #nz-svg (${bad.length} bước lỗi)  ${bad.slice(0, 3).join(" | ")}`);
  say(errs.length === 0, `${W} px${tag}: không lỗi JavaScript ${errs.slice(0, 2).join("; ")}`);
  await ctx.close();
}
await browser.close();
console.log(fails ? fails + " kiểm tra SAI" : "Tất cả kiểm tra đạt");
process.exit(fails ? 1 : 0);
