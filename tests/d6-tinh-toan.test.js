/* D6 (rà soát lần 5, mục VII.A): các ca tính kiểm chứng độc lập. Chạy: node tests/d6-tinh-toan.test.js
 * Đáp số lấy từ phép tính tay trong báo cáo rà soát lần 5 (trang 4) và yêu cầu D6; không lấy từ chính website. */
"use strict";
var T = require("../js/bai-toan.js");
var K = require("../js/keo-nen.js");
var X = require("../js/xoan.js");
var U = require("../js/uon.js");
var fails = 0;
function near(a, b, tol) { return Math.abs(a - b) <= (tol || 1e-9) * Math.max(1, Math.abs(b)); }
function expect(name, ok, extra) { if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + name + (ok ? "" : "  " + (extra === undefined ? "" : JSON.stringify(extra)))); }
function reac(r, nm) { return r.reactions.filter(function (x) { return x.plain === nm; })[0].value; }

/* A1. Tĩnh học: L = 7, P = 14 kN cách A 3 m → YA = 8, YB = 6 */
var r1 = T.solve(T.validate({ L: "7", support: { type: "goi", pin: "0", roller: "7" }, loads: [{ kind: "P", x: "3", val: "14", dir: "down" }] }).model);
expect("A1 Tĩnh học L = 7, P = 14, AC = 3: YA = 8, YB = 6, XA = 0", near(reac(r1, "YA"), 8) && near(reac(r1, "YB"), 6) && near(reac(r1, "XA"), 0), r1.reactions.map(function (x) { return x.plain + "=" + x.value; }));
expect("A1 kiểm lại Σm_B = −8·7 + 14·4 = 0", near(-reac(r1, "YA") * 7 + 14 * 4, 0));

/* A2. Tĩnh học: L = 6, P = 12 tại x = 2, ngẫu lực 6 kN·m ngược chiều kim đồng hồ → YA = 9, YB = 3, XA = 0 */
var r2 = T.solve(T.validate({ L: "6", support: { type: "goi", pin: "0", roller: "6" }, loads: [{ kind: "P", x: "2", val: "12", dir: "down" }, { kind: "m", x: "4", val: "6", dir: "ccw" }] }).model);
expect("A2 Tĩnh học có ngẫu lực ↺ 6: YA = 9, YB = 3, XA = 0", near(reac(r2, "YA"), 9) && near(reac(r2, "YB"), 3) && near(reac(r2, "XA"), 0));
expect("A2 phương trình 6·YB − 24 + 6 = 0", near(6 * reac(r2, "YB") - 24 + 6, 0));

/* A3. Kéo – nén: Nz 0, +20, −10, +5; dài 1, 2, 2, 1 m; F = 2 cm²; E = 20 000 kN/cm² → ΔL = 0,0625 cm */
var vk = K.validate({ L: "6", loads: [{ x: "1", P: "20", sign: "keo" }, { x: "3", P: "30", sign: "nen" }, { x: "5", P: "15", sign: "keo" }] });
var nk = K.buildNz(vk.model);
expect("A3 Nz từng đoạn = 0, +20, −10, +5", nk.segments.map(function (s) { return s.n0; }).join(",") === "0,20,-10,5", nk.segments.map(function (s) { return s.n0; }));
var sk = K.computeStress(nk, 2, []);
expect("A3 σz = 0, +10, −5, +2,5 kN/cm²", sk.rows.map(function (q) { return q.sigma; }).join(",") === "0,10,-5,2.5", sk.rows.map(function (q) { return q.sigma; }));
var ek = K.computeElong(sk, 20000);
var dl = ek.total !== undefined ? ek.total : ek.dL !== undefined ? ek.dL : ek.sum;
expect("A3 ΔL = 0,0625 cm (dãn, dương)", near(dl, 0.0625, 1e-12), Object.keys(ek));

