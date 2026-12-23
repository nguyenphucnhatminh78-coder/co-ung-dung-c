/* Đối chiếu ĐỘC LẬP đáp án các bài tập tự luyện mà website chấm (chạy: node tests/doi-chieu-doc-lap.test.js)
 *
 * Mục đích: giải lại từng bài bằng phương trình cơ học viết riêng trong file này (KHÔNG gọi solve/build của website
 * để lấy số đối chiếu), rồi so với đáp án website đang chấm (q.answer, q.alt) và với đáp số in trong giáo trình.
 *  - Tĩnh học 4 bài: EXERCISES (js/bai-toan.js)
 *  - Kéo – nén 7 bài: EXERCISES_KN (js/keo-nen.js)
 *  - Xoắn 9 bài: EXERCISES_XO + handExercisesXO (js/xoan.js)
 *  - Uốn 14 bài: EXERCISES_UON (js/uon.js)
 * Website chỉ được dùng để: (1) đọc dữ liệu đề (các object thuần), (2) lấy đáp án website cần kiểm tra.
 *
 * Đơn vị: kN, cm, kN·cm (mômen kN·m nhân 100 khi tính ứng suất), chiều dài trên website nhập theo m.
 * Dung sai so sánh website ↔ độc lập: 1e-5 tương đối (hoặc 1e-9 tuyệt đối khi gần 0).
 * Lý do 1e-5: Kéo – nén Bài 2b, 4b website dùng F = 3,1416 cm² (π·2²/4 làm tròn 4 chữ số), bản độc lập dùng π·d²/4;
 * hai cách lệch 2,3·10⁻⁶ tương đối, nhỏ hơn rất nhiều dung sai chấm (4%) và không đổi kết luận.
 * Thoát mã 1 nếu có câu nào lệch.
 *
 * Tùy chọn: --md <đường dẫn>  ghi thêm bảng Markdown kết quả (kèm các tính toán bổ sung).
 */
"use strict";

var path = require("path");
var fs = require("fs");

// Giả lập document/window tối thiểu để nạp module trình duyệt trong Node (module chỉ gắn init vào DOM)
if (typeof global.document === "undefined") {
  global.document = { addEventListener: function () {}, readyState: "loading", querySelector: function () { return null; },
    querySelectorAll: function () { return []; }, getElementById: function () { return null; } };
}
if (typeof global.window === "undefined") global.window = { addEventListener: function () {} };

var ROOT = path.join(__dirname, "..");
var TH = require(path.join(ROOT, "js", "bai-toan.js"));
var KN = require(path.join(ROOT, "js", "keo-nen.js"));
var XO = require(path.join(ROOT, "js", "xoan.js"));
var UON = require(path.join(ROOT, "js", "uon.js"));

/* ===================== Đáp số giáo trình (Giáo trình Cơ học ứng dụng 2025) =====================
 * Chép từ bảng đáp số đã trích của giáo trình. sign: false nghĩa là giáo trình chỉ ghi độ lớn (so sánh trị tuyệt đối).
 * Ví dụ 1 Tĩnh học: giáo trình ghi theo N (đổi ×0,001 sang kN). */
var BOOK = {
  "tinh-hoc|Ví dụ 1 (Hình 4.4)": { unit: 0.001, v: { XA: 0, YA: 2492, YC: 2688 } },
  "tinh-hoc|Ví dụ 2 (Hình 4.5)": { v: { XA: -2 * Math.sqrt(3), YA: 3, YB: 5 }, exact: { XA: true } },
  "tinh-hoc|Ví dụ 4 (Hình 4.7)": { v: { XA: 0, YA: 4, YC: 0 } },
  "tinh-hoc|Ví dụ 5 (Hình 4.8)": { v: { XA: -10, YA: 37.32, mA: 65.32 } },
  "keo-nen|Bài 1 (Hình 7.15)": { v: { ket_luan: "ok", dL: 0.03 } },
  "keo-nen|Bài 2 (Hình 7.16)": { v: { dmin: 1.6, dL: 0.0083 } },
  "keo-nen|Bài 3 (Hình 7.17)": { v: { ket_luan: "ok", dL: 0.0173 } },
  "keo-nen|Bài 4 (Hình 7.18)": { v: { dmin: 1.95, dL: -0.00223 } },
  "keo-nen|Bài 5 (Hình 7.19)": { v: { ket_luan: "ok", dL: 0.0023 } },
  "keo-nen|Bài 6 (Hình 7.20)": { v: { ket_luan: "ok", dL: 0.0175 } },
  "keo-nen|Bài 6' (Hình 7.21)": { v: { ket_luan: "fail", dL: -0.016 } },
  "xoan|Bài 2 (Hình 8.21)": { v: { theta: 0.03, ket_luan_cung: "ok", dmin: 9.41 } },
  "xoan|Bài 3 (Hình 8.22)": { v: { phi: -0.0084, Dmin: 7.83, dmin: 3.914 } },
  "xoan|Bài 4 (Hình 8.23)": { v: { ket_luan: "ok", phi: -0.003 } },
  "xoan|Bài 5 (Hình 8.24)": { v: { ket_luan: "ok", phi: -0.0109 } },
  "xoan|Bài 6 (Hình 8.25)": { v: { ket_luan: "ok", phi: 0.00238 } },
  "xoan|Bài 7 (Hình 8.26)": { v: { ket_luan: "ok", phi: 0.024 }, note: { phi: "giáo trình in “0024 rad”" } },
  "xoan|Bài 8 (Hình 8.27)": { v: { Mzmax_kNmm: 6.144, phiAB: 0.0375 } },
  "xoan|Bài 9 (Hình 8.28)": { v: { tau: 38.4 } },
  "xoan|Bài 11 (Hình 8.30)": { v: { dmin: 9.09 } },
  "uon|Bài 1a (Hình 6.18a)": { sign: false, v: { YA: 10, YC: 20 } },
  "uon|Bài 1b (Hình 6.18b)": { sign: false, v: { YA: 13.3, YC: 23.3 } },
  "uon|Bài 1d (Hình 6.18d)": { sign: false, v: { YA: 30, YC: 40 } },
  "uon|Bài 1e (Hình 6.18e)": { sign: false, v: { YB: 15, YD: 25 } },
  "uon|Bài 1f (Hình 6.18f)": { sign: false, v: { YB: 75, YC: 85 } },
  "uon|Bài 2 (Hình 6.19)": { v: { YA: 5, YC: 35, hmin: 11.2, bmin: 7.5 } },
  "uon|Bài 3 (Hình 6.20)": { sign: false, v: { YA: 31, YC: 49, Dmin: 12.9 } },
  "uon|Bài 4 (Hình 6.21)": { sign: false, v: { YA: 10, YC: 30, ket_luan: "ok" } },
  "uon|Bài 5 (Hình 6.22)": { v: { YA: 5, YD: 35 } },
  "uon|Bài 6 (Hình 6.23)": { v: { YA: 13, YC: 21 } },
  "uon|Bài 7 (Hình 6.24)": { sign: false, v: { YD: 18, mD: 63 } },
  "uon|Bài 8 (Hình 6.25)": { sign: false, v: { YB: 32, YD: 4 } },
  "uon|Bài 9 (Hình 6.26)": { sign: false, v: { YC: 10, mC: 6 } },
  "uon|Bài 10 (Hình 6.27)": { v: { YB: 30, YE: 20, ket_luan: "ok" } }
};

