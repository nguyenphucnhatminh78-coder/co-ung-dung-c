/* Kiểm thử công cụ Tĩnh học "Tự tạo bài toán" (chạy: node tests/tinh-hoc.test.js)
 * Không cần cài gói. Mỗi dòng in ra "ok" hoặc "SAI"; có dòng SAI thì thoát với mã 1.
 */
"use strict";
var T = require("../js/bai-toan.js");
var LT = require("../js/luyen-tap.js");

var fails = 0;
function expect(name, got, want) {
  var ok = got === want;
  if (!ok) fails++;
  console.log((ok ? "ok   " : "SAI  ") + name + (ok ? "" : "  (được " + JSON.stringify(got) + ", cần " + JSON.stringify(want) + ")"));
}
function reacts(data) {
  var v = T.validate(data);
  if (!v.ok) return "lỗi " + JSON.stringify(v.errors);
  var r = T.solve(v.model);
  return r.reactions.map(function (x) { return x.plain + "=" + T.fmt(x.value); }).join(" ");
}
function find(title) { return T.EXERCISES.filter(function (e) { return e.title.indexOf(title) >= 0; })[0]; }

/* 1. Ví dụ mẫu và ví dụ hướng dẫn: giữ đúng kết quả của phiên bản đầu */
expect("Ví dụ mẫu", reacts(T.EXAMPLE), "XA=0 YA=9 YB=3");
expect("Ví dụ hướng dẫn", reacts(T.GUIDED), "XA=0 YA=8 YB=6");

/* 2. Ví dụ giáo trình Chương 4 */
expect("VD1", reacts(find("Ví dụ 1").data), "XA=0 YA=2,492 YC=2,688");
expect("VD2 (X_A âm)", reacts(find("Ví dụ 2").data), "XA=−3,464 YA=3 YB=5");
expect("VD4", reacts(find("Ví dụ 4").data), "XA=0 YA=4 YC=0");
expect("VD5 ngàm", reacts(find("Ví dụ 5").data), "XA=−10 YA=37,321 mA=65,321");

/* 3. Phản lực âm (góp ý rà soát): L = 6, P = 10 ↓ tại 2, m = 30 ↺ */
var neg = { L: "6", support: { type: "goi", pin: "0", roller: "6" },
  loads: [{ kind: "P", x: "2", val: "10", dir: "down" }, { kind: "m", x: "4", val: "30", dir: "ccw" }] };
expect("Y_B âm", reacts(neg), "XA=0 YA=11,667 YB=−1,667");
var negSol = T.buildSolution(T.solve(T.validate(neg).model));
var last = negSol.steps[negSol.steps.length - 1].body;
expect("ghi chú phản lực âm", last.indexOf("mất tiếp xúc") > 0, true);
expect("kiểm tra viết phân số", negSol.steps[10].body.indexOf("(35/3)") > 0, true);

/* 4. Vị trí vẽ mômen không đổi kết quả; gối ở giữa, gối di động bên trái */
var m1 = JSON.parse(JSON.stringify(T.EXAMPLE)); m1.loads[1].x = "0";
expect("đổi vị trí vẽ m", reacts(m1), "XA=0 YA=9 YB=3");
expect("gối di động bên trái gối cố định", reacts({ L: "6", support: { type: "goi", pin: "6", roller: "1" },
  loads: [{ kind: "P", x: "2", val: "10", dir: "down" }] }), "XA=0 YA=2 YB=8");
expect("ngàm phải", reacts({ L: "6", support: { type: "ngam-phai" }, loads: [{ kind: "P", x: "0", val: "10", dir: "down" }] }),
  "XA=0 YA=10 mA=−60");
expect("số bước: hai gối 12, ngàm 11", negSol.steps.length + "/" +
  T.buildSolution(T.solve(T.validate(find("Ví dụ 5").data).model)).steps.length, "12/11");

