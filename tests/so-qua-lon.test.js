/* Sửa 24/12 chiều (việc 5): số có trị tuyệt đối trên 10⁹ hoặc dài quá 15 ký tự không được nhận, báo "Số quá lớn" ở đúng ô.
 * Kiểm cả 4 công cụ (Tĩnh học, Uốn, Kéo – nén, Xoắn) và ô trả lời bài tập tự luyện.
 * Chạy: node tests/so-qua-lon.test.js */
"use strict";
var T = require("../js/bai-toan.js"), U = require("../js/uon.js"), K = require("../js/keo-nen.js"), X = require("../js/xoan.js"), LT = require("../js/luyen-tap.js");
var fails = 0, n = 0;
function expect(name, ok, extra) { n++; if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + n + ". " + name + (ok ? "" : "  " + JSON.stringify(extra))); }
var BIG = /^Số quá lớn/;
var LON = ["1000000000,5", "2000000000", "−1500000000", "1234567890123456", "0,0000000000000001"];
var NHAN = ["1000000000", "999999999,99", "12,5", "0,05"];
LON.forEach(function (v) {
  var t = T.validate({ L: "6", support: { type: "goi", pin: "0", roller: v }, loads: [{ kind: "P", x: "1", x2: "", val: v, dir: "down" }] });
  expect("Tĩnh học: gối và lực " + v + " báo Số quá lớn", !t.ok && BIG.test(t.errors.roller) && BIG.test(t.errors.loads[0].val), t.errors);
  var u = U.validate({ L: v, support: { type: "ngam-trai" }, loads: [{ kind: "q", x: "0", x2: "1", val: v, dir: "down" }] });
  expect("Uốn: L và q = " + v + " báo Số quá lớn", !u.ok && BIG.test(u.errors.L) && BIG.test(u.errors.loads[0].val), u.errors);
  var s = U.validateSection({ kind: "rect", b: v, h: "20" });
  expect("Uốn: mặt cắt b = " + v + " báo Số quá lớn", !s.ok && BIG.test(s.errors.b), s.errors);
  var k = K.validate({ L: "6", loads: [{ x: "1", P: v, sign: "keo" }] });
  expect("Kéo – nén: P = " + v + " báo Số quá lớn", !k.ok && BIG.test(k.errors.loads[0].P), k.errors);
  var ks = K.validateSections(v, [{ x: "2", F: v }], 6);
  expect("Kéo – nén: F = " + v + " báo Số quá lớn", !ks.ok && BIG.test(ks.errors.F0) && BIG.test(ks.errors.changes[0].F), ks.errors);
  expect("Kéo – nén: [σ], E = " + v + " báo Số quá lớn", BIG.test(K.validateAllow(v).error) && BIG.test(K.validateE(v).error));
  var x = X.validate({ L: "6", moments: [{ x: "1", M: v, sign: "pos" }] });
  expect("Xoắn: M = " + v + " báo Số quá lớn", !x.ok && BIG.test(x.errors.moments[0].M), x.errors);
  var xs = X.validateShaftSections({ kind: "rong", D: v, d: "1" }, [], 6);
  expect("Xoắn: D = " + v + " báo Số quá lớn", !xs.ok && BIG.test(xs.errors.s0.D), xs.errors);
  expect("Xoắn: [τ], G, [θ], N, n = " + v + " báo Số quá lớn", BIG.test(X.validateAllowTau(v).error) && BIG.test(X.validateG(v).error) && BIG.test(X.validateAllowTheta(v).error)
    && BIG.test(X.validatePower(v, v).errors.N) && BIG.test(X.validatePower(v, v).errors.n));
  expect("Bài tập: ô trả lời " + v + " báo Số quá lớn", BIG.test(LT.parseInput(v).err || ""), LT.parseInput(v));
});
NHAN.forEach(function (v) {
  expect("Vẫn nhận " + v, !isNaN(T.parseNum(v)) && !isNaN(U.parseNum(v)) && !isNaN(K.parseNum(v)) && !isNaN(X.parseNum(v)) && !LT.parseInput(v).err);
});
// Đổi đơn vị ở Xoắn (mm → cm, N·m → kN·m) không được sinh số dài rồi bị báo "Số quá lớn" nhầm (bộ đề ngẫu nhiên bắt được, seed 5)
["87", "1234", "33,3", "0,7"].forEach(function (v) {
  var D = X.toBase(v, X.UNIT_D.mm.f), M = X.toBase(v, X.UNIT_M.Nm.f);
  var xs = X.validateShaftSections({ kind: "dac", D: D, d: "" }, [], 6);
  var xm = X.validate({ L: "6", moments: [{ x: "1", M: M, sign: "pos" }] });
  expect("Xoắn: D = " + v + " mm, M = " + v + " N·m vẫn nhận (đổi ra " + D + " cm, " + M + " kN·m)", xs.ok && xm.ok, [xs.errors, xm.errors]);
});
expect("Ô trống vẫn báo hãy nhập", /Hãy nhập/.test(K.validateE("").error));
expect("Chữ vẫn báo hãy nhập một số", /Hãy nhập một số/.test(K.validateE("abc").error));
console.log(fails ? fails + " / " + n + " ca SAI" : "Tất cả " + n + " ca đạt");
process.exit(fails ? 1 : 0);
