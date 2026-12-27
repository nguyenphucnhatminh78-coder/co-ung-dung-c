#!/usr/bin/env node
/* Gộp kết quả một đêm chạy bộ đề ngẫu nhiên (GitHub Actions, lịch hằng đêm) và cập nhật:
 *   - docs/NGAU-NHIEN.md: bảng cộng dồn số đề đã chạy theo ngày, số lỗi theo loại;
 *   - tests/ngau-nhien/seed-hoi-quy.json: seed nào từng lỗi thì thêm vĩnh viễn (chạy lại ở mọi lần đẩy mã).
 * Ghi thêm nội dung Issue (Markdown) vào tệp --issue nếu đêm đó có lỗi.
 *   node tests/ngau-nhien/tong-hop-dem.mjs --vao <thư mục tải về> --ngay 2026-12-25 [--issue issue.md] [--lan-chay <URL lượt chạy>]
 * Chỉ ghi số đề, loại lỗi, seed, cỡ màn và lệnh chạy lại: không ghi gì khác của trang hay của người dùng.
 * Mã thoát 0 khi không có lỗi tính đỏ, 1 khi có. */
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(DIR, "..", "..");
const a = process.argv.slice(2);
const opt = (k, d) => { const i = a.indexOf("--" + k); return i < 0 ? d : a[i + 1]; };
const vao = path.resolve(opt("vao", "ket-qua-dem"));
const ngay = opt("ngay", new Date().toISOString().slice(0, 10));
const fileIssue = opt("issue");
const lanChay = opt("lan-chay", "");
const MOI_DEM_TOI_DA = 20;   // mỗi chương, mỗi loại lỗi: thêm tối đa 20 seed hồi quy mỗi đêm

function tatCaTep(d) {
  if (!existsSync(d)) return [];
  return readdirSync(d).flatMap((f) => { const p = path.join(d, f); return statSync(p).isDirectory() ? tatCaTep(p) : [p]; });
}
const tep = tatCaTep(vao);

// 1. Số đề đã chạy (từ các tom-tat-*.json)
const soDe = {};   // "tinh-hoc · tính toán" → số đề (trình duyệt: đề × cỡ màn)
for (const f of tep.filter((f) => /tom-tat-.*\.json$/.test(f))) {
  const t = JSON.parse(readFileSync(f, "utf8"));
  for (const [k, v] of Object.entries(t.so_de || {})) soDe[k] = (soDe[k] || 0) + v;
}
// 2. Lỗi (từ <chương>.jsonl)
const loi = [];
for (const f of tep.filter((f) => /(tinh-hoc|uon|keo-nen|xoan)\.jsonl$/.test(f))) {
  for (const line of readFileSync(f, "utf8").split("\n")) if (line.trim()) loi.push(JSON.parse(line));
}
const loiDo = loi.filter((e) => e.tinh_do !== false);
const lietKe = loi.filter((e) => e.tinh_do === false);
const theoLoai = {};   // "chương · loại" → { so, seeds:Set, mans:Set }
for (const e of loiDo) {
  const k = `${e.chuong} · ${e.loai}`;
  const o = theoLoai[k] || (theoLoai[k] = { chuong: e.chuong, loai: e.loai, so: 0, seeds: new Set(), mans: new Set() });
  o.so++; o.seeds.add(e.seed); o.mans.add(String(e.man));
}

// 3. seed-hoi-quy.json
const fHq = path.join(DIR, "seed-hoi-quy.json");
const hq = existsSync(fHq) ? JSON.parse(readFileSync(fHq, "utf8")) : {};
let themHq = 0;
for (const o of Object.values(theoLoai)) {
  const ds = hq[o.chuong] || (hq[o.chuong] = []);
  const co = new Set(ds.map((x) => String(typeof x === "object" ? x.seed : x)));
  let n = 0;
  for (const s of o.seeds) {
    if (co.has(String(s)) || n >= MOI_DEM_TOI_DA) continue;
    ds.push({ seed: s, loai: o.loai, ngay }); co.add(String(s)); n++; themHq++;
  }
}
writeFileSync(fHq, JSON.stringify(hq, null, 1) + "\n");

