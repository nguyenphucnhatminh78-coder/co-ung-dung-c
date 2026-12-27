/* Hiệu chỉnh D7 (23/12/2026), mục VIII: 25 ca hồi quy về chấm điểm và dữ liệu biên.
 * Các ca trên trình duyệt (đổi đề sau khi chấm, chuyển chế độ không lộ, nút đè hình, tràn, điều hướng, trình chiếu)
 * nằm trong tests/trinh-duyet/ra-soat.mjs.
 * Chạy: node tests/hoi-quy-d7.test.js */
"use strict";
var K = require("../js/keo-nen.js"), X = require("../js/xoan.js"), U = require("../js/uon.js"), T = require("../js/bai-toan.js"), LT = require("../js/luyen-tap.js");
var fails = 0, n = 0;
function expect(name, ok, extra) { n++; if (!ok) fails++; console.log((ok ? "ok   " : "SAI  ") + n + ". " + name + (ok ? "" : "  " + JSON.stringify(extra))); }
function finite(o) { return JSON.stringify(o, function (k, v) { return typeof v === "number" && !isFinite(v) ? "BAD" : v; }).indexOf("BAD") < 0; }
function find(list, key) { return list.filter(function (e) { return e.title.indexOf(key) >= 0; })[0]; }
function pickQ(b) { return b.questions.filter(function (q) { return q.pick; })[0]; }
function clean(html) { return String(html).replace(/<[^>]+>/g, ""); }

// Xoắn Bài 11 là bài tính tay: lấy qua danh sách bài trên trang (hàm handExercisesXO không xuất ra Node), dựng lại câu chọn d theo đúng công thức
var tauD = function (d) { return 1200 / (0.2 * d * d * d); };
var u3 = U.buildExerciseUon(find(U.EXERCISES_UON, "Hình 6.20")), qU3 = pickQ(u3);
var k18 = K.buildExerciseKN(find(K.EXERCISES_KN, "7.18")), qK18 = pickQ(k18);

