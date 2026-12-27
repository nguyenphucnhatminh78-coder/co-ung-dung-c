/* Tầng trình duyệt: nạp đề vào trang thật, bấm như sinh viên, đọc số đang in, đo thẩm mỹ.
 * Mỗi chương một trang; mỗi cỡ màn một ngữ cảnh trình duyệt (≤ 430 px: chế độ di động). */
import { chromium } from "playwright";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { sinhDe } from "./sinh-de.mjs";
import { giaiDam, giaiKeoNen, giaiXoan } from "./doi-chung.mjs";
import { kiemSoIn, kiemSoHoc, kiemChu } from "./kiem-so.mjs";

const require = createRequire(import.meta.url);
const TRONG = fileURLToPath(new URL("./trong-trang.js", import.meta.url));
// Cỡ màn: "320-cu", "390-cu" là điện thoại với trình duyệt chưa hiểu bộ chọn CSS :has() (Firefox trước 121, WebView cũ):
// quy tắc CSS có :has() bị bỏ qua (như trình duyệt đó làm). Lỗi Kéo – nén tràn khung của bản 3e90aac chỉ hiện ở loại này.
export const MAN = { 320: [320, 568], 390: [390, 844], 768: [768, 1024], 1280: [1280, 800], "320-cu": [320, 568, true], "390-cu": [390, 844, true] };
const rongMan = (W) => (MAN[W] || [Number(W)])[0];

// Tên phản lực theo website (A, B… đặt theo vị trí): chỉ lấy TÊN, giá trị lấy từ lời giải đối chứng
function tenPhanLuc(chuong, de, dc) {
  const M = require(chuong === "tinh-hoc" ? "../../js/bai-toan.js" : "../../js/uon.js");
  const v = M.validate(JSON.parse(JSON.stringify(de)));
  if (!v.ok) return [];
  const s = M.solve(v.model);
  return s.reactions.map((r) => {
    let ref;
    if (r.key === "X") ref = dc.phanLuc.find((p) => p.loai === "X");
    else if (r.key === "Y") ref = dc.phanLuc.find((p) => p.loai === "Y" && Math.abs(p.x - r.x) < 1e-9 && p.goi !== "di-dong");
    else if (r.key === "Y2" || r.key === "N") ref = dc.phanLuc.find((p) => p.loai === "Y" && p.goi === "di-dong");
    else ref = dc.phanLuc.find((p) => p.loai === "M");
    return ref ? { ten: r.plain, v: ref.v } : null;
  }).filter(Boolean);
}