/* ===================== Tiện ích ===================== */
function num(s) { return Number(String(s).trim().replace(",", ".")); }
function strip(s) { return String(s === undefined ? "" : s).replace(/<[^>]+>/g, "").replace(/&gt;/g, ">").replace(/&lt;/g, "<").trim(); }
function leq(a, b) { return a <= b * (1 + 1e-12); }   // điều kiện bền/cứng: σ ≤ [σ] (cho phép sai số máy)
var LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
function uniqSorted(xs) {
  var out = [];
  xs.slice().sort(function (a, b) { return a - b; }).forEach(function (x) {
    if (!out.length || Math.abs(out[out.length - 1] - x) > 1e-9) out.push(x);
  });
  return out;
}

/* ===================== 1. TĨNH HỌC (và phản lực của Uốn) =====================
 * Hệ lực phẳng: ΣX = 0, ΣY = 0, Σm = 0, mômen ngược chiều kim đồng hồ (+).
 * Lực xiên góc α so với phương ngang: Fx = ±P·cosα, Fy = ±P·sinα.
 * Lực phân bố đều q trên [a, b]: hợp lực q·(b − a) đặt tại giữa đoạn. */
var DIRS = { down: [0, -1], up: [0, 1], dr: [1, -1], dl: [-1, -1], ur: [1, 1], ul: [-1, 1] };

// Đổi tải đề thành: lực tập trung {x, Fx, Fy}, ngẫu lực {x, C (ngược KĐH +)}, phân bố {a, b, w (lên +)}
function parseLoads(loads) {
  var F = [], C = [], Q = [];
  loads.forEach(function (ld) {
    var x = num(ld.x), v = num(ld.val);
    if (ld.kind === "P") {
      var d = DIRS[ld.dir];
      if (!d) throw new Error("chiều lực lạ " + ld.dir);
      if (ld.ang !== undefined && ld.ang !== "" && d[0] !== 0) {
        var a = num(ld.ang) * Math.PI / 180;
        F.push({ x: x, Fx: d[0] * v * Math.cos(a), Fy: d[1] * v * Math.sin(a) });
      } else {
        F.push({ x: x, Fx: 0, Fy: d[1] * v });
      }
    } else if (ld.kind === "m") {
      C.push({ x: x, C: ld.dir === "ccw" ? v : -v });
    } else if (ld.kind === "q") {
      Q.push({ a: x, b: num(ld.x2), w: ld.dir === "up" ? v : -v });
    } else throw new Error("loại tải lạ " + ld.kind);
  });
  return { F: F, C: C, Q: Q };
}

// Giải phản lực. Trả về danh sách phản lực {name, kind: X|Y|C, x, value}
function solveReactions(data, names) {
  var L = num(data.L), S = data.support, ld = parseLoads(data.loads);
  // Tổng các ngoại lực chủ động (q thay bằng hợp lực ở giữa đoạn)
  var sumX = 0, sumY = 0;
  function sumM(x0) {  // Σ mômen của tải chủ động đối với điểm x0 (ngược KĐH +): m = (x − x0)·Fy; Fx nằm trên trục dầm nên cánh tay đòn 0
    var m = 0;
    ld.F.forEach(function (f) { m += (f.x - x0) * f.Fy; });
    ld.Q.forEach(function (q) { var R = q.w * (q.b - q.a); m += ((q.a + q.b) / 2 - x0) * R; });
    ld.C.forEach(function (c) { m += c.C; });
    return m;
  }
  ld.F.forEach(function (f) { sumX += f.Fx; sumY += f.Fy; });
  ld.Q.forEach(function (q) { sumY += q.w * (q.b - q.a); });
  var nm = names || {};
  var out;
  if (S.type === "goi") {
    var xp = num(S.pin), xr = num(S.roller);
    var XA = -sumX;                                      // ΣX = 0
    var YB = -sumM(xp) / (xr - xp);                      // Σm tại gối cố định = 0
    var YA = -sumY - YB;                                 // ΣY = 0
    // Kiểm tra Σm tại gối di động = 0
    var chk = sumM(xr) + YA * (xp - xr);
    if (Math.abs(chk) > 1e-9 * Math.max(1, Math.abs(sumM(xr)))) throw new Error("kiểm tra Σm tại gối di động không bằng 0");
    out = [{ name: "X" + nm.pin, kind: "X", x: xp, value: XA }, { name: "Y" + nm.pin, kind: "Y", x: xp, value: YA },
      { name: "Y" + nm.roller, kind: "Y", x: xr, value: YB }];
  } else {
    var x0 = S.type === "ngam-trai" ? 0 : L;
    var Xn = -sumX, Yn = -sumY;
    var mN = -sumM(x0);                                  // Σm tại ngàm = 0 (phản lực Y qua ngàm nên không có mômen)
    out = [{ name: "X" + nm.fix, kind: "X", x: x0, value: Xn }, { name: "Y" + nm.fix, kind: "Y", x: x0, value: Yn },
      { name: "m" + nm.fix, kind: "C", x: x0, value: mN }];
  }
  return { L: L, loads: ld, reactions: out };
}

/* ===================== 2. UỐN: Qy, Mx =====================
 * Đi từ trái sang phải, xét phần dầm bên trái mặt cắt x (đã có phản lực):
 *  Qy(x) = Σ lực đứng bên trái (lên +), kể cả phần q đã qua;
 *  Mx(x) = Σ Fy_i·(x − x_i) + Σ(phần q đã qua: w·ℓ·(x − trọng tâm)) − Σ C_i (ngẫu lực ngược KĐH);
 *  tức là ngẫu lực cùng chiều KĐH làm Mx nhảy lên (+) — đúng quy ước vẽ Mx của giáo trình.
 * Giá trị lấy ở hai bên mỗi điểm đặc biệt và tại điểm Qy = 0 trong đoạn có q (cực trị). */
function beamDiagram(data, sol) {
  var L = sol.L, ld = sol.loads;
  var F = ld.F.slice(), C = ld.C.slice(), Q = ld.Q.slice();
  sol.reactions.forEach(function (r) {
    if (r.kind === "Y") F.push({ x: r.x, Fx: 0, Fy: r.value });
    if (r.kind === "C") C.push({ x: r.x, C: r.value });
  });
  // incl = true: tính cả lực/ngẫu lực đặt đúng tại x (giá trị bên phải điểm)
  function QM(x, incl) {
    var q = 0, m = 0;
    F.forEach(function (f) { if (f.x < x - 1e-12 || (incl && Math.abs(f.x - x) <= 1e-12)) { q += f.Fy; m += f.Fy * (x - f.x); } });
    C.forEach(function (c) { if (c.x < x - 1e-12 || (incl && Math.abs(c.x - x) <= 1e-12)) m -= c.C; });
    Q.forEach(function (d) {
      var e = Math.min(x, d.b);
      if (e > d.a) { var R = d.w * (e - d.a); q += R; m += R * (x - (d.a + e) / 2); }
    });
    return { Q: q, M: m };
  }
  var xs = [0, L];
  F.forEach(function (f) { xs.push(f.x); });
  C.forEach(function (c) { xs.push(c.x); });
  Q.forEach(function (d) { xs.push(d.a, d.b); });
  if (data.support.type === "goi") xs.push(num(data.support.pin), num(data.support.roller));
  xs = uniqSorted(xs);
  var vals = [];
  xs.forEach(function (x, i) {
    if (i > 0) vals.push({ x: x, side: "trái", v: QM(x, false) });
    if (i < xs.length - 1) vals.push({ x: x, side: "phải", v: QM(x, true) });
  });
  // Cực trị trong đoạn có q: Qy tuyến tính, tìm Qy = 0
  for (var i = 0; i < xs.length - 1; i++) {
    var a = xs[i], b = xs[i + 1];
    var w = 0;
    Q.forEach(function (d) { if (d.a <= a + 1e-12 && d.b >= b - 1e-12) w += d.w; });
    if (Math.abs(w) < 1e-12) continue;
    var Qa = QM(a, true).Q;
    var x0 = a - Qa / w;
    if (x0 > a + 1e-9 && x0 < b - 1e-9) vals.push({ x: x0, side: "cực trị", v: QM(x0, true) });
  }
  var Mmax = 0;
  vals.forEach(function (p) { Mmax = Math.max(Mmax, Math.abs(p.v.M)); });
  // Kiểm tra: biểu đồ khởi đầu tại trục thì kết thúc tại trục (Qy, Mx tại x = L+ bằng 0)
  var end = QM(L, true);
  if (Math.abs(end.Q) > 1e-8 || Math.abs(end.M) > 1e-8) throw new Error("Qy/Mx cuối dầm khác 0: " + JSON.stringify(end));
  return { xs: xs, vals: vals, Mmax: Mmax };
}

