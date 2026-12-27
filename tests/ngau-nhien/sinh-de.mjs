/* Bộ sinh đề ngẫu nhiên có hạt giống (seed): cùng chương + cùng seed luôn ra cùng đề.
 * Đề dầm (Tĩnh học, Uốn) ở dạng dữ liệu nhập của website (chuỗi số viết dấu phẩy), nạp bằng TinhTool.load / UonTool.load.
 * Đề Kéo – nén, Xoắn: mô phỏng nút "Đề ngẫu nhiên" (hạt giống thay Math.random) rồi 40 % đề sửa vài ô thành số lẻ;
 * kèm dữ liệu cho chuỗi ứng suất → kiểm tra bền → biến dạng / góc xoắn → kiểm tra cứng → chọn kích thước. */

export const CHUONG = ["tinh-hoc", "uon", "keo-nen", "xoan"];

/* Mulberry32: bộ sinh số giả ngẫu nhiên 32 bit, nhanh, lặp lại được */
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Hạt giống riêng cho từng chương (seed 5 của Uốn khác seed 5 của Tĩnh học)
export function hatGiong(chuong, seed) {
  let h = 2166136261 >>> 0;
  for (const ch of chuong + "#" + seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}

function cong(rng) {
  const r = {
    u: rng,
    so: (a, b) => a + Math.floor(rng() * (b - a + 1)),         // số nguyên a..b
    chon: (arr) => arr[Math.floor(rng() * arr.length)],
    xs: (p) => rng() < p,
  };
  return r;
}
// Số viết kiểu Việt Nam: bỏ số 0 thừa, dấu phẩy thập phân
export function viet(x, k = 3) {
  let s = (Math.round(x * 10 ** k) / 10 ** k).toFixed(k).replace(/\.?0+$/, "");
  if (s === "-0") s = "0";
  return s.replace(".", ",");
}
const docSo = (s) => Number(String(s).replace(",", "."));

/* ===================== Dầm: Tĩnh học, Uốn ===================== */
const L_DEP = [1.5, 2, 2.5, 3, 4, 4.5, 5, 6, 7.5, 8, 10, 12];

export function deDam(chuong, seed) {
  const R = cong(mulberry32(hatGiong(chuong, seed)));
  const tinh = chuong === "tinh-hoc";
  const dep = R.xs(0.7);                           // 70 % đề số đẹp
  const L = dep || R.xs(0.5) ? R.chon(L_DEP) : R.so(15, 120) / 10;   // số lẻ 1 chữ số thập phân
  const kho = R.xs(0.25) ? R.chon(["trung-diem", "tai-goi", "doan-ngan", "luc-nho", "luc-lon", "phan-luc-am"]) : null;
  // Vị trí: đề đẹp theo bước 0,5 m (hoặc 0,25 m với dầm ngắn); đề lẻ 1–2 chữ số thập phân
  const buoc = L <= 3 ? 0.25 : 0.5;
  const viTri = (a = 0, b = L) => {
    if (dep) { const n0 = Math.ceil(a / buoc - 1e-9), n1 = Math.floor(b / buoc + 1e-9); return Math.min(b, Math.max(a, R.so(n0, Math.max(n0, n1)) * buoc)); }
    const k = R.xs(0.5) ? 10 : 100;
    return Math.min(b, Math.max(a, Math.round((a + R.u() * (b - a)) * k) / k));
  };
  const triSo = () => {
    if (kho === "luc-nho" && R.xs(0.5)) return 0.05;
    if (kho === "luc-lon" && R.xs(0.5)) return 250.5;
    if (dep) return R.chon([2, 4, 5, 6, 8, 10, 12, 15, 20, 24, 25, 30, 40]);
    return R.xs(0.5) ? R.so(5, 400) / 10 : R.so(50, 4000) / 100;
  };
  // Liên kết
  const kieu = R.chon(["hai-dau", "hai-dau", "dau-thua", "ngam-trai", "ngam-phai"]);
  let support;
  if (kieu === "hai-dau") support = R.xs(0.75) ? { type: "goi", pin: "0", roller: viet(L) } : { type: "goi", pin: viet(L), roller: "0" };
  else if (kieu === "dau-thua") {
    let a = viTri(0, L * 0.4), b = viTri(L * 0.55, L);
    if (Math.abs(a) < 1e-9 && Math.abs(b - L) < 1e-9) b = viTri(L * 0.55, L * 0.85);
    if (b - a < 0.2 * L) { a = 0; b = Math.round(L * 0.75 / buoc) * buoc; }
    if (R.xs(0.3)) [a, b] = [b, a];
    support = { type: "goi", pin: viet(a), roller: viet(b) };
  } else support = { type: kieu };
  const goi = support.type === "goi" ? [docSo(support.pin), docSo(support.roller)] : [support.type === "ngam-trai" ? 0 : L];

  // Số tải: 1–6, nghiêng về 1–4 tải (đề trên lớp)
  const nTai = R.chon([1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 6]);
  const loads = [];
  let xTruoc = null;
  for (let i = 0; i < nTai; i++) {
    const kind = R.chon(["P", "P", "P", "q", "q", "m"]);
    let x = viTri();
    if (kho === "trung-diem" && xTruoc !== null && R.xs(0.6)) x = xTruoc;
    if (kho === "tai-goi" && R.xs(0.6)) x = R.chon(goi);
    if (kho === "doan-ngan" && xTruoc !== null && R.xs(0.6)) {
      const d = R.chon([0.03, 0.05, 0.08, 0.1]); x = Math.min(L, xTruoc + d) >= L ? Math.max(0, xTruoc - d) : xTruoc + d;
      x = Math.round(x * 100) / 100;
    }
    const v = triSo();
    if (kind === "P") {
      let dir = kho === "phan-luc-am" ? (R.xs(0.7) ? "up" : "down") : (R.xs(0.85) ? "down" : "up");
      const ld = { kind: "P", x: viet(x), x2: "", val: viet(v), dir };
      if (tinh && R.xs(0.3)) { ld.dir = R.chon(["dr", "dl", "ur", "ul"]); ld.ang = String(R.chon([15, 20, 25, 30, 35, 40, 45, 50, 53, 60, 65, 70, 75])); }
      loads.push(ld);
    } else if (kind === "m") {
      loads.push({ kind: "m", x: viet(x), x2: "", val: viet(v), dir: R.xs(0.5) ? "cw" : "ccw" });
    } else {
      let a, b;
      if (R.xs(0.35)) { a = 0; b = L; }               // q toàn dầm
      else { a = viTri(0, L * 0.7); b = viTri(Math.min(L, a + buoc), L); if (b <= a + 1e-9) b = Math.min(L, a + buoc); }
      if (kho === "doan-ngan" && R.xs(0.4)) b = Math.min(L, Math.round((a + R.chon([0.03, 0.05, 0.1])) * 100) / 100);
      if (b <= a + 1e-9) { a = Math.max(0, L - buoc); b = L; }
      const q = dep ? R.chon([1, 2, 2.5, 3, 4, 5, 6, 8, 10]) : (R.xs(0.5) ? R.so(5, 150) / 10 : R.so(50, 1500) / 100);
      loads.push({ kind: "q", x: viet(a), x2: viet(b), val: viet(kho === "luc-nho" && R.xs(0.3) ? 0.05 : q), dir: kho === "phan-luc-am" ? (R.xs(0.6) ? "up" : "down") : (R.xs(0.85) ? "down" : "up") });
    }
    xTruoc = x;
  }
  return { L: viet(L), support, loads };
}

/* ===================== Kéo – nén ===================== */
// Mô phỏng randomProblem() của js/keo-nen.js (nút "Đề ngẫu nhiên"), dùng chính bộ sinh có hạt giống
export function nutNgauNhienKN(rng) {
  const L = 4 + Math.floor(rng() * 5);
  const n = 1 + Math.floor(rng() * 3);
  const xs = [];
  while (xs.length < n) { const x = Math.floor(rng() * L); if (xs.indexOf(x) < 0) xs.push(x); }
  return { L: String(L), loads: xs.map((x) => ({ x: String(x), P: String(5 * (1 + Math.floor(rng() * 6))), sign: rng() < 0.5 ? "keo" : "nen" })) };
}
export function nutNgauNhienXO(rng) {
  const L = 4 + Math.floor(rng() * 5);
  const n = 1 + Math.floor(rng() * 3);
  const xs = [];
  while (xs.length < n) { const x = Math.floor(rng() * L); if (xs.indexOf(x) < 0) xs.push(x); }
  return { L: String(L), moments: xs.map((x) => ({ x: String(x), M: String(3 + Math.floor(rng() * 6)), sign: rng() < 0.5 ? "pos" : "neg" })) };
}

/* Sửa thêm (40 % số đề): vài ô thành số lẻ. Trả về danh sách sửa để trình duyệt làm lại đúng như vậy. */
function suaLe(R, de, ten) {
  const sua = [];
  const L = docSo(de.L);
  const rows = de[ten];
  if (R.xs(0.4)) { const L2 = Math.round((L + (R.u() - 0.5)) * 10) / 10; if (L2 > Math.max(...rows.map((r) => docSo(r.x))) + 0.2) { de.L = viet(L2); sua.push({ o: "L", v: de.L }); } }
  rows.forEach((r, i) => {
    if (R.xs(0.35)) {
      const k = ten === "loads" ? "P" : "M";
      r[k] = viet(Math.max(0.05, docSo(r[k]) + Math.round((R.u() * 2 - 1) * 250) / 100), 2); sua.push({ o: k, i, v: r[k] });
    }
    if (R.xs(0.25) && docSo(r.x) > 0) {
      const x = Math.round((docSo(r.x) + (R.u() - 0.5) * 0.6) * 100) / 100;
      if (x > 0 && x < docSo(de.L) - 0.05 && !rows.some((o, j) => j !== i && Math.abs(docSo(o.x) - x) < 1e-9)) { r.x = viet(x, 2); sua.push({ o: "x", i, v: r.x }); }
    }
  });
  return sua;
}

// deNut: đề mà nút "Đề ngẫu nhiên" của trang vừa điền (tầng trình duyệt); không có thì mô phỏng nút (tầng tính toán)
export function deKeoNen(seed, deNut) {
  const R = cong(mulberry32(hatGiong("keo-nen", seed)));
  const de = deNut ? JSON.parse(JSON.stringify(deNut)) : nutNgauNhienKN(mulberry32(hatGiong("keo-nen-nut", seed)));
  const sua = R.xs(0.4) ? suaLe(R, de, "loads") : [];
  const L = docSo(de.L);
  // Tiết diện: F ban đầu và 0–2 điểm đổi tiết diện; [σ]; E; chọn kích thước
  const dep = R.xs(0.7);
  const Fv = () => dep ? R.chon([2, 3, 4, 5, 6, 8, 10, 12, 15, 20]) : R.so(50, 2500) / 100;
  const nDoi = R.chon([0, 0, 1, 1, 2]);
  const doi = [];
  for (let k = 0; k < nDoi; k++) {
    const x = dep ? R.so(1, Math.max(1, Math.floor(L) - 1)) - (R.xs(0.3) ? 0.5 : 0) : Math.round((0.2 + R.u() * (L - 0.4)) * 100) / 100;
    if (x > 0.05 && x < L - 0.05 && !doi.some((c) => Math.abs(docSo(c.x) - x) < 1e-9)) doi.push({ x: viet(x, 2), F: viet(Fv(), 2) });
  }
  return {
    de, sua,
    F0: viet(Fv(), 2), doi,
    sigmaCP: viet(dep ? R.chon([10, 12, 14, 16, 20]) : R.so(80, 250) / 10, 2),
    E: R.xs(0.7) ? "20000" : R.chon(["21000", "7000", "10000", "1000", "19600"]),
    hinh: R.chon(["tron", "vuong", "chu-nhat"]),
  };
}

export function deXoan(seed, deNut) {
  const R = cong(mulberry32(hatGiong("xoan", seed)));
  const de = deNut ? JSON.parse(JSON.stringify(deNut)) : nutNgauNhienXO(mulberry32(hatGiong("xoan-nut", seed)));
  const sua = R.xs(0.4) ? suaLe(R, de, "moments") : [];
  const L = docSo(de.L);
  const donViM = R.xs(0.3) ? "Nm" : "kNm";
  const donViD = R.xs(0.3) ? "mm" : "cm";
  const dep = R.xs(0.7);
  const tietDien = () => {
    const rong = R.xs(0.4);
    let D = dep ? R.chon([5, 6, 7, 7.5, 8, 9, 10, 12]) : R.so(40, 140) / 10;
    let d = rong ? Math.round(D * R.chon([0.5, 0.6, 0.7, 0.75, 0.8]) * 10) / 10 : 0;
    if (donViD === "mm") { D *= 10; d *= 10; }
    return rong ? { kind: "rong", D: viet(D, 2), d: viet(d, 2) } : { kind: "dac", D: viet(D, 2), d: "" };
  };
  const s0 = tietDien();
  const doi = [];
  const nDoi = R.chon([0, 0, 0, 1, 1, 2]);
  for (let k = 0; k < nDoi; k++) {
    const x = dep ? R.so(1, Math.max(1, Math.floor(L) - 1)) : Math.round((0.2 + R.u() * (L - 0.4)) * 100) / 100;
    if (x > 0.05 && x < L - 0.05 && !doi.some((c) => Math.abs(docSo(c.x) - x) < 1e-9)) doi.push({ x: viet(x, 2), ...tietDien() });
  }
  if (donViM === "Nm") de.moments.forEach((m) => { m.M = viet(docSo(m.M) * 1000, 2); });
  return {
    de, sua, donViM, donViD, s0, doi,
    tauCP: viet(dep ? R.chon([4, 6, 8, 10, 12]) : R.so(30, 150) / 10, 2),
    G: R.xs(0.7) ? "8000" : R.chon(["8100", "7900", "2700"]),
    thetaCP: R.chon(["0,25", "0,5", "1", "0,3"]), thetaDonVi: R.xs(0.5) ? "degm" : "radm",
  };
}

/* Đề mẫu cố định (de-mau.json): seed dạng "mau-1"… dùng ở mọi lần chạy (tái hiện các lỗi thầy nêu). */
import { readFileSync } from "node:fs";
let DE_MAU = null;
function deMau(chuong, seed) {
  if (!DE_MAU) DE_MAU = JSON.parse(readFileSync(new URL("./de-mau.json", import.meta.url), "utf8"));
  const d = (DE_MAU[chuong] || {})[seed];
  if (!d) throw new Error("Không có đề mẫu " + chuong + " " + seed);
  const o = JSON.parse(JSON.stringify(d)); delete o._vi_sao;
  return o;
}
export function sinhDe(chuong, seed, deNut) {
  if (typeof seed === "string" && /^mau-/.test(seed)) {
    const d = deMau(chuong, seed);
    if (chuong === "uon" && !d.sec) d.sec = { kind: "rect", b: "10", h: "20" }, d.sigmaCP = d.sigmaCP || "1,6";
    return d;
  }
  if (chuong === "tinh-hoc" || chuong === "uon") {
    const de = deDam(chuong, seed);
    if (chuong === "uon") {
      const R = cong(mulberry32(hatGiong("uon-ben", seed)));
      const k = R.chon(["rect", "rect", "circle", "ring", "box"]);
      const sec = k === "rect" ? { kind: "rect", b: viet(R.so(4, 20), 1), h: viet(R.so(8, 40), 1) }
        : k === "circle" ? { kind: "circle", D: viet(R.so(4, 30), 1) }
        : k === "ring" ? { kind: "ring", D: "20", d: viet(R.so(8, 16), 1) }
        : { kind: "box", b1: "20", h1: "30", b2: viet(R.so(8, 16), 1), h2: viet(R.so(12, 26), 1) };
      return { de, sec, sigmaCP: viet(R.chon([1, 1.6, 2, 3, 12, 14, 16]), 2) };
    }
    return { de };
  }
  return chuong === "keo-nen" ? deKeoNen(seed, deNut) : deXoan(seed, deNut);
}
