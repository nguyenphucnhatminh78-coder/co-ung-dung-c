/* D6 (rà soát lần 5, mục VII.B): dữ liệu biên. Không có NaN, Infinity; dữ liệu sai bị chặn bằng lời nhắc.
 * Chạy: node tests/d6-bien.test.js */
"use strict";
var K = require("../js/keo-nen.js"), X = require("../js/xoan.js"), U = require("../js/uon.js"), T = require("../js/bai-toan.js");
var fails = 0;
function expect(name, ok, extra) { if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + name + (ok ? "" : "  " + JSON.stringify(extra))); }
function finite(o) { return JSON.stringify(o, function (k, v) { return typeof v === "number" && !isFinite(v) ? "BAD" : v; }).indexOf("BAD") < 0; }
var near = function (a, b) { return Math.abs(a - b) < 1e-9; };

// Ô trống, 0, L ≤ 0, số âm, chữ
["", "0", "-3", "abc"].forEach(function (L) {
  expect("Kéo – nén L = '" + L + "' bị chặn", !K.validate({ L: L, loads: [{ x: "1", P: "5", sign: "keo" }] }).ok);
  expect("Xoắn L = '" + L + "' bị chặn", !X.validate({ L: L, moments: [{ x: "1", M: "5", sign: "pos" }] }).ok);
  expect("Uốn L = '" + L + "' bị chặn", !U.validate({ L: L, support: { type: "goi", pin: "0", roller: "4" }, loads: [{ kind: "P", x: "1", val: "5", dir: "down" }] }).ok);
});
expect("Kéo – nén P = 0 bị chặn", !K.validate({ L: "6", loads: [{ x: "1", P: "0", sign: "keo" }] }).ok);
expect("Kéo – nén P âm bị chặn", !K.validate({ L: "6", loads: [{ x: "1", P: "-5", sign: "keo" }] }).ok);
expect("Kéo – nén chưa chọn kéo/nén bị chặn", !K.validate({ L: "6", loads: [{ x: "1", P: "5", sign: "" }] }).ok);
// Dấu phẩy và dấu chấm thập phân cho cùng kết quả
var a = K.buildNz(K.validate({ L: "6", loads: [{ x: "1,5", P: "2,5", sign: "keo" }] }).model);
var b2 = K.buildNz(K.validate({ L: "6", loads: [{ x: "1.5", P: "2.5", sign: "keo" }] }).model);
expect("Dấu phẩy và dấu chấm thập phân như nhau", JSON.stringify(a.segments) === JSON.stringify(b2.segments));
// Tiết diện d ≥ D bị chặn
expect("Xoắn d ≥ D bị chặn", !X.validateShaftSections({ kind: "rong", D: "10", d: "12" }, [], 6).ok);
expect("Xoắn d = D bị chặn", !X.validateShaftSections({ kind: "rong", D: "10", d: "10" }, [], 6).ok);
expect("Uốn vành khăn d = D bị chặn", !U.validateSection({ kind: "ring", D: "10", d: "10" }).ok);
expect("Uốn tròn D = 0 bị chặn", !U.validateSection({ kind: "circle", D: "0" }).ok);
// Nhiều lực cùng vị trí, lực tại đầu tự do, lực tại ngàm
var kc = K.buildNz(K.validate({ L: "6", loads: [{ x: "2", P: "10", sign: "keo" }, { x: "2", P: "4", sign: "nen" }, { x: "0", P: "3", sign: "keo" }] }).model);
expect("Kéo – nén hai lực cùng vị trí: bước nhảy là tổng đại số (3 → 9)", near(kc.segments[0].n0, 3) && near(kc.segments[kc.segments.length - 1].n0, 9) && finite(kc), kc.segments.map(function (s) { return s.n0; }));
var xc = X.buildMz(X.validate({ L: "6", moments: [{ x: "0", M: "5", sign: "pos" }, { x: "3", M: "5", sign: "neg" }, { x: "3", M: "2", sign: "pos" }] }).model);
expect("Xoắn mômen tại đầu tự do và hai mômen cùng chỗ: 5 → 2", near(xc.segments[0].m, 5) && near(xc.segments[xc.segments.length - 1].m, 2) && finite(xc), xc.segments.map(function (s) { return s.m; }));
// Uốn: tải tại gối, nhiều tải cùng chỗ, giá trị đúng/sát/vượt giới hạn
var ug = U.solve(U.validate({ L: "4", support: { type: "goi", pin: "0", roller: "4" }, loads: [{ kind: "P", x: "0", val: "10", dir: "down" }, { kind: "P", x: "2", val: "6", dir: "down" }, { kind: "P", x: "2", val: "4", dir: "down" }] }).model);
expect("Uốn tải tại gối + hai lực cùng chỗ: Mmax = 10 (tải tại gối không gây uốn)", near(ug.Mmax, 10) && finite(ug), ug.Mmax);
var u20 = U.solve(U.validate({ L: "4", support: { type: "goi", pin: "0", roller: "4" }, loads: [{ kind: "P", x: "2", val: "20", dir: "down" }] }).model);
var rect = function (h) { return U.validateSection({ kind: "rect", b: "10", h: h }).sec; };
expect("σ bằng đúng [σ] (3 = 3) thì thỏa", U.checkBend(u20, rect("20"), 3).ok);
expect("σ sát trên [σ] (h = 19,999) thì không thỏa", !U.checkBend(u20, rect("19,999"), 3).ok);
expect("σ sát dưới [σ] (h = 20,001) thì thỏa", U.checkBend(u20, rect("20,001"), 3).ok);
// Kéo – nén ứng suất, biến dạng không NaN khi có đoạn Nz = 0
var ks = K.computeStress(K.buildNz(K.validate({ L: "6", loads: [{ x: "3", P: "5", sign: "keo" }] }).model), 2, []);
expect("Kéo – nén có đoạn Nz = 0: σ, ΔL hữu hạn", finite(ks) && finite(K.computeElong(ks, 20000)));
// Tĩnh học: lực tại gối, ngẫu lực tại đầu dầm
var tr = T.solve(T.validate({ L: "6", support: { type: "goi", pin: "0", roller: "6" }, loads: [{ kind: "P", x: "0", val: "5", dir: "down" }, { kind: "m", x: "6", val: "6", dir: "ccw" }] }).model);
expect("Tĩnh học lực tại gối A, ngẫu lực tại B: không NaN", finite(tr) && tr.reactions.every(function (r) { return isFinite(r.value); }));

if (fails) { console.log("\n" + fails + " kiểm thử SAI"); process.exit(1); }
console.log("\nTất cả kiểm thử dữ liệu biên đều đúng.");
