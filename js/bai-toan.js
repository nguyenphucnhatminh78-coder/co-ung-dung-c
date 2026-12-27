/* Cơ ứng dụng C – Tự tạo bài toán phản lực liên kết
 * Dầm nằm ngang, hai kiểu liên kết:
 *  - hai gối: gối cố định (tên A) và gối di động (tên B) đặt ở vị trí bất kỳ trên dầm;
 *  - ngàm ở đầu trái hoặc đầu phải (tên A).
 * Tải trọng (tối đa 6): lực tập trung P thẳng đứng hoặc xiên góc α so với phương ngang,
 * mômen tập trung m, lực phân bố đều q trên một đoạn (thay bằng hợp lực Q_tđ = q·ℓ đặt ở giữa đoạn, như giáo trình Ch.4).
 * Quy ước dấu: lực sang phải (+), lực hướng lên (+), mômen ngược chiều kim đồng hồ (+).
 * Hai gối: ΣX = 0 → X_A; Σm_A = 0 → Y_B; thay vào ΣY = 0 → Y_A; kiểm tra Σm_B = 0 (như phiên bản đầu).
 * Ngàm: ΣX = 0 → X_A; ΣY = 0 → Y_A; Σm_A = 0 → m_A; kiểm tra Σm tại đầu kia.
 */
