/* Kiểm thử so sánh với giới hạn cho phép (rà soát lần 3, trang 2–3 và 5).
 * Chạy: node tests/gioi-han.test.js. Mỗi ô của bảng ba mức: không thỏa / thỏa tại dấu bằng / thỏa còn dư.
 */
"use strict";
// Việc 5 (24/12 chiều): ô nhập nhận tối đa 15 ký tự; kích thước đưa vào ô ghi 10 chữ số có nghĩa
function so10(x) { return String(+Number(x).toPrecision(10)); }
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

/* Rà soát lần 4 (trang 2–4): kích thước chọn phải thỏa khi nhập lại; trường hợp |Mx|max = 0 */
function beam(P, x) {
  var vv = U.validate({ L: "4", support: { type: "goi", pin: "0", roller: "4" }, loads: [{ kind: "P", x: x || "2", val: P, dir: "down" }] });
  return U.solve(vv.model);
}
function recheck(rr, o) {
  var sc = o.kind === "circle" ? { kind: "circle", D: so10(o.pick.D).replace(".", ",") }
    : o.kind === "ring" ? { kind: "ring", D: so10(o.pick.D).replace(".", ","), d: so10(o.pick.d).replace(".", ",") }
    : { kind: "rect", b: so10(o.pick.b).replace(".", ","), h: so10(o.pick.h).replace(".", ",") };
  var vs = U.validateSection(sc);
  return vs.sec ? U.checkBend(rr, vs.sec, 10).ok : "lỗi mặt cắt";
}
var r1 = beam("10,001");
var oc = U.chooseSize(r1, 10, "circle");
/* Hiệu chỉnh D7 23/12: chọn theo bước 0,1 cm; D tối thiểu trông như số tròn thì ghi thêm chữ số và giải thích */
/* Sửa 26/12 (thầy chọn "Làm theo đề xuất"): không in 10,0003 (5 chữ số) mà so sánh lập phương, tối đa 4 chữ số thập phân */
expect("Uốn · 10,001 kN · D tối thiểu so sánh lập phương (∛(100,01 / 0,1) > 10 cm, vì 1000,1 > 10³ = 1000)", /∛\(100,01 \/ 0,1\) &gt;|∛\(100,01 \/ 0,1\) > 10 cm, vì 100,01 \/ 0,1 = 1000,1 (&gt;|>) 10³ = 1000 \(lớn hơn 10 cm một chút/.test(U.chooseText(oc)), true);
expect("Uốn · 10,001 kN · không còn số 5 chữ số thập phân", /\d,\d{5}/.test(U.chooseText(oc).replace(/<[^>]+>/g, "")), false);
expect("Uốn · 10,001 kN · chọn D = 10,1", oc.pick.D, 10.1);
expect("Uốn · 10,001 kN · D chọn nhập lại thỏa", recheck(r1, oc), true);
var r12 = beam("12");
var orc = U.chooseSize(r12, 10, "rect", 2);
expect("Uốn · 12 kN · h = 2b · chọn h = 11,3 (bước 0,1 cm), b = h/2 = 5,65", orc.pick.h + " / " + orc.pick.b, "11.3 / 5.65");
expect("Uốn · 12 kN · b, h chọn nhập lại thỏa", recheck(r12, orc), true);
[["10,001", 0.5], ["10,001", 0.75], ["12", 0.75], ["7,3", 0.6]].forEach(function (c) {
  var rr = beam(c[0]);
  var o = U.chooseSize(rr, 10, "ring", c[1]);
  expect("Uốn · ống η = " + c[1] + " · " + c[0] + " kN · D, d chọn nhập lại thỏa", recheck(rr, o), true);
});
expect("Uốn · ống η = 0,5 · tham khảo π có (1 − η⁴)", /1 − η/.test(U.chooseText(U.chooseSize(r1, 10, "ring", 0.5))), true);
[["10,001", 2], ["7,3", 1.5], ["3", 3]].forEach(function (c) {
  var rr = beam(c[0]);
  expect("Uốn · chữ nhật k = " + c[1] + " · " + c[0] + " kN · nhập lại thỏa", recheck(rr, U.chooseSize(rr, 10, "rect", c[1])), true);
});
var r0 = beam("19,44", "0");
var oz = U.chooseSize(r0, 10, "circle");
expect("Uốn · tải tại gối · |Mx|max = 0 nhận ra", oz.zero, true);
expect("Uốn · tải tại gối · không in D ≥ 0", /D ≥ 0|D<sub>min<\/sub>/.test(U.chooseText(oz)), false);
expect("Uốn · tải tại gối · có câu giải thích", /trực tiếp vào gối/.test(U.chooseText(oz)), true);

/* Rà soát lần 4 (trang 6): hai cách tính khác kết luận thì không gộp trong một khung xanh; số in đủ chữ số */
var tauEdge = (18.634 * 100) / (0.2 * Math.pow(11, 3));
var rT2 = { maxTau: tauEdge, rows: [{ MzCm: 1863.4, Wpi: Math.PI * Math.pow(11, 3) / 16 }], danger: [] };
var ct = X.checkTau(rT2, 7);
var htmlT = X.tauCheckResult(ct);
/* D6 (rà soát lần 5, ưu tiên 2): hai công thức khác kết luận thì thẻ cảnh báo hổ phách đứng đầu, không có dấu tích xanh chung */
expect("Xoắn bền · giáo trình thỏa, π không thỏa: thẻ cảnh báo hổ phách", /warn-card/.test(htmlT), true);
expect("Xoắn bền · không có khung xanh 'thỏa' chung", /tau-check is-ok|strength-result tau-check is-ok/.test(htmlT), false);
expect("Xoắn bền · hai kết quả đặt cạnh nhau: một thỏa, một không thỏa", /warn-side is-ok/.test(htmlT) && /warn-side is-fail/.test(htmlT), true);
expect("Xoắn bền · có nguyên nhân và tách kết luận bài tập với thiết kế thật", /Vì sao khác/.test(htmlT) && /Kết luận của bài tập/.test(htmlT) && /Khi thiết kế thật/.test(htmlT), true);
var c22 = X.checkStiff(t, 0.022001, "radm");
// 25/12: thầy chọn số cần quá 4 chữ số thập phân viết dạng a·10⁻ⁿ, nên 0,022001 in là 2,2001·10⁻² (vẫn đủ chữ số để phân biệt)
expect("Xoắn cứng · [θ] = 0,022001 in đủ chữ số ở cả hai số so sánh", /0,022001|2,2001·10⁻²/.test(c22.allowText + " " + (c22.piAllowText || "")), true);

if (fails) { console.log(fails + " kiểm thử SAI"); process.exit(1); }
console.log("Tất cả kiểm thử đều đúng.");
