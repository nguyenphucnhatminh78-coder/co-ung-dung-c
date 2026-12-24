/* Kiểm thử trên trình duyệt (rà soát độc lập 24/12/2026, việc A3): nhãn trên hình không đè nhau, không bị cắt.
 * 100 đề ngẫu nhiên mỗi chương (Uốn, Tĩnh học; cố định hạt giống): 1–6 tải, có tải trùng điểm, có đoạn ngắn 0,1 m.
 * Đo hộp bao các nhãn chữ trong hình (Uốn: sơ đồ tĩnh + biểu đồ Qy, Mx; Tĩnh học: sơ đồ tĩnh và sơ đồ giải phóng liên kết):
 *   - không cặp nhãn nào chồng quá 18% diện tích nhãn nhỏ hơn;
 *   - không nhãn nào vượt khỏi khung hình.
 * Mục tiêu: đề 1–4 tải đạt 100%; đề 5–6 tải in danh sách trường hợp còn sót (không tính là sai).
 * Cần Playwright. Chạy: node tests/trinh-duyet/nhan-hinh.mjs [http://127.0.0.1:8080] [số đề] [bề rộng]
 */
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://127.0.0.1:8080";
const N = Number(process.argv[3] || 100);
const WIDTHS = process.argv[4] ? [Number(process.argv[4])] : [390, 1280];
const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
let fails = 0;
function expect(name, ok, extra) { if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + name + (ok ? "" : "  " + (extra || ""))); }
let seed = 2412;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const dec = (v) => String(Math.round(v * 10) / 10).replace(".", ",");
function problem(chap, nLoads) {
  const L = pick([2, 3, 4, 5, 6, 8, 10]);
  const t = pick(["goi", "goi", "ngam-trai", "ngam-phai"]);
  const support = t === "goi" ? { type: "goi", pin: "0", roller: String(L) } : { type: t, pin: "", roller: "" };
  const loads = [], xs = [];
  const at = () => {
    const r = rnd();
    if (xs.length && r < 0.25) return pick(xs);                           // tải trùng điểm
    if (xs.length && r < 0.4) { const x = pick(xs); return Math.min(L, Math.max(0, x + pick([-0.1, 0.1]))); }   // đoạn ngắn 0,1 m
    return Math.round(rnd() * L * 2) / 2;
  };
  for (let i = 0; i < nLoads; i++) {
    const k = pick(["P", "P", "q", "m", chap === "tinh" ? "Px" : "P"]);
    let x = at(); xs.push(x);
    const val = dec(1 + rnd() * 39);
    if (k === "P") loads.push({ kind: "P", x: dec(x), x2: "", val, dir: pick(["down", "down", "up"]) });
    else if (k === "Px") loads.push({ kind: "P", x: dec(x), x2: "", val, dir: pick(["dr", "dl", "ur", "ul"]), ang: pick(["30", "45", "60"]) });
    else if (k === "m") loads.push({ kind: "m", x: dec(x), x2: "", val, dir: pick(["cw", "ccw"]) });
    else { let x2 = Math.min(L, x + pick([0.1, 0.5, 1, 2, L])); if (x2 <= x) { x = Math.max(0, L - 1); x2 = L; } xs.push(x2); loads.push({ kind: "q", x: dec(x), x2: dec(x2), val: dec(1 + rnd() * 14), dir: pick(["down", "down", "up"]) }); }
  }
  return { L: String(L), support, loads };
}
// Đo trong trang: nhãn = phần tử <text> có chữ; hộp bao theo màn hình
const MEASURE = (sel) => {
  const out = [];
  for (const svg of document.querySelectorAll(sel)) {
    if (!svg.getBoundingClientRect().width) continue;
    const box = svg.getBoundingClientRect();
    const labs = [...svg.querySelectorAll("text")].filter((t) => t.textContent.trim() && t.getBoundingClientRect().width > 0)
      .map((t) => { const r = t.getBoundingClientRect(); return { t: t.textContent.trim(), x1: r.left, y1: r.top, x2: r.right, y2: r.bottom }; });
    const over = [], cut = [];
    for (let i = 0; i < labs.length; i++) {
      const a = labs[i];
      if (a.x1 < box.left - 0.5 || a.x2 > box.right + 0.5 || a.y1 < box.top - 0.5 || a.y2 > box.bottom + 0.5) cut.push(a.t);
      for (let j = i + 1; j < labs.length; j++) {
        const c = labs[j];
        const w = Math.min(a.x2, c.x2) - Math.max(a.x1, c.x1), h = Math.min(a.y2, c.y2) - Math.max(a.y1, c.y1);
        if (w <= 0 || h <= 0) continue;
        const small = Math.min((a.x2 - a.x1) * (a.y2 - a.y1), (c.x2 - c.x1) * (c.y2 - c.y1));
        if (w * h > 0.18 * small) over.push(a.t + " ↔ " + c.t);
      }
    }
    out.push({ id: svg.id || svg.getAttribute("class"), n: labs.length, over, cut });
  }
  return out;
};
const CH = {
  uon: { page: "uon", load: (pr) => window.UonTool.load(pr, "full"), sel: "#uon-svg", states: [[]] },
  tinh: { page: "tinh-hoc", load: (pr) => window.TinhTool.load(pr), sel: "#beam-svg", states: [["release-off"], ["release-on"]] }
};
for (const W of WIDTHS) {
  for (const key of ["uon", "tinh"]) {
    const ch = CH[key];
    seed = 2412 + (key === "uon" ? 0 : 777);
    const list = Array.from({ length: N }, (_, i) => problem(key, 1 + (i % 6)));
    const ctx = await b.newContext(W <= 430 ? { viewport: { width: W, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: W, height: 900 } });
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(`${BASE}/${ch.page}.html#lam-bai`, { waitUntil: "networkidle" }); await p.waitForTimeout(500);
    const res = { lo: [], hi: [], loN: 0, hiN: 0 };
    for (let i = 0; i < list.length; i++) {
      const pr = list[i];
      const r = await p.evaluate(async ([key, pr, sel, MEAS]) => {
        const meas = new Function("return (" + MEAS + ")")();
        if (key === "uon") window.UonTool.load(pr, "full"); else window.TinhTool.load(pr);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        let m = meas(sel);
        if (key === "tinh") {
          const rel = document.getElementById("btn-release");
          if (rel && !rel.disabled) { rel.click(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); m = m.concat(meas(sel).map((x) => ({ ...x, id: x.id + " (giải phóng liên kết)" }))); rel.click(); }
        }
        return m;
      }, [key, pr, ch.sel, MEASURE.toString()]);
      if (process.env.SHOT && new RegExp("(^|;)" + key + ":([0-9,]*,)?" + (i + 1) + "(,|;|$)").test(process.env.SHOT)) {
        const el = await p.$(ch.sel); if (el) await el.screenshot({ path: `/tmp/rs/nhan-${key}-${W}-${i + 1}.png` });
      }
      const bad = r.filter((x) => x.over.length || x.cut.length);
      const tag = pr.loads.length <= 4 ? "lo" : "hi";
      res[tag + "N"]++;
      if (bad.length) res[tag].push(`đề ${i + 1} (${pr.loads.length} tải): ` + bad.map((x) => (x.over.length ? "đè [" + x.over.slice(0, 2).join("; ") + "]" : "") + (x.cut.length ? " cắt [" + x.cut.slice(0, 2).join("; ") + "]" : "")).join(" "));
    }
    expect(`${key} · ${W} px: ${res.loN} đề 1–4 tải, nhãn không đè nhau (> 18%), không bị cắt`, res.lo.length === 0, res.lo.length + " đề: " + res.lo.slice(0, 4).join(" | "));
    console.log(`     ${key} · ${W} px: ${res.hiN} đề 5–6 tải, còn sót ${res.hi.length}` + (res.hi.length ? ":\n       " + res.hi.slice(0, 12).join("\n       ") : ""));
    expect(`${key} · ${W} px: không lỗi JavaScript`, errs.length === 0, errs.slice(0, 2).join(" | "));
    await ctx.close();
  }
}
await b.close();
console.log(fails ? `${fails} kiểm tra SAI` : "Tất cả kiểm tra đạt");
process.exit(fails ? 1 : 0);