// Tên điểm A, B, C… theo thứ tự từ trái sang phải (hai đầu, gối, điểm đặt tải, hai đầu đoạn q)
function uonNames(data) {
  var xs = [0, num(data.L)];
  if (data.support.type === "goi") xs.push(num(data.support.pin), num(data.support.roller));
  data.loads.forEach(function (ld) { xs.push(num(ld.x)); if (ld.kind === "q") xs.push(num(ld.x2)); });
  xs = uniqSorted(xs);
  function at(x) { for (var i = 0; i < xs.length; i++) if (Math.abs(xs[i] - x) < 1e-9) return LETTERS[i]; return "?"; }
  if (data.support.type === "goi") return { pin: at(num(data.support.pin)), roller: at(num(data.support.roller)) };
  return { fix: data.support.type === "ngam-trai" ? "A" : at(num(data.L)) };
}

// Mômen chống uốn Wx (cm³) theo giáo trình, và giá trị chính xác có π (tham khảo)
function Wx(sec) {
  if (sec.kind === "rect") { var b = num(sec.b), h = num(sec.h); return { W: b * h * h / 6 }; }
  if (sec.kind === "circle") { var D = num(sec.D); return { W: 0.1 * D * D * D, Wpi: Math.PI * D * D * D / 32 }; }
  if (sec.kind === "ring") {
    var D2 = num(sec.D), eta = num(sec.d) / D2, k = 1 - Math.pow(eta, 4);
    return { W: 0.1 * Math.pow(D2, 3) * k, Wpi: Math.PI * Math.pow(D2, 3) / 32 * k };
  }
  if (sec.kind === "box") {   // chữ nhật rỗng: Jx = (b1h1³ − b2h2³)/12, Wx = Jx/(h1/2)
    var b1 = num(sec.b1), h1 = num(sec.h1), b2 = num(sec.b2), h2 = num(sec.h2);
    return { W: (b1 * Math.pow(h1, 3) - b2 * Math.pow(h2, 3)) / (6 * h1) };
  }
  throw new Error("mặt cắt lạ " + sec.kind);
}

/* ===================== 3. KÉO – NÉN =====================
 * Thanh đứng, đầu tự do A (x = 0), ngàm ở đầu kia (x = L). Phương pháp mặt cắt, giữ phần chứa đầu tự do:
 * Nz trên một đoạn = tổng đại số các lực từ đầu tự do đến đoạn đó (kéo +, nén −).
 * σz = Nz/F (F của đúng đoạn đó), ΔL = Σ Nz·ℓ/(E·F), E = 2·10⁴ kN/cm² (đề). */
var E_THEP = 2e4;
function solveKN(ex) {
  var L = num(ex.L);
  var xs = uniqSorted([0, L].concat(ex.loads.map(function (l) { return num(l.x); })));
  var segs = [];
  for (var i = 0; i < xs.length - 1; i++) {
    var a = xs[i], b = xs[i + 1], N = 0;
    ex.loads.forEach(function (l) { if (num(l.x) <= a + 1e-9) N += (l.sign === "keo" ? 1 : -1) * num(l.P); });
    segs.push({ name: LETTERS[i] + LETTERS[i + 1], a: a, b: b, len: (b - a) * 100, N: N });
  }
  // Kiểm tra chiều dài đoạn khớp với đề (cm)
  segs.forEach(function (s, i) { if (Math.abs(s.len - ex.lens[i]) > 1e-6) throw new Error(ex.title + ": chiều dài đoạn " + s.name + " lệch đề"); });
  var Nmax = 0;
  segs.forEach(function (s) { Nmax = Math.max(Nmax, Math.abs(s.N)); });
  var allow = num(ex.allow);
  var res = { segs: segs, Nmax: Nmax, allow: allow, name: LETTERS[0] + LETTERS[xs.length - 1] };
  if (ex.ask === "dmin") {
    res.dmin = Math.sqrt(4 * Nmax / (Math.PI * allow));   // F ≥ |Nz|max/[σ], F = πd²/4
    var Fd = Math.PI * ex.dChosen * ex.dChosen / 4;         // đường kính chọn (đề chỉ cho d, F = πd²/4)
    segs.forEach(function (s) { s.F = Fd; });
  } else {
    // Diện tích cho trong đề: F0 rồi đổi tại các vị trí changes
    segs.forEach(function (s) {
      var F = num(ex.F0);
      (ex.changes || []).forEach(function (c) { if (s.a >= num(c.x) - 1e-9) F = num(c.F); });
      s.F = F;
    });
  }
  var smax = 0, dL = 0;
  segs.forEach(function (s) { s.sig = s.N / s.F; smax = Math.max(smax, Math.abs(s.sig)); s.dL = s.N * s.len / (E_THEP * s.F); dL += s.dL; });
  res.sigMax = smax; res.ok = leq(smax, allow); res.dL = dL;
  return res;
}

/* ===================== 4. XOẮN =====================
 * Trục: đầu tự do A bên trái, ngàm ở đầu phải. Mz trên một đoạn = tổng đại số mômen ngoài từ A đến đoạn đó
 * (quy ước website: mũi tên ở mặt trước hướng lên ↑ là (+)). Đơn vị: Mz kN·m → ×100 kN·cm.
 * Giáo trình: Wo ≈ 0,2D³(1 − η⁴), Jρ ≈ 0,1D⁴(1 − η⁴); chính xác: Wo = πD³/16·(1 − η⁴), Jρ = πD⁴/32·(1 − η⁴).
 * τ = |Mz|/Wo; φ = Σ Mz·ℓ/(G·Jρ) giữ dấu; θ = |Mz|/(G·Jρ) (rad/cm ×100 → rad/m). */
