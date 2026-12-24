/* Rà soát độc lập 24/12, B2: số âm và số dương cùng trị tuyệt đối phải in ra cùng chữ số (chỉ khác dấu).
 * Trước đây fmt dùng Math.round(x·1000)/1000 nên −0,0005 → −0 còn 0,0005 → 0,001; −2,0005 → −2 còn 2,0005 → 2,001.
 * Chạy: node tests/lam-tron-doi-xung.test.js */
"use strict";
var mods = { "Tĩnh học": require("../js/bai-toan.js"), "Kéo – nén": require("../js/keo-nen.js"), "Uốn": require("../js/uon.js"), "Xoắn": require("../js/xoan.js") };
var LT = require("../js/luyen-tap.js");
var fails = 0, n = 0;
function expect(name, ok, extra) { n++; if (!ok) fails++; if (!ok || n % 50 === 0) console.log((ok ? "ok   " : "SAI  ") + n + ". " + name + (ok ? "" : "  " + JSON.stringify(extra))); }
// Các số ở đúng ranh giới làm tròn (…5 ở chữ số thứ 4), cộng số ngẫu nhiên
var xs = [0.0005, 0.0015, 2.0005, 1.0025, 12.3455, 0.1235, 4.5, 2.5e-4, 10.0045, 0.00125, 1234.5675, 7.0105];
var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
for (var i = 0; i < 300; i++) xs.push(Math.round(rnd() * 1e6) / 1e3 + (rnd() < 0.5 ? 0.0005 : 0));
function strip(s) { return String(s).replace(/^[+−-]/, ""); }
Object.keys(mods).forEach(function (m) {
  // Bản cũ chưa có fmtAll: thử các hàm định dạng đã xuất sẵn (fmt, fmt3, fmtSig)
  var F = mods[m].fmtAll || ["fmt", "fmt3", "fmtSig"].reduce(function (o, k) { if (mods[m][k]) o[k] = mods[m][k]; return o; }, {});
  Object.keys(F).forEach(function (fn) {
    var bad = [];
    xs.forEach(function (x) {
      var a = F[fn](x, 3), b = F[fn](-x, 3);
      if (typeof a === "number") { if (a !== -b && !(a === 0 && b === 0)) bad.push([x, a, b]); }
      else if (strip(a) !== strip(b)) bad.push([x, a, b]);
    });
    expect(m + " · " + fn + "(x) và " + fn + "(−x) cùng chữ số (" + xs.length + " số)", bad.length === 0, bad.slice(0, 3));
  });
});
// Ô nhập: thông báo giới hạn in số theo fmtIn (nằm trong luyen-tap.js, không xuất ra) — kiểm qua parseInput + định dạng đáp án
expect("luyen-tap đọc −0,0005 và 0,0005 đối xứng", Math.abs(LT.parseInput("−0,0005").x + LT.parseInput("0,0005").x) < 1e-15);
console.log(fails ? fails + " / " + n + " ca SAI" : "Tất cả " + n + " ca đạt");
process.exit(fails ? 1 : 0);
