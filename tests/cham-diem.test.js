/* Kiểm thử cách chấm bài tập tự luyện (chạy: node tests/cham-diem.test.js)
 * Không cần cài gói. Mỗi dòng in ra "ok" hoặc "SAI"; có dòng SAI thì thoát với mã 1.
 */
"use strict";
// Việc 5 (24/12 chiều): ô trả lời nhận tối đa 15 ký tự; đáp án đưa vào ô ghi 10 chữ số có nghĩa (sinh viên không gõ 17 chữ số)
function so10(x) { return String(+Number(x).toPrecision(10)); }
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
[["−0,03", -0.03], ["-0.03", -0.03], [" 10 ", 10], ["+2,5", 2.5], ["2,38.10-3", 0.00238], ["2,38·10^-3", 0.00238], ["2,38e-3", 0.00238]].forEach(function (c) {
  expect("đọc \"" + c[0] + "\"", LT.parseNum(c[0]), c[1]);
});
["1 0", "", "1,2,3", "1,2.3", "99999999999", "abc", "1e"].forEach(function (c) {
  expect("báo lỗi \"" + c + "\"", isNaN(LT.parseNum(c)), true);
});

/* 2. Uốn · Bài 4 (Hình 6.21): σ và kết luận phải cùng một cách tính */
var u4 = U.buildExerciseUon(find(U.EXERCISES_UON, "6.21"));
var base = ["10", "-30", "30"];
expect("6.21 · 19,946 + Thỏa", score(u4, base.concat(["19,946", "ok"])), "11111");
expect("6.21 · 19,946 + Không thỏa", score(u4, base.concat(["19,946", "fail"])), "11110");
expect("6.21 · 20,317 + Thỏa", score(u4, base.concat(["20,317", "ok"])), "11110");
expect("6.21 · 20,317 + Không thỏa", score(u4, base.concat(["20,317", "fail"])), "11111");
expect("6.21 · 20 (đúng bằng [σ]) σ chờ thêm chữ số", LT.checkAll(u4.questions, base.concat(["20", "ok"]))[3].pending, true);
expect("6.21 · 20 thì kết luận cũng chờ", LT.checkAll(u4.questions, base.concat(["20", "ok"]))[4].pending, true);
expect("6.21 · σ bỏ trống + Thỏa (theo giáo trình)", score(u4, base.concat(["", "ok"])), "11101");
expect("6.21 · \"1 0\" ở Y_A bị từ chối", score(u4, ["1 0", "-30", "30", "19,946", "ok"]).charAt(0), "0");
["19,6", "20,1", "20,01"].forEach(function (v) { expect("6.21 · σ = " + v + " không còn được nhận", score(u4, base.concat([v, "fail"])).charAt(3), "0"); });
expect("6.21 · σ = 20,01 + Không thỏa: kết luận đúng theo số em tính", score(u4, base.concat(["20,01", "fail"])), "11101");
["19,95", "19,9", "19,946"].forEach(function (v) { expect("6.21 · σ = " + v + " được nhận", score(u4, base.concat([v, "ok"])), "11111"); });
expect("6.21 · σ = 17,36 (hiểu là tròn đặc) được nhận", score(u4, base.concat(["17,36", "ok"])), "11111");