function shaftGeo(kind, Ds, ds) {
  var D = num(Ds), eta = kind === "rong" ? num(ds) / D : 0, k = 1 - Math.pow(eta, 4);
  return { D: D, eta: eta, W: 0.2 * Math.pow(D, 3) * k, J: 0.1 * Math.pow(D, 4) * k,
    Wpi: Math.PI * Math.pow(D, 3) / 16 * k, Jpi: Math.PI * Math.pow(D, 4) / 32 * k };
}
function solveXO(ex) {
  var L = num(ex.L), G = num(ex.G);
  var xs = uniqSorted([0, L].concat(ex.moments.map(function (m) { return num(m.x); })));
  var segs = [];
  for (var i = 0; i < xs.length - 1; i++) {
    var a = xs[i], b = xs[i + 1], M = 0;
    ex.moments.forEach(function (m) { if (num(m.x) <= a + 1e-9) M += (m.sign === "pos" ? 1 : -1) * num(m.M); });
    var s0 = ex.s0, g = shaftGeo(s0.kind, s0.D, s0.d);
    (ex.changes || []).forEach(function (c) { if (a >= num(c.x) - 1e-9) g = shaftGeo(c.kind, c.D, c.d); });
    segs.push({ name: LETTERS[i] + LETTERS[i + 1], len: (b - a) * 100, Mz: M, g: g });
  }
  segs.forEach(function (s, i) { if (ex.lens && Math.abs(s.len - ex.lens[i]) > 1e-6) throw new Error(ex.title + ": chiều dài đoạn " + s.name + " lệch đề"); });
  var res = { segs: segs, allow: num(ex.allow), tau: 0, tauPi: 0, phi: 0, phiPi: 0, theta: 0, thetaPi: 0, Mmax: 0 };
  segs.forEach(function (s) {
    var Mc = s.Mz * 100;
    res.Mmax = Math.max(res.Mmax, Math.abs(s.Mz));
    res.tau = Math.max(res.tau, Math.abs(Mc) / s.g.W);
    res.tauPi = Math.max(res.tauPi, Math.abs(Mc) / s.g.Wpi);
    res.phi += Mc * s.len / (G * s.g.J);
    res.phiPi += Mc * s.len / (G * s.g.Jpi);
    res.theta = Math.max(res.theta, Math.abs(Mc) / (G * s.g.J) * 100);       // rad/m
    res.thetaPi = Math.max(res.thetaPi, Math.abs(Mc) / (G * s.g.Jpi) * 100);
  });
  res.ok = leq(res.tau, res.allow); res.okPi = leq(res.tauPi, res.allow);
  if (ex.allowTh) { res.okTh = leq(res.theta, num(ex.allowTh)); res.okThPi = leq(res.thetaPi, num(ex.allowTh)); }
  return res;
}

/* ===================== Bảng câu hỏi độc lập cho từng bài =====================
 * Mỗi mục: { key, label, v (đáp án độc lập), alt (các đáp án chấp nhận thêm, nếu có), kind: "num" | "choice", book } */
var rows = [];
var extraMd = [];

function bookOf(chap, title) { return BOOK[chap + "|" + title] || null; }

// So sánh với giáo trình: khớp đúng / chỉ khác do làm tròn (≤ nửa đơn vị chữ số cuối in trong sách) / lệch
function decimalsOf(x) {
  var s = String(x);
  if (/e-/.test(s)) return Number(s.split("e-")[1]) + ((s.split("e-")[0].split(".")[1] || "").length);
  return (s.split(".")[1] || "").length;
}
function cmpBook(v, bk, key) {
  if (!bk || bk.v[key] === undefined) return { text: "—", st: "" };
  var b = bk.v[key];
  if (typeof b === "string") return { text: b === "ok" ? "thỏa" : "không thỏa", st: b === v ? "khớp" : "KHÁC KẾT LUẬN" };
  var unit = bk.unit || 1, bv = b * unit;
  var dec = decimalsOf(b) + Math.round(-Math.log10(unit));
  var useAbs = bk.sign === false;
  var x = useAbs ? Math.abs(v) : v;
  var text = String(Number(bv.toPrecision(12))).replace(".", ",") + (useAbs ? " (độ lớn)" : "");
  if (bk.note && bk.note[key]) text += " [" + bk.note[key] + "]";
  if (Math.abs(x - bv) <= 1e-6 * Math.max(1, Math.abs(bv))) return { text: text, st: "khớp" + (useAbs && v < 0 ? " (sách ghi độ lớn; dấu − là ngược chiều giả định)" : "") };
  if (bk.exact && bk.exact[key]) return { text: text, st: "LỆCH" };
  var half = 0.5 * Math.pow(10, -dec);
  if (Math.abs(x - bv) <= half + 1e-12) return { text: text, st: "khớp sau làm tròn" + (useAbs && v < 0 ? " (sách ghi độ lớn)" : "") };
  // Sách có thể cắt bớt (không làm tròn) với số "≥": thử cắt bớt
  var trunc = Math.floor(Math.abs(x) * Math.pow(10, dec) + 1e-9) / Math.pow(10, dec) * (x < 0 ? -1 : 1);
  if (Math.abs(trunc - bv) <= 1e-9) return { text: text, st: "sách cắt bớt chữ số (không làm tròn)" };
  if (!useAbs && Math.abs(Math.abs(x) - Math.abs(bv)) <= half + 1e-12) return { text: text, st: "LỆCH DẤU so với sách" };
  return { text: text, st: "LỆCH (" + ((x - bv) / Math.abs(bv || 1) * 100).toFixed(2) + "%)" };
}

/* ---- Tĩnh học ---- */
function indepTinhHoc(ex) {
  var n = ex.data.names || {};
  var names = ex.data.support.type === "goi" ? { pin: n.pin || "A", roller: n.roller || "B" } : { fix: n.fix || "A" };
  var sol = solveReactions(ex.data, names);
  var bk = bookOf("tinh-hoc", ex.title);
  return sol.reactions.map(function (r) {
    return { key: r.name, label: r.name, v: r.value, kind: "num", bookKey: r.name, bk: bk };
  });
}

/* ---- Kéo – nén ---- */
function indepKN(ex) {
  var r = solveKN(ex), bk = bookOf("keo-nen", ex.title);
  var pts = uniqSorted([0, num(ex.L)].concat(ex.loads.map(function (l) { return num(l.x); })));
  var out = ex.loads.map(function (l, i) {
    var at = LETTERS[pts.findIndex(function (x) { return Math.abs(x - num(l.x)) < 1e-9; })];
    return { key: "sign:" + i, label: "dấu P" + (i + 1) + " tại " + at, v: l.sign, kind: "choice", note: "dữ liệu đề (đọc hình)" };
  });
  r.segs.forEach(function (s) { out.push({ key: "Nz:" + s.name, label: "Nz " + s.name, v: s.N, kind: "num" }); });
  if (ex.ask === "dmin") {
    out.push({ key: "dmin", label: "dmin", v: r.dmin, kind: "num", bk: bk, bookKey: "dmin" });
    out.push({ key: "chon", label: "chọn d (bước 0,1 cm)", v: minStep(function (d) { return leq(4 * r.Nmax / (Math.PI * d * d), r.allow); }, r.dmin), kind: "num", step: 0.1 });
    out.push({ key: "dL", label: "ΔL" + r.name + " (d = " + ex.dChosen + ", F = πd²/4)", v: r.dL, kind: "num", bk: bk, bookKey: "dL" });
  } else {
    out.push({ key: "sig", label: "|σz|max", v: r.sigMax, kind: "num" });
    out.push({ key: "ket_luan", label: "kết luận bền", v: r.ok ? "ok" : "fail", alt: [], kind: "choice", bk: bk, bookKey: "ket_luan" });
    out.push({ key: "dL", label: "ΔL" + r.name, v: r.dL, kind: "num", bk: bk, bookKey: "dL" });
  }
  return out;
}