/* Một đề trên một trang đã mở. Trả về danh sách lỗi. kiemKhoaHoc: chỉ cần ở một cỡ màn (số liệu không đổi theo cỡ màn) */
export async function motDe(p, chuong, seed, W, { kiemKhoaHoc = true, so1_4 = null } = {}) {
  const loi = [];
  let bai;
  const jsLoi = [];
  const nghe = (e) => jsLoi.push(e.message || String(e));
  p.on("pageerror", nghe);
  try {
    if (chuong === "keo-nen" || chuong === "xoan") {
      const deNut = await p.evaluate(([c, s]) => window.__NN.nut(c, s), [chuong, seed]);
      bai = sinhDe(chuong, seed, deNut);
    } else bai = sinhDe(chuong, seed);
    const Wn = rongMan(W);
    const r = await p.evaluate(([c, b, s, W]) => window.__NN.chay(c, b, s, W), [chuong, bai, seed, Wn]);
    const ghi = (x) => loi.push({ chuong, seed, man: W, ...x, de: bai, buoc: r.buoc });
    // 2.4a tràn ngang (so với bề rộng màn đã đặt)
    if (r.sw > Wn) { const c = r.chup.find((x) => x.sw > Wn); ghi({ loai: "tràn ngang", chi_tiet: `scrollWidth ${r.sw} > ${Wn}` + (c ? ` (bước "${c.giaiDoan}": ${c.rong.join(", ")}; khối cha: ${c.chuoiCha || ""})` : "") }); }
    // 2.4b, c: nhãn trong hình
    for (const h of r.hinh) {
      for (const x of h.de) ghi({ loai: "nhãn đè nhau", chi_tiet: `${h.hinh}: ${x}` });
      for (const x of h.ngoai) ghi({ loai: "nhãn ra ngoài khung hình", chi_tiet: `${h.hinh}: ${x}` });
      for (const x of h.nho) ghi({ loai: "chữ trong hình nhỏ hơn 9,5 px", chi_tiet: `${h.hinh}: ${x}` });
      for (const x of h.nan) ghi({ loai: "thuộc tính NaN/undefined", chi_tiet: `${h.hinh}: ${x}` });
      for (const x of h.gach) ghi({ loai: "nét gạch qua chữ", chi_tiet: `${h.hinh}: ${x}` });
    }
    // 2.4d công thức, bảng vượt khung lời giải
    for (const c of r.chup) for (const x of c.tranCongThuc) ghi({ loai: "công thức vượt khung lời giải", chi_tiet: `${c.giaiDoan}: ${x}` });
    if (kiemKhoaHoc) {
      let dc, ky = null;
      if (chuong === "tinh-hoc" || chuong === "uon") { dc = giaiDam(bai.de); ky = tenPhanLuc(chuong, bai.de, dc); }
      else if (chuong === "keo-nen") { dc = giaiKeoNen(bai); dc.doan0 = giaiKeoNen({ ...bai, doi: [] }).doan; }
      else { dc = giaiXoan(bai); dc.doan0 = giaiXoan({ ...bai, doi: [] }).doan; }
      for (const x of kiemSoIn(chuong, r.chup, dc, ky)) ghi(x);
      for (const x of kiemSoHoc([...new Set(r.chup.flatMap((c) => c.tex))])) ghi(x);
      for (const x of kiemChu(r.chup)) ghi(x);
    }
    for (const m of jsLoi) ghi({ loai: "lỗi JavaScript", chi_tiet: m });
  } catch (e) {
    loi.push({ chuong, seed, man: W, loai: "bài thử dừng", chi_tiet: e.message.split("\n")[0], de: bai });
  } finally { p.off("pageerror", nghe); }
  return loi;
}

export async function moTrang(browser, base, chuong, W) {
  const [w, h, cu] = MAN[W] || [Number(W), 844];
  const ctx = await browser.newContext(w <= 430 ? { viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: h } });
  if (cu) await ctx.route(/\/css\/[a-z-]+\.css/, async (r) => {
    const res = await r.fetch();
    r.fulfill({ response: res, body: (await res.text()).replace(/:has\(/g, ":khong-co-has("), headers: { ...res.headers(), "content-type": "text/css" } });
  });
  await ctx.addInitScript({ path: TRONG });
  const p = await ctx.newPage();
  p.setDefaultTimeout(15000);
  await p.goto(`${base}/${chuong}.html?ve-ngay#lam-bai`, { waitUntil: "networkidle" });
  await p.evaluate(() => { const t = document.getElementById("tab-lam-btn"); if (t) t.click(); const m = document.querySelector(".mode-opt[data-mode=full]"); if (m) m.click(); });
  await p.waitForTimeout(300);
  return { ctx, p };
}

export async function chayTrinhDuyet({ base, chuong, seeds, mans, moiDe = 1, onDe }) {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const tatCa = [];
  try {
    for (const [k, W] of mans.entries()) {
      let { ctx, p } = await moTrang(browser, base, chuong, W);
      let dem = 0;
      for (const seed of seeds) {
        // Mở lại trang sau mỗi moiDe đề (trang dài ra theo số đề đã nạp) hoặc khi bài thử dừng
        if (moiDe && dem && dem % moiDe === 0) { await ctx.close(); ({ ctx, p } = await moTrang(browser, base, chuong, W)); }
        dem++;
        const loi = await motDe(p, chuong, seed, W, { kiemKhoaHoc: k === 0 });
        tatCa.push(...loi);
        if (onDe) onDe(seed, W, loi);
        if (loi.some((x) => x.loai === "bài thử dừng")) { await ctx.close(); ({ ctx, p } = await moTrang(browser, base, chuong, W)); }
      }
      await ctx.close();
    }
  } finally { await browser.close(); }
  return tatCa;
}