/* 3. Xoắn · Bài 5 (Hình 8.24): kết luận theo cùng cách tính với góc xoắn φ */
var x5 = X.buildExerciseXO(find(X.EXERCISES_XO, "8.24"));
/* từ A3: mỗi mômen có câu chọn dấu (đọc mũi tên trên hình) đứng trước các câu M_z */
var signs = find(X.EXERCISES_XO, "8.24").moments.map(function (m) { return m.sign; });
var nS = signs.length, okS = signs.map(function () { return "1"; }).join("");
var mz = signs.concat(["15", "-7", "-26"]);
var phi01 = x5.result.t.phiTotal, phiPi = x5.result.t.phiTotalPi;
var tau01 = x5.result.c.maxTau, tauPi = x5.result.c.piMax;
expect("8.24 · τ (0,2D³) + Thỏa", score(x5, mz.concat([so10(tau01), "ok", so10(phi01)])), okS + "111111");
expect("8.24 · τ (π) + Không thỏa", score(x5, mz.concat([so10(tauPi), "fail", so10(phiPi)])), okS + "111111");
expect("8.24 · τ (0,2D³) + Không thỏa", score(x5, mz.concat([so10(tau01), "fail", so10(phi01)])), okS + "111101");
expect("8.24 · φ tính có π không làm sai kết luận Thỏa", score(x5, mz.concat([so10(tau01), "ok", so10(phiPi)])), okS + "111111");
expect("8.24 · τ bỏ trống + Thỏa (giáo trình)", score(x5, mz.concat(["", "ok", so10(phi01)])), okS + "111011");
var flip = signs.map(function (v) { return v === "pos" ? "neg" : "pos"; });
expect("8.24 · chọn sai dấu mômen bị chấm sai", score(x5, flip.concat(["15", "-7", "-26", "ok", so10(phi01)])).slice(0, nS), okS.replace(/1/g, "0"));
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
["1,954", "1,9544", "1,95441"].forEach(function (v) { expect("7.18 · d_min " + v + " được nhận", LT.checkOne(k18.questions[jd], v).ok, true); });
["1,945", "1,92", "1,955", "1,96", "2"].forEach(function (v) { expect("7.18 · d_min " + v + " bị từ chối", LT.checkOne(k18.questions[jd], v).ok, false); });
["1,95"].forEach(function (v) { expect("7.18 · d_min " + v + " chờ ghi đủ 3 chữ số", !!LT.checkOne(k18.questions[jd], v).pending, true); });
/* Hiệu chỉnh D7 23/12: dòng "Theo giáo trình" + "Chọn" (bước 0,1 cm); câu chọn d chấm bằng điều kiện bền, nhỏ nhất theo bước em ghi */
expect("7.18 · lời giải: Theo giáo trình d ≥ 1,95 cm; Chọn d = 2 cm", /Theo giáo trình: <strong>d ≥ 1,95 cm/.test(k18.solution) && /Chọn: <strong>d = 2 cm/.test(k18.solution), true);
var jp = k18.questions.findIndex(function (q) { return !!q.pick; });
["2", "2,0", "2,00"].forEach(function (v) { expect("7.18 · chọn d = " + v + " được nhận", LT.checkOne(k18.questions[jp], v).ok, true); });
["1,9", "2,1", "1,95", "1,96"].forEach(function (v) { expect("7.18 · chọn d = " + v + " không được nhận", LT.checkOne(k18.questions[jp], v).ok, false); });
expect("7.18 · chọn d = 1,96 (lẻ hơn bước 0,1 cm): nhắc làm tròn lên, chưa chấm sai", !!LT.checkOne(k18.questions[jp], "1,96").pending, true);

/* 5. Khi sai: gọi đúng tên nguyên nhân thường gặp, có "Cách sửa từng bước", và không đổi đáp án đúng */
var u3 = U.buildExerciseUon(find(U.EXERCISES_UON, "Hình 6.20"));
var jD = u3.questions.findIndex(function (q) { return /D<sub>min<\/sub>/.test(q.label); });
expect("6.20 · D quên nhân 100 → nêu ∛100", /∛100/.test(LT.checkOne(u3.questions[jD], "2,778").msg), true);
expect("6.20 · D dùng 0,2D³ → nêu W của xoắn", /0,2D³/.test(LT.checkOne(u3.questions[jD], "10,233").msg), true);
expect("6.20 · D = 12,89 vẫn đúng", LT.checkOne(u3.questions[jD], "12,89").ok, true);
expect("6.20 · Y_A = 31 → sai dấu, có cách sửa", /Sai dấu[\s\S]*Cách sửa/.test(LT.checkOne(u3.questions[0], "31").msg), true);
expect("6.21 · σ nhỏ 100 lần → nêu đổi kN·m", /kN·cm/.test(LT.checkOne(u4.questions[3], "0,19946").msg), true);
expect("6.21 · σ ghi âm → nêu trị tuyệt đối", /trị tuyệt đối/.test(LT.checkOne(u4.questions[3], "-19,946").msg), true);
expect("6.21 · σ sai hẳn → có cách sửa từng bước", /Cách sửa từng bước/.test(LT.checkOne(u4.questions[3], "5").msg), true);

/* 6. Kết luận bền so theo trị tuyệt đối; ô số sai mà kết luận đúng đáp số thì chờ sửa ô số */
var k6 = K.buildExerciseKN(find(K.EXERCISES_KN, "7.21"));
var jS6 = k6.questions.findIndex(function (q) { return /σ<sub>z<\/sub>\|<sub>max/.test(q.label); });
function verdict(ex, j, v, c) { var raws = ex.questions.map(function () { return ""; }); raws[j] = v; raws[j + 1] = c; return LT.checkAll(ex.questions, raws)[j + 1]; }
expect("7.21 · σ ghi −16,55 + Không thỏa: kết luận đúng", verdict(k6, jS6, "-16,552", "fail").ok, true);
expect("7.21 · σ quên nhân 100 + Không thỏa: chờ sửa ô σ", !!verdict(k6, jS6, "0,16552", "fail").pending, true);
var xh = X.handExercisesXO(), x11 = find(xh, "8.30");
expect("8.30 · d quên nhân 100 → nêu ∛100", /∛100/.test(LT.checkOne(x11.questions[1], "1,959").msg), true);
var x9 = find(xh, "8.28");
expect("8.28 · τ nhỏ 100 lần → nêu đổi mômen", /kN·cm/.test(LT.checkOne(x9.questions[1], "0,384").msg), true);

if (fails) { console.log(fails + " kiểm thử SAI"); process.exit(1); }
console.log("Tất cả kiểm thử đều đúng.");