/* ---- Xoắn (bài dùng công cụ) ---- */
function indepXO(ex) {
  var r = solveXO(ex), bk = bookOf("xoan", ex.title);
  var pts = uniqSorted([0, num(ex.L)].concat(ex.moments.map(function (m) { return num(m.x); })));
  var out = ex.moments.map(function (m, i) {
    var at = LETTERS[pts.findIndex(function (x) { return Math.abs(x - num(m.x)) < 1e-9; })];
    return { key: "sign:" + i, label: "dấu m" + (i + 1) + " tại " + at, v: m.sign, kind: "choice", note: "dữ liệu đề (đọc hình)" };
  });
  r.segs.forEach(function (s) { out.push({ key: "Mz:" + s.name, label: "Mz " + s.name, v: s.Mz, kind: "num" }); });
  if (ex.ask === "stiff") {
    out.push({ key: "theta", label: "θmax (rad/m)", v: r.theta, alt: [r.thetaPi], kind: "num", bk: bk, bookKey: "theta" });
    out.push({ key: "ket_luan_cung", label: "kết luận cứng", v: r.okTh ? "ok" : "fail", alt: r.okTh !== r.okThPi ? [r.okThPi ? "ok" : "fail"] : [], kind: "choice", bk: bk, bookKey: "ket_luan_cung" });
  } else {
    out.push({ key: "tau", label: "τmax", v: r.tau, alt: [r.tauPi], kind: "num" });
    var both = ex.acceptBoth && r.ok !== r.okPi;
    out.push({ key: "ket_luan", label: "kết luận bền", v: r.ok ? "ok" : "fail", alt: both ? [r.okPi ? "ok" : "fail"] : [], kind: "choice", bk: bk, bookKey: "ket_luan" });
    out.push({ key: "phi", label: "φ" + LETTERS[0], v: r.phi, alt: [r.phiPi], kind: "num", bk: bk, bookKey: "phi" });
  }
  return out;
}

/* ---- Xoắn (Bài 8, 9, 11 tính tay): số liệu đọc từ chữ của đề ---- */
function grab(text, re, what) {
  var m = strip(text).match(re);
  if (!m) throw new Error("không đọc được " + what + " trong đề");
  return num(m[1]);
}
function indepXOHand(h) {
  var bk = bookOf("xoan", h.title);
  if (/Bài 8/.test(h.title)) {
    var d = grab(h.text, /d = (\d+(?:,\d+)?) mm/, "d") / 10, L = grab(h.text, /L = (\d+(?:,\d+)?) mm/, "L") / 10;
    var tau = grab(h.text, /\[τ\] = (\d+(?:,\d+)?) kN/, "[τ]"), G = 8e3;
    var W = 0.2 * d * d * d, J = 0.1 * Math.pow(d, 4);
    var Mz = tau * W;                                   // kN·cm, Mz ≤ [τ]·Wo
    var Mpi = tau * Math.PI * d * d * d / 16;
    var phi = Mz * L / (G * J);                         // rad
    return [{ key: "Mzmax", label: "Mz,max (kN·mm)", v: Mz * 10, alt: [Mpi * 10], kind: "num", bk: bk, bookKey: "Mzmax_kNmm" },
      { key: "phiAB", label: "φAB", v: phi, kind: "num", bk: bk, bookKey: "phiAB",
        note: "chính xác có π cũng ra cùng số: φ = [τ]·L/(G·R)" }];
  }
  if (/Bài 9/.test(h.title)) {
    var Wt = grab(h.text, /W = (\d+(?:,\d+)?) kN/, "W"), b = grab(h.text, /b = (\d+(?:,\d+)?) cm/, "b"), d9 = grab(h.text, /d = (\d+(?:,\d+)?) cm/, "d");
    var M9 = Wt * b;                                    // kN·cm
    return [{ key: "Mz", label: "Mz = W·b (kN·cm)", v: M9, kind: "num" },
      { key: "tau", label: "τmax", v: M9 / (0.2 * Math.pow(d9, 3)), alt: [M9 / (Math.PI * Math.pow(d9, 3) / 16)], kind: "num", bk: bk, bookKey: "tau" }];
  }
  if (/Bài 11/.test(h.title)) {
    // Mômen ngoài tại A, B, C (data); D là mômen phản lực khép kín. Đi từ A, cộng dồn.
    var Mz11 = 0, Mmax = 0;
    h.data.moments.forEach(function (m) { Mz11 += (m.sign === "pos" ? 1 : -1) * num(m.M); Mmax = Math.max(Mmax, Math.abs(Mz11)); });
    var allow = num(h.data.allow);
    var dmin = Math.cbrt(Mmax * 100 / (0.2 * allow)), dpi = Math.cbrt(16 * Mmax * 100 / (Math.PI * allow));
    // Kiểm: mômen còn lại ở D phải bằng 7 kN·m như đề (hệ tự cân bằng)
    if (Math.abs(Math.abs(Mz11) - 7) > 1e-9) throw new Error("Bài 11: mômen khép kín ở D không bằng 7 kN·m");
    return [{ key: "Mmax", label: "|Mz|max (kN·m)", v: Mmax, kind: "num" },
      { key: "dmin", label: "dmin", v: dmin, alt: [dpi], kind: "num", bk: bk, bookKey: "dmin" },
      { key: "chon", label: "chọn d (bước 0,1 cm)", v: minStep(function (d) { return leq(Mmax * 100 / (0.2 * d * d * d), allow); }, dmin), kind: "num", step: 0.1 }];
  }
  throw new Error("bài tính tay lạ " + h.title);
}

/* ---- Uốn ---- */
function indepUon(ex) {
  var names = uonNames(ex.data);
  var sol = solveReactions(ex.data, names);
  var dg = beamDiagram(ex.data, sol);
  var bk = bookOf("uon", ex.title);
  var out = [];
  sol.reactions.forEach(function (r) {
    if (r.kind === "X") {   // XA = 0 vì không có lực ngang: kiểm tra riêng, website không hỏi
      if (Math.abs(r.value) > 1e-12) throw new Error(ex.title + ": X khác 0");
      return;
    }
    out.push({ key: r.name, label: r.name, v: r.value, kind: "num", bk: bk, bookKey: r.name });
  });
  out.push({ key: "Mmax", label: "|Mx|max", v: dg.Mmax, kind: "num" });
  var allow = ex.allow ? num(ex.allow) : null, Mcm = dg.Mmax * 100;
  if (ex.check) {
    var g = Wx(ex.check.sec);
    var s = Mcm / g.W, alt = [];
    if (g.Wpi !== undefined) alt.push(Mcm / g.Wpi);
    if (ex.check.altSec) alt.push(Mcm / Wx(ex.check.altSec).W);
    out.push({ key: "sigma", label: "σmax", v: s, alt: alt, kind: "num" });
    var ok = leq(s, allow), okPi = g.Wpi !== undefined ? leq(Mcm / g.Wpi, allow) : ok;
    out.push({ key: "ket_luan", label: "kết luận bền", v: ok ? "ok" : "fail", alt: ex.acceptBoth && ok !== okPi ? [okPi ? "ok" : "fail"] : [], kind: "choice", bk: bk, bookKey: "ket_luan" });
  } else if (ex.size) {
    var Wmin = Mcm / allow;                               // Wx ≥ |Mx|max/[σ]
    if (ex.size.kind === "rect") {
      var k = ex.size.k;                                  // h = k·b → Wx = b·(k·b)²/6 = k²b³/6
      var bmin = Math.cbrt(6 * Wmin / (k * k));
      out.push({ key: "hmin", label: "hmin (h = " + k + "·b)", v: k * bmin, kind: "num", bk: bk, bookKey: "hmin" });
      out.push({ key: "bmin", label: "bmin", v: bmin, kind: "num", bk: bk, bookKey: "bmin" });
      out.push({ key: "chon", label: "chọn h, b = h/" + k + " (bước 0,1 cm)", v: minStep(function (h) { return leq(Wmin, (h / k) * h * h / 6); }, k * bmin), kind: "num", step: 0.1 });
    } else {
      var kk = ex.size.kind === "ring" ? 1 - Math.pow(ex.size.eta, 4) : 1;
      out.push({ key: "Dmin", label: "Dmin", v: Math.cbrt(Wmin / (0.1 * kk)), alt: [Math.cbrt(32 * Wmin / (Math.PI * kk))], kind: "num", bk: bk, bookKey: "Dmin" });
      out.push({ key: "chon", label: "chọn D (bước 0,1 cm)", v: minStep(function (D) { return leq(Wmin, 0.1 * kk * D * D * D); }, Math.cbrt(Wmin / (0.1 * kk))), kind: "num", step: 0.1 });
    }
  }
  return { list: out, dg: dg, sol: sol };
}

