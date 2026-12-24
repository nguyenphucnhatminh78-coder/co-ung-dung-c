/* Rà soát độc lập 24/12, B6: đề Xoắn tự tạo (randomProblem) với tiết diện điền sẵn D = 7,5 cm, [τ] = 12 kN/cm²
 * phải cho phần lớn τ_max trong 3–15 kN/cm², có đề đạt và có đề không đạt bền. Chỉ đổi khoảng số ngẫu nhiên.
 * Đọc hàm randomProblem thẳng từ js/xoan.js (chạy được cả với bản cũ để so sánh). Chạy: node tests/de-xoan.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var src = fs.readFileSync(path.join(__dirname, "..", "js", "xoan.js"), "utf8");
var m = src.match(/function randomProblem\(\) \{[\s\S]*?\n  \}\n/);
var fails = 0, n = 0;
function expect(name, ok) { n++; if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + name); }
expect("tìm thấy hàm randomProblem trong js/xoan.js", !!m);
var randomProblem = new Function(m[0] + "; return randomProblem;")();
// Tiết diện, [τ] điền sẵn ở công cụ (tau = { s0: { D: "7,5" }, allow: "12" })
var D = Number((src.match(/tau = \{ s0: \{ kind: "dac", D: "([\d,]+)"/) || [])[1].replace(",", "."));
var allow = Number((src.match(/tau = \{[^}]*\}[^}]*allow: "([\d,]+)"/) || [])[1].replace(",", "."));
expect("tiết diện điền sẵn D = 7,5 cm, [τ] = 12 kN/cm² (đọc từ mã)", D === 7.5 && allow === 12);
var Wo = 0.2 * Math.pow(D, 3);
var N = 4000, inRange = 0, pass = 0, sane = 0;
for (var i = 0; i < N; i++) {
  var pr = randomProblem();
  var L = Number(pr.L), ok = L >= 1 && pr.moments.length >= 1;
  var ms = pr.moments.map(function (q) { return { x: Number(q.x), M: Number(q.M) * (q.sign === "pos" ? 1 : -1) }; }).sort(function (a, b) { return a.x - b.x; });
  ms.forEach(function (q) { if (!(q.x >= 0 && q.x < L) || !(Math.abs(q.M) > 0)) ok = false; });
  if (ok) sane++;
  var s = 0, mx = 0;
  ms.forEach(function (q) { s += q.M; mx = Math.max(mx, Math.abs(s)); });   // M_z từ đầu tự do (x = 0) tới ngàm
  var tau = mx * 100 / Wo;
  if (tau >= 3 && tau <= 15) inRange++;
  if (tau <= allow) pass++;
}
var fIn = inRange / N, fPass = pass / N;
expect("mọi đề hợp lệ (" + sane + "/" + N + ")", sane === N);
expect("phần lớn đề có τ_max trong 3–15 kN/cm²: " + (100 * fIn).toFixed(1) + "% (cần ≥ 70%)", fIn >= 0.7);
expect("có đề đạt bền: " + (100 * fPass).toFixed(1) + "% (cần 40–90%)", fPass >= 0.4 && fPass <= 0.9);
expect("có đề không đạt bền: " + (100 * (1 - fPass)).toFixed(1) + "% (cần ≥ 10%)", 1 - fPass >= 0.1);
console.log(fails ? fails + " / " + n + " ca SAI" : "Tất cả " + n + " ca đạt");
process.exit(fails ? 1 : 0);
