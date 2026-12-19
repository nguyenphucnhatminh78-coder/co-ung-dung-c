/* Kiểm thử so sánh với giới hạn cho phép (rà soát lần 3, trang 2–3 và 5).
 * Chạy: node tests/gioi-han.test.js. Mỗi ô của bảng ba mức: không thỏa / thỏa tại dấu bằng / thỏa còn dư.
 */
"use strict";
global.document = { addEventListener: function () {}, querySelector: function () { return null; }, querySelectorAll: function () { return []; }, getElementById: function () { return null; } };
global.window = { addEventListener: function () {} };
var U = require("../js/uon.js");
var X = require("../js/xoan.js");
var K = require("../js/keo-nen.js");

var fails = 0;
function expect(name, got, want) {
  var ok = got === want;
  if (!ok) fails++;
  console.log((ok ? "ok   " : "SAI  ") + name + (ok ? "" : "  (được " + JSON.stringify(got) + ", cần " + JSON.stringify(want) + ")"));
}

/* Uốn: dầm 4 m, gối A ở 0, C ở 4, P = 9,72 kN giữa nhịp; chữ nhật b = 8, h = 9 → W = 108 cm³, σ = 972/108 = 9 */
var v = U.validate({ L: "4", support: { type: "goi", pin: "0", roller: "4" }, loads: [{ kind: "P", x: "2", val: "9,72", dir: "down" }] });
var r = U.solve(v.model);
var sec = U.validateSection({ kind: "rect", b: "8", h: "9" }).sec;
[[8.9999, false], [9, true], [9.0001, true]].forEach(function (c) {
  var res = U.checkBend(r, sec, c[0]);
  expect("Uốn · [σ] = " + c[0] + " → " + (c[1] ? "thỏa" : "không thỏa"), res.ok, c[1]);
  expect("Uốn · [σ] = " + c[0] + " · dấu so sánh", res.sign, c[1] ? "≤" : ">");
});
expect("Uốn · tại dấu bằng in 9 và 9", U.checkBend(r, sec, 9).sText + " / " + U.checkBend(r, sec, 9).aText, "9 / 9");
expect("Uốn · vượt thật nhưng sát: in thêm chữ số", U.checkBend(r, sec, 8.99999).sText !== U.checkBend(r, sec, 8.99999).aText, true);

/* Xoắn bền: τ = 1863,4 / (0,2·11³) = 7 (máy tính ra 7,000000000000001) */
var tau = (18.634 * 100) / (0.2 * Math.pow(11, 3));
var rT = { maxTau: tau, rows: [{ MzCm: 1863.4, Wpi: Math.PI * Math.pow(11, 3) / 16 }], danger: [] };
[[6.9999, false], [7, true], [7.0001, true]].forEach(function (c) {
  expect("Xoắn bền · [τ] = " + c[0] + " → " + (c[1] ? "thỏa" : "không thỏa"), X.checkTau(rT, c[0]).ok, c[1]);
});
expect("Xoắn bền · tại dấu bằng in 7 và 7", X.checkTau(rT, 7).maxText + " / " + X.checkTau(rT, 7).allowText, "7 / 7");

/* Xoắn cứng: θ = 1760 / (8000·0,1·10⁴) · 100 = 0,022 rad/m (máy tính ra 0,022000000000000002) */
var th = 17.6 * 100 / (8000 * 0.1 * Math.pow(10, 4)) * 100;
var t = { thetaMax: th, thetaMaxPi: th * 0.1 / (Math.PI / 32), rows: [], danger: [] };
[[0.021999, false], [0.022, true], [0.022001, true]].forEach(function (c) {
  expect("Xoắn cứng · [θ] = " + c[0] + " → " + (c[1] ? "thỏa" : "không thỏa"), X.checkStiff(t, c[0], "radm").ok, c[1]);
});

/* Kéo – nén đối chứng: |N| = 2,1 kN, F = 0,3 cm² → 7 */
var kn = { maxAbs: 2.1 / 0.3, rows: [], danger: [] };
[[6.9999, false], [7, true], [7.0001, true]].forEach(function (c) {
  expect("Kéo nén · [σ] = " + c[0] + " → " + (c[1] ? "thỏa" : "không thỏa"), K.checkStrength(kn, c[0]).ok, c[1]);
});

if (fails) { console.log(fails + " kiểm thử SAI"); process.exit(1); }
console.log("Tất cả kiểm thử đều đúng.");