/* Kích thước chọn (hiệu chỉnh D7 23/12): số nhỏ nhất trên lưới 0,1 cm thỏa điều kiện bền (tính độc lập) */
function minStep(okF, start) {
  var r1 = function (x) { return Math.round(x * 10) / 10; };
  var v = r1(Math.ceil(start * 10 - 1e-9) / 10);
  while (!okF(v)) v = r1(v + 0.1);
  while (okF(r1(v - 0.1))) v = r1(v - 0.1);
  return v;
}

/* ===================== Ánh xạ câu hỏi website → khóa độc lập ===================== */
function keyOfLabel(chap, label) {
  var m;
  if ((m = label.match(/^Nhìn hình: (?:lực|mômen) [Pm](.)/))) return "sign:" + ("₁₂₃₄₅₆".indexOf(m[1]));
  if ((m = label.match(/^Nz đoạn (\w+)/))) return "Nz:" + m[1];
  if ((m = label.match(/^Mz đoạn (\w+)/))) return "Mz:" + m[1];
  if (/^\|σz\|max/.test(label)) return "sig";
  if (/^Kết luận kiểm tra bền/.test(label)) return "ket_luan";
  if (/^Kết luận kiểm tra cứng/.test(label)) return "ket_luan_cung";
  if (/^ΔL/.test(label)) return "dL";
  if (/^Đường kính nhỏ nhất dmin/.test(label)) return "dmin";
  if (/^θmax/.test(label)) return "theta";
  if (/^τmax/.test(label)) return "tau";
  if (/^Góc xoắn φ/.test(label)) return "phi";
  if (/^Mz,max/.test(label)) return "Mzmax";
  if (/^φAB/.test(label)) return "phiAB";
  if (/^Mz = W·b/.test(label)) return "Mz";
  if (/^\|Mz\|max/.test(label)) return "Mmax";
  if (/^dmin = ∛/.test(label)) return "dmin";
  if (/^\|Mx\|max/.test(label)) return "Mmax";
  if (/^σmax/.test(label)) return "sigma";
  if (/^hmin/.test(label)) return "hmin";
  if (/^bmin/.test(label)) return "bmin";
  if (/^Dmin/.test(label)) return "Dmin";
  if (/^Chọn [dDh]\b/.test(label)) return "chon";
  if (/^[XYm][A-Z]$/.test(label)) return label;
  return null;
}

/* ===================== So sánh ===================== */
function sameNum(a, b) {
  if (typeof a !== "number" || typeof b !== "number" || !isFinite(a) || !isFinite(b)) return false;
  var d = Math.abs(a - b);
  return d <= 1e-9 || d <= 1e-5 * Math.max(Math.abs(a), Math.abs(b));
}
function fmtN(x) {
  if (typeof x !== "number") return x === "ok" ? "thỏa" : x === "fail" ? "không thỏa" : x === "keo" ? "kéo (+)" : x === "nen" ? "nén (−)" :
    x === "pos" ? "(+)" : x === "neg" ? "(−)" : String(x);
  if (Math.abs(x) < 1e-12) return "0";
  return String(Number(x.toPrecision(10))).replace(".", ",");
}

var fails = 0, perChap = {};
function compare(chap, title, indep, built) {
  perChap[chap] = perChap[chap] || { pass: 0, fail: 0 };
  var used = {};
  (built.questions || []).forEach(function (q) {
    var label = strip(q.label);
    var key = keyOfLabel(chap, label);
    var me = indep.filter(function (r) { return r.key === key; })[0];
    var row = { chap: chap, title: title, q: label, indep: "—", web: fmtN(q.answer), book: "—", bookSt: "", st: "", note: "" };
    if (!me) {
      row.st = "LỆCH (không có lời giải độc lập cho câu này)";
      fails++; perChap[chap].fail++; rows.push(row); return;
    }
    used[key] = true;
    row.indep = fmtN(me.v);
    if (me.note) row.note = me.note;
    var ok;
    if (me.kind === "choice") {
      ok = q.answer === me.v;
      row.st = ok ? "KHỚP" : (/^ket_luan/.test(key) ? "KẾT LUẬN KHÁC" : "LỆCH");
    } else {
      ok = sameNum(me.v, q.answer);
      // Câu chọn kích thước: hàm chấm của website phải nhận số độc lập và loại số nhỏ hơn một bước
      if (ok && q.pick && me.step) {
        var below = Math.round((me.v - me.step) * 10) / 10;
        if (!q.pick.ok(me.v) || q.pick.ok(below)) { ok = false; row.st = "LỆCH (hàm chấm chọn kích thước)"; }
        else row.note = (row.note ? row.note + "; " : "") + "chấm nhận " + fmtN(me.v) + ", loại " + fmtN(below);
      }
      if (ok) row.st = "KHỚP";
      else if (Math.sign(me.v) !== Math.sign(q.answer) && Math.abs(Math.abs(me.v) - Math.abs(q.answer)) <= 1e-6 * Math.abs(me.v)) row.st = "SAI DẤU";
      else row.st = "LỆCH (" + ((q.answer - me.v) / Math.abs(me.v || 1)).toExponential(2) + " tương đối)";
    }
    if (me.bk) { var cb = cmpBook(me.v, me.bk, me.bookKey); row.book = cb.text; row.bookSt = cb.st; }
    if (!ok) fails++;
    perChap[chap][ok ? "pass" : "fail"]++;
    rows.push(row);
    // Đáp án chấp nhận thêm (alt) của website: so với alt độc lập theo thứ tự
    var wAlt = q.alt || [], mAlt = me.alt || [];
    if (wAlt.length || mAlt.length) {
      var n = Math.max(wAlt.length, mAlt.length);
      for (var i = 0; i < n; i++) {
        var a = wAlt[i], b = mAlt[i];
        var okA = me.kind === "choice" ? a === b : sameNum(b, a);
        var r2 = { chap: chap, title: title, q: label + " [đáp án chấp nhận thêm " + (i + 1) + (me.kind === "num" ? (i === 0 && /σmax|τmax|θmax|Dmin|dmin|φ|Mz,max/.test(label) ? ": có π" : ": tròn đặc") : "") + "]",
          indep: b === undefined ? "(không có)" : fmtN(b), web: a === undefined ? "(không có)" : fmtN(a), book: "—", bookSt: "", st: "", note: "" };
        r2.st = okA ? "KHỚP" : (a === undefined || b === undefined ? "LỆCH (thiếu/thừa đáp án chấp nhận)" : (me.kind === "choice" ? "KẾT LUẬN KHÁC" : "LỆCH (" + ((a - b) / Math.abs(b || 1)).toExponential(2) + " tương đối)"));
        if (!okA) fails++;
        perChap[chap][okA ? "pass" : "fail"]++;
        rows.push(r2);
      }
    }
  });
  // Câu độc lập có đáp số giáo trình mà website không hỏi: ghi thông tin (không tính đậu/rớt)
  indep.forEach(function (r) {
    if (used[r.key]) return;
    var cb = r.bk ? cmpBook(r.v, r.bk, r.bookKey) : { text: "—", st: "" };
    rows.push({ chap: chap, title: title, q: r.label + " (website không hỏi)", indep: fmtN(r.v), web: "—", book: cb.text, bookSt: cb.st, st: "THÔNG TIN", note: r.note || "" });
  });
}

