/* Kiểm thử trên trình duyệt: Tự làm không lộ đáp án (hiệu chỉnh chuyên sâu 20/12, mục IV).
 * Cần Playwright: npm i playwright, rồi chạy máy chủ tĩnh ở thư mục gốc (python3 -m http.server 8080) và
 *   node tests/trinh-duyet/tu-lam.mjs [http://127.0.0.1:8080]
 * Biến môi trường CHROME_PATH (tùy chọn): đường dẫn trình duyệt Chromium dùng thay cho bản Playwright tải về.
 */
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://127.0.0.1:8080";
const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
let fails = 0;
function expect(name, ok, extra) { if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + name + (ok ? "" : "  " + (extra || ""))); }
// Chữ không được có trên hình Tự làm lúc chưa làm: trị số phản lực, nhãn kéo/nén, (+)/(−) của ngoại lực, trị số biểu đồ
const BAN = { uon: [/Y[AC] = /, /Qy \(kN\)/, /Mx \(kN·m\)/], "keo-nen": [/Kéo \(\+\)/, /Nén \(−\)/, /Bước nhảy/], xoan: [/\(\+\)/, /\(−\)/], "tinh-hoc": [/[XY][AB] = /] };
async function figText(p) {
  return p.evaluate(() => [...document.querySelectorAll("#tab-lam svg")].filter((s) => s.getBoundingClientRect().height > 0)
    .map((s) => [...s.querySelectorAll("text")].map((t) => t.textContent).join("|")).join(" || "));
}
for (const pg of Object.keys(BAN)) {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`${BASE}/${pg}.html#lam-bai`, { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  // Xem giải → Tự làm; Tự làm → Xem giải → Tự làm; sang tab Học rồi quay lại
  const flows = [["Xem giải → Tự làm", ["full", "self"]], ["Tự làm → Xem giải → Tự làm", ["full", "self"]]];
  for (const [name, seq] of flows) {
    for (const m of seq) { await p.click(`.mode-opt[data-mode=${m}]`); await p.waitForTimeout(300); }
    const t = await figText(p);
    expect(`${pg} · ${name}: hình chưa lộ đáp án`, !BAN[pg].some((re) => re.test(t)), t.slice(0, 200));
  }
  await p.click("#tab-hoc-btn"); await p.waitForTimeout(300); await p.click("#tab-lam-btn"); await p.waitForTimeout(400);
  expect(`${pg} · chuyển tab rồi quay lại: vẫn Tự làm`, (await p.getAttribute(".mode-opt[data-mode=self]", "aria-pressed")) === "true");
  const t2 = await figText(p);
  expect(`${pg} · chuyển tab rồi quay lại: hình chưa lộ đáp án`, !BAN[pg].some((re) => re.test(t2)), t2.slice(0, 200));
  expect(`${pg} · không lỗi JavaScript`, errs.length === 0, errs.join("; "));
}
await b.close();
console.log(fails ? `\n${fails} kiểm thử SAI` : "\nTất cả kiểm thử trình duyệt Tự làm đạt.");
process.exit(fails ? 1 : 0);
