/* Kiểm thử trên trình duyệt: D6 (rà soát lần 5, ưu tiên 1) công cụ tính phụ không làm lộ đáp số khi đang Tự làm.
 * Cần Playwright: npm i playwright, rồi chạy máy chủ tĩnh ở thư mục gốc (python3 -m http.server 8080) và
 *   node tests/trinh-duyet/lo-dap-an.mjs [http://127.0.0.1:8080]
 * Biến môi trường CHROME_PATH (tùy chọn): đường dẫn trình duyệt Chromium dùng thay cho bản Playwright tải về.
 */
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://127.0.0.1:8080";
const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
let fails = 0;
const ok = (n, c, x) => { if (!c) fails++; console.log((c ? "ok   " : "SAI  ") + n + (c ? "" : "  " + (x || ""))); };
const P = { "keo-nen": "nz", xoan: "mz", uon: "uon" };
const LEAK = { "keo-nen": /\+20 kN|Kéo \(\+\)/, xoan: /\+20 kN·m|\(\+\)/, uon: /Y[AC] = |Mx \(kN·m\)/ };
const figT = (p, pre) => p.evaluate((pre) => [...document.querySelectorAll(`#${pre}-svg text`)].map(t => t.textContent).join("|"), pre);
const sw = (p) => p.evaluate(() => document.querySelector(".mode-opt[aria-pressed=true]").dataset.mode);
for (const pg of Object.keys(P)) {
  const pre = P[pg];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`${BASE}/${pg}.html#lam-bai`, { waitUntil: "networkidle" }); await p.waitForTimeout(400);
  await p.click(".mode-opt[data-mode=self]"); await p.waitForTimeout(250);
  // nhập dở một ô
  const inp = await p.$(`#${pre}-panel input`); await inp.fill("7"); await p.waitForTimeout(100);
  await p.click(".lam-next [data-click]"); await p.waitForTimeout(300);
  ok(`${pg}: hỏi trước khi mở công cụ phụ`, !!(await p.$("#reveal-ask")));
  ok(`${pg}: hình chưa lộ khi đang hỏi`, !LEAK[pg].test(await figT(p, pre)));
  await p.click("#reveal-ask [data-a=stay]"); await p.waitForTimeout(200);
  ok(`${pg}: Tiếp tục tự làm giữ số đã nhập`, (await p.inputValue(`#${pre}-panel input >> nth=0`)) === "7");
  ok(`${pg}: Tiếp tục tự làm vẫn là Tự làm`, (await sw(p)) === "self" && !(await p.$("#reveal-ask")));
  await p.click(".lam-next [data-click]"); await p.waitForTimeout(200);
  await p.keyboard.press("Escape"); await p.waitForTimeout(100);
  ok(`${pg}: Esc đóng hộp hỏi`, !(await p.$("#reveal-ask")));
  await p.click(".lam-next [data-click]"); await p.waitForTimeout(200);
  await p.click("#reveal-ask [data-a=show]"); await p.waitForTimeout(400);
  ok(`${pg}: Xem giải chuyển công tắc sang Xem giải`, (await sw(p)) === "full");
  ok(`${pg}: Xem giải mở công cụ phụ`, (await p.getAttribute(`#${P[pg]}-btn-${pg === "uon" ? "ben" : pg === "xoan" ? "tau" : "stress"}`, "aria-pressed")) === "true");
  // Quay lại Tự làm: hình lại ẩn
  await p.click(".mode-opt[data-mode=self]"); await p.waitForTimeout(300);
  ok(`${pg}: về Tự làm hình lại ẩn`, !LEAK[pg].test(await figT(p, pre)), (await figT(p, pre)).slice(0, 120));
  // Xem đáp án trong Tự làm (KN, Xoắn): công tắc theo
  if (pg !== "uon") {
    await p.click(`#${pre}-answer`); await p.waitForTimeout(300);
    ok(`${pg}: Xem đáp án đổi công tắc sang Xem giải`, (await sw(p)) === "full");
    await p.click(".mode-opt[data-mode=self]"); await p.waitForTimeout(300);
  }
  ok(`${pg}: không lỗi JS`, errs.length === 0, errs.join(";"));
  await ctx.close();
}
// Làm đúng hết thì mở không hỏi (Kéo – nén đề mẫu: Nz 0, +20, −10, +5)
{
  const p = await (await b.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
  await p.goto(`${BASE}/keo-nen.html#lam-bai`, { waitUntil: "networkidle" }); await p.waitForTimeout(400);
  await p.click(".mode-opt[data-mode=self]"); await p.waitForTimeout(250);
  const vals = [["zero", ""], ["pos", "20"], ["neg", "10"], ["pos", "5"]];
  for (let i = 0; i < 4; i++) { await p.selectOption(`#nz-ss-${i}`, vals[i][0]); if (vals[i][1]) await p.fill(`#nz-sv-${i}`, vals[i][1]); }
  await p.click("#nz-check"); await p.waitForTimeout(200);
  await p.click(".lam-next [data-click]"); await p.waitForTimeout(300);
  ok("keo-nen: đúng hết thì công cụ phụ mở không hỏi", !(await p.$("#reveal-ask")) && (await p.getAttribute("#nz-btn-stress", "aria-pressed")) === "true");
  // Sửa một ô sau khi đúng: khóa lại
  await p.click(".mode-opt[data-mode=full]"); await p.waitForTimeout(200); await p.click(".mode-opt[data-mode=self]"); await p.waitForTimeout(200);
  for (let i = 0; i < 4; i++) { await p.selectOption(`#nz-ss-${i}`, vals[i][0]); if (vals[i][1]) await p.fill(`#nz-sv-${i}`, vals[i][1]); }
  await p.click("#nz-check"); await p.waitForTimeout(200);
  await p.fill("#nz-sv-1", "21"); await p.waitForTimeout(100);
  await p.click(".lam-next [data-click]"); await p.waitForTimeout(300);
  ok("keo-nen: sửa ô sau khi đúng thì hỏi lại", !!(await p.$("#reveal-ask")));
}
await b.close();
console.log(fails ? `\n${fails} SAI` : "\nTất cả đạt."); process.exit(fails ? 1 : 0);