/* ===================== Chạy ===================== */
TH.EXERCISES.forEach(function (ex) { compare("Tĩnh học", ex.title, indepTinhHoc(ex), TH.buildExercise(ex)); });
KN.EXERCISES_KN.forEach(function (ex) { compare("Kéo – nén", ex.title, indepKN(ex), KN.buildExerciseKN(ex)); });
XO.EXERCISES_XO.forEach(function (ex) {
  var list = indepXO(ex);
  var r = solveXO(ex), bk = bookOf("xoan", ex.title);
  // Câu giáo trình hỏi nhưng website không hỏi: chọn kích thước (thông tin)
  var Mc = r.Mmax * 100, allow = r.allow;
  if (/Bài 2/.test(ex.title)) list.push({ key: "x_dmin", label: "dmin = ∛(|Mz|max/(0,2[τ]))", v: Math.cbrt(Mc / (0.2 * allow)), kind: "num", bk: bk, bookKey: "dmin" });
  if (/Bài 3/.test(ex.title)) {
    var Dm = Math.cbrt(Mc / (0.2 * allow * (1 - Math.pow(0.5, 4))));   // D = 2d → η = 0,5
    list.push({ key: "x_Dmin", label: "Dmin (D = 2d, η = 0,5)", v: Dm, kind: "num", bk: bk, bookKey: "Dmin" });
    list.push({ key: "x_dmin", label: "dmin = Dmin/2", v: Dm / 2, kind: "num", bk: bk, bookKey: "dmin" });
  }
  compare("Xoắn", ex.title, list, XO.buildExerciseXO(ex));
});
XO.handExercisesXO().forEach(function (h) { compare("Xoắn", h.title, indepXOHand(h), h); });
var uonDiag = {};
UON.EXERCISES_UON.forEach(function (ex) { var u = indepUon(ex); uonDiag[ex.title] = u; compare("Uốn", ex.title, u.list, UON.buildExerciseUon(ex)); });

rows.forEach(function (r) {
  console.log([r.chap, r.title, r.q, r.indep, r.web, r.book + (r.bookSt ? " → " + r.bookSt : ""), r.st + (r.note ? " (" + r.note + ")" : "")].join(" | "));
});
console.log("");
Object.keys(perChap).forEach(function (c) { console.log(c + ": " + perChap[c].pass + " khớp, " + perChap[c].fail + " lệch"); });

