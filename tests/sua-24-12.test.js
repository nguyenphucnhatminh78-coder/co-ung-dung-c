/* Sửa 24/12/2026: ô nhập có ghi đơn vị thì báo đúng lỗi (không báo "khoảng trắng").
 * Các ca nút báo lỗi khi chưa có kết quả ứng suất nằm ở tests/trinh-duyet/nut-bao-loi.mjs.
 * Chạy: node tests/sua-24-12.test.js */
"use strict";
var LT = require("../js/luyen-tap.js");
var fails = 0, n = 0;
function expect(name, ok, extra) { n++; if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + n + ". " + name + (ok ? "" : "  " + JSON.stringify(extra))); }
var UNIT = /không ghi đơn vị/;
["2,492 kN", "12 kN", "12kN", "3,5 cm", "3,5cm", "−4,2 kN·m", "16 kN/cm²", "0,024 rad", "20 MPa", "7,5 cm2"].forEach(function (s) {
  var r = LT.parseInput(s);
  expect("\"" + s + "\" báo không ghi đơn vị", r.err && UNIT.test(r.err) && !/khoảng trắng/.test(r.err), r);
});
[["12", 12], ["−0,0048", -0.0048], ["2,38·10^-3", 0.00238], ["2,38e-3", 0.00238], ["2,38.10-3", 0.00238], [" 9,1 ", 9.1]].forEach(function (c) {
  var r = LT.parseInput(c[0]);
  expect("\"" + c[0] + "\" vẫn đọc được = " + c[1], !r.err && Math.abs(r.x - c[1]) < 1e-12, r);
});
expect("\"1 0\" vẫn báo khoảng trắng", /khoảng trắng/.test(LT.parseInput("1 0").err || ""));
expect("\"abc\" vẫn báo hãy nhập một số", /Hãy nhập một số/.test(LT.parseInput("abc").err || ""));
expect("\"1,2,3\" vẫn báo một dấu phẩy", /một dấu phẩy/.test(LT.parseInput("1,2,3").err || ""));
console.log(fails ? fails + " / " + n + " ca SAI" : "Tất cả " + n + " ca đạt");
process.exit(fails ? 1 : 0);