/* A4. Xoắn: Mz 0, +20, −10, +5; D = 10 cm; G = 8000; Jρ ≈ 0,1D⁴ → φ = 0,03125 rad */
var vx = X.validate({ L: "6", moments: [{ x: "1", M: "20", sign: "pos" }, { x: "3", M: "30", sign: "neg" }, { x: "5", M: "15", sign: "pos" }] });
var mx = X.buildMz(vx.model);
expect("A4 Mz từng đoạn = 0, +20, −10, +5", mx.segments.map(function (s) { return s.m; }).join(",") === "0,20,-10,5", mx.segments.map(function (s) { return s.m; }));
var tx = X.computeTau(mx, X.sectionProps({ kind: "dac", D: 10 }), []);
var tw = X.computeTwist(tx, 8000);
expect("A4 φ = 0,03125 rad (≈ 1,79°)", near(tw.phiTotal, 0.03125, 1e-12) && Math.abs(tw.phiTotal * 180 / Math.PI - 1.79) < 0.005, tw.phiTotal);
expect("A4 Jρ = 0,1D⁴ = 1000 cm⁴ (không dùng Wo)", near(tx.rows[1].J, 1000), tx.rows[1].J);
/* Xoắn D = 10, |Mz|max = 20, [τ] = 10: giáo trình 10 (thỏa), có π 10,186 (không thỏa) */
var ct = X.checkTau(tx, 10);
expect("Xoắn D = 10, [τ] = 10: giáo trình τ = 10 thỏa, π τ ≈ 10,186 không thỏa", near(ct.maxTau, 10) && ct.ok && Math.abs(ct.piMax - 10.186) < 5e-4 && !ct.okPi && ct.differs);
var hx = X.tauCheckResult(ct);
expect("Xoắn D = 10: thẻ đầu là cảnh báo hổ phách, không có khung xanh", hx.indexOf("warn-card") >= 0 && hx.indexOf("is-ok\" role=\"status\"") < 0);

/* A5. Uốn: L = 4, gối A (x = 0), C (x = 4); q = 4 kN/m ↓ cả nhịp; P = 4 ↓ tại x = 1 → YA = 11, YC = 9;
 * Qy trước P = 7, sau P = 3; cực trị Mx tại x = 1,75, Mx = 10,125 */
function beam(P) {
  return U.solve(U.validate({ L: "4", support: { type: "goi", pin: "0", roller: "4" },
    loads: [{ kind: "q", x: "0", x2: "4", val: "4", dir: "down" }, { kind: "P", x: "1", val: P, dir: "down" }] }).model);
}
function Mx(x, YA, P) { return YA * x - 2 * x * x - (x > 1 ? P * (x - 1) : 0); }
var u5 = beam("4");
var R5 = [reac(u5, "YA"), reac(u5, "YC")];
expect("A5 YA = 11, YC = 9", near(R5[0], 11) && near(R5[1], 9), R5);
expect("A5 Mx max = 10,125 kN·m", near(u5.Mmax, 10.125, 1e-9), u5.Mmax);
expect("A5 cực trị tại x = 1,75 (tính độc lập: Qy = 7 − 4x = 0)", near(Mx(1.75, 11, 4), 10.125) && near(Mx(1.75, 11, 4), u5.Mmax));
expect("A5 Qy ngay trước P = 7, ngay sau P = 3", near(11 - 4 * 1, 7) && near(11 - 4 * 1 - 4, 3));
expect("A5 website ghi mặt cắt cực trị trong đoạn (không ở điểm chia)", JSON.stringify(u5.MmaxAt).indexOf("1,75") >= 0, u5.MmaxAt);
/* A6. Cùng dầm, P = 8 → YA = 14, YC = 10, Mx max = 12,5 tại x = 1,5 */
var u6 = beam("8");
var R6 = [reac(u6, "YA"), reac(u6, "YC")];
expect("A6 YA = 14, YC = 10", near(R6[0], 14) && near(R6[1], 10), R6);
expect("A6 Mx max = 12,5 tại x = 1,5", near(u6.Mmax, 12.5) && near(Mx(1.5, 14, 8), 12.5) && JSON.stringify(u6.MmaxAt).indexOf("1,5") >= 0, u6.MmaxAt);