/* ===================== Tính bổ sung (ghi vào Markdown) ===================== */
function extras() {
  var L = [];
  function f(x, d) { return x.toFixed(d === undefined ? 4 : d).replace(".", ","); }
  // Xoắn Bài 11
  var M = 1200, t = 8;
  L.push("### Xoắn Bài 11 (Hình 8.30): |Mz|max = 12 kN·m = 1200 kN·cm, [τ] = 8 kN/cm²");
  L.push("");
  L.push("- d_min theo W_o ≈ 0,2d³: ∛(1200/(0,2·8)) = ∛750 = " + f(Math.cbrt(M / (0.2 * t)), 5) + " cm");
  L.push("- d_min theo W_o = πd³/16: ∛(16·1200/(π·8)) = " + f(Math.cbrt(16 * M / (Math.PI * t)), 5) + " cm");
  L.push("");
  L.push("| d (cm) | τmax ≈ 1200/(0,2d³) | so với [τ] = 8 | τmax có π = 16·1200/(πd³) | so với [τ] |");
  L.push("|---|---|---|---|---|");
  [9.08, 9.09, 9.1].forEach(function (d) {
    var a = M / (0.2 * d * d * d), p = 16 * M / (Math.PI * d * d * d);
    L.push("| " + f(d, 2) + " | " + f(a) + " | " + (leq(a, t) ? "thỏa" : "**không thỏa**") + " | " + f(p) + " | " + (leq(p, t) ? "thỏa" : "không thỏa") + " |");
  });
  L.push("");
  // Uốn Bài 3
  var u3 = uonDiag["Bài 3 (Hình 6.20)"], M3 = u3.dg.Mmax * 100, s3 = 14, W3 = M3 / s3;
  L.push("### Uốn Bài 3 (Hình 6.20): |Mx|max = " + f(u3.dg.Mmax, 3) + " kN·m, [σ] = 14 kN/cm², W_x,min = " + f(W3) + " cm³");
  L.push("");
  L.push("- D_min theo W_x ≈ 0,1D³: " + f(Math.cbrt(W3 / 0.1), 5) + " cm");
  L.push("- D_min theo W_x = πD³/32: " + f(Math.cbrt(32 * W3 / Math.PI), 5) + " cm");
  L.push("");
  L.push("| D (cm) | σmax ≈ M/(0,1D³) | so với [σ] = 14 | σmax có π | so với [σ] |");
  L.push("|---|---|---|---|---|");
  [12.88, 12.89, 12.90].forEach(function (D) {
    var a = M3 / (0.1 * D * D * D), p = M3 / (Math.PI * D * D * D / 32);
    L.push("| " + f(D, 2) + " | " + f(a) + " | " + (leq(a, s3) ? "thỏa" : "**không thỏa**") + " | " + f(p) + " | " + (leq(p, s3) ? "thỏa" : "không thỏa") + " |");
  });
  L.push("");
  // Uốn Bài 2
  var u2 = uonDiag["Bài 2 (Hình 6.19)"], M2 = u2.dg.Mmax * 100, s2 = 16, W2 = M2 / s2;
  var b2 = Math.cbrt(6 * W2 / 2.25), h2 = 1.5 * b2;
  L.push("### Uốn Bài 2 (Hình 6.19): chữ nhật h = 1,5b, |Mx|max = " + f(u2.dg.Mmax, 3) + " kN·m, [σ] = 16 kN/cm², W_x,min = " + f(W2) + " cm³");
  L.push("");
  L.push("- Cách hiểu: h = 1,5·b (website: k = 1,5, h = k·b) ⇒ W_x = b·h²/6 = h³/9 = 0,375·b³.");
  L.push("- b_min = ∛(6·W/2,25) = " + f(b2, 5) + " cm; h_min = 1,5·b_min = ∛(9·W) = " + f(h2, 5) + " cm (sách: h ≥ 11,2, b ≥ 7,5).");
  L.push("");
  L.push("| Cách chọn | h (cm) | b (cm) | W_x = b·h²/6 (cm³) | σmax (kN/cm²) | so với [σ] = 16 |");
  L.push("|---|---|---|---|---|---|");
  function rowB(name, h, b) { var W = b * h * h / 6, s = M2 / W; L.push("| " + name + " | " + f(h, 3) + " | " + f(b, 4) + " | " + f(W) + " | " + f(s) + " | " + (leq(s, s2) ? "thỏa" : "**không thỏa**") + " |"); }
  [11.2, 11.3].forEach(function (h) { rowB("b = h/1,5", h, h / 1.5); });
  [11.2, 11.3].forEach(function (h) { rowB("b cố định = 7,5 (số sách)", h, 7.5); });
  [11.2, 11.3].forEach(function (h) { rowB("b cố định = b_min = " + f(b2, 3), h, b2); });
  L.push("");
  // Kéo – nén Bài 2, 4
  function kn(title, Nmax, allow, ds) {
    L.push("### Kéo – nén " + title + ": |Nz|max = " + Nmax + " kN, [σ] = " + allow + " kN/cm²");
    L.push("");
    L.push("- d_min = √(4·|Nz|max/(π[σ])) = " + f(Math.sqrt(4 * Nmax / (Math.PI * allow)), 5) + " cm");
    L.push("");
    L.push("| d (cm) | F = πd²/4 (cm²) | σ = |Nz|max/F (kN/cm²) | so với [σ] |");
    L.push("|---|---|---|---|");
    ds.forEach(function (d) { var F = Math.PI * d * d / 4, s = Nmax / F; L.push("| " + f(d, 2) + " | " + f(F) + " | " + f(s) + " | " + (leq(s, allow) ? "thỏa" : "**không thỏa**") + " |"); });
    L.push("");
  }
  var k2 = solveKN(KN.EXERCISES_KN.filter(function (e) { return /^Bài 2 /.test(e.title); })[0]);
  var k4 = solveKN(KN.EXERCISES_KN.filter(function (e) { return /^Bài 4 /.test(e.title); })[0]);
  kn("Bài 2 (Hình 7.16)", k2.Nmax, k2.allow, [1.59, 1.6]);
  kn("Bài 4 (Hình 7.18)", k4.Nmax, k4.allow, [1.95, 1.96]);
  // Ảnh hưởng của F làm tròn trong dữ liệu đề kéo – nén
  L.push("### Kéo – nén: ảnh hưởng của diện tích F làm tròn trong dữ liệu đề");
  L.push("");
  L.push("| Bài | F trong dữ liệu website | F = πd²/4 chính xác | ΔL theo F dữ liệu | ΔL theo F chính xác | lệch tương đối |");
  L.push("|---|---|---|---|---|---|");
  KN.EXERCISES_KN.forEach(function (ex) {
    var dm = ex.sec.match(/d₁ = (\d+) cm.*d₂ = (\d+) cm/) || ex.sec.match(/d = (\d+) cm/);
    var dch = ex.ask === "dmin" ? [ex.dChosen] : dm ? dm.slice(1).map(Number) : null;
    if (!dch) return;
    var e2 = JSON.parse(JSON.stringify(ex));
    var given = [ex.F0].concat((ex.changes || []).map(function (c) { return c.F; })).join(" / ");
    e2.F0 = String(Math.PI * dch[0] * dch[0] / 4);
    if (dch[1]) e2.changes = [{ x: ex.changes[0].x, F: String(Math.PI * dch[1] * dch[1] / 4) }];
    var e1 = JSON.parse(JSON.stringify(ex)); e1.ask = "check";      // ΔL theo F ghi trong dữ liệu
    var a = solveKN(e1).dL, b = solveKN(Object.assign(e2, { ask: "check" })).dL;
    L.push("| " + ex.title + " | " + given + " | " + dch.map(function (d) { return f(Math.PI * d * d / 4, 6); }).join(" / ") + " | " + a.toPrecision(8) + " | " + b.toPrecision(8) + " | " + ((a - b) / b).toExponential(2) + " |");
  });
  L.push("");
  // Uốn: Qy, Mx tại các điểm đặc biệt (hai bên điểm) và cực trị trong đoạn có q
  L.push("### Uốn: Qy, Mx độc lập tại các điểm đặc biệt (kN, kN·m)");
  L.push("");
  L.push("| Bài | Giá trị (x m, bên: Qy / Mx) | |Mx|max |");
  L.push("|---|---|---|");
  Object.keys(uonDiag).forEach(function (t) {
    var dg = uonDiag[t].dg;
    var s = dg.vals.slice().sort(function (a, b) { return a.x - b.x || (a.side === "trái" ? -1 : 1); }).map(function (p) {
      var nm = LETTERS[dg.xs.findIndex(function (x) { return Math.abs(x - p.x) < 1e-9; })];
      return (p.side === "cực trị" ? "cực trị x = " + f(p.x, 3) : nm + " " + p.side) + ": " + fmtN(Math.abs(p.v.Q) < 1e-12 ? 0 : p.v.Q) + " / " + fmtN(Math.abs(p.v.M) < 1e-12 ? 0 : p.v.M);
    }).join("; ");
    L.push("| " + t + " | " + s + " | " + fmtN(dg.Mmax) + " |");
  });
  L.push("");
  return L.join("\n");
}

var mdArg = process.argv.indexOf("--md");
if (mdArg > 0 && process.argv[mdArg + 1]) {
  var md = [];
  md.push("# Đối chiếu độc lập đáp án bài tập website Cơ ứng dụng C");
  md.push("");
  md.push("Tạo bởi `node tests/doi-chieu-doc-lap.test.js --md …` ngày " + new Date().toISOString().slice(0, 10) + ". " +
    "Cột **Độc lập** do file kiểm thử tự giải bằng phương trình cơ học (không gọi hàm giải của website). " +
    "Cột **Website** là `answer` (hoặc `alt`) mà website đang chấm. Cột **Giáo trình** là đáp số in trong giáo trình (đã làm tròn). " +
    "Dung sai website ↔ độc lập: 1e-5 tương đối (Kéo – nén Bài 2b, 4b: website dùng F = 3,1416 cm²).");
  md.push("");
  md.push("| Chương | Bài | Câu hỏi | Độc lập | Website | Giáo trình | So với giáo trình | Trạng thái |");
  md.push("|---|---|---|---|---|---|---|---|");
  rows.forEach(function (r) {
    md.push("| " + [r.chap, r.title, r.q.replace(/\|/g, "\\|"), r.indep, r.web, r.book, r.bookSt, r.st + (r.note ? " — " + r.note : "")].join(" | ") + " |");
  });
  md.push("");
  md.push("## Tổng hợp");
  md.push("");
  Object.keys(perChap).forEach(function (c) { md.push("- " + c + ": " + perChap[c].pass + " câu khớp, " + perChap[c].fail + " câu lệch"); });
  md.push("");
  md.push("## Các chỗ lệch (website ↔ độc lập)");
  md.push("");
  var bad = rows.filter(function (r) { return r.st !== "KHỚP" && r.st !== "THÔNG TIN"; });
  if (!bad.length) md.push("- Không có.");
  bad.forEach(function (r) { md.push("- " + r.chap + " · " + r.title + " · " + r.q + ": độc lập " + r.indep + ", website " + r.web + " → " + r.st); });
  md.push("");
  md.push("## Các chỗ khác giáo trình (ngoài làm tròn)");
  md.push("");
  var bb = rows.filter(function (r) { return r.bookSt && !/^khớp/.test(r.bookSt); });
  if (!bb.length) md.push("- Không có.");
  bb.forEach(function (r) { md.push("- " + r.chap + " · " + r.title + " · " + r.q + ": độc lập " + r.indep + ", giáo trình " + r.book + " → " + r.bookSt); });
  md.push("");
  md.push("## Tính bổ sung");
  md.push("");
  md.push(extras());
  fs.writeFileSync(process.argv[mdArg + 1], md.join("\n") + "\n");
  console.log("Đã ghi " + process.argv[mdArg + 1]);
}

if (fails) { console.log("CÓ " + fails + " CÂU LỆCH"); process.exit(1); }
console.log("Tất cả khớp.");
