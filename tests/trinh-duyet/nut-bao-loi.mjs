/* Kiểm thử trên trình duyệt (sửa 24/12/2026): nút không được im lặng khi chưa có kết quả ứng suất.
 *   Xoắn · Học: Lộ trình phần 2, sửa D = 0 hoặc để trống, rồi phần 3, 4, 5.
 *   Kéo – nén · Học: Lộ trình phần 2, sửa F = 0, rồi phần 3, 4.
 *   Xoắn: tính ứng suất, sửa D (kể cả D = 9), rồi bấm Tải trọng cho phép, Kiểm tra bền.
 *   Uốn · Học: Lộ trình phần 5, xóa D, rồi phần 5, 6, 7: có lời nhắc dưới ô còn trống.
 * Mỗi lần bấm: không có lỗi JavaScript, có lời báo hiện ra, Lộ trình dừng ở lời báo.
 * Cần Playwright. Chạy: node tests/trinh-duyet/nut-bao-loi.mjs [http://127.0.0.1:8080]
 */
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://127.0.0.1:8080";
const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
let fails = 0;
const NOSIG = /Hãy bấm Tính ứng suất trước \(xem lại các ô báo đỏ\)/;   // câu thầy giao (tin rà soát độc lập 24/12)
const focusId = (p) => p.evaluate(() => (document.activeElement || {}).id || "");
function expect(name, ok, extra) { if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + name + (ok ? "" : "  " + (extra || ""))); }
async function open(pg) {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  p._errs = []; p.on("pageerror", (e) => p._errs.push(e.message));
  await p.goto(`${BASE}/${pg}.html`, { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  return p;
}
const shownErr = (p, sel) => p.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent && e.textContent.trim())
  .map((e) => e.textContent.trim()), sel);
const inView = (p, sel) => p.evaluate((sel) => [...document.querySelectorAll(sel)].some((e) => {
  if (!e.offsetParent || !e.textContent.trim()) return false; const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }), sel);
async function path(p, k) { await p.locator("#hoc-path .hoc-path-btn").nth(k).click(); await p.waitForTimeout(700); }

for (const [val, label] of [["0", "D = 0"], ["", "D để trống"], ["abc", "D = abc"]]) {
  const p = await open("xoan");
  await path(p, 1);
  const d = await p.$eval("#mz-s0 input", (i) => i.id);
  await p.fill("#" + d, val);
  for (const k of [2, 3, 4]) {
    await path(p, k);
    const m = await shownErr(p, "#mz-panel .form-message.is-error");
    expect(`Xoắn · Học · ${label} → phần ${k + 1}: có lời báo`, m.length > 0, JSON.stringify(m));
    expect(`Xoắn · Học · ${label} → phần ${k + 1}: lời báo nằm trong màn hình`, await inView(p, "#mz-panel .field-error, #mz-panel .form-message.is-error"));
    expect(`(a) Xoắn · Học · ${label} → phần ${k + 1}: Lộ trình dừng, nhắn đúng câu`, NOSIG.test(await p.evaluate(() => (document.querySelector(".hoc-path-msg:not([hidden])") || {}).textContent || "")));
    expect(`(a) Xoắn · Học · ${label} → phần ${k + 1}: con trỏ ở ô D báo đỏ`, (await focusId(p)) === d, await focusId(p));
    expect(`(a) Xoắn · Học · ${label} → phần ${k + 1}: khu Kiểm tra bền không mở khi chưa có ứng suất`, await p.evaluate(() => document.getElementById("mz-strength").hidden));
  }
  expect(`Xoắn · Học · ${label}: không lỗi JavaScript`, p._errs.length === 0, p._errs.join(" | "));
  await p.close();
}