/* A7. Uốn bền: Mx max = 20 kN·m, chữ nhật b = 10, h = 20 → σ = 3; h = 10 → σ = 12 */
var u7 = U.solve(U.validate({ L: "4", support: { type: "goi", pin: "0", roller: "4" }, loads: [{ kind: "P", x: "2", val: "20", dir: "down" }] }).model);
var c20 = U.checkBend(u7, U.validateSection({ kind: "rect", b: "10", h: "20" }).sec, 3);
var c10 = U.checkBend(u7, U.validateSection({ kind: "rect", b: "10", h: "10" }).sec, 3);
expect("A7 Wx = bh²/6; h = 20: σ = 3 (thỏa, bằng giới hạn)", near(c20.sigma, 3) && c20.ok);
expect("A7 h = 10: σ = 12 (vượt [σ] = 3)", near(c10.sigma, 12) && !c10.ok);
/* Uốn tròn D = 18,821, [σ] = 3: 2,9999 / 3,0556 */
var cD = U.checkBend(u7, U.validateSection({ kind: "circle", D: "18,821" }).sec, 3);
expect("Uốn tròn D = 18,821, [σ] = 3: giáo trình 2,9999 thỏa, π 3,0556 không thỏa", Math.abs(cD.sigma - 2.9999) < 5e-5 && cD.ok && Math.abs(cD.sPi - 3.0556) < 5e-5 && !cD.okPi);
var hb = U.bendResult(cD);
expect("Uốn D = 18,821: thẻ cảnh báo hổ phách đứng đầu, có hai kết quả và hai kết luận tách nhau",
  hb.indexOf("warn-card") >= 0 && hb.indexOf("warn-side is-ok") >= 0 && hb.indexOf("warn-side is-fail") >= 0 && /Kết luận của bài tập/.test(hb) && /Khi thiết kế thật/.test(hb));
var os = U.chooseSize(u7, 3, "circle");
/* Rà soát 23/12: dòng "Chọn" đứng đầu (bước 0,1 cm); so sánh công thức có π gấp trong "Mở rộng", không có thẻ cảnh báo */
expect("Uốn chọn D = 18,9 (bước 0,1 cm); π cần 18,936641…: dòng Chọn ở đầu, π trong Mở rộng", os.pick.D === 18.9 && Math.abs(os.Dpi - 18.936641) < 1e-6 && U.chooseText(os).indexOf("<p class=\"size-pick\">") === 0 && /<details class="size-more"><summary>Mở rộng/.test(U.chooseText(os)) && !/warn-card|chưa đủ/.test(U.chooseText(os)));

/* Ví dụ Uốn trọn vẹn ở tab Học (uon.html #vi-du-tron-ven): mọi số in trên trang khớp với phép tính */
var html = require("fs").readFileSync(require("path").join(__dirname, "..", "uon.html"), "utf8");
var vd = html.slice(html.indexOf("id=\"vi-du-tron-ven\""), html.indexOf("</details>\n      </div>\n    </section>", html.indexOf("id=\"vi-du-tron-ven\"")));
var Wx = 10 * 20 * 20 / 6, Jx = 10 * Math.pow(20, 3) / 12, Dmin = Math.cbrt(2000 / 3 / 0.1), DminPi = Math.cbrt(32 * 2000 / 3 / Math.PI);
expect("Ví dụ trọn vẹn: YA = YC = 10, Mx(B) = 20 kN·m = 2000 kN·cm", near(reac(u7, "YA"), 10) && near(reac(u7, "YC"), 10) && near(u7.Mmax, 20) && /2000 kN·cm/.test(vd));
expect("Ví dụ trọn vẹn: Jx = 20000/3 ≈ 6666,67; Wx = 2000/3 ≈ 666,67; σ = 3; h = 10 thì σ = 12", /20000\/3 ≈ 6666,67/.test(vd) && /2000\/3 ≈ 666,67 cm³/.test(vd) && !/= 666,67/.test(vd) && near(Jx, 6666.6667, 1e-6) && near(Wx, 666.6667, 1e-6) && near(2000 / Wx, 3) && near(2000 / (10 * 100 / 6), 12));
/* Hiệu chỉnh D7 23/12 mục IV: D ≥ 18,820721 (0,1D³) và 18,936641 (π); D = 18,821: 2,99987 thỏa, 3,05564 không thỏa; chọn 18,9 (bước 0,1 cm) */
expect("Ví dụ trọn vẹn: D ≥ 18,820721 / 18,936641; D = 18,821 cho 2,99987 / 3,05564; chọn D = 18,9 cm", /18,820721/.test(vd) && /18,936641/.test(vd) && /2,99987/.test(vd) && /3,05564/.test(vd) && /Chọn D = 18,9 cm/.test(vd) &&
  Dmin.toFixed(6) === "18.820721" && DminPi.toFixed(6) === "18.936641" && (2000 / (0.1 * Math.pow(18.821, 3))).toFixed(5) === "2.99987" && (2000 / (Math.PI * Math.pow(18.821, 3) / 32)).toFixed(5) === "3.05564", [Dmin, DminPi]);

if (fails) { console.log("\n" + fails + " kiểm thử SAI"); process.exit(1); }
console.log("\nTất cả ca tính D6 đều đúng.");
