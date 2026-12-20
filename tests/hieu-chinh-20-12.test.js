/* Kiểm thử chuyên môn chống tái phát (hiệu chỉnh chuyên sâu 20/12, mục XII). Chạy: node tests/hieu-chinh-20-12.test.js
 * Số liệu do giảng viên nêu trong yêu cầu; kết luận lấy theo số chưa làm tròn của công cụ. */
"use strict";
global.document = { addEventListener: function () {}, querySelector: function () { return null; }, querySelectorAll: function () { return []; }, getElementById: function () { return null; } };
global.window = { addEventListener: function () {} };
var T = require("../js/bai-toan.js"), K = require("../js/keo-nen.js"), X = require("../js/xoan.js"), U = require("../js/uon.js");
var fails = 0;
function near(a, b, e) { return Math.abs(a - b) <= (e || 1e-9); }
function expect(name, ok, extra) { if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + name + (ok ? "" : "  " + (extra || ""))); }

/* 1. Tĩnh học: dầm 7 m, P = 14 kN cách gối trái 3 m → X_A = 0, Y_A = 8, Y_B = 6 */
var vt = T.validate({ L: "7", support: { type: "goi", pin: "0", roller: "7" }, loads: [{ kind: "P", x: "3", val: "14", dir: "down" }] });
var rt = T.solve(vt.model);
var R = {}; rt.reactions.forEach(function (rc) { R[rc.plain] = rc.value; });
expect("Tĩnh học · X_A = 0", near(R.XA, 0));
expect("Tĩnh học · Y_A = 8 kN", near(R.YA, 8, 1e-9), R.YA);
expect("Tĩnh học · Y_B = 6 kN", near(R.YB, 6, 1e-9), R.YB);

/* 2. Kéo – nén: thanh 6 m, +20 kN tại x = 0, −30 kN tại x = 3, +15 kN tại x = 5 → +20, −10, +5 */
var vk = K.validate({ L: "6", loads: [{ x: "0", P: "20", sign: "keo" }, { x: "3", P: "30", sign: "nen" }, { x: "5", P: "15", sign: "keo" }] });
var nk = K.buildNz(vk.model);
var segN = nk.segments.map(function (s) { return Math.round(s.n0 * 1e9) / 1e9; });
expect("Kéo – nén · Nz các đoạn +20, −10, +5", JSON.stringify(segN) === JSON.stringify([20, -10, 5]), JSON.stringify(segN));
expect("Kéo – nén · lực ngay tại đầu tự do: Nz nhảy ngay tại x = 0 (đoạn đầu ≠ 0)", near(nk.jumps[0].x, 0) && !near(segN[0], 0));

/* 3. Xoắn: trục 6 m, ngàm phải; mômen tại 1, 3, 5 m: +20, −30, +15 → 0, +20, −10, +5; mômen phản lực ngàm −5 */
var vx = X.validate({ L: "6", moments: [{ x: "1", M: "20", sign: "pos" }, { x: "3", M: "30", sign: "neg" }, { x: "5", M: "15", sign: "pos" }] });
var mx = X.buildMz(vx.model);
var segM = mx.segments.map(function (s) { return Math.round(s.m * 1e9) / 1e9; });
expect("Xoắn · Mz các đoạn 0, +20, −10, +5", JSON.stringify(segM) === JSON.stringify([0, 20, -10, 5]), JSON.stringify(segM));
expect("Xoắn · mômen phản lực ngàm −5 kN·m", near(mx.reaction, -5, 1e-9), mx.reaction);

/* 4. Uốn: dầm 4 m, hai gối ở hai đầu */
function beam(P, x) {
  var vv = U.validate({ L: "4", support: { type: "goi", pin: "0", roller: "4" }, loads: [{ kind: "P", x: x, val: P, dir: "down" }] });
  return U.solve(vv.model);
}
var ra = beam("20", "2"), rb = beam("20", "1"), rc = beam("12", "2");
expect("Uốn A · Y_A = Y_C = 10 kN", near(ra.reactions[1].value, 10) && near(ra.reactions[2].value, 10));
expect("Uốn A · |Mx|max = 20 kN·m", near(ra.Mmax, 20));
expect("Uốn B · Y_A = 15 kN, Y_C = 5 kN", near(rb.reactions[1].value, 15) && near(rb.reactions[2].value, 5));
expect("Uốn B · |Mx|max = 15 kN·m", near(rb.Mmax, 15));
expect("Uốn C · W yêu cầu = |Mx|max/[σ] = 1200/10 = 120 cm³", near(rc.Mmax * 100 / 10, 120));
function sig(b, h) { var vs = U.validateSection({ kind: "rect", b: b, h: h }); return { ok: U.checkBend(rc, vs.sec, 10).ok, W: vs.sec ? U.sectionWx(vs.sec) : NaN }; }
var s1 = sig("5,646", "11,292"), s2 = sig("5,647", "11,294");
expect("Uốn C · b = 5,646, h = 11,292 → không thỏa", s1.ok === false);
expect("Uốn C · b = 5,647, h = 11,294 → thỏa", s2.ok === true);
var sigma = 1200 / (5.647 * 11.294 * 11.294 / 6);
expect("Uốn C · σ ≈ 9,996 kN/cm²", Math.abs(sigma - 9.996) < 0.0006, sigma);
var cs = U.chooseSize(rc, 10, "rect", 2);
expect("Uốn C · chọn kích thước rồi kiểm tra ngược: thỏa", (function () { var vs = U.validateSection({ kind: "rect", b: String(cs.pick.b).replace(".", ","), h: String(cs.pick.h).replace(".", ",") }); return U.checkBend(rc, vs.sec, 10).ok; })());

/* 5. Toàn bộ mômen bằng 0 (hai lực triệt tiêu tại cùng một điểm): không NaN */
var vz = U.validate({ L: "4", support: { type: "goi", pin: "0", roller: "4" }, loads: [{ kind: "P", x: "2", val: "10", dir: "down" }, { kind: "P", x: "2", val: "10", dir: "up" }] });
var rz = U.solve(vz.model);
expect("Uốn · mọi tải triệt tiêu: |Mx|max = 0, không NaN", near(rz.Mmax, 0) && rz.reactions.every(function (q) { return isFinite(q.value); }));

console.log(fails ? "\n" + fails + " kiểm thử SAI" : "\nTất cả kiểm thử mục XII đạt.");
process.exit(fails ? 1 : 0);