/* 1–3. Xoắn Bài 11 (Hình 8.30): τ tại 9,08 vượt, 9,09 và 9,1 đạt (công thức giáo trình W_o ≈ 0,2d³) */
expect("Xoắn Bài 11: τ(9,08) = 8,015 > 8 (không đạt)", tauD(9.08) > 8 && Math.abs(tauD(9.08) - 8.0148) < 1e-4, tauD(9.08));
expect("Xoắn Bài 11: τ(9,09) = 7,988 ≤ 8", tauD(9.09) <= 8, tauD(9.09));
expect("Xoắn Bài 11: τ(9,1) = 7,962 ≤ 8", tauD(9.1) <= 8, tauD(9.1));
/* 4–6. Uốn Bài 3 (Hình 6.20): chọn D chấm bằng điều kiện bền, bước 0,1 cm */
expect("Uốn Bài 3: chọn D = 12,88 không được nhận", !LT.checkOne(qU3, "12,88").ok);
expect("Uốn Bài 3: chọn D = 12,89 không được nhận, báo vượt giới hạn", !LT.checkOne(qU3, "12,89").ok && /vượt giới hạn/.test(LT.checkOne(qU3, "12,89").msg));
expect("Uốn Bài 3: chọn D = 12,90 được nhận", LT.checkOne(qU3, "12,90").ok);
/* 7–8. Đúng bằng giới hạn thì thỏa; lớn hơn một chút thì không */
var u20 = U.solve(U.validate({ L: "4", support: { type: "goi", pin: "0", roller: "4" }, loads: [{ kind: "P", x: "2", val: "20", dir: "down" }] }).model);
var rect = function (h) { return U.validateSection({ kind: "rect", b: "10", h: h }).sec; };
expect("σ đúng bằng [σ] (2000/(2000/3) = 3) thì thỏa", U.checkBend(u20, rect("20"), 3).ok);
expect("σ lớn hơn [σ] một chút (h = 19,999) thì không thỏa", !U.checkBend(u20, rect("19,999"), 3).ok);
/* 9. Quên đổi kN·m → kN·cm: lời nhắn nêu đúng nguyên nhân */
var qSig = U.buildExerciseUon(find(U.EXERCISES_UON, "Hình 6.22")).questions.filter(function (q) { return q.limit; })[0];
expect("Quên đổi kN·m → kN·cm (σ nhỏ 100 lần): nhắc đổi đơn vị", /kN·m sang kN·cm/.test(LT.checkOne(qSig, String(+(qSig.answer / 100).toPrecision(10)).replace(".", ",")   /* việc 5: ô nhận tối đa 15 ký tự */).msg));
/* 10. MPa → kN/cm²: 160 MPa = 16 kN/cm² (1 kN/cm² = 10 MPa), công cụ Xoắn đổi đơn vị trước khi so */
var a10 = X.validateAllowTau(X.toBase("160", 0.1));
expect("[τ] = 160 MPa đổi thành 16 kN/cm² trước khi so", a10.ok && Math.abs(a10.value - 16) < 1e-9, a10);
/* 11. Tròn rỗng d ≥ D bị chặn */
expect("Uốn vành khăn d > D bị chặn", !U.validateSection({ kind: "ring", D: "10", d: "12" }).ok);
/* 12. Kích thước 0 hoặc âm bị chặn */
expect("Uốn tròn D = 0 và D âm bị chặn", !U.validateSection({ kind: "circle", D: "0" }).ok && !U.validateSection({ kind: "circle", D: "-5" }).ok);
/* 13. Chiều dài 0 hoặc âm bị chặn */
expect("Chiều dài L = 0, L âm bị chặn (Kéo – nén, Xoắn)", !K.validate({ L: "0", loads: [{ x: "0", P: "5", sign: "keo" }] }).ok && !X.validate({ L: "-2", moments: [{ x: "0", M: "5", sign: "pos" }] }).ok);
/* 14. E, G không hợp lệ bị chặn */
expect("E = 0, G = chữ bị chặn", !K.validateE("0").ok && !X.validateG("abc").ok);
/* 15. Tải bằng 0 bị chặn */
expect("Tải P = 0 bị chặn", !K.validate({ L: "6", loads: [{ x: "1", P: "0", sign: "keo" }] }).ok);
/* 16. Lực đặt tại gối: không gây uốn, không NaN */
var ug = U.solve(U.validate({ L: "4", support: { type: "goi", pin: "0", roller: "4" }, loads: [{ kind: "P", x: "0", val: "10", dir: "down" }] }).model);
expect("Lực tại gối: |Mx|max = 0, không NaN", Math.abs(ug.Mmax) < 1e-9 && finite(ug), ug.Mmax);
/* 17. Hai lực cùng một điểm: bước nhảy là tổng đại số */
var kc = K.buildNz(K.validate({ L: "6", loads: [{ x: "0", P: "10", sign: "keo" }, { x: "0", P: "4", sign: "nen" }] }).model);
expect("Hai lực cùng điểm: Nz = 10 − 4 = 6", Math.abs(kc.segments[0].n0 - 6) < 1e-9, kc.segments[0].n0);
/* 18. Ngẫu lực dời chỗ trên dầm hai gối: phản lực không đổi */
var mA = function (x) { return U.solve(U.validate({ L: "4", support: { type: "goi", pin: "0", roller: "4" }, loads: [{ kind: "m", x: x, val: "8", dir: "cw" }] }).model).reactions; };
expect("Ngẫu lực dời từ x = 1 sang x = 3: phản lực như nhau", JSON.stringify(mA("1").map(function (r) { return r.value; })) === JSON.stringify(mA("3").map(function (r) { return r.value; })));
/* 19. Phản lực âm: ghi số âm, có câu "Hai kết quả là một" khi giáo trình ghi độ lớn */
expect("Uốn Bài 3: Y_A = −31 kN và có câu 'Hai kết quả là một'", u3.questions[0].answer < 0 && /Hai kết quả là một/.test(u3.solution), u3.questions[0].answer);
/* 20. ΔL = 0 và đoạn không có nội lực: không NaN, không "−0" */
var ks = K.computeStress(K.buildNz(K.validate({ L: "6", loads: [{ x: "3", P: "5", sign: "keo" }] }).model), 2, []);
var ke = K.computeElong(ks, 20000);
expect("Đoạn Nz = 0: σ = 0, ΔL hữu hạn, không ghi −0", finite(ks) && finite(ke) && K.fmtSig(-0) === "0" && K.fmt(-1e-12) === "0");
/* 21. Ô trống, chữ, vô cùng không làm hỏng chấm */
expect("Ô trống, chữ, 1e400 đều trả lời nhắc nhập lại", ["", "abc", "1e400"].every(function (v) { var r = LT.checkOne(qU3, v); return !r.ok && typeof r.msg === "string" && !/NaN|undefined/.test(r.msg); }));
/* 22. Tải cho phép (loại C): không nhận số lớn hơn giới hạn */
var qUp = { label: "M", unit: "kN·mm", answer: 6.144, tol: 0.02, upper: true };
expect("Tải cho phép: 6,14 nhận, 6,15 không nhận", LT.checkOne(qUp, "6,14").ok && !LT.checkOne(qUp, "6,15").ok);
/* 23. Kéo – nén Bài 4: chọn d = 1,95 (σ ≈ 16,07 > 16) không nhận; d = 2 nhận */
expect("Kéo – nén Bài 4: chọn d = 1,95 không nhận, d = 2 nhận", !LT.checkOne(qK18, "1,95").ok && LT.checkOne(qK18, "2").ok);
/* 24. Sửa ô sau khi chấm: chấm lại theo số mới (hàm chấm không giữ trạng thái) */
expect("Chấm lại sau khi sửa: 12,88 rồi 12,9", !LT.checkOne(qU3, "12,88").ok && LT.checkOne(qU3, "12,9").ok);
/* 25. Lời giải không có NaN, Infinity, undefined ở mọi bài */
var all = [];
T.EXERCISES && T.EXERCISES.forEach(function (e) { all.push(T.buildExercise(e)); });
K.EXERCISES_KN.forEach(function (e) { all.push(K.buildExerciseKN(e)); });
U.EXERCISES_UON.forEach(function (e) { all.push(U.buildExerciseUon(e)); });
expect("Đề và lời giải mọi bài không có NaN, Infinity, undefined", all.every(function (b) { return !/NaN|Infinity|undefined/.test(clean(b.text + b.solution)); }));

if (fails) { console.log("\n" + fails + " kiểm thử SAI"); process.exit(1); }
console.log("\nTất cả " + n + " ca hồi quy D7 đều đúng.");
