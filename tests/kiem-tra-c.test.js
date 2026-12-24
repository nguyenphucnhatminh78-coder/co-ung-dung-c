/* Rà soát độc lập 24/12, nhóm C (C1, C2): cách ghi phép thử lại và số hạng bằng 0. Chạy: node tests/kiem-tra-c.test.js
 * C1: thay số đã làm tròn vào phép kiểm tra thì ghi "≈ 0 ✔" (không ghi "= 0 ✔"); ε = ΔL/L = … kết thúc bằng "≈" khi số đã làm tròn.
 * C2: phản lực bằng 0 thì không viết số hạng nhân 0 ("− 0", "+ 0", "0·2"), ghi "Y_C = 0 nên số hạng này bằng 0". */
"use strict";
var T = require("../js/bai-toan.js"), U = require("../js/uon.js"), K = require("../js/keo-nen.js");
var fails = 0, n = 0;
function expect(name, ok, extra) { n++; if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + name + (ok ? "" : "  " + JSON.stringify(extra || "").slice(0, 300))); }
var txt = function (h) { return String(h).replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " "); };
var r3 = function (v) { var a = Math.round(Math.abs(v) * 1000) / 1000; return v < 0 ? -a : a; };
var seed = 2412; function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
function pick(a) { return a[Math.floor(rnd() * a.length)]; }

/* C1 · Tĩnh học: Σm kiểm tra */
var tEqRound = [], tApprox = 0, tN = 0;
for (var i = 0; i < 400; i++) {
  var L = pick([2, 3, 4, 5, 6]);
  var loads = [{ kind: "P", x: String(pick([0.5, 1, 1.5, 2]).toString().replace(".", ",")), val: String(pick([5, 7, 10, 12, 15])), dir: pick(["dr", "dl", "ur", "ul"]), ang: pick(["30", "45", "60"]) }];
  if (rnd() < 0.6) loads.push({ kind: "P", x: String(pick([0.5, 1, 1.5])).replace(".", ","), val: String(pick([3, 4, 9, 11])), dir: pick(["down", "up"]) });
  if (rnd() < 0.4) loads.push({ kind: "m", x: "1", val: String(pick([2, 5, 7])), dir: pick(["cw", "ccw"]) });
  var data = { L: String(L), support: pick([{ type: "goi", pin: "0", roller: String(L) }, { type: "ngam-trai", pin: "", roller: "" }, { type: "ngam-phai", pin: "", roller: "" }]), loads: loads };
  var v = T.validate(data); if (!v.ok) continue;
  var r = T.solve(v.model), S = T.buildSolution(r);
  var body = S.steps.map(function (s) { return txt(s.body); }).join("\n");
  var line = (body.match(/Σm\S* = [^\n]*?(= 0 ✔|≈ 0 ✔|✘)/) || [])[0];
  if (!line) continue;
  tN++;
  // Số thay vào phép kiểm tra Σm tại điểm còn lại: Y_A (và m_A với ngàm), thành phần đứng của lực xiên có mặt trong dòng
  var rounded = Math.abs(r3(r.Y) - r.Y) > 1e-9 || (typeof r.mA === "number" && Math.abs(r3(r.mA) - r.mA) > 1e-9 && line.indexOf(T.fmt(r.mA).replace("−", "")) >= 0) ||
    r.forces.some(function (f) { return f.incl && Math.abs(Number(f.vNum.replace("−", "-").replace(",", ".")) - Math.abs(f.Fy)) > 1e-9 && line.indexOf(" " + f.vNum + "·") >= 0; });
  if (rounded && / = 0 ✔/.test(line) && !/≈ 0 ✔/.test(line)) tEqRound.push(line + "");
  if (/≈ 0 ✔/.test(line)) tApprox++;
}
expect("Tĩnh học: " + tN + " đề có lực xiên, số thay vào đã làm tròn thì ghi \"≈ 0 ✔\" (còn \"= 0 ✔\": " + tEqRound.length + ")", tN > 100 && tEqRound.length === 0, tEqRound.slice(0, 2));

