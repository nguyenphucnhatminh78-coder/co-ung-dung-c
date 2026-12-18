/* Kiểm thử cách chấm bài tập tự luyện (chạy: node tests/cham-diem.test.js)
 * Không cần cài gói. Mỗi dòng in ra "ok" hoặc "SAI"; có dòng SAI thì thoát với mã 1.
 */
"use strict";
var LT = require("../js/luyen-tap.js");
var U = require("../js/uon.js");
var X = require("../js/xoan.js");
var K = require("../js/keo-nen.js");

var fails = 0;
function expect(name, got, want) {
  var ok = got === want;
  if (!ok) fails++;
  console.log((ok ? "ok   " : "SAI  ") + name + (ok ? "" : "  (được " + JSON.stringify(got) + ", cần " + JSON.stringify(want) + ")"));
}
function find(list, title) { return list.filter(function (e) { return e.title.indexOf(title) >= 0; })[0]; }
function score(ex, raws) { return LT.checkAll(ex.questions, raws).map(function (r) { return r.ok ? 1 : 0; }).join(""); }

/* 1. Đọc số */
[["−0,03", -0.03], ["-0.03", -0.03], [" 10 ", 10], ["+2,5", 2.5]].forEach(function (c) {
  expect("đọc \"" + c[0] + "\"", LT.parseNum(c[0]), c[1]);
});
["1 0", "", "1,2,3", "1,2.3", "99999999999", "abc", "1e3"].forEach(function (c) {
  expect("báo lỗi \"" + c + "\"", isNaN(LT.parseNum(c)), true);
});

/* 2. Uốn · Bài 4 (Hình 6.21): σ và kết luận phải cùng một cách tính */
var u4 = U.buildExerciseUon(find(U.EXERCISES_UON, "6.21"));
var base = ["10", "-30", "30"];
expect("6.21 · 19,946 + Thỏa", score(u4, base.concat(["19,946", "ok"])), "11111");
expect("6.21 · 19,946 + Không thỏa", score(u4, base.concat(["19,946", "fail"])), "11110");
expect("6.21 · 20,317 + Thỏa", score(u4, base.concat(["20,317", "ok"])), "11110");
expect("6.21 · 20,317 + Không thỏa", score(u4, base.concat(["20,317", "fail"])), "11111");
expect("6.21 · 20 (đúng bằng [σ]) cần thêm chữ số", score(u4, base.concat(["20", "ok"])).charAt(3), "0");
expect("6.21 · σ bỏ trống + Thỏa (theo giáo trình)", score(u4, base.concat(["", "ok"])), "11101");
expect("6.21 · \"1 0\" ở Y_A bị từ chối", score(u4, ["1 0", "-30", "30", "19,946", "ok"]).charAt(0), "0");

/* 3. Xoắn · Bài 5 (Hình 8.24): kết luận theo cùng cách tính với góc xoắn φ */
var x5 = X.buildExerciseXO(find(X.EXERCISES_XO, "8.24"));
/* từ A3: mỗi mômen có câu chọn dấu (đọc mũi tên trên hình) đứng trước các câu M_z */
var signs = find(X.EXERCISES_XO, "8.24").moments.map(function (m) { return m.sign; });
var nS = signs.length, okS = signs.map(function () { return "1"; }).join("");
var mz = signs.concat(["15", "-7", "-26"]);
var phi01 = x5.result.t.phiTotal, phiPi = x5.result.t.phiTotalPi;
expect("8.24 · φ (0,1D⁴) + Thỏa", score(x5, mz.concat(["ok", String(phi01)])), okS + "11111");
expect("8.24 · φ (π) + Không thỏa", score(x5, mz.concat(["fail", String(phiPi)])), okS + "11111");
expect("8.24 · φ (0,1D⁴) + Không thỏa", score(x5, mz.concat(["fail", String(phi01)])), okS + "11101");
expect("8.24 · φ (π) + Thỏa", score(x5, mz.concat(["ok", String(phiPi)])), okS + "11101");
var flip = signs.map(function (v) { return v === "pos" ? "neg" : "pos"; });
expect("8.24 · chọn sai dấu mômen bị chấm sai", score(x5, flip.concat(["15", "-7", "-26", "ok", String(phi01)])).slice(0, nS), okS.replace(/1/g, "0"));
X.EXERCISES_XO.forEach(function (e) {
  var b = X.buildExerciseXO(e);
  var hasSign = /\(\+\)|\(−\)/.test(b.text.replace(/<[^>]*>/g, "").replace(/Đề không ghi[^.]*\.|hướng lên ↑ là \(\+\)|hướng xuống ↓ là \(−\)/g, ""));
  expect(e.title.replace(/ *\(.*/, "") + " · đề không ghi (+)/(−) cạnh mômen", hasSign, false);
  expect(e.title.replace(/ *\(.*/, "") + " · có " + e.moments.length + " câu chọn dấu ở đầu",
    b.questions.slice(0, e.moments.length).every(function (q, i) { return q.type === "choice" && q.answer === e.moments[i].sign; }), true);
});

/* 4. Kéo – nén · Hình 7.18: d_min ghi 3 chữ số thập phân */
var k18 = K.buildExerciseKN(find(K.EXERCISES_KN, "7.18"));
var jd = k18.questions.findIndex(function (q) { return /d<sub>min<\/sub>/.test(q.label); });
["1,954", "1,95", "1,96"].forEach(function (v) { expect("7.18 · d_min " + v + " được nhận", LT.checkOne(k18.questions[jd], v).ok, true); });
["1,92", "2"].forEach(function (v) { expect("7.18 · d_min " + v + " bị từ chối", LT.checkOne(k18.questions[jd], v).ok, false); });
expect("7.18 · lời giải nói chọn 1,96 cm", /d = 1,96 cm/.test(k18.solution), true);

if (fails) { console.log(fails + " kiểm thử SAI"); process.exit(1); }
console.log("Tất cả kiểm thử đều đúng.");
