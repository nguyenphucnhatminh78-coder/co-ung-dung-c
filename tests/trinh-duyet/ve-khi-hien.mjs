/* Kiểm thử trên trình duyệt (sửa 24/12/2026, việc 4): công thức vẽ khi phần đó hiện ra.
 *  1. Cách gộp cụm công thức y như vẽ ngay (so với ?ve-ngay): cùng số công thức, cùng chữ của từng công thức, ở 6 trang.
 *  2. Đi qua ba tab, cuộn hết trang, mở lời giải, chọn từng bài: không còn chỗ nào hiện chữ thường thay cho công thức.
 *  3. Bấm tab Làm bài lần đầu dưới 0,5 giây khi CPU chậm 4 lần (trung vị 3 lần tải trang), 4 trang chương.
 * Cần Playwright. Chạy: node tests/trinh-duyet/ve-khi-hien.mjs [http://127.0.0.1:8080]
 */
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://127.0.0.1:8080";
const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
let fails = 0;
function expect(name, ok, extra) { if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + name + (ok ? "" : "  " + (extra || ""))); }
async function open(pg, q) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage(); p._errs = []; p.on("pageerror", (e) => p._errs.push(e.message));
  await p.addInitScript(() => { Math.random = () => 0.5; });
  await p.goto(`${BASE}/${pg}.html${q || ""}`, { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  return p;
}
const syms = (p) => p.evaluate(() => {
  const top = [...document.querySelectorAll("[data-sym]")].filter((e) => !e.parentElement.closest("[data-sym]"));
  return { n: document.querySelectorAll(".katex").length, list: top.map((e) => e.getAttribute("data-sym")).sort() };
});

// 1. Cách gộp cụm y như vẽ ngay
for (const pg of ["index", "tinh-hoc", "keo-nen", "xoan", "uon", "bang-dau"]) {
  const a = await open(pg, "?ve-ngay"), c = await open(pg);
  await c.evaluate(() => window.KyHieu.paintAll()); await c.waitForTimeout(100);
  const A = await syms(a), C = await syms(c);
  const diff = A.list.filter((x, i) => x !== C.list[i]);
  expect(`${pg}: ${C.n} công thức, cùng cách gộp cụm như vẽ ngay`, A.n === C.n && A.list.length === C.list.length && !diff.length, `${A.n}/${C.n} ${diff.slice(0, 3).join(" | ")}`);
  expect(`${pg}: không lỗi JavaScript`, !a._errs.length && !c._errs.length, a._errs.concat(c._errs).join(" | "));
  await a.close(); await c.close();
}

// 2. Không còn chữ thường thay cho công thức ở phần đang hiện
async function shownWaiting(p) {
  return p.evaluate(async () => {
    const bad = [];
    const H = document.documentElement.scrollHeight;
    for (let y = 0; y < H; y += 600) {
      scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); await new Promise((r) => requestAnimationFrame(r));
      document.querySelectorAll(".kh-wait").forEach((w) => {
        const r = w.getBoundingClientRect();
        // checkVisibility: phần trong <details> đang đóng (trình duyệt ẩn bằng content-visibility) không tính là đang hiện
        if (r.height > 0 && r.width > 0 && r.bottom > 0 && r.top < innerHeight && w.checkVisibility({ contentVisibilityAuto: true, opacityProperty: false, visibilityProperty: true })) bad.push(w.textContent);
      });
    }
    scrollTo(0, 0);
    return [...new Set(bad)];
  });
}
for (const pg of ["tinh-hoc", "keo-nen", "xoan", "uon"]) {
  const p = await open(pg);
  for (const tab of ["hoc", "lam", "tra"]) {
    await p.click(`#tab-${tab}-btn`); await p.waitForTimeout(400);
    const bad = await shownWaiting(p);
    expect(`${pg} · tab ${tab}: mọi công thức đang hiện đã vẽ`, bad.length === 0, bad.slice(0, 5).join(" | "));
  }
  // Làm bài: chọn từng bài, mở đáp số
  await p.click("#tab-lam-btn"); await p.waitForTimeout(300);
  const n = await p.evaluate(() => { const s = document.querySelector(".lt-pick select"); return s ? s.options.length : 0; });
  let badAll = [];
  for (let k = 0; k < n; k++) {
    await p.evaluate((k) => { const s = document.querySelector(".lt-pick select"); s.value = String(k); s.dispatchEvent(new Event("change", { bubbles: true }));
      const c = [...document.querySelectorAll(".lt-card")].find((x) => !x.hidden); const t = c && c.querySelector(".lt-toggle[aria-expanded=false]"); if (t) t.click();
      const sh = c && c.querySelector(".lt-show"); if (sh) sh.click(); }, k);
    await p.waitForTimeout(150);
    badAll = badAll.concat(await p.evaluate(() => [...document.querySelectorAll(".lt-card:not([hidden]) .kh-wait")].filter((w) => w.getBoundingClientRect().height > 0 && w.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true })).map((w) => w.textContent)));
  }
  expect(`${pg} · Làm bài: chọn từng bài trong ${n} bài, mở đáp số: công thức đã vẽ`, badAll.length === 0, badAll.slice(0, 5).join(" | "));
  // mở hết thẻ <details> của Tra cứu
  await p.click("#tab-tra-btn"); await p.waitForTimeout(200);
  await p.evaluate(() => document.querySelectorAll("#tab-tra details").forEach((d) => { d.open = true; })); await p.waitForTimeout(200);
  const bad2 = await p.evaluate(() => [...document.querySelectorAll("#tab-tra details .kh-wait")].filter((w) => w.getBoundingClientRect().height > 0 && w.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true })).map((w) => w.textContent));
  expect(`${pg} · Tra cứu: mở mọi mục gập, công thức đã vẽ`, bad2.length === 0, bad2.slice(0, 5).join(" | "));
  expect(`${pg}: không lỗi JavaScript`, !p._errs.length, p._errs.join(" | "));
  await p.close();
}

// 3. Bấm Làm bài lần đầu dưới 0,5 giây, CPU chậm 4 lần
for (const pg of ["tinh-hoc", "keo-nen", "xoan", "uon"]) {
  const ms = [];
  for (let i = 0; i < 3; i++) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await p.goto(`${BASE}/${pg}.html`, { waitUntil: "load" }); await p.waitForTimeout(1500);
    ms.push(await p.evaluate(async () => { const t = performance.now(); document.querySelector("#tab-lam-btn").click();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return Math.round(performance.now() - t); }));
    await ctx.close();
  }
  ms.sort((x, y) => x - y);
  expect(`${pg}: bấm Làm bài lần đầu ${ms[1]} ms (${ms.join(", ")}) < 500 ms khi CPU chậm 4 lần`, ms[1] < 500);
}
await b.close();
console.log(fails ? `${fails} kiểm tra SAI` : "Tất cả kiểm tra đạt");
process.exit(fails ? 1 : 0);
