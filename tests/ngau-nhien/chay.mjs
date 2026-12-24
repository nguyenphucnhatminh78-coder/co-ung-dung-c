#!/usr/bin/env node
/* Chạy bộ đề ngẫu nhiên.
 *   node tests/ngau-nhien/chay.mjs --chuong uon --seed 1689               chạy lại đúng một đề (cả hai tầng, 4 cỡ màn)
 *   node tests/ngau-nhien/chay.mjs --tang tinh-toan --so 250000 --tu 0      tầng tính toán, 4 chương
 *   node tests/ngau-nhien/chay.mjs --tang trinh-duyet --chuong tinh-hoc --so 200 --tu 0 --man 320,390,768,1280
 *   node tests/ngau-nhien/chay.mjs --hoi-quy                                chỉ các seed trong seed-hoi-quy.json
 * Tùy chọn: --base http://127.0.0.1:8080 (trang đang chạy), --ra tests/ngau-nhien/ket-qua (thư mục ghi lỗi),
 *           --anh (chụp ảnh đề lỗi đầu tiên của mỗi loại), --ten <tên lượt chạy>.
 * Mã thoát 1 khi có lỗi (đề 5–6 tải chỉ có lỗi thẩm mỹ thì ghi riêng, không tính là đỏ). */
import { mkdirSync, appendFileSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { CHUONG, sinhDe } from "./sinh-de.mjs";
import { kiemTinhToan } from "./tinh-toan.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const a = process.argv.slice(2);
const opt = (k, d) => { const i = a.indexOf("--" + k); return i < 0 ? d : (a[i + 1] && !a[i + 1].startsWith("--") ? a[i + 1] : true); };
const base = opt("base", "http://127.0.0.1:8080");
const chuongs = opt("chuong") ? String(opt("chuong")).split(",") : CHUONG;
const tang = opt("tang", opt("seed") !== undefined ? "ca-hai" : "ca-hai");
const ra = path.resolve(opt("ra", path.join(DIR, "ket-qua")));
const ten = opt("ten", new Date().toISOString().slice(0, 10));
const mans = String(opt("man", "320,390,768,1280")).split(",").map((x) => (/^\d+$/.test(x) ? Number(x) : x));
mkdirSync(ra, { recursive: true });

const soHoa = (x) => (/^\d+$/.test(String(x)) ? Number(x) : x);
function danhSachSeed(chuong) {
  const ds = [];
  // --hoi-quy: thêm các seed từng lỗi (seed-hoi-quy.json); --mau: thêm các đề mẫu cố định (de-mau.json)
  if (opt("hoi-quy")) {
    const f = path.join(DIR, "seed-hoi-quy.json");
    const hq = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {};
    for (const x of hq[chuong] || []) ds.push(soHoa(typeof x === "object" ? x.seed : x));
  }
  if (opt("mau")) {
    const dm = JSON.parse(readFileSync(path.join(DIR, "de-mau.json"), "utf8"));
    for (const k of Object.keys(dm[chuong] || {})) ds.push(k);
  }
  if (opt("seed") !== undefined) for (const x of String(opt("seed")).split(",")) ds.push(soHoa(x));
  else if (opt("so") !== undefined || (!opt("hoi-quy") && !opt("mau"))) {
    const tu = Number(opt("tu", 0)), so = Number(opt("so", 200));
    for (let i = 0; i < so; i++) ds.push(tu + i);
  }
  return [...new Set(ds)];
}
// Đề 5–6 tải (dầm): lỗi THẨM MỸ chỉ liệt kê, không tính đỏ (tiêu chí nghiệm thu 2)
const THAM_MY = /^(nhãn đè nhau|nhãn ra ngoài khung hình|chữ trong hình nhỏ hơn|nét gạch qua chữ)/;
const nhieuTai = (e) => (e.chuong === "tinh-hoc" || e.chuong === "uon") && e.de && e.de.de && e.de.de.loads.length >= 5;

const tong = { de: {}, loi: {}, soLoi: 0, lietKe56: 0 };
const anhDaChup = new Set();
function ghi(e) {
  const lietKe = nhieuTai(e) && THAM_MY.test(e.loai);   // true: chỉ liệt kê, không tính đỏ
  const file = path.join(ra, `${e.chuong}.jsonl`);
  appendFileSync(file, JSON.stringify({ ten, ...e, tinh_do: !lietKe }) + "\n");
  const k = `${e.chuong} · ${e.loai}`;
  if (lietKe) { tong.lietKe56++; appendFileSync(path.join(ra, "de-5-6-tai.jsonl"), JSON.stringify({ ten, ...e }) + "\n"); return; }
  tong.loi[k] = (tong.loi[k] || 0) + 1; tong.soLoi++;
  // in ra nhật ký (GitHub Actions): tối đa 300 dòng, đủ để biết seed và chi tiết mà không cần tải Artifacts
  if (tong.soLoi <= 300) console.error(`LỖI ${e.chuong} · seed ${e.seed} · ${e.man}: ${e.loai}: ${String(e.chi_tiet).slice(0, 200)}`);
}

let coLoi = false;
if (tang === "tinh-toan" || tang === "ca-hai") {
  for (const c of chuongs) {
    const seeds = danhSachSeed(c);
    const t0 = Date.now();
    let n = 0;
    for (const s of seeds) { for (const e of kiemTinhToan(c, s)) { ghi(e); coLoi = true; } n++; }
    tong.de[`${c} · tính toán`] = n;
    console.error(`tính toán ${c}: ${n} đề, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
}
if (tang === "trinh-duyet" || tang === "ca-hai") {
  const { chayTrinhDuyet } = await import("./trinh-duyet.mjs");
  for (const c of chuongs) {
    const seeds = danhSachSeed(c);
    const t0 = Date.now();
    const loi = await chayTrinhDuyet({ base, chuong: c, seeds, mans, onDe: (seed, W, ds) => {
      for (const e of ds) { ghi(e); if (!(nhieuTai(e) && THAM_MY.test(e.loai))) coLoi = true; }
    } });
    void loi;
    tong.de[`${c} · trình duyệt`] = seeds.length * mans.length;
    console.error(`trình duyệt ${c}: ${seeds.length} đề × ${mans.length} cỡ màn, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  // Ảnh chụp đề lỗi đầu tiên của mỗi loại
  if (opt("anh")) {
    const { chromium } = await import("playwright");
    const { moTrang, motDe } = await import("./trinh-duyet.mjs");
    const b = await chromium.launch();
    for (const c of chuongs) {
      const f = path.join(ra, `${c}.jsonl`); if (!existsSync(f)) continue;
      for (const line of readFileSync(f, "utf8").trim().split("\n")) {
        const e = JSON.parse(line); if (e.ten !== ten || e.man === "node") continue;
        const k = `${e.chuong}-${e.loai}`; if (anhDaChup.has(k)) continue; anhDaChup.add(k);
        const { ctx, p } = await moTrang(b, base, c, e.man);
        await motDe(p, c, e.seed, e.man, { kiemKhoaHoc: false });
        const tenAnh = `${c}-${e.loai.replace(/[^\p{L}\d]+/gu, "-")}-seed${e.seed}-${e.man}.png`.toLowerCase();
        await p.screenshot({ path: path.join(ra, tenAnh), fullPage: false });
        await ctx.close();
      }
    }
    await b.close();
  }
}
const tomTat = { ten, base, tang, so_de: tong.de, so_loi: tong.soLoi, loi_theo_loai: tong.loi, de_5_6_tai_liet_ke: tong.lietKe56 };
writeFileSync(path.join(ra, `tom-tat-${ten}.json`), JSON.stringify(tomTat, null, 1));
console.log(JSON.stringify(tomTat, null, 1));
process.exit(coLoi ? 1 : 0);