/* 5. Kiểm tra dữ liệu */
var bad = T.validate({ L: "6", support: { type: "goi", pin: "0", roller: "6" }, loads: [{ kind: "P", x: "7", val: "10", dir: "down" }] });
expect("vị trí ngoài dầm báo lỗi", bad.ok === false && bad.errors.loads[0].x !== "", true);
bad = T.validate({ L: "6", support: { type: "goi", pin: "2", roller: "2" }, loads: [] });
expect("hai gối trùng chỗ báo lỗi", bad.errors.roller !== "", true);
bad = T.validate({ L: "6", support: { type: "ngam-trai" }, loads: [{ kind: "P", x: "2", val: "10", dir: "dr", ang: "90" }] });
expect("góc 90° báo lỗi", bad.errors.loads[0].ang !== "", true);
bad = T.validate({ L: "6", support: { type: "ngam-trai" }, loads: [{ kind: "q", x: "4", x2: "2", val: "10", dir: "down" }] });
expect("đoạn q ngược báo lỗi", bad.errors.loads[0].x2 !== "", true);

/* 6. Chấm bài tập tự luyện: đáp số giáo trình làm tròn 2 chữ số vẫn đúng, sai dấu thì sai */
var ex5 = T.buildExercise(find("Ví dụ 5"));
var sc = function (ex, raws) { return LT.checkAll(ex.questions, raws).map(function (r) { return r.ok ? 1 : 0; }).join(""); };
expect("VD5 đáp số giáo trình", sc(ex5, ["-10", "37,32", "65,32"]), "111");
expect("VD5 sai dấu X_A", sc(ex5, ["10", "37,32", "65,32"]), "011");
var ex2 = T.buildExercise(find("Ví dụ 2"));
expect("VD2 −2√3 ≈ −3,46", sc(ex2, ["-3,46", "3", "5"]), "111");

/* 7. Tên điểm (rà soát lần 4, trang 5): không hai điểm khác nhau cùng một tên khi dời gối hoặc tải */
function names(data) {
  var v = T.validate(data); var n = T.pointNames(v.model);
  var pts = [[0, n.left], [Number(data.L), n.right], [n.xFix, n.fix]].concat(n.pts);
  if (data.support.type === "goi") pts.push([n.xRol, n.rol]);
  return pts;
}
function dupName(pts) {
  for (var i = 0; i < pts.length; i++) for (var j = 0; j < pts.length; j++)
    if (i !== j && pts[i][1] === pts[j][1] && Math.abs(pts[i][0] - pts[j][0]) > 1e-9) return pts[i][1] + " tại " + pts[i][0] + " và " + pts[j][0];
  return "";
}
function nameAt(pts, x) { var p = pts.filter(function (q) { return Math.abs(q[0] - x) < 1e-9; })[0]; return p ? p[1] : "—"; }
var vd1 = JSON.parse(JSON.stringify(find("Ví dụ 1").data));
expect("VD1 gốc: B tại 5 m, C tại 8 m", nameAt(names(vd1), 5) + nameAt(names(vd1), 8), "BC");
var mA = JSON.parse(JSON.stringify(vd1)); mA.support.pin = "1";
expect("VD1 dời gối A tới 1 m: không trùng tên", dupName(names(mA)), "");
var mP = JSON.parse(JSON.stringify(vd1)); mP.loads[1].x = "2";
expect("VD1 dời P tới 2 m: bỏ nhãn B ở 5 m", nameAt(names(mP), 5), "—");
expect("VD1 dời P tới 2 m: không trùng tên", dupName(names(mP)), "");
expect("Ví dụ hướng dẫn: C tại vị trí P", nameAt(names(T.GUIDED), 3), "C");
T.EXERCISES.forEach(function (ex) {
  [0, 0.5, 1, 2, 3, 5].forEach(function (x) {
    var d = JSON.parse(JSON.stringify(ex.data));
    if (d.support.type === "goi" && x < Number(d.L) && Math.abs(x - Number(d.support.roller)) > 1e-9) d.support.pin = String(x);
    d.loads.forEach(function (l) { if (l.kind !== "q" && x <= Number(d.L)) l.x = String(x); });
    expect(ex.title + " · dời gối/tải về x = " + x + ": không trùng tên", dupName(names(d)), "");
  });
});

if (fails) { console.log("\n" + fails + " kiểm thử SAI"); process.exit(1); }
console.log("\nTất cả kiểm thử đều đúng.");