/* C1 · Uốn: kiểm tra ΣY = 0 (gối) hoặc Σm (ngàm) */
var uEqRound = [], uN = 0;
for (var j = 0; j < 300; j++) {
  var L2 = pick([3, 4, 5, 6, 7]);
  var ld = [{ kind: "P", x: String(pick([1, 2])), x2: "", val: String(pick([7, 10, 13])), dir: "down" }];
  if (rnd() < 0.7) ld.push({ kind: "m", x: String(pick([1, 2, 3])), x2: "", val: String(pick([5, 11, 17])), dir: pick(["cw", "ccw"]) });
  if (rnd() < 0.5) ld.push({ kind: "q", x: "0", x2: String(pick([1, 2, 3])), val: String(pick([3, 4, 7])), dir: "down" });
  var d2 = { L: String(L2), support: pick([{ type: "goi", pin: "0", roller: String(L2) }, { type: "goi", pin: "0", roller: String(L2 - 1) }, { type: "ngam-trai" }, { type: "ngam-phai" }]), loads: ld };
  var v2 = U.validate(d2); if (!v2.ok) continue;
  var r2 = U.solve(v2.model);
  var c = txt(U.checkStep(r2));
  uN++;
  var rnd2 = r2.reactions.some(function (q) { return Math.abs(r3(q.value) - q.value) > 1e-9; });
  if (rnd2 && / = 0 ✔/.test(c)) uEqRound.push(c);
}
expect("Uốn: " + uN + " đề, phản lực đã làm tròn thì ghi \"≈ 0 ✔\" (còn \"= 0 ✔\": " + uEqRound.length + ")", uN > 100 && uEqRound.length === 0, uEqRound.slice(0, 2));

/* C1 · Kéo – nén: ε = ΔL/L */
var kv = K.validate({ L: "5", loads: [{ x: "0", P: "31", sign: "keo" }] });
var kr = K.computeStress(K.buildNz(kv.model), 3, []);
var ok1 = !!kr;
var t = ok1 ? K.computeElong(kr, 20000) : null;
var eLine = t ? txt(K.elongResult(t)).match(/ε = ΔL \/ L = [^\n]*/) : null;
expect("Kéo – nén: \"ε = ΔL / L = … ≈ …\" khi ε đã làm tròn (" + (eLine ? eLine[0].trim() : "không tìm thấy") + ")", !!eLine && Math.abs(t.eps - Number(String(K.fmtSig(t.eps)).replace(",", ".").replace(/·10.*/, ""))) > 0 ? / ≈ [\d,]+(·10[⁻⁰-⁹]+)?\s*$/.test(eLine[0].trim()) : false, eLine);

/* C2 · Tĩnh học Ví dụ 4 (Y_C = 0) */
var ex4 = T.EXERCISES.filter(function (e) { return e.title.indexOf("Ví dụ 4") >= 0; })[0];
var s4 = T.buildSolution(T.solve(T.validate(ex4.data).model)).steps.map(function (s) { return txt(s.body); }).join("\n");
expect("Tĩnh học Ví dụ 4: không viết \"− 0\" khi thay Y_C = 0, có ghi lý do", !/[−+] 0 =/.test(s4) && /YC = 0 nên số hạng này bằng 0/.test(s4), (s4.match(/YA = [^\n]{0,80}/g) || []).slice(-1));

/* C2 · Uốn: phản lực bằng 0 trong phép kiểm tra; đoạn có Q_y = 0 */
var dz = { L: "4", support: { type: "goi", pin: "0", roller: "4" }, loads: [{ kind: "P", x: "4", x2: "", val: "10", dir: "down" }, { kind: "m", x: "2", x2: "", val: "0", dir: "cw" }].slice(0, 1) };
var rz = U.solve(U.validate(dz).model);
var cz = txt(U.checkStep(rz));
expect("Uốn: phản lực Y = 0 không thành số hạng \"+ 0\" ở phép kiểm tra (" + cz.trim().slice(0, 120) + ")", !/[=+−] 0 [+−=]|[+−] 0 ≈|[+−] 0 =/.test(cz) && /= 0 nên số hạng này bằng 0/.test(cz), cz);
var dq = { L: "6", support: { type: "goi", pin: "0", roller: "6" }, loads: [{ kind: "P", x: "2", x2: "", val: "10", dir: "down" }, { kind: "P", x: "4", x2: "", val: "10", dir: "down" }] };
var gq = U.buildGuide(U.solve(U.validate(dq).model));
var html = (gq.steps || gq).map(function (s) { return txt(s.html || s.body || ""); }).join("\n");
var zeroArea = (html.match(/diện tích Qy?[^\n;]*?= [+−]?0 · [\d,]+/g) || []);
expect("Uốn: đoạn có Q_y = 0 không viết \"diện tích = 0 · L\" (" + zeroArea.length + ")", zeroArea.length === 0 && /bằng 0 \(Q/.test(html), zeroArea.slice(0, 2));

console.log(fails ? fails + " / " + n + " ca SAI" : "Tất cả " + n + " ca đạt");
process.exit(fails ? 1 : 0);