// 4. docs/NGAU-NHIEN.md: bảng cộng dồn (dữ liệu giữ trong khối JSON ẩn ở cuối tệp)
const fMd = path.join(ROOT, "docs", "NGAU-NHIEN.md");
const cu = existsSync(fMd) ? readFileSync(fMd, "utf8") : "";
const m = cu.match(/<!-- DU-LIEU\n([\s\S]*?)\n-->/);
const duLieu = m ? JSON.parse(m[1]) : { dem: [] };
duLieu.dem = duLieu.dem.filter((d) => d.ngay !== ngay);
duLieu.dem.push({
  ngay,
  so_de: soDe,
  loi: Object.fromEntries(Object.entries(theoLoai).map(([k, o]) => [k, o.so])),
  de_loi: Object.fromEntries(Object.entries(theoLoai).map(([k, o]) => [k, o.seeds.size])),
  liet_ke_5_6_tai: lietKe.length,
});
duLieu.dem.sort((x, y) => x.ngay.localeCompare(y.ngay));
const CH = ["tinh-hoc", "uon", "keo-nen", "xoan"];
const TEN = { "tinh-hoc": "Tĩnh học", uon: "Uốn", "keo-nen": "Kéo – nén", xoan: "Xoắn" };
const so = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const cong = {};
const hang = duLieu.dem.map((d) => {
  const o = [d.ngay];
  for (const c of CH) {
    const tt = d.so_de[`${c} · tính toán`] || 0, td = d.so_de[`${c} · trình duyệt`] || 0;
    cong[c + "tt"] = (cong[c + "tt"] || 0) + tt; cong[c + "td"] = (cong[c + "td"] || 0) + td;
    o.push(`${so(tt)} / ${so(td)}`);
  }
  const nl = Object.values(d.loi).reduce((s, x) => s + x, 0);
  o.push(nl ? `**${so(nl)}**` : "0", so(d.liet_ke_5_6_tai || 0));
  return "| " + o.join(" | ") + " |";
});
const loaiCong = {};
for (const d of duLieu.dem) for (const [k, v] of Object.entries(d.loi)) loaiCong[k] = (loaiCong[k] || 0) + v;
const md = `# Bộ đề ngẫu nhiên: kết quả chạy hằng đêm

Tệp này do GitHub Actions (\`.github/workflows/ngau-nhien-dem.yml\`) tự cập nhật mỗi đêm. Đừng sửa tay phần bảng.
Cách dùng bộ đề, các tầng kiểm tra và cách chạy lại một đề: xem \`tests/ngau-nhien/README.md\`.

## Số đề đã chạy theo ngày

Mỗi ô: số đề tầng tính toán / số lượt tầng trình duyệt (đề × cỡ màn). Cột lỗi đếm lỗi tính đỏ; đề 5–6 tải chỉ có lỗi thẩm mỹ thì liệt kê riêng.

| Ngày | Tĩnh học | Uốn | Kéo – nén | Xoắn | Lỗi | Liệt kê (5–6 tải) |
|---|---|---|---|---|---|---|
${hang.join("\n")}
| **Cộng dồn** | ${CH.map((c) => `${so(cong[c + "tt"] || 0)} / ${so(cong[c + "td"] || 0)}`).join(" | ")} | ${so(Object.values(loaiCong).reduce((s, x) => s + x, 0))} | ${so(duLieu.dem.reduce((s, d) => s + (d.liet_ke_5_6_tai || 0), 0))} |

## Số lỗi theo loại (cộng dồn)

${Object.keys(loaiCong).length ? "| Chương · loại lỗi | Số lỗi |\n|---|---|\n" + Object.entries(loaiCong).sort((x, y) => y[1] - x[1]).map(([k, v]) => `| ${k.replace(/^[a-z-]+/, (c) => TEN[c] || c)} | ${so(v)} |`).join("\n") : "Chưa có lỗi nào."}

<!-- DU-LIEU
${JSON.stringify(duLieu)}
-->
`;
writeFileSync(fMd, md);

// 5. Nội dung Issue
const coLoi = loiDo.length > 0;
if (fileIssue && coLoi) {
  const dong = Object.values(theoLoai).sort((x, y) => y.so - x.so).map((o) => {
    const seeds = [...o.seeds].slice(0, 10);
    return `| ${TEN[o.chuong]} | ${o.loai} | ${o.seeds.size} | ${[...o.mans].join(", ")} | ${seeds.join(", ")}${o.seeds.size > 10 ? ", …" : ""} | \`node tests/ngau-nhien/chay.mjs --chuong ${o.chuong} --seed ${seeds[0]}\` |`;
  });
  writeFileSync(fileIssue, `Lượt chạy bộ đề ngẫu nhiên đêm ${ngay} có lỗi.

| Chương | Loại lỗi | Số đề bị | Cỡ màn | Seed (tối đa 10) | Chạy lại một đề |
|---|---|---|---|---|---|
${dong.join("\n")}

Ảnh chụp đề lỗi đầu tiên của mỗi loại và toàn bộ tệp .jsonl nằm trong mục Artifacts của lượt chạy${lanChay ? `: ${lanChay}` : "."}
Đã thêm ${themHq} seed vào \`tests/ngau-nhien/seed-hoi-quy.json\`; từ nay chúng chạy ở mọi lần đẩy mã.
`);
}
console.log(JSON.stringify({ ngay, so_de: soDe, loi: Object.fromEntries(Object.entries(theoLoai).map(([k, o]) => [k, o.so])), them_hoi_quy: themHq, liet_ke_5_6_tai: lietKe.length }, null, 1));
process.exit(coLoi ? 1 : 0);