(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var EPS = 1e-9;
  var MAX_LOADS = 6;

  // Ví dụ mẫu (giữ số tròn như phiên bản đầu): Y_B = 3 kN, Y_A = 9 kN
  var EXAMPLE = { L: "6", support: { type: "goi", pin: "0", roller: "6" },
    loads: [{ kind: "P", x: "2", val: "12", dir: "down" }, { kind: "m", x: "4", val: "6", dir: "ccw" }] };

  /* Số liệu cho nút "Giải tiếp ví dụ này" ở mục Hướng dẫn từng bước.
   * Ví dụ mẫu chỉ có dầm AB (A gối cố định, B gối di động) và lực P hướng xuống tại C, không cho số;
   * chọn L = 7 m, AC = 3 m (đúng tỉ lệ AC/AB trên hình minh họa), P = 14 kN
   * (P = 14 cho số tròn: YB = 6 kN, YA = 8 kN). */
  var GUIDED = { L: "7", support: { type: "goi", pin: "0", roller: "7" },
    loads: [{ kind: "P", x: "3", val: "14", dir: "down" }],
    names: { pin: "A", roller: "B", pts: [[3, "C"]] } };

  /* Bài tập tự luyện: các Ví dụ của giáo trình Chương 4 (mục 4.3.3).
   * Hình 4.4–4.8 không có trong bản chữ của giáo trình: kích thước và chiều tải đọc từ phương trình trong lời giải,
   * đã kiểm tra lại bằng đáp số của giáo trình. Vị trí vẽ mômen m chỉ để vẽ hình (không đổi kết quả). */
  var EXERCISES = [
    { title: "Ví dụ 1 (Hình 4.4)",
      data: { L: "8", support: { type: "goi", pin: "0", roller: "8" }, names: { pin: "A", roller: "C", pts: [[5, "B"]] },
        loads: [{ kind: "q", x: "0", x2: "8", val: "0,54936", dir: "down" }, { kind: "P", x: "5", val: "0,7848", dir: "down" }] },
      intro: "Thanh đồng chất AC dài 8 m, khối lượng 56 kg trên một mét chiều dài, giữ nằm ngang nhờ bản lề A (gối cố định) và gối C. " +
        "Đặt vật nặng 80 kg lên thanh tại B, cách A 5 m. Lấy g = 9,81 m/s².",
      convert: "Trọng lượng thanh là lực phân bố đều q = 56·9,81 = 549,36 N/m = 0,54936 kN/m; vật nặng P = 80·9,81 = 784,8 N = 0,7848 kN (số đúng, không làm tròn).",
      book: "X<sub>A</sub> = 0, Y<sub>A</sub> = 2492 N, N<sub>C</sub> = 2688 N (website ghi Y<sub>C</sub>, đơn vị kN: ≈ 2,492 kN và ≈ 2,688 kN)." },
    { title: "Ví dụ 2 (Hình 4.5)",
      data: { L: "4", support: { type: "goi", pin: "0", roller: "4" }, names: { pin: "A", roller: "B", pts: [[2, "C"]] },
        loads: [{ kind: "q", x: "0", x2: "2", val: "3", dir: "down" }, { kind: "P", x: "2", val: "4", dir: "dr", ang: "30" },
          { kind: "m", x: "3", val: "10", dir: "cw" }] },
      intro: "Dầm AB dài 4 m nằm ngang, A là gối cố định, B là gối di động. Lực phân bố q = 3 kN/m trên đoạn AC = 2 m. " +
        "Tại C có lực F = 4 kN xiên xuống sang phải, hợp với phương ngang góc 30° (website gọi là P). Ngẫu lực m = 10 kN·m cùng chiều kim đồng hồ.",
      book: "X<sub>A</sub> = −2√3 ≈ −3,464 kN (ngược chiều hình vẽ), Y<sub>A</sub> = 3 kN, N<sub>B</sub> = 5 kN (website ghi Y<sub>B</sub>)." },
    { title: "Ví dụ 4 (Hình 4.7)",
      data: { L: "3", support: { type: "goi", pin: "0", roller: "2" }, names: { pin: "A", roller: "C", right: "D" },
        loads: [{ kind: "q", x: "0", x2: "2", val: "8", dir: "down" }, { kind: "m", x: "1", val: "20", dir: "cw" },
          { kind: "P", x: "3", val: "12", dir: "up" }] },
      intro: "Dầm AD dài 3 m nằm ngang, A là gối cố định, gối di động tại C cách A 2 m. Lực phân bố q = 8 kN/m trên đoạn AC. " +
        "Ngẫu lực m = 20 kN·m cùng chiều kim đồng hồ. Tại đầu D có lực P = 12 kN thẳng đứng hướng lên.",
      book: "X<sub>A</sub> = 0, Y<sub>A</sub> = 4 kN, N<sub>C</sub> = 0 (website ghi Y<sub>C</sub>)." },
    { title: "Ví dụ 5 (Hình 4.8)",
      data: { L: "3", support: { type: "ngam-trai" }, names: { right: "D", pts: [[1, "B"]] },
        loads: [{ kind: "P", x: "1", val: "20", dir: "dr", ang: "60" }, { kind: "q", x: "1", x2: "3", val: "10", dir: "down" },
          { kind: "m", x: "2", val: "8", dir: "cw" }] },
      intro: "Thanh AD dài 3 m nằm ngang, ngàm tại A. Tại B cách A 1 m có lực P = 20 kN xiên xuống sang phải, hợp với phương ngang góc 60°. " +
        "Lực phân bố q = 10 kN/m trên đoạn BD = 2 m. Ngẫu lực m = 8 kN·m cùng chiều kim đồng hồ.",
      book: "X<sub>A</sub> = −10 kN, Y<sub>A</sub> = 37,32 kN, m<sub>A</sub> = 65,32 kN·m." }
  ];

  /* ===== Tiện ích số và ký hiệu ===== */

  // Đọc số, chấp nhận cả dấu phẩy thập phân (2,5) và dấu chấm (2.5)
  function parseNum(text) {
    if (tooBig(text)) return NaN;
    var s = String(text === undefined ? "" : text).trim().replace(",", ".");
    if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(s)) return NaN;
    return Number(s);
  }
  /* Sửa 24/12 chiều (việc 5): số có trị tuyệt đối trên 10⁹ hoặc dài quá 15 ký tự: không nhận, báo "Số quá lớn".
   * parseNum trả NaN cho số như vậy; markBig thay lời báo của đúng ô đó (lời báo có cùng cấu trúc với dữ liệu nhập). */
  var TOO_BIG = "Số quá lớn: chỉ nhập số có trị tuyệt đối không quá 10⁹ và dài không quá 15 ký tự.";
  function tooBig(text) {
    var s = String(text === undefined || text === null ? "" : text).trim();
    if (!s) return false;
    if (s.length > 15) return true;
    var v = Number(s.replace(",", ".").replace(/\u2212/g, "-"));
    return isFinite(v) && Math.abs(v) > 1e9;
  }
  function markBig(raw, err) {
    if (!raw || !err || typeof err !== "object") return;
    Object.keys(err).forEach(function (k) {
      var r = raw[k] !== undefined ? raw[k] : (raw.support && raw.support[k] !== undefined ? raw.support[k] : undefined);
      if (typeof err[k] === "string") { if (err[k] && (typeof r === "string" || typeof r === "number") && tooBig(r)) err[k] = TOO_BIG; }
      else if (err[k] && typeof err[k] === "object") markBig(r, err[k]);
    });
  }
  function wrapOne(f) { return function (raw) { var r = f.apply(null, arguments); if (r && !r.ok && tooBig(raw)) r.error = TOO_BIG; return r; }; }


  // Định dạng số: tối đa 3 chữ số thập phân, dùng dấu phẩy
  // Làm tròn đối xứng: làm tròn trị tuyệt đối rồi gắn dấu, để x và −x in ra cùng chữ số (rà soát độc lập 24/12, B2)
  function rAbs(x, k) { var a = Math.round(Math.abs(x) * k) / k; return x < 0 ? -a : a; }
  function fmt(x) {
    if (Math.abs(x) < EPS) x = 0;
    var r = rAbs(x, 1000);
    if (r === 0) r = 0; // bỏ "-0"
    var s = String(r).replace(".", ",").replace("-", "−");
    nhoSo(s, x);
    return s;
  }

  /* Sửa 24/12 chiều (việc 4): phép tính in ra "a − b = c" phải đúng khi bấm máy với a, b như đã in.
   * fmt ghi nhớ số nào đã làm tròn khi in (trị tuyệt đối → giá trị chính xác). Khi một biểu thức số in ra không cho đúng c
   * (lệch quá nửa đơn vị chữ số cuối của c), in lại các số đã làm tròn trong biểu thức với thêm chữ số (4, 5, … chữ số thập phân)
   * cho tới khi khớp. Kết quả c (đáp số) giữ nguyên 3 chữ số thập phân như cũ. */
  var DA_IN = {};   // chuỗi số đã in (trị tuyệt đối) → các giá trị chính xác đã in ra chuỗi đó
  function nhoSo(s, x) {
    var k = s.replace("−", ""), ax = Math.abs(x);
    if (Math.abs(rAbs(ax, 1000) - ax) < 1e-12) return;
    var l = DA_IN[k] || (DA_IN[k] = []);
    if (!l.some(function (v) { return Math.abs(v - ax) < 1e-12; }) && l.length < 4) l.push(ax);
  }
  function tinhChu(t) {
    var e = String(t).replace(/<[^>]+>/g, "").replace(/−/g, "-").replace(/,/g, ".").replace(/·|×/g, "*");
    if (!/^[\d.+\-*\/()\s]+$/.test(e) || !/\d/.test(e)) return NaN;
    try { var v = Function("return (" + e + ")")(); return typeof v === "number" && isFinite(v) ? v : NaN; } catch (er) { return NaN; }
  }
  function khopIn(expr, x) {
    var shown = rAbs(x, 1000);
    var dung = function (t) { var v = tinhChu(t); return isNaN(v) || Math.abs(v - shown) <= 0.0005 * (1 + 1e-4) + 1e-12; };   // giá trị đúng nằm ngay ranh giới làm tròn: cho phép lệch rất nhỏ
    if (dung(expr)) return expr;
    // các số trong biểu thức đã làm tròn khi in; một chuỗi có thể ứng với vài giá trị: thử lần lượt (tối đa 64 cách)
    var toks = [];
    (expr.match(/\d+(?:,\d+)?/g) || []).forEach(function (m) { if (DA_IN[m] && toks.indexOf(m) < 0) toks.push(m); });
    var combos = [{}];
    toks.forEach(function (k) {
      var next = [];
      combos.forEach(function (c) { DA_IN[k].forEach(function (v) { if (next.length < 64) { var o = {}; for (var q in c) o[q] = c[q]; o[k] = v; next.push(o); } }); });
      combos = next;
    });
    // Tối đa 4 chữ số thập phân (yêu cầu 24/12: không in số quá 4 chữ số thập phân). Không khớp được thì KHOP.lech = true và
    // KHOP.giaTri = giá trị bấm máy của biểu thức đã in (4 chữ số): dòng trung gian in kết quả theo giá trị đó.
    var t4 = expr;
    // dòng trung gian (trungGian): tối đa 4 chữ số; dòng đáp số: in thêm tới 6 chữ số khi 4 chữ số chưa đủ (hiếm, khoảng 1 %)
    for (var d = 4; d <= (KHOP.trungGian ? 4 : 6); d++) {
      for (var i = 0; i < combos.length; i++) {
        var c = combos[i];
        var t = expr.replace(/\d+(?:,\d+)?/g, function (m) { return c[m] === undefined ? m : String(rAbs(c[m], Math.pow(10, d))).replace(".", ","); });
        if (i === 0 && d === 4) t4 = t;
        if (dung(t)) return t;
      }
    }
    KHOP.lech = true; KHOP.giaTri = tinhChu(t4);
    return t4;
  }
  var KHOP = { lech: false, giaTri: NaN, trungGian: false };
  // Dòng trung gian "biểu thức = c": c lấy theo đúng các số đã in (bấm máy ra đúng c); đáp số in đậm không đi qua hàm này
  function trungGian(expr, x) {
    KHOP.lech = false; KHOP.trungGian = true;
    var t = khopIn(expr, x);
    KHOP.trungGian = false;
    var v = KHOP.lech && !isNaN(KHOP.giaTri) ? KHOP.giaTri : x;
    return { t: t, v: v };
  }
  // "biểu thức = c" (hoặc ≈ c): biểu thức đã khớp với c
  // Dòng đáp số (lớp dong-dap-so): được in tới 6 chữ số thập phân để bấm máy ra đúng đáp số in đậm (thầy chọn "Làm theo đề xuất", 26/12)
  function bang(expr, x) { return khopIn(expr, x) + eq(x); }

  // Dấu "=" khi số in ra đúng bằng giá trị tính, "≈" khi đã làm tròn (rà soát lần 3, trang 4)
  function eq(x) {
    if (Math.abs(x) < EPS) return " = ";
    return Math.abs(rAbs(x, 1000) - x) > 1e-9 * Math.max(1, Math.abs(x)) ? " ≈ " : " = ";
  }

  // Số liệu đề (nhập vào): giữ tới 5 chữ số thập phân để không làm tròn số của đề
  function fmtV(x) {
    var r = rAbs(x, 1e5);
    if (r === 0) r = 0;
    return String(r).replace(".", ",").replace("-", "−");
  }

  // Làm tròn 3 chữ số như fmt (để kiểm tra bằng đúng số đã in)
  function rnd3(x) { return rAbs(x, 1000); }

  // Phân số gọn p/q (q ≤ 60) nếu x đúng bằng phân số đó, ví dụ 23/3; không có thì trả null
  function toFrac(x) {
    for (var q = 2; q <= 60; q++) {
      var p = Math.round(x * q);
      if (Math.abs(p / q - x) < 1e-9) return (p < 0 ? "−" : "") + Math.abs(p) + "/" + q;
    }
    return null;
  }

  // Số âm được đặt trong ngoặc khi đứng sau dấu phép tính
  function paren(x) {
    return x < -EPS ? "(" + fmt(x) + ")" : fmt(x);
  }

  function sym(main, sub) {
    return sub ? main + "<sub>" + sub + "</sub>" : main;
  }

  // Ghép các số hạng {sign, text} thành biểu thức: "a − b + c"
  function joinTerms(terms) {
    if (!terms.length) return "0";
    return terms.map(function (t, i) {
      if (i === 0) return (t.sign < 0 ? "−" : "") + t.text;
      return (t.sign < 0 ? " − " : " + ") + t.text;
    }).join("");
  }

  function flip(terms) {
    return terms.map(function (t) {
      return { sign: -t.sign, text: t.text };
    });
  }

  function near(a, b) { return Math.abs(a - b) < 1e-7; }

  /* Chiều lực P: sx, sy là dấu thành phần ngang, đứng (0: không có thành phần đó) */
  var DIR_P = {
    down: { sx: 0, sy: -1, t: "thẳng đứng, hướng xuống", o: "↓ Thẳng đứng, hướng xuống" },
    up: { sx: 0, sy: 1, t: "thẳng đứng, hướng lên", o: "↑ Thẳng đứng, hướng lên" },
    dr: { sx: 1, sy: -1, t: "xiên xuống, sang phải", o: "↘ Xiên xuống, sang phải" },
    dl: { sx: -1, sy: -1, t: "xiên xuống, sang trái", o: "↙ Xiên xuống, sang trái" },
    ur: { sx: 1, sy: 1, t: "xiên lên, sang phải", o: "↗ Xiên lên, sang phải" },
    ul: { sx: -1, sy: 1, t: "xiên lên, sang trái", o: "↖ Xiên lên, sang trái" }
  };

  /* ===== Kiểm tra dữ liệu nhập ===== */

  // raw = { L, support: { type, pin, roller }, loads: [{ kind, x, x2, val, dir, ang }], names }
  function validate(raw) {
    var notNumber = "Hãy nhập một số (ví dụ: 6 hoặc 2,5).";
    var loadsRaw = raw.loads || [];
    var errors = { L: "", pin: "", roller: "", general: "",
      loads: loadsRaw.map(function () { return { x: "", x2: "", val: "", dir: "", ang: "" }; }) };
    var L = parseNum(raw.L);
    if (String(raw.L === undefined ? "" : raw.L).trim() === "") errors.L = "Hãy nhập chiều dài dầm L.";
    else if (isNaN(L)) errors.L = notNumber;
    else if (L <= 0) errors.L = "Chiều dài dầm L phải lớn hơn 0.";
    var okL = !errors.L;

    function inBeam(v, what) {
      if (String(v === undefined ? "" : v).trim() === "") return "Hãy nhập vị trí " + what + ".";
      var n = parseNum(v);
      if (isNaN(n)) return notNumber;
      if (!okL) return "Hãy nhập chiều dài L hợp lệ trước.";
      if (n < -EPS || n > L + EPS) return "Vị trí phải nằm trên dầm: 0 ≤ x ≤ L = " + fmtV(L) + " m.";
      return "";
    }

    var s = raw.support || {};
    var sup = { type: s.type };
    if (s.type === "goi") {
      errors.pin = inBeam(s.pin, "gối cố định");
      errors.roller = inBeam(s.roller, "gối di động");
      sup.pin = parseNum(s.pin);
      sup.roller = parseNum(s.roller);
      if (!errors.pin && !errors.roller && near(sup.pin, sup.roller)) errors.roller = "Hai gối phải đặt ở hai vị trí khác nhau.";
    } else if (s.type !== "ngam-trai" && s.type !== "ngam-phai") {
      errors.general = "Hãy chọn kiểu liên kết.";
    }
    if (loadsRaw.length > MAX_LOADS) errors.general = "Công cụ này nhận tối đa " + MAX_LOADS + " tải trọng.";

    var loads = loadsRaw.map(function (r, i) {
      var e = errors.loads[i];
      var ld = { kind: r.kind, dir: r.dir };
      var v = parseNum(r.val);
      if (String(r.val === undefined ? "" : r.val).trim() === "") e.val = "Hãy nhập trị số.";
      else if (isNaN(v)) e.val = notNumber;
      else if (v <= 0) e.val = "Trị số phải lớn hơn 0 (chiều chọn ở ô Chiều).";
      ld.val = v;
      if (r.kind === "q") {
        e.x = inBeam(r.x, "đầu đoạn q");
        e.x2 = inBeam(r.x2, "cuối đoạn q");
        ld.x = parseNum(r.x);
        ld.x2 = parseNum(r.x2);
        if (!e.x && !e.x2 && ld.x2 <= ld.x + EPS) e.x2 = "Cuối đoạn q phải lớn hơn đầu đoạn.";
        if (r.dir !== "down" && r.dir !== "up") e.dir = "Hãy chọn chiều q.";
      } else if (r.kind === "P" || r.kind === "m") {
        e.x = inBeam(r.x, r.kind === "P" ? "đặt lực" : "vẽ mômen");
        ld.x = parseNum(r.x);
        if (r.kind === "m" && r.dir !== "cw" && r.dir !== "ccw") e.dir = "Hãy chọn chiều quay.";
        if (r.kind === "P") {
          var d = DIR_P[r.dir];
          if (!d) e.dir = "Hãy chọn chiều lực.";
          else if (d.sx !== 0) {
            var a = parseNum(r.ang);
            if (String(r.ang === undefined ? "" : r.ang).trim() === "") e.ang = "Hãy nhập góc α (độ).";
            else if (isNaN(a)) e.ang = notNumber;
            else if (a <= 0 || a >= 90) e.ang = "Góc α phải lớn hơn 0° và nhỏ hơn 90°. Lực thẳng đứng thì chọn chiều ↓ hoặc ↑.";
            ld.ang = a;
          }
        }
      } else {
        e.dir = "Hãy chọn loại tải.";
      }
      return ld;
    });

    var ok = !errors.L && !errors.pin && !errors.roller && !errors.general &&
      errors.loads.every(function (e) { return !e.x && !e.x2 && !e.val && !e.dir && !e.ang; });
    return { ok: ok, errors: errors,
      model: ok ? { L: L, support: sup, loads: loads, names: raw.names || {} } : null };
  }

  /* ===== Tên điểm, tên tải, các lực ===== */

  // Liên kết đặt tên trước (gối cố định / ngàm: A, gối di động: B), đầu dầm còn lại lấy chữ tiếp theo
  function pointNames(model) {
    var n = model.names || {};
    var s = model.support;
    var L = model.L;
    var out = {};
    var used = {};
    if (s.type === "goi") {
      out.fix = n.pin || "A"; out.xFix = s.pin;
      out.rol = n.roller || "B"; out.xRol = s.roller;
      used[out.fix] = used[out.rol] = true;
    } else {
      out.fix = n.fix || "A"; out.xFix = s.type === "ngam-trai" ? 0 : L;
      used[out.fix] = true;
    }
    ["left", "right"].forEach(function (k) { if (n[k]) used[n[k]] = true; });
    // Tên điểm giữa dầm của đề gốc (ví dụ B tại x = 5 m ở Hình 4.4) chỉ giữ khi tại đó vẫn còn tải và không trùng gối,
    // không trùng tên đã dùng (rà soát lần 4, trang 5: sửa đề xong không còn hai điểm cùng tên B)
    var hasLoad = function (x) {
      return model.loads.some(function (ld) { return near(ld.x, x) || (ld.kind === "q" && near(ld.x2, x)); });
    };
    var isSup = function (x) { return near(x, out.xFix) || (s.type === "goi" && near(x, out.xRol)); };
    // taken: tên đã gắn với một điểm cụ thể (gối, điểm đặt tải); used: thêm cả tên đầu dầm do đề đặt, để không bốc trùng
    var taken = {};
    taken[out.fix] = true;
    if (s.type === "goi") taken[out.rol] = true;
    out.pts = (n.pts || []).filter(function (p) {
      return p[0] > -EPS && p[0] < L + EPS && hasLoad(p[0]) && !isSup(p[0]) && !taken[p[1]];
    });
    out.pts.forEach(function (p) { used[p[1]] = taken[p[1]] = true; });
    var pool = "ABCDEFGH".split("").filter(function (c) { return !used[c]; });
    [["left", 0], ["right", L]].forEach(function (e) {
      var x = e[1];
      var pt = out.pts.filter(function (p) { return near(p[0], x); })[0];
      if (near(x, out.xFix)) out[e[0]] = out.fix;
      else if (s.type === "goi" && near(x, out.xRol)) out[e[0]] = out.rol;
      else if (pt) out[e[0]] = pt[1];
      else out[e[0]] = n[e[0]] && !taken[n[e[0]]] ? n[e[0]] : pool.shift();
      used[out[e[0]]] = taken[out[e[0]]] = true;
    });
    out.pts = out.pts.filter(function (p) { return p[0] > EPS && p[0] < L - EPS; });
    // Ngàm: đầu tự do (dùng để kiểm tra Σm)
    if (s.type !== "goi") { out.free = s.type === "ngam-trai" ? out.right : out.left; out.xFree = s.type === "ngam-trai" ? L : 0; }
    return out;
  }

  // Tên tải: một tải cùng loại thì P, m, q; nhiều tải thì P₁, P₂…
  function loadSub(model, i) {
    var ld = model.loads[i];
    var k = model.loads.slice(0, i + 1).filter(function (l) { return l.kind === ld.kind; }).length;
    var cnt = model.loads.filter(function (l) { return l.kind === ld.kind; }).length;
    return cnt > 1 ? String(k) : "";
  }

  // Đổi tải trọng thành các lực (thành phần ngang, đứng) và các mômen tập trung
  function buildForces(model) {
    var forces = [];
    var moms = [];
    model.loads.forEach(function (ld, i) {
      var sb = loadSub(model, i);
      if (ld.kind === "P") {
        var d = DIR_P[ld.dir];
        var name = sym("P", sb);
        var plain = "P" + sb;
        if (d.sx === 0) {
          forces.push({ i: i, kind: "P", html: name, plain: plain, x: ld.x, Fx: 0, Fy: d.sy * ld.val,
            vSym: name, vNum: fmtV(ld.val), incl: false });
        } else {
          var a = ld.ang * Math.PI / 180;
          var sa = Math.sin(a);
          var ca = Math.cos(a);
          var angT = fmtV(ld.ang) + "°";
          forces.push({ i: i, kind: "P", html: name, plain: plain, x: ld.x, Fx: d.sx * ld.val * ca, Fy: d.sy * ld.val * sa, incl: true,
            angT: angT, vSym: name + " sin " + angT, vNum: fmt(ld.val * sa), hSym: name + " cos " + angT, hNum: fmt(ld.val * ca) });
        }
      } else if (ld.kind === "q") {
        var Q = ld.val * (ld.x2 - ld.x);
        var qn = sym("Q", sb ? sb : "tđ");
        forces.push({ i: i, kind: "Q", html: qn, plain: "Q" + sb, x: (ld.x + ld.x2) / 2, Fx: 0, Fy: (ld.dir === "down" ? -1 : 1) * Q,
          vSym: qn, vNum: fmtV(Q), Q: Q, qName: sym("q", sb), len: ld.x2 - ld.x });
      } else {
        moms.push({ i: i, html: sym("m", sb), plain: "m" + sb, x: ld.x, M: (ld.dir === "ccw" ? 1 : -1) * ld.val, num: fmtV(ld.val) });
      }
    });
    return { forces: forces, moms: moms };
  }

  /* ===== Tính phản lực ===== */

  function solve(model) {
    DA_IN = {};   // việc 4: số đã làm tròn của đề này (solve tạo chuỗi số của các thành phần lực)
    var nm = pointNames(model);
    var fm = buildForces(model);
    var sumFx = 0;
    var sumFy = 0;
    fm.forces.forEach(function (f) { sumFx += f.Fx; sumFy += f.Fy; });
    var sumM = fm.moms.reduce(function (s, m) { return s + m.M; }, 0);
    // Tổng mômen của tải đối với điểm có hoành độ xr (ngược chiều kim đồng hồ dương)
    function momLoads(xr) {
      return fm.forces.reduce(function (s, f) { return s + f.Fy * (f.x - xr); }, 0) + sumM;
    }
    var r = { model: model, L: model.L, type: model.support.type, nm: nm, forces: fm.forces, moms: fm.moms,
      sumFx: sumFx, sumFy: sumFy, sumM: sumM, momLoads: momLoads };
    r.X = -sumFx;
    if (r.type === "goi") {
      var d = nm.xRol - nm.xFix;           // có dấu: gối di động bên phải gối cố định thì d > 0
      r.d = d;
      r.Y2 = -momLoads(nm.xFix) / d;        // Σm_A = 0
      r.Y = -sumFy - r.Y2;                  // ΣY = 0
      r.check = r.Y * (nm.xFix - nm.xRol) + momLoads(nm.xRol);   // Σm_B, phải bằng 0
    } else {
      r.Y = -sumFy;                         // ΣY = 0
      r.mA = -momLoads(nm.xFix);            // Σm_A = 0
      r.check = r.mA + r.Y * (nm.xFix - nm.xFree) + momLoads(nm.xFree);   // Σm tại đầu tự do
    }
    var A = nm.fix;
    r.reactions = [{ key: "X", kind: "X", html: sym("X", A), plain: "X" + A, value: r.X, x: nm.xFix },
      { key: "Y", kind: "F", html: sym("Y", A), plain: "Y" + A, value: r.Y, x: nm.xFix }];
    if (r.type === "goi") r.reactions.push({ key: "Y2", kind: "F", html: sym("Y", nm.rol), plain: "Y" + nm.rol, value: r.Y2, x: nm.xRol });
    else r.reactions.push({ key: "mA", kind: "C", html: sym("m", A), plain: "m" + A, value: r.mA, x: nm.xFix });
    return r;
  }

  /* ===== Lời nói về tải trọng ===== */

  function posText(r, x) {
    var nm = r.nm;
    if (near(x, nm.xFix)) return "tại " + nm.fix;
    if (r.type === "goi" && near(x, nm.xRol)) return "tại " + nm.rol;
    if (near(x, 0)) return "tại " + nm.left + " (đầu trái)";
    if (near(x, r.L)) return "tại " + nm.right + " (đầu phải)";
    var dA = Math.abs(x - nm.xFix);
    var side = near(nm.xFix, 0) ? "" : x > nm.xFix ? " về bên phải" : " về bên trái";
    return "cách " + nm.fix + " " + fmtV(dA) + " m" + side;
  }

  function loadLine(r, i) {
    var ld = r.model.loads[i];
    var f = r.forces.filter(function (o) { return o.i === i; })[0];
    if (ld.kind === "P") {
      var s = "Lực " + f.html + " = " + fmtV(ld.val) + " kN, " + DIR_P[ld.dir].t + ", đặt " + posText(r, ld.x) + ".";
      if (f.incl) {
        s += " Lực hợp với phương ngang góc α = " + f.angT + ", phân tích thành hai thành phần: " +
          f.hSym + " = " + f.hNum + " kN (nằm ngang, " + (f.Fx > 0 ? "sang phải" : "sang trái") + ") và " +
          f.vSym + " = " + f.vNum + " kN (thẳng đứng, " + (f.Fy > 0 ? "hướng lên" : "hướng xuống") + ").";
      }
      return s;
    }
    if (ld.kind === "q") {
      return "Lực phân bố đều " + f.qName + " = " + fmtV(ld.val) + " kN/m, hướng " + (ld.dir === "down" ? "xuống" : "lên") +
        ", trên đoạn dài ℓ = " + fmtV(f.len) + " m (từ x = " + fmtV(ld.x) + " m đến x = " + fmtV(ld.x2) + " m). " +
        "Thay bằng hợp lực " + f.html + " = " + f.qName + "·ℓ = " + fmtV(ld.val) + "·" + fmtV(f.len) + " = " + f.vNum + " kN, " +
        "hướng " + (ld.dir === "down" ? "xuống" : "lên") + ", đặt ở giữa đoạn (x = " + fmtV(f.x) + " m).";
    }
    var m = r.moms.filter(function (o) { return o.i === i; })[0];
    return "Ngẫu lực (mômen tập trung) " + m.html + " = " + m.num + " kN·m, quay " + (ld.dir === "ccw" ? "ngược" : "cùng") +
      " chiều kim đồng hồ (vẽ trên hình tại x = " + fmtV(ld.x) + " m; vị trí này không làm đổi kết quả).";
  }

  /* ===== Vẽ hình SVG ===== */

  function el(tag, attrs, parent) {
    var node = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach(function (k) {
      node.setAttribute(k, attrs[k]);
    });
    if (parent) parent.appendChild(node);
    return node;
  }

  // Nhãn có chỉ số dưới: parts = [["Y"], ["A", true], [" = 5"]]
  function label(parent, x, y, parts, cls, anchor) {
    var t = el("text", { x: x, y: y, "class": "lbl " + (cls || "") }, parent);
    if (anchor) t.setAttribute("text-anchor", anchor);
    var shifted = false;
    parts.forEach(function (p) {
      var span = el("tspan", {}, t);
      span.textContent = p[0];
      if (p[1]) {
        span.setAttribute("class", "sub");
        span.setAttribute("dy", "4");
        shifted = true;
      } else if (shifted) {
        span.setAttribute("dy", "-4");
        shifted = false;
      }
    });
    return t;
  }

  // Bề rộng ước lượng của nhãn (để xếp chữ không chồng nhau)
  function textW(parts, px) {
    var s = parts.map(function (p) { return p[0]; }).join("");
    if (typeof window !== "undefined" && window.TikzVe && window.TikzVe.measure) return window.TikzVe.measure(s, px || 15);
    return s.length * 8;
  }

  function nameParts(html, tail) {
    var m = /^(.*?)<sub>(.*)<\/sub>$/.exec(html);
    var parts = m ? [[m[1]], [m[2], true]] : [[html]];
    if (tail) parts.push([tail]);
    return parts;
  }

  var BEAM_H = 16;     // bề dày dầm trên hình
  var SUP_S = 54;      // cỡ gối đỡ (tham số s của TikzVe.pin, TikzVe.roller, TikzVe.wall)
  var MOM_R = 25;      // bán kính nửa vòng mômen

  function draw(svg, r, view) {
    drawFigure(svg, r, view || {});
    if (typeof window !== "undefined" && window.TikzVe) window.TikzVe.typeset(svg);
  }

  function drawFigure(svg, r, view) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = Math.max(340, Math.round(view.W || 480));
    var small = W < 440;
    var X0 = small ? 52 : 64;
    var X1 = W - (small ? 44 : 60);
    var L = r.L;
    var sc = (X1 - X0) / L;
    function X(x) { return X0 + x * sc; }
    var model = r.model;
    var nm = r.nm;
    var hasIncl = r.forces.some(function (f) { return f.incl; });
    var hasQ = model.loads.some(function (ld) { return ld.kind === "q"; });
    var BY = (hasQ ? 112 : hasIncl ? 108 : 100) + (model.loads.length >= 3 ? 18 : 0);
    var top = BY - BEAM_H / 2;
    var bottom = BY + BEAM_H / 2;
    var showReact = !view.noReact;

    // Vị trí đặc biệt cho đường kích thước: hai đầu dầm, liên kết, điểm đặt tải, hai đầu đoạn q
    var xs = [0, L];
    if (r.type === "goi") xs.push(nm.xFix, nm.xRol);
    model.loads.forEach(function (ld) { xs.push(ld.x); if (ld.kind === "q") xs.push(ld.x2); });
    xs.sort(function (a, b) { return a - b; });
    xs = xs.filter(function (x, i) { return i === 0 || !near(x, xs[i - 1]); });
    var twoRows = xs.length > 2;
    var DY = BY + (showReact || r.type === "goi" ? 96 : 62);
    var H = DY + (twoRows ? 26 : 0) + 16;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);

    // Mômen tập trung: vẽ dưới dầm khi cùng điểm có lực P hoặc nằm trong đoạn q (trừ khi ở gối/ngàm)
    function isSup(x) { return near(x, nm.xFix) || (r.type === "goi" && near(x, nm.xRol)); }
    var momBelow = model.loads.map(function (ld) {
      if (ld.kind !== "m") return false;
      var hasP = model.loads.some(function (o) { return o.kind === "P" && near(o.x, ld.x); });
      var inQ = model.loads.some(function (o) { return o.kind === "q" && ld.x > o.x - EPS && ld.x < o.x2 + EPS; });
      return (hasP || inQ) && !isSup(ld.x);
    });

    // Đường gióng (vẽ trước để không nét nào đè lên gối, lực)
    var gx = el("g", { "class": "dim-exts" }, svg);

    // Liên kết (ẩn khi giải phóng liên kết)
    var sup = el("g", { "class": "beam-supports" }, svg);
    if (r.type === "goi") {
      window.TikzVe.pin(sup, X(nm.xFix), bottom, SUP_S);
      window.TikzVe.roller(sup, X(nm.xRol), bottom, SUP_S);
    } else if (r.type === "ngam-trai") {
      window.TikzVe.wall(sup, X0, BY - 34, BY + 34, "left", SUP_S);
    } else {
      window.TikzVe.wall(sup, X1, BY - 34, BY + 34, "right", SUP_S);
    }

    // Dầm
    el("rect", { x: X0, y: top, width: X1 - X0, height: BEAM_H, "class": "body beam-body" }, svg);
    if (r.type === "goi") {
      el("circle", { cx: X(nm.xFix), cy: BY, r: 4, "class": "pin" }, svg);
      el("circle", { cx: X(nm.xRol), cy: BY, r: 4, "class": "pin" }, svg);
    }

    // Đoạn có lực phân bố q (để lực P không vẽ chồng lên dải q)
    var qSpans = model.loads.filter(function (ld) { return ld.kind === "q"; }).map(function (ld) { return [X(ld.x), X(ld.x2)]; });
    function inQ(x0, x1) {
      var lo = Math.min(x0, x1);
      var hi = Math.max(x0, x1);
      return qSpans.some(function (q) { return hi > q[0] + 1 && lo < q[1] - 1; });
    }
    var qTop = BY - 46;
    var momUpX = [];
    model.loads.forEach(function (ld, i) { if (ld.kind === "m" && !momBelow[i]) momUpX.push(X(ld.x)); });

    /* Nhãn chữ: mỗi nhãn có vài chỗ đặt thử (x, y, canh lề, bước dịch lên/xuống khi vướng).
     * Đặt sau cùng, theo thứ tự ưu tiên, chọn chỗ đầu tiên không chồng chữ đã đặt. */
    var queue = [];
    var obst = [];        // vật cản: đường lực cắt qua hàng chữ, gối đỡ, cung mômen
    if (r.type === "goi") {
      [[nm.xFix, 0.5], [nm.xRol, 0.6]].forEach(function (sp) {
        var sx = X(sp[0]);
        obst.push({ x0: sx - 0.36 * SUP_S, x1: sx + 0.36 * SUP_S, y0: bottom - 2, y1: bottom + sp[1] * SUP_S + 2 });
      });
    }
    function want(g, parts, cls, cands, prio, px) {
      queue.push({ g: g, parts: parts, cls: cls, cands: cands, prio: prio, w: textW(parts, px || 16), n: queue.length });
    }
    // Nhãn đặt cố định (tên điểm, phản lực): đặt trước, các nhãn khác tránh chúng
    function fixed(g, x, y, parts, cls, anchor) {
      want(g, parts, cls, [[x, y, anchor || "start", 0]], 0);
    }

    // Lực P: tính vị trí trước (mũi tên, chỗ đặt nhãn)
    var vLines = [];      // đường thẳng đứng của lực P cắt qua dải q
    var pDraw = [];
    model.loads.forEach(function (ld, i) {
      if (ld.kind !== "P") return;
      var f = r.forces.filter(function (o) { return o.i === i; })[0];
      var px = X(ld.x);
      var d = DIR_P[ld.dir];
      var parts = nameParts(f.html, " = " + fmtV(ld.val) + " kN");
      var w = textW(parts, 15);
      var it = { f: f, ld: ld, px: px, d: d, parts: parts, w: w };
      if (d.sx === 0) {
        var inside = inQ(px - 0.5, px + 0.5);
        var yTop = inside ? qTop - 30 : BY - 70;
        var yB = momUpX.some(function (mx) { return Math.abs(mx - px) < 0.5; }) ? BY - MOM_R - 6 : top - 1;
        it.line = d.sy < 0 ? [px, yTop, px, yB] : [px, yB, px, yTop];
        if (inside) {
          // Lực nằm trong dải q: ghi nhãn ngay trên đầu mũi tên
          var cx = Math.min(Math.max(px, w / 2 + 4), W - w / 2 - 4);
          it.cands = [[cx, yTop - 6, "middle", -18], [px + 6, yTop + 8, "start", -18], [px - 6, yTop + 8, "end", -18]];
          obst.push({ x0: px - 3, x1: px + 3, y0: yTop, y1: top });
          vLines.push(px);
        } else {
          it.cands = [[px + 7, BY - 58, "start", -18], [px - 7, BY - 58, "end", -18]];
          obst.push({ x0: px - 2, x1: px + 2, y0: BY - 70, y1: top });
        }
      } else {
        var a = ld.ang * Math.PI / 180;
        var ux = d.sx * Math.cos(a);
        var uy = -d.sy * Math.sin(a);       // tọa độ SVG: y hướng xuống
        var len = 66;
        // Vẽ phía trên dầm; nếu mũi tên cắt qua dải q thì vẽ phía dưới dầm (cùng giá, cùng chiều)
        var upFar = d.sy < 0 ? px - ux * len : px + ux * len;
        var below = inQ(px, upFar);
        if (below) len = 52;
        var P0 = below ? [px, bottom + 1] : [px, top - 1];
        var tip;
        var tail;
        var far;
        if (!below) {
          if (d.sy < 0) { tip = P0; tail = [px - ux * len, P0[1] - uy * len]; far = tail; }
          else { tail = P0; tip = [px + ux * len, P0[1] + uy * len]; far = tip; }
        } else {
          if (d.sy < 0) { tail = P0; tip = [px + ux * len, P0[1] + uy * len]; far = tip; }
          else { tip = P0; tail = [px - ux * len, P0[1] - uy * len]; far = tail; }
        }
        it.line = [tail[0], tail[1], tip[0], tip[1]];
        it.P0 = P0;
        it.far = far;
        // Trên dầm: nhãn ở đuôi/đầu xa, phía ngoài. Dưới dầm: nhãn dưới đầu xa, lùi về phía điểm đặt (tránh phản lực ở gối)
        var toRight = below ? far[0] < px : far[0] >= px;
        var ly2 = below ? far[1] + 17 : far[1] - 6;
        var st = below ? 18 : -18;
        it.cands = [[toRight ? far[0] + 4 : far[0] - 4, ly2, toRight ? "start" : "end", st],
          [toRight ? far[0] - 4 : far[0] + 4, ly2, toRight ? "end" : "start", st]];
        // (26/12) thêm chỗ ở phía bên kia điểm đặt, ngang đầu xa (khi phía đầu xa vướng phản lực ở gối)
        if (below) it.cands.push(far[0] >= px ? [px - 6, ly2, "end", 0] : [px + 6, ly2, "start", 0]);
        // Đường lực xiên: thêm vài điểm vật cản dọc theo mũi tên
        for (var t = 0.2; t < 1; t += 0.2) {
          var qx = P0[0] + (far[0] - P0[0]) * t;
          var qy = P0[1] + (far[1] - P0[1]) * t;
          obst.push({ x0: qx - 2, x1: qx + 2, y0: qy - 2, y1: qy + 2 });
        }
      }
      pDraw.push(it);
    });

    // Lực phân bố q
    model.loads.forEach(function (ld, i) {
      if (ld.kind !== "q") return;
      var g = el("g", { "class": "load" }, svg);
      var a = X(ld.x);
      var b = X(ld.x2);
      el("rect", { x: a, y: qTop, width: b - a, height: top - qTop, "class": "tt-qband" }, g);
      obst.push({ x0: a, x1: b, y0: qTop + 2, y1: top });
      el("line", { x1: a, y1: qTop, x2: b, y2: qTop, "class": "tt-qline" }, g);
      var n = Math.max(2, Math.round((b - a) / 22));
      for (var k = 0; k <= n; k++) {
        var xx = a + (b - a) * k / n;
        if (vLines.some(function (vx) { return Math.abs(vx - xx) < 5; })) continue;
        var yEnd = momUpX.some(function (mx) { return Math.abs(xx - mx) < MOM_R + 4; }) ? BY - MOM_R - 6 : top - 1;
        if (yEnd - qTop < 10) continue;
        if (ld.dir === "down") el("line", { x1: xx, y1: qTop, x2: xx, y2: yEnd, "class": "tt-qarr" }, g);
        else el("line", { x1: xx, y1: yEnd, x2: xx, y2: qTop + 1, "class": "tt-qarr" }, g);
      }
      var sb = loadSub(model, i);
      var parts = nameParts(sym("q", sb), " = " + fmtV(ld.val) + " kN/m");
      var w = textW(parts, 16);
      var y = qTop - 7;
      var clamp = function (cx) { return Math.min(Math.max(cx, w / 2 + 4), W - w / 2 - 4); };
      // Thử giữa dải, sát trái, sát phải
      want(g, parts, "lbl-blue", [[clamp((a + b) / 2), y, "middle", -18], [clamp(a + w / 2 + 2), y, "middle", -18],
        [clamp(b - w / 2 - 2), y, "middle", -18]], 2);
    });

    // Vẽ lực P (sau dải q để mũi tên nằm trên)
    pDraw.forEach(function (it) {
      var g = el("g", { "class": "load" }, svg);
      el("line", { x1: it.line[0], y1: it.line[1], x2: it.line[2], y2: it.line[3], "class": "force-blue" }, g);
      if (it.P0) {
        // Góc α giữa giá của lực và mặt dầm (phương ngang)
        var P0 = it.P0;
        var vx = it.far[0] - P0[0];
        var vy = it.far[1] - P0[1];
        var vl = Math.sqrt(vx * vx + vy * vy);
        vx /= vl; vy /= vl;
        var hx = vx > 0 ? 1 : -1;
        var R = 24;
        var sweep = hx * vy > 0 ? 1 : 0;
        el("path", { d: "M " + (P0[0] + R * hx) + " " + P0[1] + " A " + R + " " + R + " 0 0 " + sweep + " " + (P0[0] + R * vx) + " " + (P0[1] + R * vy),
          "class": "tt-angle" }, g);
        var bx = hx + vx;
        var by = vy;
        var bl = Math.sqrt(bx * bx + by * by);
        // Số đo góc gắn với cung góc: chọn chỗ trong góc (gần phân giác) không chạm mũi tên và mặt dầm,
        // đặt cố định để các nhãn khác tránh nó
        var aw = textW([[it.f.angT]], 14);
        var angPick = null;
        [0.5, 0.4, 0.6, 0.3].some(function (fr) {
          var dx0 = (1 - fr) * hx + fr * vx;
          var dy0 = fr * vy;
          var dl = Math.sqrt(dx0 * dx0 + dy0 * dy0);
          return [R + 12, R + 17, R + 23].some(function (rr) {
            var cxA = P0[0] + rr * dx0 / dl;
            var cyA = P0[1] + rr * dy0 / dl;
            var bxA = { x0: cxA - aw / 2 - 1, x1: cxA + aw / 2 + 1, y0: cyA - 8, y1: cyA + 7 };
            if (bxA.y0 < bottom + 1 && bxA.y1 > top - 1) return false;
            for (var tt = 0; tt <= 1; tt += 0.05) {
              var sx = P0[0] + (it.far[0] - P0[0]) * tt;
              var syy = P0[1] + (it.far[1] - P0[1]) * tt;
              if (sx > bxA.x0 && sx < bxA.x1 && syy > bxA.y0 && syy < bxA.y1) return false;
            }
            angPick = [cxA, cyA + 5];
            return true;
          });
        });
        if (!angPick) angPick = [P0[0] + (R + 13) * bx / bl, P0[1] + (R + 13) * by / bl + 5];
        want(g, [[it.f.angT]], "tt-angle-text", [[angPick[0], angPick[1], "middle", 0]], 0, 14);
      }
      want(g, it.parts, "lbl-blue", it.cands, 1);
    });

    // Mômen tập trung: nửa vòng tròn tâm tại điểm đặt, hai đầu chạm mặt dầm (kiểu tập bài giảng)
    model.loads.forEach(function (ld, i) {
      if (ld.kind !== "m") return;
      var g = el("g", { "class": "load" }, svg);
      var xm = X(ld.x);
      var below = momBelow[i];
      var dy = BEAM_H / 2 + 0.5;
      var R = MOM_R;
      var dx = Math.sqrt(R * R - dy * dy);
      var ccw = ld.dir === "ccw";
      var path;
      // Sát đầu dầm (E4): cung không được vượt ra ngoài đầu dầm. Còn chỗ thì thu nhỏ bán kính để hai chân cung
      // nằm trên dầm; sát hẳn đầu dầm (< 9 px) thì vẽ nửa vòng đứng ở phía ngoài đầu dầm, như mômen ở ngàm.
      var dEnd = Math.min(xm - X0, X1 - xm);
      var endSide = dEnd < 9 ? (xm - X0 < X1 - xm ? "left" : "right") : "";
      if (!endSide && dEnd < dx + 2) {
        dx = Math.max(6, dEnd - 2);
        R = Math.sqrt(dx * dx + dy * dy);
      }
      if (endSide) {
        R = MOM_R * 0.8;
        path = window.TikzVe.momSemiD(endSide === "left" ? X0 : X1, BY, R, !ccw, endSide);
      } else if (!below) {
        var y0 = BY - dy;
        path = ccw ? "M " + (xm + dx) + " " + y0 + " A " + R + " " + R + " 0 0 0 " + (xm - dx) + " " + y0
          : "M " + (xm - dx) + " " + y0 + " A " + R + " " + R + " 0 0 1 " + (xm + dx) + " " + y0;
      } else {
        var y1 = BY + dy;
        path = ccw ? "M " + (xm - dx) + " " + y1 + " A " + R + " " + R + " 0 0 0 " + (xm + dx) + " " + y1
          : "M " + (xm + dx) + " " + y1 + " A " + R + " " + R + " 0 0 1 " + (xm - dx) + " " + y1;
      }
      el("path", { d: path, "class": "force-blue moment-arc" }, g);
      if (!isSup(ld.x)) el("circle", { cx: xm, cy: BY, r: 2.6, "class": "mom-point" }, g);
      var parts = nameParts(sym("m", loadSub(model, i)), " = " + fmtV(ld.val) + " kN·m");
      var w = textW(parts, 16);
      var cx = Math.min(Math.max(xm, w / 2 + 4), W - w / 2 - 4);
      var my = below ? BY + R + 18 : BY - R - 8;
      var ms = below ? 18 : -18;
      // Cung mômen là vật cản cho nhãn khác; nhãn mômen thử dưới (trên) cung, rồi sát hai đầu cung
      if (endSide) {
        // Nửa vòng đứng ngoài đầu dầm: vật cản bên ngoài đầu dầm, nhãn đặt phía trên, lệch vào trong dầm
        var ex = endSide === "left" ? X0 : X1, sg = endSide === "left" ? -1 : 1;
        obst.push({ x0: Math.min(ex, ex + sg * (R + 2)), x1: Math.max(ex, ex + sg * (R + 2)), y0: BY - R - 2, y1: BY + R + 2 });
        want(g, parts, "lbl-green", [[ex - sg * 4, BY - R - 6, endSide === "left" ? "start" : "end", -18],
          [ex + sg * (R + 4), BY - R - 6, endSide === "left" ? "end" : "start", -18],
          [ex - sg * 4, BY + R + 18, endSide === "left" ? "start" : "end", 18]], 3);
        return;
      }
      obst.push({ x0: xm - R - 2, x1: xm + R + 2, y0: below ? BY : BY - R - 2, y1: below ? BY + R + 2 : BY });
      var sy = below ? BY + R + 2 : BY - R + 8;
      want(g, parts, "lbl-green", [[cx, my, "middle", ms], [xm + R, my + (below ? 0 : 4), "start", ms],
        [xm - R, my + (below ? 0 : 4), "end", ms], [xm + R + 5, sy, "start", 0], [xm - R - 5, sy, "end", 0]], 3);
    });

    // Phản lực (hiện khi giải phóng liên kết). Chiều giả định: X sang phải, Y hướng lên, m ngàm ngược chiều kim đồng hồ
    if (showReact) {
      var re = el("g", { "class": "beam-reactions" }, svg);
      var xa = X(nm.xFix);
      var atRight = near(nm.xFix, L);
      var atLeft = near(nm.xFix, 0);
      var A = nm.fix;
      if (atRight) {
        el("line", { x1: xa + 5, y1: BY, x2: xa + 48, y2: BY, "class": "force-red" }, re);
        fixed(re, xa + 30, BY - 9, [["X"], [A, true]], "lbl-red", "middle");
      } else {
        el("line", { x1: xa - 48, y1: BY, x2: xa - 5, y2: BY, "class": "force-red" }, re);
        if (atLeft) fixed(re, xa - 46, BY - 9, [["X"], [A, true]], "lbl-red");
        else fixed(re, xa - 30, BY + 24, [["X"], [A, true]], "lbl-red", "middle");
      }
      var Ys = [[nm.xFix, A]];
      if (r.type === "goi") Ys.push([nm.xRol, nm.rol]);
      Ys.forEach(function (p) {
        var px = X(p[0]);
        el("line", { x1: px, y1: BY + 64, x2: px, y2: bottom + 1, "class": "force-red" }, re);
        // (26/12) mũi tên phản lực là vật cản khi đặt nhãn lực (thầy nhắc: nhãn P₁ chạm mũi tên Y_A khi bấm Giải phóng liên kết)
        obst.push({ x0: px - 3, x1: px + 3, y0: bottom, y1: BY + 66 });
        var lr = px + 8 + 24 <= W - 2;
        fixed(re, lr ? px + 8 : px - 8, BY + 60, [["Y"], [p[1], true]], "lbl-red", lr ? "start" : "end");
      });
      if (r.type !== "goi") {
        var rgt = r.type === "ngam-phai";
        var cx = rgt ? xa - MOM_R - 3 : xa + MOM_R + 3;
        var dy2 = BEAM_H / 2 + 0.5;
        var dx2 = Math.sqrt(MOM_R * MOM_R - dy2 * dy2);
        // Nửa vòng dưới dầm, ngược chiều kim đồng hồ (chiều giả định)
        el("path", { d: "M " + (cx - dx2) + " " + (BY + dy2) + " A " + MOM_R + " " + MOM_R + " 0 0 0 " + (cx + dx2) + " " + (BY + dy2),
          "class": "force-red" }, re);
        fixed(re, rgt ? cx - MOM_R - 4 : cx + MOM_R + 4, BY + MOM_R + 4, [["m"], [A, true]], "lbl-red", rgt ? "end" : "start");
      }
    }

    // Tên điểm: hai đầu dầm và các liên kết
    var names = [[0, nm.left], [L, nm.right]];
    if (r.type === "goi") {
      [[nm.xFix, nm.fix], [nm.xRol, nm.rol]].forEach(function (p) {
        if (!near(p[0], 0) && !near(p[0], L)) names.push(p);
      });
    }
    (nm.pts || []).forEach(function (p) {
      if (!names.some(function (q) { return near(q[0], p[0]); })) names.push(p);
    });
    names.forEach(function (p) {
      var x = X(p[0]);
      var momHere = model.loads.some(function (o) { return o.kind === "m" && near(o.x, p[0]); });
      var wallHere = r.type !== "goi" && near(p[0], nm.xFix);
      if (near(p[0], 0) || near(p[0], L)) {
        var left = near(p[0], 0);
        if (wallHere) fixed(svg, left ? x + 7 : x - 7, BY - 13, [[p[1]]], "", left ? "start" : "end");
        else if (momHere) {
          // Mômen ở đầu dầm vẽ nửa vòng đứng phía ngoài (E4): tên điểm đặt dưới dầm phía trong, hoặc thấp hơn cung
          var ai = left ? "start" : "end", ao = left ? "end" : "start", sgn = left ? 1 : -1;
          want(svg, [[p[1]]], "", [[x + sgn * 6, BY + 22, ai, 0], [x - sgn * 4, BY + MOM_R + 12, ao, 0],
            [x + sgn * 6, BY - 12, ai, 0]], 0.5);
        }
        else {
          // Tên ở đầu dầm: ngoài đầu dầm, phía trên; vướng cung mômen hay mũi tên gần đầu dầm thì thử thấp hơn hoặc cao hơn
          var an = left ? "end" : "start";
          var nx = left ? x - 8 : x + 8;
          want(svg, [[p[1]]], "", [[nx, BY - 13, an, 0], [nx - (left ? 4 : -4), BY + 4, an, 0],
            [nx, BY - 32, an, 0], [nx - (left ? 10 : -10), BY - 13, an, 0]], 0.5);
        }
      } else {
        // Tên điểm giữa dầm: thử bên phải rồi bên trái dưới dầm, tránh mũi tên lực xiên và đường gióng
        var gap = 0.36 * SUP_S + 10;
        want(svg, [[p[1]]], "", [[x + 16, BY + 28, "middle", 14], [x - 16, BY + 28, "middle", 14],
          [x + gap, BY + 20, "start", 0], [x - gap, BY + 20, "end", 0], [x + 12, BY - 12, "start", 0], [x - 12, BY - 12, "end", 0]], 1);
      }
    });

    // Đặt các nhãn: hàng kích thước và đường lực là vật cản
    // Đường gióng kích thước tại các điểm giữa dầm cũng là vật cản (chữ không vắt qua đường gióng)
    if (twoRows) xs.forEach(function (x) {
      obst.push({ x0: X(x) - 1, x1: X(x) + 1, y0: bottom + 4, y1: DY, line: true });
    });
    var placed = [{ x0: 0, x1: W, y0: DY - 16, y1: H }].concat(obst);
    queue.sort(function (a, b) { return a.prio - b.prio || a.n - b.n; });
    queue.forEach(function (q) {
      var tries = [];
      for (var k = 0; k < 4; k++) {
        q.cands.forEach(function (c) { if (k === 0 || c[3]) tries.push([c[0], c[1] + k * (c[3] || 0), c[2]]); });
      }
      var box = function (t) {
        var x0 = t[2] === "start" ? t[0] : t[2] === "end" ? t[0] - q.w : t[0] - q.w / 2;
        return { x0: x0, x1: x0 + q.w, y0: t[1] - 13, y1: t[1] + 5 };
      };
      // lineOk: chỉ vắt qua đường gióng mảnh (sẽ che đường gióng bằng nền sau chữ)
      var hits = function (bx, o) { return o.x0 < bx.x1 && o.x1 > bx.x0 && o.y0 < bx.y1 && o.y1 > bx.y0; };
      var inside = function (bx) { return bx.x0 >= 2 && bx.x1 <= W - 2 && bx.y0 >= 2; };
      var ok = function (bx) { return inside(bx) && !placed.some(function (o) { return hits(bx, o); }); };
      var lineOk = function (bx) { return inside(bx) && !placed.some(function (o) { return !o.line && hits(bx, o); }); };
      // Chỗ thử sát mép hình: dời ngang vào trong khung
      var clamp = function (t) {
        var bx = box(t);
        var dx = bx.x0 < 2 ? 2 - bx.x0 : bx.x1 > W - 2 ? W - 2 - bx.x1 : 0;
        return [t[0] + dx, t[1], t[2]];
      };
      tries = tries.concat(tries.map(clamp));
      // Không chỗ nào trống hẳn: chọn chỗ chồng ít nhất (diện tích giao với chữ và nét đã đặt)
      var cost = function (t) {
        var bx = box(t);
        var c = (bx.x0 < 2 || bx.x1 > W - 2 || bx.y0 < 2) ? 1e6 : 0;
        placed.forEach(function (o) {
          var ix = Math.min(o.x1, bx.x1) - Math.max(o.x0, bx.x0);
          var iy = Math.min(o.y1, bx.y1) - Math.max(o.y0, bx.y0);
          if (ix > 0 && iy > 0) c += ix * iy;
        });
        return c;
      };
      var least = function () {
        return tries.reduce(function (b, t) { return cost(t) < cost(b) ? t : b; }, tries[0]);
      };
      var pick = q.prio === 0 ? tries[0] : tries.filter(function (t) { return ok(box(t)); })[0] ||
        tries.filter(function (t) { return lineOk(box(t)); })[0] || least();
      var pb = box(pick);
      if (placed.some(function (o) { return o.line && hits(pb, o); })) {
        el("rect", { x: pb.x0 - 2, y: pb.y0, width: pb.x1 - pb.x0 + 4, height: pb.y1 - pb.y0, "class": "lbl-mask" }, q.g);
      }
      placed.push(pb);
      label(q.g, pick[0], pick[1], q.parts, q.cls, pick[2]);
    });

    // Kích thước: hàng 1 từng đoạn giữa các vị trí đặc biệt, hàng 2 cả chiều dài L
    var supBot = function (x) {
      if (r.type === "goi" && near(x, nm.xFix)) return bottom + 0.5 * SUP_S + 3;
      if (r.type === "goi" && near(x, nm.xRol)) return bottom + 0.6 * SUP_S + 3;
      if (r.type !== "goi" && near(x, nm.xFix)) return BY + 36;
      return bottom + 4;
    };
    // Hàng 1: xếp chữ theo quy tắc bản vẽ (TikzVe.dimLayout): đoạn ngắn mũi tên ra ngoài, chữ đặt cạnh hoặc xuống dưới
    var lay = [];
    var anyDown = false;
    if (twoRows) {
      var segs = [];
      for (var kk = 1; kk < xs.length; kk++) {
        segs.push({ a: X(xs[kk - 1]), b: X(xs[kk]), w: textW([[fmtV(xs[kk] - xs[kk - 1]) + " m"]], 14) });
      }
      var exts = xs.map(function (x) { return { x: X(x), low: near(x, 0) || near(x, L) }; });
      lay = window.TikzVe.dimLayout(segs, exts, W);
      anyDown = lay.some(function (o) { return o.row === 1; });
    }
    var yL = twoRows ? DY + (anyDown ? 40 : 26) : DY;
    H += anyDown ? 14 : 0;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    xs.forEach(function (x) {
      var end = near(x, 0) || near(x, L);
      var y2 = end ? yL : DY;
      el("line", { x1: X(x), y1: supBot(x), x2: X(x), y2: y2 + 4, "class": "dim-ext" }, el("g", { "class": "dim" }, gx));
    });
    function dimension(xs0, xe0, y, text, lo) {
      var g = el("g", { "class": "dim" }, svg);
      var a = X(xs0);
      var b = X(xe0);
      var main = { x1: a, y1: y, x2: b, y2: y, "class": "dim-main" };
      if (lo && lo.out) {
        // Đoạn quá ngắn: hai mũi tên đặt ngoài, chỉ vào hai đường gióng
        el("line", { x1: a - 12, y1: y, x2: a, y2: y, "class": "dim-main", "marker-end": "url(#tz-dim)" }, g);
        el("line", { x1: b + 12, y1: y, x2: b, y2: y, "class": "dim-main", "marker-end": "url(#tz-dim)" }, g);
      } else if (b - a >= 16) { main["marker-start"] = "url(#tz-dim)"; main["marker-end"] = "url(#tz-dim)"; }
      el("line", main, g);
      var t = el("text", { x: lo ? lo.x : (a + b) / 2, y: lo && lo.row ? y + 15 : y - 4, "class": "dim-text",
        "text-anchor": lo ? lo.anchor : "middle" }, g);
      t.textContent = text;
      return t;
    }
    if (twoRows) {
      for (var k = 1; k < xs.length; k++) dimension(xs[k - 1], xs[k], DY, fmtV(xs[k] - xs[k - 1]) + " m", lay[k - 1]);
    }
    dimension(0, L, yL, "L = " + fmtV(L) + " m");
  }

  /* ===== Phương trình và lời giải ===== */

  function direction(v, pos, neg) {
    if (Math.abs(v) < 5e-4) return "bằng 0 → liên kết không chịu lực theo phương này.";
    return v > 0 ? pos : neg;
  }

  function buildSolution(r) {
    var nm = r.nm;
    var A = nm.fix;
    var XA = sym("X", A);
    var YA = sym("Y", A);
    var goi = r.type === "goi";
    var B = goi ? nm.rol : nm.free;
    var YB = goi ? sym("Y", B) : "";
    var MA = sym("m", A);
    var beam = "dầm " + nm.left + nm.right;
    var model = r.model;
    var hasLoads = model.loads.length > 0;

    // Số hạng mômen của các tải đối với điểm xr (tên ref)
    function momTerms(xr, ref) {
      var sy = [];
      var nu = [];
      var items = [];
      r.forces.forEach(function (f) {
        var arm = Math.abs(f.x - xr);
        var what = f.incl ? f.html + " (thành phần thẳng đứng " + f.vSym + " = " + f.vNum + " kN)" : f.html;
        var hNote = f.incl ? " Thành phần ngang " + f.hSym + " có giá trùng trục dầm, đi qua " + ref + " → không gây mômen." : "";
        if (arm < EPS) {
          items.push("<li>" + what + ": đặt tại " + ref + " → cánh tay đòn bằng 0 → mômen bằng 0." + hNote + "</li>");
          return;
        }
        var v = f.Fy * (f.x - xr);
        var sg = v > 0 ? 1 : -1;
        sy.push({ sign: sg, text: f.vSym + "·" + fmtV(arm) });
        nu.push({ sign: sg, text: f.vNum + "·" + fmtV(arm) });
        items.push("<li>" + what + ": cánh tay đòn " + fmtV(arm) + " m; hướng " + (f.Fy > 0 ? "lên" : "xuống") + " và nằm bên " +
          (f.x > xr ? "phải " : "trái ") + ref + " → làm dầm quay " + (sg > 0 ? "ngược chiều kim đồng hồ → dấu (+)" : "cùng chiều kim đồng hồ → dấu (−)") +
          ": <strong>" + (sg > 0 ? "+ " : "− ") + f.vNum + "·" + fmtV(arm) + "</strong>." + hNote + "</li>");
      });
      r.moms.forEach(function (m) {
        var sg = m.M > 0 ? 1 : -1;
        sy.push({ sign: sg, text: m.html });
        nu.push({ sign: sg, text: m.num });
        items.push("<li>" + m.html + ": là mômen tập trung nên cộng trực tiếp, <em>không</em> nhân với cánh tay đòn và không phụ thuộc vị trí đặt. " +
          "Quay " + (sg > 0 ? "ngược chiều kim đồng hồ → dấu (+)" : "cùng chiều kim đồng hồ → dấu (−)") +
          ": <strong>" + (sg > 0 ? "+ " : "− ") + m.num + "</strong>.</li>");
      });
      return { sym: sy, num: nu, items: items };
    }

    // ΣX
    var fxSym = [{ sign: 1, text: XA }];
    var fxNum = [{ sign: 1, text: XA }];
    var fxLoads = [];
    r.forces.forEach(function (f) {
      if (!f.incl) return;
      var sg = f.Fx > 0 ? 1 : -1;
      fxSym.push({ sign: sg, text: f.hSym });
      fxNum.push({ sign: sg, text: f.hNum });
      fxLoads.push({ sign: sg, text: f.hNum });
    });

    // ΣY
    var fySym = [{ sign: 1, text: YA }];
    var fyNum = [{ sign: 1, text: YA }];
    if (goi) { fySym.push({ sign: 1, text: YB }); fyNum.push({ sign: 1, text: YB }); }
    var fyLoadsSym = [];
    var fyLoadsNum = [];
    r.forces.forEach(function (f) {
      var sg = f.Fy > 0 ? 1 : -1;
      fyLoadsSym.push({ sign: sg, text: f.vSym });
      fyLoadsNum.push({ sign: sg, text: f.vNum });
    });
    fySym = fySym.concat(fyLoadsSym);
    fyNum = fyNum.concat(fyLoadsNum);

    // Σm_A
    var ma = momTerms(nm.xFix, A);
    var maSym;
    var maNum;
    var rxTerm;
    if (goi) {
      var dAbs = Math.abs(r.d);
      var sgB = r.d > 0 ? 1 : -1;
      rxTerm = { sign: sgB, sym: YB + "·" + fmtV(dAbs), num: YB + "·" + fmtV(dAbs) };
    } else {
      rxTerm = { sign: 1, sym: MA, num: MA };
    }
    maSym = [{ sign: rxTerm.sign, text: rxTerm.sym }].concat(ma.sym);
    maNum = [{ sign: rxTerm.sign, text: rxTerm.num }].concat(ma.num);

    var eqLine = function (name, s, n) {
      var same = joinTerms(s) === joinTerms(n);
      return "<span class=\"eq-name\">" + name + ":</span> " + joinTerms(s) + " = 0" +
        (same ? "" : " <span class=\"eq-num\">⇔ " + joinTerms(n) + " = 0</span>");
    };
    var equations = [
      eqLine("ΣX = 0", fxSym, fxNum),
      eqLine("ΣY = 0", fySym, fyNum),
      eqLine("Σm<sub>" + A + "</sub> = 0", maSym, maNum)
    ];

    var steps = [];
    var supText = goi
      ? "<ul><li>Tại " + A + ": <strong>gối cố định</strong>" + (near(nm.xFix, 0) || near(nm.xFix, r.L) ? "" : " (x = " + fmtV(nm.xFix) + " m)") + ".</li>" +
        "<li>Tại " + B + ": <strong>gối di động</strong>" + (near(nm.xRol, 0) || near(nm.xRol, r.L) ? "" : " (x = " + fmtV(nm.xRol) + " m)") + ".</li></ul>"
      : "<ul><li>Tại " + A + ": <strong>ngàm</strong> (đầu " + (r.type === "ngam-trai" ? "trái" : "phải") + " của dầm).</li>" +
        "<li>Đầu " + B + ": tự do.</li></ul>";

    /* ----- Giai đoạn 1: NHẬN DẠNG BÀI TOÁN (trình tự theo docs/01_TINH_HOC.md, mục 4) ----- */
    steps.push({
      title: "Chọn vật khảo sát",
      body: "<p>Vật khảo sát là <strong>" + beam + "</strong> nằm ngang, dài L = " + fmtV(r.L) + " m.</p>"
    });

    steps.push({
      title: "Xác định lực chủ động",
      body: hasLoads
        ? "<p>Các lực chủ động tác dụng lên dầm (màu xanh trên hình):</p><ul>" +
          model.loads.map(function (ld, i) { return "<li>" + loadLine(r, i) + "</li>"; }).join("") + "</ul>"
        : "<p>Dầm không chịu tải trọng nào.</p>"
    });

    steps.push({ title: "Xác định các liên kết", body: supText });

    steps.push({
      title: "Giải phóng liên kết và thay bằng phản lực tương ứng",
      body: "<p>Tách riêng " + beam + " khỏi các liên kết, rồi thay mỗi liên kết bằng phản lực tương ứng:</p>" +
        (goi
          ? "<ul><li>Bỏ gối cố định " + A + " → thay bằng hai phản lực <strong>" + XA + "</strong> (nằm ngang) và <strong>" + YA + "</strong> (thẳng đứng).</li>" +
            "<li>Bỏ gối di động " + B + " → thay bằng một phản lực <strong>" + YB + "</strong> vuông góc với mặt tựa, tức là thẳng đứng.</li></ul>" +
            "<p>Ta <em>giả định</em> " + XA + " hướng sang phải, " + YA + " và " + YB + " hướng lên (mũi tên đỏ trên hình). "
          : "<ul><li>Bỏ ngàm " + A + " → thay bằng hai phản lực <strong>" + XA + "</strong> (nằm ngang), <strong>" + YA + "</strong> (thẳng đứng) " +
            "và <strong>mômen phản lực tại ngàm " + A + "</strong> là <strong>" + MA + "</strong>.</li></ul>" +
            "<p>Ta <em>giả định</em> " + XA + " hướng sang phải, " + YA + " hướng lên, " + MA + " quay ngược chiều kim đồng hồ (màu đỏ trên hình). ") +
        "Nếu tính ra giá trị âm thì chiều thực ngược với chiều giả định.</p>"
    });

    var active = r.forces.map(function (f) { return (f.kind === "Q" ? "hợp lực " : "lực ") + f.html; })
      .concat(r.moms.map(function (m) { return "ngẫu lực " + m.html; }));
    var reactNames = goi ? [XA, YA, YB] : [XA, YA, MA];
    steps.push({
      title: "Lập hệ lực tác dụng lên vật khảo sát",
      body: "<ul><li>Lực chủ động: " + (active.length ? active.join(", ") : "không có") + ".</li>" +
        "<li>Phản lực liên kết: " + reactNames.join(", ") + ".</li></ul>" +
        "<p>Đây là <strong>hệ lực phẳng bất kỳ</strong>: các lực và ngẫu lực nằm trong cùng một mặt phẳng. " +
        "Sơ đồ tĩnh sau khi giải phóng liên kết ở hình phía trên.</p>"
    });

    /* ----- Giai đoạn 2: LẬP VÀ GIẢI PHƯƠNG TRÌNH ----- */
    var firstSolveStep = steps.length;

    steps.push({
      title: "Đếm số ẩn",
      body: "<p>Có 3 ẩn: " + reactNames.join(", ") + ". Các lực và mômen ở đây cùng nằm trên một mặt phẳng, mỗi lực một hướng " +
        "(giáo trình gọi là hệ lực phẳng bất kỳ). Hệ này có 3 phương trình cân bằng " +
        "(ΣX = 0, ΣY = 0, Σm<sub>" + A + "</sub> = 0). Với cách đặt liên kết của dầm này, ba phương trình độc lập nên tìm được cả 3 ẩn.</p>" +
        "<details class=\"more-box\"><summary>Mở rộng: khi nào 3 phương trình chưa đủ?</summary>" +
        "<p>Ba ẩn và ba phương trình chỉ giải được khi các phương trình độc lập, tức là liên kết giữ dầm ổn định. " +
        "Ví dụ: nếu cả ba phản lực song song, hoặc giá của cả ba phản lực cùng đi qua một điểm, thì dầm vẫn chuyển động được và không tìm được phản lực. " +
        "Các dầm trong công cụ này đều ổn định: hai gối đặt ở hai vị trí khác nhau và phản lực gối di động thẳng đứng, hoặc dầm có một ngàm.</p></details>"
    });

    // ΣX
    var noH = fxLoads.length === 0;
    steps.push({
      title: "Viết ΣX = 0",
      body: (noH
        ? "<p>Theo phương ngang chỉ có " + XA + ". Các lực chủ động đều thẳng đứng nên không có thành phần ngang" +
          (r.moms.length ? "; ngẫu lực (cặp hai lực bằng nhau, ngược chiều, chỉ làm vật quay; trên hình là mômen m) không xuất hiện trong phương trình hình chiếu vì tổng hình chiếu của ngẫu lực bằng 0" : "") + ".</p>" +
          "<p class=\"eq-line\">ΣX = 0: " + XA + " = 0 → <strong>" + XA + " = 0</strong></p>"
        : "<p>Theo phương ngang có " + XA + " (sang phải: dấu +) và thành phần ngang của lực xiên (sang phải: +, sang trái: −). " +
          "Lực thẳng đứng không có thành phần ngang" + (r.moms.length ? "; ngẫu lực (cặp hai lực bằng nhau, ngược chiều, chỉ làm vật quay; trên hình là mômen m) không xuất hiện trong phương trình hình chiếu" : "") + ".</p>" +
          "<p class=\"eq-line\">ΣX = 0: " + joinTerms(fxSym) + " = 0 ⇔ " + joinTerms(fxNum) + " = 0</p>" +
          "<p class=\"eq-line dong-dap-so\">→ " + XA + " = " + (fxLoads.length > 1 ? bang(joinTerms(flip(fxLoads)), r.X) : "") + "<strong>" + fmt(r.X) + " kN</strong></p>")
    });

    // ΣY
    var fyIntro = "<p>Theo phương thẳng đứng: phản lực " + (goi ? YA + ", " + YB : YA) + " (giả định hướng lên: dấu +)" +
      (r.forces.length ? "; lực hướng lên mang dấu (+), hướng xuống mang dấu (−)" : "") + ".</p>";
    if (goi) {
      steps.push({
        title: "Viết ΣY = 0",
        body: fyIntro +
          "<p class=\"eq-line\">ΣY = 0: " + joinTerms(fySym) + " = 0 ⇔ " + joinTerms(fyNum) + " = 0</p>" +
          "<p>Phương trình này còn <strong>2 ẩn</strong> (" + YA + " và " + YB + ") nên chưa giải ngay được. " +
          "Ta dùng phương trình mômen để tìm " + YB + " trước.</p>"
      });
    } else {
      steps.push({
        title: "Viết ΣY = 0 để tìm " + YA,
        body: fyIntro +
          "<p class=\"eq-line\">ΣY = 0: " + joinTerms(fySym) + " = 0 ⇔ " + joinTerms(fyNum) + " = 0</p>" +
          "<p>Ngàm chỉ có một phản lực thẳng đứng nên phương trình này chỉ có <strong>1 ẩn</strong>.</p>" +
          "<p class=\"eq-line dong-dap-so\">→ " + YA + " = " + (fyLoadsNum.length > 1 ? bang(joinTerms(flip(fyLoadsNum)), r.Y) : "") + "<strong>" + fmt(r.Y) + " kN</strong></p>"
      });
    }

    // Σm_A
    var rest = ma.num;
    var mItems;
    if (goi) {
      var dAbsT = fmtV(Math.abs(r.d));
      mItems = ["<li>" + XA + " và " + YA + " đi qua " + A + " → cánh tay đòn bằng 0 → mômen bằng 0.</li>",
        "<li>" + YB + ": cánh tay đòn " + dAbsT + " m; hướng lên (giả định) và nằm bên " + (r.d > 0 ? "phải" : "trái") + " " + A +
        " → làm dầm quay " + (r.d > 0 ? "ngược chiều kim đồng hồ → dấu (+)" : "cùng chiều kim đồng hồ → dấu (−)") +
        ": <strong>" + (r.d > 0 ? "+ " : "− ") + YB + "·" + dAbsT + "</strong>.</li>"].concat(ma.items);
      var rhs = r.Y2 * Math.abs(r.d);   // = Y_B·|d|
      var moved = r.d > 0 ? flip(rest) : rest;
      var rhsTG = moved.length > 1 ? trungGian(joinTerms(moved), rhs) : { t: "", v: rhs };
      steps.push({
        title: "Viết Σm<sub>" + A + "</sub> = 0 để tìm " + YB,
        body: "<p>Lấy mômen tại " + A + " vì " + XA + " và " + YA + " đi qua " + A + ", nên phương trình chỉ còn một ẩn là " + YB + ".</p>" +
          "<ul>" + mItems.join("") + "</ul>" +
          "<p class=\"eq-line\">Σm<sub>" + A + "</sub> = 0: " + joinTerms(maNum) + " = 0</p>" +
          "<p class=\"eq-line\">Chuyển vế: " + YB + "·" + dAbsT + " = " +
          (moved.length > 1 ? rhsTG.t + eq(rhsTG.v) + fmt(rhsTG.v) : joinTerms(moved)) + "</p>" +
          "<p class=\"eq-line dong-dap-so\">→ " + YB + " = " + bang(paren(rhsTG.v) + " / " + dAbsT, r.Y2) + "<strong>" + fmt(r.Y2) + " kN</strong></p>"
      });

      steps.push({
        title: "Thay " + YB + " vào ΣY = 0 để tìm " + YA,
        body: "<p class=\"eq-line\">Từ " + joinTerms(fySym) + " = 0 → " + YA + " = " + joinTerms(flip(fyLoadsSym).concat([{ sign: -1, text: YB }])) + "</p>" +
          // C2 (rà soát độc lập 24/12): Y_B = 0 thì không viết "− 0", ghi rõ lý do
          "<p class=\"eq-line dong-dap-so\">" + YA + " = " + bang(joinTerms(flip(fyLoadsNum).concat(Math.abs(r.Y2) < EPS ? [] : [{ sign: -1, text: paren(r.Y2) }])), r.Y) +
          "<strong>" + fmt(r.Y) + " kN</strong>" + (Math.abs(r.Y2) < EPS ? " (" + YB + " = 0 nên số hạng này bằng 0)" : "") + "</p>"
      });
    } else {
      mItems = ["<li>" + XA + " và " + YA + " đi qua " + A + " → cánh tay đòn bằng 0 → mômen bằng 0.</li>",
        "<li>" + MA + ": mômen phản lực tại ngàm " + A + ", giả định ngược chiều kim đồng hồ → cộng trực tiếp với dấu (+): <strong>+ " + MA + "</strong>.</li>"]
        .concat(ma.items);
      steps.push({
        title: "Viết Σm<sub>" + A + "</sub> = 0 để tìm " + MA,
        body: "<p>Lấy mômen tại ngàm " + A + " vì " + XA + " và " + YA + " đi qua " + A + ", nên phương trình chỉ còn một ẩn là " + MA + ".</p>" +
          "<ul>" + mItems.join("") + "</ul>" +
          "<p class=\"eq-line\">Σm<sub>" + A + "</sub> = 0: " + joinTerms(maNum) + " = 0</p>" +
          "<p class=\"eq-line dong-dap-so\">→ " + MA + " = " + bang(joinTerms(flip(rest)), r.mA) + "<strong>" + fmt(r.mA) + " kN·m</strong></p>"
      });
    }

    // Kiểm tra bằng Σm tại điểm còn lại (đúng các số đã in)
    var xB = goi ? nm.xRol : nm.xFree;
    var mb = momTerms(xB, B);
    var chk = [];
    var chkF = [];   // cùng các số hạng, phản lực viết bằng phân số (nếu có)
    var shown = 0;
    var fracOf = function (v) {
      var q = toFrac(v);
      return q && rnd3(v) !== v ? "(" + q + ")" : paren(v);
    };
    var armA = Math.abs(nm.xFix - xB);
    var sgA = (nm.xFix - xB) > 0 ? 1 : -1;   // Y hướng lên nằm bên phải B → (+)
    // C2 (rà soát độc lập 24/12): phản lực bằng 0 thì bỏ số hạng nhân 0 ở dòng thay số và ghi rõ lý do
    var zeroR = [];
    if (!goi) { if (Math.abs(r.mA) < EPS) zeroR.push(MA); else { chk.push({ sign: 1, text: paren(r.mA) }); chkF.push({ sign: 1, text: fracOf(r.mA) }); shown += rnd3(r.mA); } }
    if (Math.abs(r.Y) < EPS) zeroR.push(YA);
    else {
      chk.push({ sign: sgA, text: paren(r.Y) + "·" + fmtV(armA) });
      chkF.push({ sign: sgA, text: fracOf(r.Y) + "·" + fmtV(armA) });
      shown += sgA * rnd3(r.Y) * armA;
    }
    r.forces.forEach(function (f) {
      var arm = Math.abs(f.x - xB);
      if (arm < EPS) return;
      var sg = f.Fy * (f.x - xB) > 0 ? 1 : -1;
      chk.push({ sign: sg, text: f.vNum + "·" + fmtV(arm) });
      chkF.push({ sign: sg, text: (f.incl ? f.vSym : f.vNum) + "·" + fmtV(arm) });
      shown += sg * parseNum(f.vNum.replace("−", "-")) * arm;
    });
    r.moms.forEach(function (m) { var sg = m.M > 0 ? 1 : -1; chk.push({ sign: sg, text: m.num }); chkF.push({ sign: sg, text: m.num }); shown += m.M; });
    var scale = Math.max(1, r.forces.reduce(function (s, f) { return s + Math.abs(f.Fy) * r.L; }, 0) +
      r.moms.reduce(function (s, m) { return s + Math.abs(m.M); }, 0));
    var ok = Math.abs(r.check) < 1e-6 * scale;
    var exact = Math.abs(shown) < 1e-9 * scale || fmt(shown) === "0" || fmt(shown) === "−0";
    // C1 (rà soát độc lập 24/12): số thay vào đã làm tròn (phản lực, thành phần lực xiên) thì ghi "≈ 0 ✔", không ghi "= 0 ✔"
    var roundedIn = Math.abs(rnd3(r.Y) - r.Y) > 1e-9 || (!goi && Math.abs(rnd3(r.mA) - r.mA) > 1e-9) ||
      r.forces.some(function (f) { return Math.abs(f.x - xB) >= EPS && Math.abs(parseNum(f.vNum.replace("−", "-")) - Math.abs(f.Fy)) > 1e-9; });
    var checkLine = "<p class=\"eq-line\">Σm<sub>" + B + "</sub> = " + (chk.length ? joinTerms(chk) + " " +
      (!ok ? "= " + fmt(r.check) + " ✘" : exact ? (roundedIn ? "≈ 0 ✔" : "= 0 ✔") : "= " + fmt(shown) + " ≈ 0 ✔") : (ok ? "0 ✔" : fmt(r.check) + " ✘")) +
      (zeroR.length ? " (" + zeroR.join(", ") + " = 0 nên " + (zeroR.length > 1 ? "các số hạng này bằng 0" : "số hạng này bằng 0") + ")" : "") + "</p>";
    var fracNote = "";
    if (ok && !exact) {
      var fr = [[YA, r.Y]].concat(goi ? [] : [[MA, r.mA]])
        .map(function (p) { var q = toFrac(p[1]); return q && rnd3(p[1]) !== p[1] ? p[0] + " = " + q : null; })
        .filter(Boolean);
      fracNote = fr.length
        ? " Giữ đúng phân số " + fr.join("; ") + " thì tổng bằng đúng 0:</p><p class=\"eq-line\">Σm<sub>" + B + "</sub> = " + joinTerms(chkF) + " = 0 ✔"
        : " Giữ đủ chữ số (không làm tròn) thì tổng bằng đúng 0.";
    }
    var checkNote = !ok ? "Kết quả khác 0 → cần xem lại các bước."
      : exact ? "Kết quả bằng 0 → lời giải đúng."
      : "Kết quả gần bằng 0, chỉ lệch một chút vì các số đã làm tròn 3 chữ số thập phân → lời giải đúng." + fracNote;
    var mbIntro = goi
      ? "Lấy mômen tại " + B + " (" + YB + " đi qua " + B + " nên mômen bằng 0). " + YA + " nằm bên " + (sgA > 0 ? "phải" : "trái") + " " + B +
        ", cánh tay đòn " + fmtV(armA) + " m. Thay các phản lực vừa tính (đúng số đã ghi ở trên)."
      : "Lấy mômen tại đầu tự do " + B + ", là phương trình chưa dùng để giải. " + MA + " cộng trực tiếp; " + YA + " nằm bên " +
        (sgA > 0 ? "phải" : "trái") + " " + B + ", cánh tay đòn " + fmtV(armA) + " m. Thay các phản lực vừa tính (đúng số đã ghi ở trên).";
    steps.push({
      title: "Kiểm tra lại bằng Σm<sub>" + B + "</sub> = 0",
      body: "<p>" + mbIntro + "</p>" + checkLine + "<p>" + checkNote + "</p>"
    });

    // Kết luận
    var up = "dương → hướng lên, đúng chiều giả định.";
    var down = "âm → chiều thực hướng xuống, ngược chiều giả định.";
    var items = ["<li><strong>" + XA + eq(r.X) + fmt(r.X) + (Math.abs(r.X) < 5e-4 ? "" : " kN") + "</strong>" +
      (Math.abs(r.X) < 5e-4 ? (noH ? " – không có lực nằm ngang nên liên kết không chịu lực theo phương ngang."
        : " – tổng thành phần ngang của các lực chủ động bằng 0 nên liên kết không chịu lực theo phương ngang.") : " – " + direction(r.X, "dương → hướng sang phải, đúng chiều giả định.", "âm → chiều thực hướng sang trái, ngược chiều giả định.")) + "</li>",
      "<li><strong>" + YA + eq(r.Y) + fmt(r.Y) + " kN</strong> – " + direction(r.Y, up, down) + "</li>"];
    if (goi) items.push("<li><strong>" + YB + eq(r.Y2) + fmt(r.Y2) + " kN</strong> – " + direction(r.Y2, up, down) + "</li>");
    else items.push("<li><strong>" + MA + eq(r.mA) + fmt(r.mA) + " kN·m</strong> – " +
      direction(r.mA, "dương → quay ngược chiều kim đồng hồ, đúng chiều giả định.", "âm → chiều thực quay cùng chiều kim đồng hồ, ngược chiều giả định.") + "</li>");
    var negY = (r.Y < -5e-4) || (goi && r.Y2 < -5e-4);
    var negNote = negY
      ? "<p class=\"field-note\">Phản lực thẳng đứng âm nghĩa là liên kết phải <strong>kéo dầm xuống</strong>. Kết quả này đúng với liên kết giữ được cả hai chiều " +
        "(bản lề, gối có neo). Nếu gối chỉ tựa một phía, không có neo, thì dầm có thể bị nhấc khỏi gối (mất tiếp xúc), cần kiểm tra lại.</p>"
      : "";
    steps.push({
      title: "Kết luận",
      body: "<ul class=\"result-list\">" + items.join("") + "</ul>" + negNote
    });

    return { equations: equations, steps: steps, firstSolveStep: firstSolveStep };
  }

  /* ===== Bài tập tự luyện ===== */

  /* Ba mức gợi ý cho từng phản lực (hiệu chỉnh 20/12, mục IX): 1 nguyên lý, 2 lập phương trình (cánh tay đòn), 3 thay số.
   * Mức 3 là chính phương trình có số của lời giải (buildSolution), chưa giải ra đáp số. */
  function reactHints(r) {
    var eqs = buildSolution(r).equations;
    var nm = r.nm, goi = r.type === "goi";
    var yRol = goi ? r.reactions.filter(function (rc) { return rc.kind === "F" && rc.plain.indexOf(nm.rol) > 0; })[0] : null;
    function lever(x0, who) {
      var parts = r.forces.map(function (f) { return f.html + " cách " + who + " " + fmt(Math.abs(f.x - x0)) + " m"; });
      if (goi) parts.push((yRol ? yRol.html : "Y<sub>" + nm.rol + "</sub>") + " cách " + who + " " + fmt(Math.abs(nm.xRol - nm.xFix)) + " m");
      return "Cánh tay đòn tính từ " + who + ": " + parts.join("; ") + "." + (r.moms.length ? " Mômen tập trung (" + r.moms.map(function (m) { return m.html; }).join(", ") + ") cộng thẳng, không nhân khoảng cách." : "");
    }
    return r.reactions.map(function (rc) {
      if (rc.kind === "X") return ["Chiếu mọi lực lên phương ngang: viết ΣX = 0.",
        "Lực hướng sang phải ghi (+), sang trái ghi (−). Lực thẳng đứng không có hình chiếu lên phương ngang.", eqs[0]];
      if (rc.kind === "C") return ["Lấy mômen tại ngàm " + nm.fix + ": X<sub>" + nm.fix + "</sub>, Y<sub>" + nm.fix + "</sub> đi qua " + nm.fix + " nên không tạo mômen, phương trình chỉ còn ẩn " + rc.html + ".",
        lever(nm.xFix, nm.fix) + " Ngược chiều kim đồng hồ ghi (+).", eqs[2]];
      if (!goi) return ["Với ngàm, ΣY = 0 chỉ còn một ẩn " + rc.html + ".", "Lực hướng lên ghi (+), hướng xuống ghi (−).", eqs[1]];
      if (yRol && rc === yRol) return ["Muốn tìm " + rc.html + ", em thử lấy mômen tại " + nm.fix + ": phản lực tại " + nm.fix + " không tạo mômen, phương trình chỉ còn một ẩn.",
        lever(nm.xFix, nm.fix) + " Ngược chiều kim đồng hồ ghi (+).", eqs[2]];
      return ["Có thể làm " + (yRol ? yRol.html : "phản lực gối di động") + " ở ô bên dưới trước, rồi dùng ΣY = 0; hoặc lấy mômen tại " + nm.rol + " để tìm thẳng " + rc.html + ".",
        "Lực hướng lên ghi (+), hướng xuống ghi (−). Thay giá trị " + (yRol ? yRol.html : "") + " em vừa tính vào.", eqs[1]];
    });
  }

  function buildExercise(ex) {
    var v = validate(ex.data);
    var r = solve(v.model);
    var hintsAll = reactHints(r);
    var reacts = r.reactions.map(function (rc, ri) {
      return { label: rc.html, unit: rc.kind === "C" ? "kN·m" : "kN", answer: rc.value, abs: 0.005, tol: 0.005, signCheck: true,
        signWhy: (rc.kind === "X" ? "Lực hướng sang phải ghi (+), sang trái ghi (−)." : rc.kind === "C" ? "Mômen ngược chiều kim đồng hồ ghi (+)." : "Lực hướng lên ghi (+), hướng xuống ghi (−).") +
          " Đáp số giáo trình thường chỉ ghi độ lớn, nên em xem chiều thật để thêm dấu.",
        fix: rc.kind === "X" ? ["Chiếu mọi lực lên phương ngang: hướng sang phải ghi (+), sang trái ghi (−).", "Viết ΣX = 0, trong đó có " + rc.html + ".", "Giải ra " + rc.html + ". Số âm nghĩa là phản lực thật hướng sang trái."]
          : rc.kind === "C" ? ["Lấy mômen tại ngàm: mỗi lực nhân khoảng cách vuông góc từ ngàm đến giá lực.", "Lực làm vật quay ngược chiều kim đồng hồ ghi (+), cùng chiều ghi (−). Ngẫu lực m cộng thẳng, không nhân khoảng cách.", "Viết Σm = 0 (có cả " + rc.html + ") rồi giải ra " + rc.html + "."]
          : r.type !== "goi" ? ["Chiếu mọi lực lên phương đứng: hướng lên ghi (+), hướng xuống ghi (−).", "Viết ΣY = 0. Với ngàm, phương trình này chỉ còn một ẩn " + rc.html + ".", "Giải ra " + rc.html + ". Số âm nghĩa là phản lực thật hướng xuống."]
          : ["Vẽ phản lực tại mỗi liên kết, giả định hướng lên (mômen ngàm: ngược chiều kim đồng hồ).",
          "Lấy mômen tại liên kết còn lại để phương trình chỉ còn một ẩn. Mỗi lực: F × khoảng cách vuông góc đến giá lực; ngược chiều kim đồng hồ ghi (+), cùng chiều ghi (−); mômen tập trung cộng thẳng.",
          "Giải ra phản lực. Số âm nghĩa là phản lực thật ngược chiều giả định: vẫn ghi số âm.",
          "Kiểm tra lại bằng ΣY = 0."],
        hint: rc.kind === "X" ? "Chưa đúng. Viết ΣX = 0 (sang phải: dấu +)."
          : rc.kind === "C" ? "Chưa đúng. Viết Σm tại ngàm (ngược chiều kim đồng hồ: dấu +)."
          : r.type !== "goi" ? "Chưa đúng. Với ngàm, viết ΣY = 0: chỉ còn một ẩn " + rc.html + " (lực hướng lên: dấu +)."
          : "Chưa đúng. Dùng phương trình mômen tại một liên kết (ngược chiều kim đồng hồ: dấu +), rồi ΣY = 0.",
        hints: hintsAll[ri] };
    });
    var text = "<p>" + ex.intro + "</p>" + (ex.convert ? "<p>" + ex.convert + "</p>" : "") +
      "<p><strong>Yêu cầu:</strong> Xác định phản lực liên kết." + (ex.convert ? " Trọng lượng thanh đã đổi thành lực phân bố q ở trên; ngoài ra không có lực nào khác." : " Bỏ qua trọng lượng dầm.") + "</p>" +
      "<p class=\"field-note\">Nhập phản lực <strong>có dấu</strong> theo chiều giả định: X sang phải (+), Y hướng lên (+)" +
      (r.type === "goi" ? "" : ", mômen ngàm ngược chiều kim đồng hồ (+)") + ". Kết quả âm thì nhập dấu trừ. " +
      "Kích thước và chiều tải lấy theo lời giải của giáo trình.</p>";
    var sol = "<p><strong>Website:</strong> " + r.reactions.map(function (rc) {
      return rc.html + eq(rc.value) + fmt(rc.value) + (rc.kind === "C" ? " kN·m" : " kN") + (rc.value < -5e-4 ? " (ngược chiều giả định)" : "");
    }).join("; ") + ".</p><p><strong>Đáp số giáo trình:</strong> " + ex.book + "</p>" +
      "<p>Bấm <strong>Mở đề trong công cụ</strong> rồi <strong>Giải phóng liên kết</strong> để xem lời giải từng bước.</p>";
    return { title: ex.title, tag: r.type === "goi" ? "Hai gối · phản lực" : "Ngàm · phản lực", text: text, questions: reacts, solution: sol,
      result: r, data: ex.data };
  }

  /* ===== Điều khiển giao diện ===== */

  // Việc 5 (24/12 chiều): báo "Số quá lớn" ở đúng ô
  validate = (function (f) { return function (raw) { var r = f(raw); markBig(raw, r.errors); return r; }; })(validate);

  function init() {
    var form = document.getElementById("beam-form");
    if (!form) return;

    var svg = document.getElementById("beam-svg");
    var title = document.getElementById("beam-title");
    var placeholder = document.getElementById("beam-placeholder");
    var stale = document.getElementById("beam-stale");
    var message = document.getElementById("form-message");
    var releaseBtn = document.getElementById("btn-release");
    var solution = document.getElementById("solution");
    var eqList = document.getElementById("equations");
    var stepList = document.getElementById("solve-steps");
    var nextBtn = document.getElementById("btn-next-step");
    var allBtn = document.getElementById("btn-all-steps");
    var exampleBtn = document.getElementById("btn-example");
    var inL = document.getElementById("in-L");
    var supType = document.getElementById("in-sup");
    var inPin = document.getElementById("in-pin");
    var inRol = document.getElementById("in-roller");
    var goiBox = document.getElementById("in-goi");
    var box = document.getElementById("tt-loads");
    var addBtn = document.getElementById("tt-add");

    var rows = [];
    var nextId = 1;
    var names = null;     // tên điểm theo giáo trình khi mở đề bài tập
    var current = null;   // kết quả solve
    var shownSteps = 0;
    // Số bước nhận dạng đang thu gọn (khi đi tiếp từ mục Hướng dẫn từng bước, người học đã làm xong các bước này)
    var folded = 0;
    var startAtSolve = false;

    function svgWidth() {
      var w = svg.getBoundingClientRect().width;
      return Math.max(340, Math.min(640, Math.round(w || 480)));
    }

    function render() {
      if (!current) return;
      draw(svg, current, { W: svgWidth() });
    }

    function setMessage(text, kind) {
      message.innerHTML = text;
      message.className = "form-message" + (kind ? " is-" + kind : "");
    }

    function setReleased(on) {
      svg.classList.toggle("released", on);
      releaseBtn.setAttribute("aria-pressed", String(on));
      releaseBtn.textContent = on ? "Lắp lại liên kết" : "Giải phóng liên kết";
      var beam = current ? "dầm " + current.nm.left + current.nm.right : "dầm";
      title.textContent = on ? "Sơ đồ tĩnh của " + beam + " sau khi giải phóng liên kết" : "Sơ đồ tĩnh";
      if (current) {
        var rn = current.reactions.map(function (rc) { return rc.plain; }).join(", ");
        svg.setAttribute("aria-label", on
          ? "Sơ đồ tĩnh sau khi giải phóng liên kết: " + beam + " chịu tải trọng và các phản lực " + rn
          : "Sơ đồ tĩnh của " + beam + " với các liên kết và tải trọng theo dữ liệu nhập");
      }
      solution.hidden = !on;
      if (on) renderSolution();
    }

    function updateStepButtons() {
      var items = stepList.children;
      for (var i = 0; i < items.length; i++) items[i].hidden = i >= shownSteps || i < folded;
      var fb = document.getElementById("btn-unfold-steps");
      if (fb) fb.hidden = !folded;
      var done = shownSteps >= items.length;
      nextBtn.disabled = done;
      allBtn.disabled = done;
      var fbtn = document.getElementById("btn-fold-steps");
      if (fbtn) fbtn.disabled = shownSteps <= Math.max(1, folded + 1);
      nextBtn.textContent = done ? "Đã xem hết các bước" : "Xem bước tiếp theo (" + (shownSteps + 1) + "/" + items.length + ")";
    }

    function renderSolution() {
      var sol = buildSolution(current);
      eqList.innerHTML = sol.equations.map(function (e) {
        return "<li>" + e + "</li>";
      }).join("");
      stepList.innerHTML = sol.steps.map(function (s, i) {
        var phase = i < sol.firstSolveStep ? 1 : 2;
        var head = "";
        if (i === 0) head = "<p class=\"phase-title\">Giai đoạn 1 · Nhận dạng bài toán</p>";
        if (i === sol.firstSolveStep) head = "<p class=\"phase-title\">Giai đoạn 2 · Lập và giải phương trình</p>";
        return "<li class=\"solve-step phase-" + phase + "\">" + head +
          "<h4>Bước " + (i + 1) + ". " + s.title + "</h4>" + s.body + "</li>";
      }).join("");
      shownSteps = 1;
      folded = 0;
      // Khung mới: 5 bước nhận dạng đã học ở tab Học, nên lời giải ở tab Làm bài gập sẵn các bước này
      var khung = !!document.querySelector(".khung");
      if ((startAtSolve || khung) && sol.firstSolveStep > 0) {
        // Rà soát lần 4: "Giải tiếp ví dụ này" đưa người học tới bước "Đếm số ẩn", vẫn mở lại được các bước trước
        folded = sol.firstSolveStep;
        shownSteps = sol.firstSolveStep + 1;
        var fb = document.getElementById("btn-unfold-steps");
        if (!fb) {
          fb = document.createElement("button");
          fb.type = "button";
          fb.id = "btn-unfold-steps";
          fb.className = "btn btn-outline btn-small unfold-steps";
          fb.addEventListener("click", function () { folded = 0; updateStepButtons(); });
          stepList.parentNode.insertBefore(fb, stepList);
        }
        fb.textContent = "Xem lại " + sol.firstSolveStep + " bước nhận dạng" + (khung ? "" : " (đã làm ở trên)");
      }
      startAtSolve = false;
      updateStepButtons();
    }

    // Dữ liệu đổi: hình cũ không còn đúng, làm mờ và ghi rõ phải vẽ lại
    function markStale() {
      if (!current) return;
      current = null;
      setReleased(false);
      releaseBtn.disabled = true;
      svg.classList.add("is-stale");
      stale.hidden = false;
      setMessage("", "");
    }

    // Dữ liệu sai: bỏ hẳn hình cũ để không nhầm với bộ số đang nhập
    function clearFigure() {
      current = null;
      setReleased(false);
      releaseBtn.disabled = true;
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      svg.classList.remove("is-stale");
      stale.hidden = true;
      placeholder.hidden = false;
    }

    function showGoi() { goiBox.hidden = supType.value !== "goi"; }
    supType.addEventListener("change", function () { showGoi(); markStale(); });
    [inL, inPin, inRol].forEach(function (i) { i.addEventListener("input", markStale); });

    function dirOptions(kind) {
      if (kind === "m") return "<option value=\"ccw\">↺ Ngược chiều kim đồng hồ</option><option value=\"cw\">↻ Cùng chiều kim đồng hồ</option>";
      if (kind === "q") return "<option value=\"down\">↓ Hướng xuống</option><option value=\"up\">↑ Hướng lên</option>";
      return Object.keys(DIR_P).map(function (k) { return "<option value=\"" + k + "\">" + DIR_P[k].o + "</option>"; }).join("");
    }

    function renderRows(errors) {
      box.innerHTML = "";
      rows.forEach(function (r, i) {
        var e = errors && errors[i] ? errors[i] : {};
        var incl = r.kind === "P" && DIR_P[r.dir] && DIR_P[r.dir].sx !== 0;
        var d = document.createElement("div");
        d.className = "load-row uon-load-row tt-load-row";
        var unit = r.kind === "P" ? "kN" : r.kind === "m" ? "kN·m" : "kN/m";
        d.innerHTML = "<p class=\"load-name\">Tải " + (i + 1) + "</p>" +
          "<div class=\"field\"><label for=\"tt-k-" + r.id + "\">Loại</label><select id=\"tt-k-" + r.id + "\" data-k=\"kind\">" +
          "<option value=\"P\">Lực tập trung P (kN)</option><option value=\"m\">Mômen tập trung m (kN·m)</option><option value=\"q\">Lực phân bố đều q (kN/m)</option></select></div>" +
          "<div class=\"field\"><label for=\"tt-x-" + r.id + "\">" + (r.kind === "q" ? "Từ x (m)" : r.kind === "m" ? "Vị trí vẽ x (m)" : "Vị trí x (m)") + "</label>" +
          "<input id=\"tt-x-" + r.id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"x\"><p class=\"field-error\">" + (e.x || "") + "</p></div>" +
          (r.kind === "q" ? "<div class=\"field\"><label for=\"tt-x2-" + r.id + "\">Đến x (m)</label><input id=\"tt-x2-" + r.id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"x2\"><p class=\"field-error\">" + (e.x2 || "") + "</p></div>" : "") +
          "<div class=\"field\"><label for=\"tt-v-" + r.id + "\">Trị số (" + unit + ")</label><input id=\"tt-v-" + r.id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"val\"><p class=\"field-error\">" + (e.val || "") + "</p></div>" +
          "<div class=\"field\"><label for=\"tt-d-" + r.id + "\">Chiều</label><select id=\"tt-d-" + r.id + "\" data-k=\"dir\">" + dirOptions(r.kind) + "</select><p class=\"field-error\">" + (e.dir || "") + "</p></div>" +
          (incl ? "<div class=\"field\"><label for=\"tt-a-" + r.id + "\">Góc α với phương ngang (độ)</label><input id=\"tt-a-" + r.id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"ang\"><p class=\"field-error\">" + (e.ang || "") + "</p></div>" : "") +
          (r.kind === "m" ? "<p class=\"field-note tt-m-note\">Mômen tập trung đặt ở đâu trên dầm thì phản lực vẫn như nhau: x chỉ để vẽ hình.</p>" : "") +
          "<button type=\"button\" class=\"btn btn-outline btn-small load-del\" aria-label=\"Xóa tải " + (i + 1) + "\">Xóa</button>";
        ["kind", "x", "x2", "val", "dir", "ang"].forEach(function (k) {
          var inp = d.querySelector("[data-k=" + k + "]");
          if (!inp) return;
          inp.value = r[k] === undefined ? "" : r[k];
          inp.addEventListener(k === "kind" || k === "dir" ? "change" : "input", function () {
            r[k] = inp.value;
            if (k === "kind") {
              r.dir = r.kind === "m" ? "ccw" : "down";
              renderRows();
            } else if (k === "dir" && r.kind === "P") {
              renderRows();
            }
            markStale();
          });
        });
        d.querySelector(".load-del").addEventListener("click", function () {
          rows = rows.filter(function (q) { return q !== r; });
          renderRows();
          markStale();
          addBtn.focus();
        });
        box.appendChild(d);
      });
      addBtn.disabled = rows.length >= MAX_LOADS;
      addBtn.textContent = rows.length >= MAX_LOADS ? "Đã đủ " + MAX_LOADS + " tải" : "+ Thêm tải trọng";
    }

    addBtn.addEventListener("click", function () {
      if (rows.length >= MAX_LOADS) return;
      rows.push({ id: nextId++, kind: "P", x: "", x2: "", val: "", dir: "down", ang: "" });
      renderRows();
      markStale();
      var last = box.lastElementChild && box.lastElementChild.querySelector("[data-k=x]");
      if (last) last.focus();
    });

    // Nhãn ô nhập theo tên điểm của đề đang mở (ví dụ Hình 4.4: gối di động là C), mặc định A và B
    function setNameLabels() {
      var pin = (names && names.pin) || "A", rol = (names && names.roller) || "B";
      var lp = document.querySelector("label[for=in-pin]"), lr = document.querySelector("label[for=in-roller]");
      if (lp) lp.textContent = "Gối cố định " + pin + ": vị trí x (m)";
      if (lr) lr.textContent = "Gối di động " + rol + ": vị trí x (m)";
      var opt = supType.querySelector("option[value=goi]");
      if (opt) opt.textContent = "Hai gối: gối cố định " + pin + " và gối di động " + rol;
    }

    function fill(p) {
      inL.value = p.L;
      supType.value = p.support.type;
      inPin.value = p.support.pin || "";
      inRol.value = p.support.roller || "";
      names = p.names || null;
      setNameLabels();
      showGoi();
      rows = p.loads.map(function (l) {
        return { id: nextId++, kind: l.kind, x: l.x, x2: l.x2 || "", val: l.val, dir: l.dir, ang: l.ang || "" };
      });
      renderRows();
    }

    function readRaw() {
      return { L: inL.value, support: { type: supType.value, pin: inPin.value, roller: inRol.value },
        loads: rows.map(function (r) { return { kind: r.kind, x: r.x, x2: r.x2, val: r.val, dir: r.dir, ang: r.ang }; }),
        names: names || undefined };
    }

    function submit() {
      var v = validate(readRaw());
      document.getElementById("err-L").textContent = v.errors.L;
      document.getElementById("err-pin").textContent = v.errors.pin;
      document.getElementById("err-roller").textContent = v.errors.roller;
      document.getElementById("err-loads").textContent = v.errors.general;
      [[inL, v.errors.L], [inPin, v.errors.pin], [inRol, v.errors.roller]].forEach(function (p) {
        if (p[1]) p[0].setAttribute("aria-invalid", "true"); else p[0].removeAttribute("aria-invalid");
      });
      renderRows(v.errors.loads);
      if (!v.ok) {
        clearFigure();
        setMessage("Dữ liệu chưa hợp lệ. Hãy sửa các ô có thông báo màu đỏ.", "error");
        var bad = form.querySelector("[aria-invalid=true]") ||
          Array.prototype.filter.call(box.querySelectorAll(".field-error"), function (p) { return p.textContent; })
            .map(function (p) { return p.parentNode.querySelector("input,select"); })[0];
        if (bad) bad.focus();
        return false;
      }
      current = solve(v.model);
      draw(svg, current, { W: svgWidth() });
      svg.classList.remove("is-stale");
      placeholder.hidden = true;
      stale.hidden = true;
      releaseBtn.disabled = false;
      setReleased(false);

      // Trên điện thoại hình nằm dưới form: cuộn tới hình nếu đang khuất
      var rect = svg.getBoundingClientRect();
      if (rect.top < 0 || rect.bottom > window.innerHeight) {
        svg.parentNode.scrollIntoView({ behavior: "smooth", block: "start" });
      }

      if (!v.model.loads.length) setMessage("Dầm không chịu tải trọng nào, nên mọi phản lực đều bằng 0.", "info");
      else setMessage("Đã vẽ sơ đồ. Bấm “Giải phóng liên kết” để tiếp tục.", "ok");
      return true;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      submit();
    });

    releaseBtn.addEventListener("click", function () {
      if (!current) return;
      setReleased(!svg.classList.contains("released"));
    });

    // Hiệu chỉnh 20/12 (mục VI): nút Thu gọn lời giải đưa về bước đầu của phần lập và giải phương trình
    var foldBtn = document.createElement("button");
    foldBtn.type = "button";
    foldBtn.className = "btn btn-outline";
    foldBtn.id = "btn-fold-steps";
    foldBtn.textContent = "Thu gọn lời giải";
    foldBtn.addEventListener("click", function () { shownSteps = Math.max(1, folded + 1); updateStepButtons(); });
    allBtn.parentNode.appendChild(foldBtn);
    nextBtn.addEventListener("click", function () {
      shownSteps += 1;
      updateStepButtons();
    });

    allBtn.addEventListener("click", function () {
      shownSteps = stepList.children.length;
      updateStepButtons();
    });

    exampleBtn.addEventListener("click", function () {
      fill(EXAMPLE);
      submit();
    });

    // Nút "Giải tiếp ví dụ này →": nhập ví dụ mẫu vào công cụ, vẽ sơ đồ, giải phóng liên kết.
    // Việc cuộn tới hình của công cụ do lệnh "Vẽ sơ đồ" đảm nhận (như khi bấm nút Vẽ sơ đồ).
    var continueBtn = document.getElementById("btn-continue-example");
    if (continueBtn) {
      continueBtn.addEventListener("click", function () {
        fill(GUIDED);
        if (submit()) {
          startAtSolve = true;
          setReleased(true);
          setMessage("Đã hiện phản lực. Xem cách lập phương trình bên dưới.", "ok");
        }
      });
    }

    // Bài tập tự luyện (Ví dụ của giáo trình Chương 4)
    var ltBox = document.getElementById("tinh-luyen-tap");
    if (ltBox && window.LuyenTap) {
      window.LuyenTap.render(ltBox, EXERCISES.map(function (ex) {
        var b = buildExercise(ex);
        b.figure = function (fsvg, w) { draw(fsvg, b.result, { W: w, noReact: true }); };
        b.open = function () {
          fill(JSON.parse(JSON.stringify(ex.data)));
          if (submit()) {
            var fig = document.getElementById("beam-svg");
            if (fig && fig.scrollIntoView) fig.parentNode.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        };
        return b;
      }), { prefix: "thlt", figureClass: "beam-svg", fold: true, save: true });
    }

    var lastW = 0;
    var timer = null;
    // Vẽ lại khi bề rộng hình đổi (xoay máy, mở phần đang thu gọn): chữ trên hình giữ đúng cỡ
    function onResize() {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (!svg.getBoundingClientRect().width) return;
        var w = svgWidth();
        if (Math.abs(w - lastW) > 8) { lastW = w; render(); }
      }, 120);
    }
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(onResize).observe(svg);
    else window.addEventListener("resize", onResize);

    fill(EXAMPLE);
    lastW = svgWidth();
    // Mở một bộ số vào công cụ và vẽ (dùng cho kiểm thử hình vẽ, giống window.UonTool)
    window.TinhTool = { load: function (p) { fill(JSON.parse(JSON.stringify(p))); return submit(); },
      // Khung mới: "Tự làm" mở lời giải từng bước một, "Xem giải" mở hết (chỉ đổi số bước đang hiện)
      steps: function (all) {
        if (!current || !svg.classList.contains("released")) return;
        shownSteps = all ? stepList.children.length : Math.max(1, folded + 1);
        updateStepButtons();
      },
      // Hiệu chỉnh 20/12: Tự làm có ô nhập phản lực (ba mức gợi ý) đặt trên lời giải từng bước; Xem giải bỏ ô này
      self: function (on) {
        var box = document.getElementById("tinh-self");
        if (!on || !current) { if (box) { box.hidden = true; box.innerHTML = ""; } return; }
        if (!box) {
          box = document.createElement("div");
          box.id = "tinh-self";
          box.className = "tinh-self";
          solution.insertBefore(box, solution.firstChild);
        }
        box.hidden = false;
        var ex = { title: "Tự giải: tìm phản lực liên kết", tag: current.type === "goi" ? "Hai gối" : "Ngàm",
          text: "<p>Lập phương trình cân bằng cho dầm trên hình rồi nhập phản lực <strong>có dấu</strong> theo chiều giả định: X sang phải (+), Y hướng lên (+)" +
            (current.type === "goi" ? "" : ", mômen ngàm ngược chiều kim đồng hồ (+)") + ". Bí thì bấm Gợi ý, hoặc xem từng bước bên dưới.</p>",
          questions: [], solution: "" };
        var hs = reactHints(current);
        ex.questions = current.reactions.map(function (rc, i) {
          return { label: rc.html, unit: rc.kind === "C" ? "kN·m" : "kN", answer: rc.value, abs: 0.005, tol: 0.005, signCheck: true, hints: hs[i],
            hint: "Chưa đúng. Bấm Gợi ý để xem cách lập phương trình." };
        });
        ex.solution = "<p>" + current.reactions.map(function (rc) {
          return rc.html + eq(rc.value) + fmt(rc.value) + (rc.kind === "C" ? " kN·m" : " kN") + (rc.value < -5e-4 ? " (ngược chiều giả định)" : "");
        }).join("; ") + ".</p>";
        if (window.LuyenTap) window.LuyenTap.render(box, [ex], { prefix: "tinhself" });
      },
      fold: function () { shownSteps = Math.max(1, folded + 1); updateStepButtons(); } };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { parseNum: parseNum, fmt: fmt, validate: validate, solve: solve, buildSolution: buildSolution,
      buildExercise: buildExercise, reactHints: reactHints, pointNames: pointNames, EXERCISES: EXERCISES, EXAMPLE: EXAMPLE, GUIDED: GUIDED };
    module.exports.fmtAll = { fmt: fmt, fmtV: fmtV, rnd3: rnd3 };   // kiểm thử làm tròn đối xứng (B2)
  }
  if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", init);
})();
