/* Kiểm thử chống tái phát: chế độ Tự làm không lộ đáp án (hiệu chỉnh chuyên sâu 20/12, mục IV).
 * Chạy: node tests/tu-lam.test.js. Phần kiểm tra trên trình duyệt thật: tests/trinh-duyet/tu-lam.mjs (cần Playwright).
 */
"use strict";
var fs = require("fs");
var path = require("path");
global.document = { addEventListener: function () {}, querySelector: function () { return null; }, querySelectorAll: function () { return []; }, getElementById: function () { return null; } };
global.window = { addEventListener: function () {} };
var U = require("../js/uon.js");

var fails = 0;
function expect(name, got, want) {
  var ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log((ok ? "ok   " : "SAI  ") + name + (ok ? "" : "  (được " + JSON.stringify(got) + ", cần " + JSON.stringify(want) + ")"));
}

/* Uốn, trường hợp A: dầm 4 m, gối A ở 0, C ở 4, P = 20 kN giữa nhịp */
var v = U.validate({ L: "4", support: { type: "goi", pin: "0", roller: "4" }, loads: [{ kind: "P", x: "2", val: "20", dir: "down" }] });
var r = U.solve(v.model);
var ex = U.selfExercise(r);
var qs = ex.questions;
expect("Mọi ô Tự làm đều thuộc một phần (1–4)", qs.every(function (q) { return q.grp >= 1 && q.grp <= 4; }), true);
function okIf(f) { return qs.map(function (q, j) { return f(q, j); }); }
var none = okIf(function () { return false; });
expect("Chưa làm gì: hình chỉ có đề (phần 0)", U.selfRevealStage(qs, none, 0), 0);
var firstR = qs.findIndex(function (q) { return q.grp === 1; });
expect("Đúng một phản lực: chưa hiện phản lực nào", U.selfRevealStage(qs, okIf(function (q, j) { return j === firstR; }), 0), 0);
expect("Đúng hết phản lực: hiện phản lực (phần 1)", U.selfRevealStage(qs, okIf(function (q) { return q.grp === 1; }), 0), 1);
expect("Đúng phản lực và lực cắt: hiện đến biểu đồ Qy (phần 2)", U.selfRevealStage(qs, okIf(function (q) { return q.grp <= 2; }), 0), 2);
expect("Đúng mômen nhưng sai lực cắt: không nhảy qua biểu đồ Qy", U.selfRevealStage(qs, okIf(function (q) { return q.grp !== 2; }), 0), 1);
expect("Đúng hết: hiện toàn bộ (phần 4)", U.selfRevealStage(qs, okIf(function () { return true; }), 0), 4);
expect("Phần đã hiện thì giữ (sửa ô sau đó không xóa hình đã đạt)", U.selfRevealStage(qs, none, 2), 2);

/* Kéo – nén, Xoắn: hình Tự làm không ghi Kéo (+)/Nén (−) hay (+)/(−) của ngoại lực (dấu đoạn đầu tiên lộ ra từ đó) */
[["keo-nen.js", "Kéo – nén"], ["xoan.js", "Xoắn"]].forEach(function (f) {
  var src = fs.readFileSync(path.join(__dirname, "..", "js", f[0]), "utf8");
  var i = src.indexOf("else if (mode === \"self\") {");
  var block = i >= 0 ? src.slice(i, i + 400) : "";
  expect(f[1] + " · hình Tự làm vẽ không dấu (noSign) và chưa có biểu đồ (upto: 0)", /noSign: true/.test(block) && /upto: 0/.test(block), true);
});

/* Uốn: hình Tự làm vẽ theo phần đã đạt, không vẽ đủ (stage 4) ngay từ đầu */
var usrc = fs.readFileSync(path.join(__dirname, "..", "js", "uon.js"), "utf8");
expect("Uốn · hình Tự làm theo selfStage", /mode === "self" \? \{ stage: selfStage\.shown \? 4 : selfStage\.k \}/.test(usrc), true);

console.log(fails ? "\n" + fails + " kiểm thử SAI" : "\nTất cả kiểm thử Tự làm đạt.");
process.exit(fails ? 1 : 0);