{
  const p = await open("keo-nen");
  await path(p, 1);
  await p.fill("#nz-F0", "0");
  for (const k of [2, 3]) {
    await path(p, k);
    const m = await shownErr(p, "#nz-panel .form-message.is-error");
    expect(`Kéo – nén · Học · F = 0 → phần ${k + 1}: có lời báo`, m.length > 0, JSON.stringify(m));
    expect(`Kéo – nén · Học · F = 0 → phần ${k + 1}: lời báo nằm trong màn hình`, await inView(p, "#nz-panel .field-error, #nz-panel .form-message.is-error"));
    expect(`(b) Kéo – nén · Học · F = 0 → phần ${k + 1}: Lộ trình dừng, nhắn đúng câu`, NOSIG.test(await p.evaluate(() => (document.querySelector(".hoc-path-msg:not([hidden])") || {}).textContent || "")));
    expect(`(b) Kéo – nén · Học · F = 0 → phần ${k + 1}: con trỏ ở ô F báo đỏ`, (await focusId(p)) === "nz-F0", await focusId(p));
  }
  // bấm thẳng các nút (kể cả khi khu đang ẩn) sau khi kết quả ứng suất bị xóa
  for (const id of ["nz-check-go", "nz-check-guide", "nz-elong-go", "nz-elong-guide"]) {
    const msg = await p.evaluate((id) => { const b = document.getElementById(id); b.click();
      const box = b.closest(".strength-block, .stiff-sub, [id$=-elong], [id$=-strength]") || document;
      const m = [...box.querySelectorAll(".form-message")].map((e) => e.textContent.trim()).filter(Boolean); return m.join(" "); }, id);
    expect(`Kéo – nén · chưa có ứng suất · bấm ${id}: có lời báo`, /Hãy bấm Tính ứng suất trước \(xem lại các ô báo đỏ\)/.test(msg), msg);
  }
  expect("Kéo – nén · Học: không lỗi JavaScript", p._errs.length === 0, p._errs.join(" | "));
  // tính lại được sau khi sửa
  await p.fill("#nz-F0", "2"); await path(p, 2);
  expect("Kéo – nén · sửa lại F = 2 → phần 3 chạy bình thường", (await shownErr(p, "#nz-panel .form-message.is-error")).length === 0);
  await p.close();
}

for (const val of ["9", "0"]) {
  // (c) Xoắn · Làm bài: Tính ứng suất tiếp → đổi D → Tải trọng cho phép từng đoạn
  const p = await open("xoan");
  await p.goto(`${BASE}/xoan.html#lam-bai`, { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  await p.click("#tab-lam [data-click=mz-btn-tau]"); await p.waitForTimeout(500);
  await p.click("#mz-tau-go"); await p.waitForTimeout(400);
  const d = await p.$eval("#mz-s0 input", (i) => i.id);
  const before = await p.evaluate(() => !document.getElementById("mz-design").hidden);
  await p.fill("#" + d, val); await p.waitForTimeout(300);
  const after = await p.evaluate(() => document.getElementById("mz-design").hidden);
  expect(`(c) Xoắn · Làm bài · sửa D = ${val} sau khi tính: khu Chọn kích thước · Tải cho phép ẩn theo (như Kiểm tra bền)`, before && after);
  for (const [id, re] of [["mz-dz-load", NOSIG], ["mz-check-go", NOSIG], ["mz-check-guide", NOSIG],
    ["mz-twist-go", NOSIG], ["mz-stiff-go", /tính góc xoắn ở trên trước/i]]) {
    const msg = await p.evaluate((id) => { const b = document.getElementById(id); b.click();
      return [...document.querySelectorAll("#mz-panel .form-message")].map((e) => e.textContent.trim()).filter(Boolean).join(" "); }, id);
    expect(`(c) Xoắn · Làm bài · D = ${val}, chưa tính lại · bấm ${id}: có lời báo`, re.test(msg), msg.slice(0, 160));
  }
  expect(`Xoắn · D = ${val}: không lỗi JavaScript`, p._errs.length === 0, p._errs.join(" | "));
  if (val === "9") {
    await p.click("#mz-tau-go"); await p.waitForTimeout(300);
    await p.evaluate(() => document.getElementById("mz-dz-load").click()); await p.waitForTimeout(200);
    const t = await p.evaluate(() => document.getElementById("mz-dz-out").textContent);
    expect("Xoắn · bấm Tính ứng suất tiếp lại với D = 9 → Tải trọng cho phép ra bảng", /Tải trọng cho phép từng đoạn/.test(t), t.slice(0, 120));
  }
  await p.close();
}

{
  const p = await open("uon");
  await path(p, 4);
  await p.fill("#uon-s-D", "");
  for (const k of [4, 5, 6]) {
    await path(p, k);
    const m = await shownErr(p, "#uon-panel .field-error, #uon-panel .form-message.is-error");
    expect(`Uốn · Học · D để trống → phần ${k + 1}: có lời nhắc`, m.some((t) => /còn trống/.test(t)), JSON.stringify(m));
    expect(`Uốn · Học · D để trống → phần ${k + 1}: ô trống nằm trong màn hình`, await inView(p, "#uon-s-D-err, #uon-panel .field-error"));
  }
  await p.fill("#uon-s-D", "12"); await path(p, 5);
  const m2 = await shownErr(p, "#uon-panel .field-error, #uon-panel .form-message.is-error");
  expect("Uốn · nhập lại D = 12 → phần 6: hết lời nhắc", m2.length === 0, JSON.stringify(m2));
  expect("Uốn · Học: không lỗi JavaScript", p._errs.length === 0, p._errs.join(" | "));
  await p.close();
}

await b.close();
console.log(fails ? `${fails} kiểm tra SAI` : "Tất cả kiểm tra đạt");
process.exit(fails ? 1 : 0);
