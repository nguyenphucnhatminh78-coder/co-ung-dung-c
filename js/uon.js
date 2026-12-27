/* Cơ ứng dụng C – Uốn ngang phẳng: phản lực, lực cắt Qy, mômen uốn Mx, vẽ nhanh biểu đồ
 * Nguồn chuyên môn: Giáo trình 2025 Chương 6 (mục 6.1.2), docs/04_UON_NGANG_PHANG.md, docs/05 mục D.
 * Quy ước vẽ nhanh của giáo trình (đối chiếu Ví dụ 1–7, Hình 6.3–6.17):
 *   - vẽ từ trái qua phải, tung độ dương ở trên, biểu đồ khởi đầu tại trục thì kết thúc tại trục;
 *   - Qy: bước nhảy tại lực tập trung, bằng trị số lực, theo chiều lực (hướng lên: nhảy lên);
 *     độ biến thiên trên một đoạn = diện tích đại số biểu đồ lực phân bố q;
 *   - Mx: bước nhảy tại mômen tập trung, bằng trị số mômen; mômen CÙNG chiều kim đồng hồ mang dấu (+) (nhảy lên);
 *     độ biến thiên trên một đoạn = diện tích đại số biểu đồ Qy.
 * Phản lực: phương trình cân bằng của giáo trình (mômen ngược chiều kim đồng hồ dương), giả định Y, N hướng lên, m ngàm ngược chiều KĐH.
 * Phạm vi website: dầm nằm ngang; hai gối (gối cố định + gối di động) hoặc ngàm ở một đầu; lực tập trung thẳng đứng,
 * mômen tập trung, lực phân bố đều q; tối đa 6 tải (giới hạn giao diện).
 */
(function () {
  "use strict";

  var EPS = 1e-9;
  var MAX_LOADS = 6;
  var QY = "Q<sub>y</sub>";
  var MX = "M<sub>x</sub>";

  /* ===================== Tiện ích số ===================== */
  function parseNum(text) {
    if (tooBig(text)) return NaN;
    var s = String(text).trim().replace(",", ".");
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


  function clean(x) {
    var r = Math.round(x * 1e9) / 1e9;
    return Math.abs(r) <= 1e-6 ? 0 : r;
  }

  // Làm tròn đối xứng: làm tròn trị tuyệt đối rồi gắn dấu, để x và −x in ra cùng chữ số (rà soát độc lập 24/12, B2)
  function rAbs(x, k) { var a = Math.round(Math.abs(x) * k) / k; return x < 0 ? -a : a; }
  function fmt(x) {
    var r = rAbs(clean(x), 1000);
    if (r === 0) r = 0;
    var s = String(r).replace(".", ",").replace("-", "−");
    nhoSo(s, clean(x));
    return s;
  }

  /* Sửa 24/12 chiều (việc 4): phép tính in ra "a · b = c" phải đúng khi bấm máy với a, b như đã in.
   * fmt ghi nhớ số nào đã làm tròn khi in; biểu thức số in ra không cho đúng c (lệch quá nửa đơn vị chữ số cuối)
   * thì in lại các số đã làm tròn với thêm chữ số cho tới khi khớp. Kết quả c giữ nguyên 3 chữ số thập phân. */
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
    var shown = rAbs(clean(x), 1000);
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
  // " = " khi số in ra đúng bằng giá trị, " ≈ " khi đã làm tròn
  function eqU(x) { var c = clean(x); return Math.abs(rAbs(c, 1000) - c) > 1e-9 * Math.max(1, Math.abs(c)) ? " ≈ " : " = "; }
  // a + b, a − |b| (không viết "+ −")
  function cong(a, b) { return fmt(a) + (clean(b) < 0 ? " − " + fmt(-b) : " + " + fmt(b)); }

  function fmtS(x) {
    var c = clean(x);
    return c > 0 ? "+" + fmt(c) : fmt(c);
  }

  function near(a, b) {
    return Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
  }

  var SUB = "₀₁₂₃₄₅₆₇₈₉";
  function sub(i) { return String(i).split("").map(function (d) { return SUB[Number(d)]; }).join(""); }

  /* ===================== Kiểm tra dữ liệu ===================== */
  // raw: { L, support: { type: "goi"|"ngam-trai"|"ngam-phai", pin, roller }, loads: [{ kind: "P"|"m"|"q", x, x2, val, dir }] }
  function validate(raw) {
    var notNumber = "Hãy nhập một số (ví dụ: 2 hoặc 1,5).";
    var errors = { L: "", pin: "", roller: "", loads: raw.loads.map(function () { return { x: "", x2: "", val: "", dir: "" }; }), general: "" };
    var L = parseNum(raw.L);
    if (String(raw.L).trim() === "") errors.L = "Hãy nhập chiều dài dầm L.";
    else if (isNaN(L)) errors.L = notNumber;
    else if (L <= 0) errors.L = "Chiều dài dầm L phải lớn hơn 0.";
    var okL = !errors.L;
    var sup = { type: raw.support.type };
    function inBeam(v, label) {
      if (String(v).trim() === "") return "Hãy nhập vị trí " + label + ".";
      var n = parseNum(v);
      if (isNaN(n)) return notNumber;
      if (okL && (n < -EPS || n > L + EPS)) return "Vị trí phải nằm trên dầm: 0 ≤ x ≤ L = " + fmt(L) + " m.";
      return "";
    }
    if (sup.type === "goi") {
      errors.pin = inBeam(raw.support.pin, "gối cố định");
      errors.roller = inBeam(raw.support.roller, "gối di động");
      sup.pin = parseNum(raw.support.pin);
      sup.roller = parseNum(raw.support.roller);
      if (!errors.pin && !errors.roller && near(sup.pin, sup.roller)) errors.roller = "Hai gối phải đặt ở hai vị trí khác nhau.";
    } else if (sup.type !== "ngam-trai" && sup.type !== "ngam-phai") {
      errors.general = "Hãy chọn kiểu liên kết.";
    }
    if (!raw.loads.length) errors.general = "Hãy thêm ít nhất một tải trọng.";
    if (raw.loads.length > MAX_LOADS) errors.general = "Công cụ này nhận tối đa " + MAX_LOADS + " tải trọng.";
    var loads = raw.loads.map(function (r, i) {
      var e = errors.loads[i];
      var ld = { kind: r.kind, dir: r.dir };
      var v = parseNum(r.val);
      if (String(r.val).trim() === "") e.val = "Hãy nhập trị số.";
      else if (isNaN(v)) e.val = notNumber;
      else if (v <= 0) e.val = "Trị số phải lớn hơn 0 (chiều chọn ở ô bên cạnh).";
      ld.val = v;
      if (r.kind === "q") {
        e.x = inBeam(r.x, "đầu đoạn q");
        e.x2 = inBeam(r.x2, "cuối đoạn q");
        ld.x = parseNum(r.x);
        ld.x2 = parseNum(r.x2);
        if (!e.x && !e.x2 && ld.x2 <= ld.x + EPS) e.x2 = "Cuối đoạn q phải lớn hơn đầu đoạn.";
        if (r.dir !== "down" && r.dir !== "up") e.dir = "Hãy chọn chiều q.";
      } else {
        e.x = inBeam(r.x, "đặt tải");
        ld.x = parseNum(r.x);
        if (r.kind === "P" && r.dir !== "down" && r.dir !== "up") e.dir = "Hãy chọn chiều lực.";
        if (r.kind === "m" && r.dir !== "cw" && r.dir !== "ccw") e.dir = "Hãy chọn chiều mômen.";
      }
      return ld;
    });
    var ok = !errors.L && !errors.pin && !errors.roller && !errors.general &&
      errors.loads.every(function (e) { return !e.x && !e.x2 && !e.val && !e.dir; });
    return { ok: ok, errors: errors, model: ok ? { L: L, support: sup, loads: loads } : null };
  }

  /* ===================== Phản lực, Qy, Mx ===================== */
  // Điểm A, B, C… tại đầu dầm, gối, điểm đặt tải, hai đầu đoạn q (cùng x thì gộp)
  function buildPoints(model) {
    var xs = [0, model.L];
    var s = model.support;
    if (s.type === "goi") { xs.push(s.pin, s.roller); }
    model.loads.forEach(function (ld) { xs.push(ld.x); if (ld.kind === "q") xs.push(ld.x2); });
    xs.sort(function (a, b) { return a - b; });
    var pts = [];
    xs.forEach(function (x) { if (!pts.length || !near(pts[pts.length - 1].x, x)) pts.push({ x: x }); });
    pts.forEach(function (p, i) { p.name = String.fromCharCode(65 + i); });
    return pts;
  }

  function nameAt(pts, x) {
    for (var i = 0; i < pts.length; i++) if (near(pts[i].x, x)) return pts[i].name;
    return "x = " + fmt(x) + " m";
  }

  // Tải ở dạng chung: lực F (hướng lên dương), mômen c (ngược chiều KĐH dương), q (hướng lên dương)
  function normLoads(model) {
    var F = [], C = [], Q = [];
    model.loads.forEach(function (ld, i) {
      if (ld.kind === "P") F.push({ x: ld.x, F: ld.dir === "up" ? ld.val : -ld.val, src: ld, idx: i });
      else if (ld.kind === "m") C.push({ x: ld.x, c: ld.dir === "ccw" ? ld.val : -ld.val, src: ld, idx: i });
      else Q.push({ x1: ld.x, x2: ld.x2, q: ld.dir === "up" ? ld.val : -ld.val, src: ld, idx: i });
    });
    return { F: F, C: C, Q: Q };
  }

  // Mômen (ngược chiều KĐH dương) của tải đối với điểm p
  function momentAbout(n, p) {
    var s = 0;
    n.F.forEach(function (f) { s += f.F * (f.x - p); });
    n.C.forEach(function (c) { s += c.c; });
    n.Q.forEach(function (q) { var R = q.q * (q.x2 - q.x1); s += R * ((q.x1 + q.x2) / 2 - p); });
    return s;
  }

  function sumF(n) {
    var s = 0;
    n.F.forEach(function (f) { s += f.F; });
    n.Q.forEach(function (q) { s += q.q * (q.x2 - q.x1); });
    return s;
  }

  function solve(model) {
    DA_IN = {};   // việc 4: số đã làm tròn của đề này
    var pts = buildPoints(model);
    var n = normLoads(model);
    var s = model.support;
    var reactions = [];
    if (s.type === "goi") {
      var pin = nameAt(pts, s.pin), rol = nameAt(pts, s.roller);
      // Σm tại gối cố định = 0 → N; Σm tại gối di động = 0 → Y
      var N = clean(-momentAbout(n, s.pin) / (s.roller - s.pin));
      var Y = clean(-momentAbout(n, s.roller) / (s.pin - s.roller));
      reactions.push({ key: "X", name: "X<sub>" + pin + "</sub>", plain: "X" + pin, x: s.pin, value: 0, kind: "X", at: pin });
      reactions.push({ key: "Y", name: "Y<sub>" + pin + "</sub>", plain: "Y" + pin, x: s.pin, value: Y, kind: "F", at: pin });
      reactions.push({ key: "N", name: "Y<sub>" + rol + "</sub>", plain: "Y" + rol, x: s.roller, value: N, kind: "F", at: rol });
    } else {
      var xf = s.type === "ngam-trai" ? 0 : model.L;
      var fx = nameAt(pts, xf);
      var Yf = clean(-sumF(n));
      var nf = { F: n.F.concat([{ x: xf, F: Yf }]), C: n.C, Q: n.Q };
      var mf = clean(-momentAbout(nf, xf));
      reactions.push({ key: "X", name: "X<sub>" + fx + "</sub>", plain: "X" + fx, x: xf, value: 0, kind: "X", at: fx });
      reactions.push({ key: "Y", name: "Y<sub>" + fx + "</sub>", plain: "Y" + fx, x: xf, value: Yf, kind: "F", at: fx });
      reactions.push({ key: "M", name: "m<sub>" + fx + "</sub>", plain: "m" + fx, x: xf, value: mf, kind: "C", at: fx });
    }
    // Hệ lực đầy đủ (tải + phản lực)
    var all = { F: n.F.slice(), C: n.C.slice(), Q: n.Q };
    reactions.forEach(function (r) {
      if (r.kind === "F") all.F.push({ x: r.x, F: r.value, reaction: r });
      if (r.kind === "C") all.C.push({ x: r.x, c: r.value, reaction: r });
    });
    var L = model.L;
    function Qat(x, side) {
      var v = 0;
      all.F.forEach(function (f) { if (f.x < x - EPS || (side === "R" && near(f.x, x))) v += f.F; });
      all.Q.forEach(function (q) { var e = Math.min(x, q.x2); if (e > q.x1) v += q.q * (e - q.x1); });
      return clean(v);
    }
    function Mat(x, side) {
      var v = 0;
      all.F.forEach(function (f) { if (f.x < x - EPS || (side === "R" && near(f.x, x))) v += f.F * (x - f.x); });
      all.C.forEach(function (c) { if (c.x < x - EPS || (side === "R" && near(c.x, x))) v -= c.c; });
      all.Q.forEach(function (q) { var e = Math.min(x, q.x2); if (e > q.x1) v += q.q * (e - q.x1) * (x - (q.x1 + e) / 2); });
      return clean(v);
    }
    pts.forEach(function (p) {
      p.QL = near(p.x, 0) ? 0 : Qat(p.x, "L");
      p.QR = near(p.x, L) ? 0 : Qat(p.x, "R");
      p.ML = near(p.x, 0) ? 0 : Mat(p.x, "L");
      p.MR = near(p.x, L) ? 0 : Mat(p.x, "R");
      p.forces = all.F.filter(function (f) { return near(f.x, p.x); });
      p.moments = all.C.filter(function (c) { return near(c.x, p.x); });
    });
    var segs = [];
    for (var i = 0; i + 1 < pts.length; i++) {
      var a = pts[i], b = pts[i + 1];
      var mid = (a.x + b.x) / 2;
      var q = 0;
      all.Q.forEach(function (qq) { if (qq.x1 < mid && mid < qq.x2) q += qq.q; });
      var sg = { index: i, name: a.name + b.name, x0: a.x, x1: b.x, len: b.x - a.x, q: clean(q),
        Q0: a.QR, Q1: b.QL, M0: a.MR, M1: b.ML, zero: null };
      if (sg.q !== 0 && sg.Q0 * sg.Q1 < 0) {
        var xz = a.x - sg.Q0 / sg.q;
        sg.zero = { x: xz, d: xz - a.x, M: Mat(xz, "L") };
      }
      sg.qShape = sg.q === 0 ? (sg.Q0 === 0 ? "zero" : "const") : "linear";
      sg.mShape = sg.q !== 0 ? "parabol" : sg.Q0 === 0 ? "const" : "linear";
      segs.push(sg);
    }
    // |Mx|max
    // Có bước nhảy thì ghi rõ phía (ngay bên trái / ngay bên phải điểm); đoạn có Q = 0 mà M đạt cực trị thì ghi cả đoạn.
    var cands = [];
    pts.forEach(function (p, i) {
      if (near(p.ML, p.MR)) { cands.push({ M: p.ML, at: p.name, x: p.x }); return; }
      if (i > 0) cands.push({ M: p.ML, at: "mặt cắt ngay bên trái " + p.name, x: p.x, side: "L" });
      if (i < pts.length - 1) cands.push({ M: p.MR, at: "mặt cắt ngay bên phải " + p.name, x: p.x, side: "R" });
    });
    segs.forEach(function (sg) { if (sg.zero) cands.push({ M: sg.zero.M, at: "x = " + fmt(sg.zero.x) + " m (" + QY + " = 0 trên đoạn " + sg.name + ")", x: sg.zero.x, extr: true }); });
    var Mmax = cands.reduce(function (m, c) { return Math.max(m, Math.abs(c.M)); }, 0);
    var where = [];
    if (Mmax > EPS) {
      segs.forEach(function (sg) {
        if (sg.qShape === "zero" && near(Math.abs(sg.M0), Mmax))
          where.push({ M: sg.M0, at: "mọi mặt cắt trên đoạn " + sg.name, x: sg.x0, x2: sg.x1, seg: true });
      });
      cands.forEach(function (c) {
        if (!near(Math.abs(c.M), Mmax)) return;
        var inSeg = where.some(function (w) { return w.seg && near(w.M, c.M) && c.x > w.x - EPS && c.x < w.x2 + EPS &&
          !(near(c.x, w.x) && c.side === "L") && !(near(c.x, w.x2) && c.side === "R"); });
        var dup = where.some(function (w) { return !w.seg && near(w.x, c.x) && w.side === c.side; });
        if (!inSeg && !dup) where.push(c);
      });
      where.sort(function (a, b) { return a.x - b.x; });
    }
    var Qmax = pts.reduce(function (m, p) { return Math.max(m, Math.abs(p.QL), Math.abs(p.QR)); }, 0);
    return { model: model, L: L, points: pts, segments: segs, reactions: reactions, all: all, norm: n,
      Mmax: Mmax, MmaxAt: where, Qmax: Qmax, Qat: Qat, Mat: Mat,
      checkY: clean(sumF({ F: all.F, Q: all.Q })), checkM: clean(momentAbout(all, 0)) };
  }

  /* ===================== Câu chữ hướng dẫn ===================== */
  function loadName(model, i) {
    var ld = model.loads[i];
    var k = model.loads.slice(0, i + 1).filter(function (l) { return l.kind === ld.kind; }).length;
    var cnt = model.loads.filter(function (l) { return l.kind === ld.kind; }).length;
    var base = ld.kind === "P" ? "P" : ld.kind === "m" ? "m" : "q";
    return cnt > 1 ? base + sub(k) : base;
  }

  function loadText(model, pts, i) {
    var ld = model.loads[i];
    var nm = loadName(model, i);
    if (ld.kind === "P") return nm + " = " + fmt(ld.val) + " kN tại " + nameAt(pts, ld.x) + ", hướng " + (ld.dir === "up" ? "lên" : "xuống");
    if (ld.kind === "m") return nm + " = " + fmt(ld.val) + " kN·m tại " + nameAt(pts, ld.x) + ", " + (ld.dir === "cw" ? "cùng" : "ngược") + " chiều kim đồng hồ";
    return nm + " = " + fmt(ld.val) + " kN/m trên đoạn " + nameAt(pts, ld.x) + nameAt(pts, ld.x2) + ", hướng " + (ld.dir === "up" ? "lên" : "xuống");
  }

  function supportText(r) {
    var s = r.model.support;
    var pts = r.points;
    if (s.type === "goi") return "Gối cố định tại " + nameAt(pts, s.pin) + ", gối di động tại " + nameAt(pts, s.roller) + ".";
    return "Ngàm tại " + (s.type === "ngam-trai" ? "đầu trái " + pts[0].name : "đầu phải " + pts[pts.length - 1].name) + ".";
  }

  // Một số hạng mômen của phương trình cân bằng (ngược chiều KĐH dương), dạng giáo trình
  function termF(F, x, p, label) {
    var arm = x - p;
    if (near(arm, 0)) return null;
    var sign = F * arm > 0 ? "+" : "−";
    return { sign: sign, text: label + "·" + fmt(Math.abs(arm)) };
  }

  function eqTerms(r, p, unknown) {
    var model = r.model, pts = r.points, n = r.norm;
    var terms = [];
    model.loads.forEach(function (ld, i) {
      var nm = loadName(model, i);
      if (ld.kind === "P") {
        var t = termF(ld.dir === "up" ? 1 : -1, ld.x, p, nm);
        if (t) terms.push(t);
      } else if (ld.kind === "m") {
        terms.push({ sign: ld.dir === "ccw" ? "+" : "−", text: nm });
      } else {
        var xc = (ld.x + ld.x2) / 2;
        var t2 = termF(ld.dir === "up" ? 1 : -1, xc, p, nm + "·" + fmt(ld.x2 - ld.x));
        if (t2) terms.push(t2);
      }
    });
    if (unknown) terms.push(unknown);
    var s = terms.map(function (t, k) { return (k === 0 && t.sign === "+" ? "" : " " + t.sign + " ") + t.text; }).join("").trim();
    return s || "0";
  }

  function reactionWord(rc) {
    if (rc.kind === "X") return "";
    if (rc.value === 0) return "bằng 0";
    if (rc.kind === "C") return rc.value > 0 ? "dương → ngược chiều kim đồng hồ, đúng chiều giả định" : "âm → chiều thực cùng chiều kim đồng hồ, ngược chiều giả định";
    return rc.value > 0 ? "dương → hướng lên, đúng chiều giả định" : "âm (dấu − nghĩa là phản lực thật hướng xuống), ngược chiều giả định";
  }

  function reactionLine(rc) {
    return rc.name + " = " + fmt(rc.value) + (rc.kind === "C" ? " kN·m" : " kN") + (rc.kind === "X" ? " (không có tải nằm ngang)" : " – " + reactionWord(rc));
  }

  /* Giải thích dấu từng số hạng của phương trình mômen tại điểm p (như phần Tĩnh học):
   * cánh tay đòn, chiều lực, nằm bên nào của p → làm dầm quay chiều nào → dấu (+) hay (−). */
  function turnWord(sg) { return sg > 0 ? "quay ngược chiều kim đồng hồ → dấu (+)" : "quay cùng chiều kim đồng hồ → dấu (−)"; }

  function signNotes(r, p, unknowns) {
    var model = r.model, pts = r.points, pn = nameAt(pts, p);
    var items = [], atP = [];
    function forceNote(label, up, x, termText, extra) {
      var arm = x - p;
      if (near(arm, 0)) { atP.push(label); return; }
      var sg = (up ? 1 : -1) * arm > 0 ? 1 : -1;
      items.push("<li>" + label + ": " + (extra || "") + "cánh tay đòn " + fmt(Math.abs(arm)) + " m; hướng " + (up ? "lên" : "xuống") + ", nằm bên " +
        (arm > 0 ? "phải" : "trái") + " " + pn + " → làm dầm " + turnWord(sg) + ": <strong>" + (sg > 0 ? "+ " : "− ") + termText + "</strong>.</li>");
    }
    model.loads.forEach(function (ld, i) {
      var nm = loadName(model, i);
      if (ld.kind === "P") forceNote(nm, ld.dir === "up", ld.x, nm + "·" + fmt(Math.abs(ld.x - p)));
      else if (ld.kind === "m") {
        var sg = ld.dir === "ccw" ? 1 : -1;
        items.push("<li>" + nm + ": mômen tập trung " + (sg > 0 ? "ngược" : "cùng") + " chiều kim đồng hồ → dấu " + (sg > 0 ? "(+)" : "(−)") +
          ", cộng thẳng vào, không nhân cánh tay đòn: <strong>" + (sg > 0 ? "+ " : "− ") + nm + "</strong>.</li>");
      } else {
        var len = ld.x2 - ld.x, xc = (ld.x + ld.x2) / 2;
        forceNote(nm, ld.dir === "up", xc, nm + "·" + fmt(len) + "·" + fmt(Math.abs(xc - p)),
          "thay bằng hợp lực " + nm + "·" + fmt(len) + " = " + fmt(ld.val * len) + " kN đặt ở giữa đoạn " + nameAt(pts, ld.x) + nameAt(pts, ld.x2) + "; ");
      }
    });
    (unknowns || []).forEach(function (u) {
      if (u.kind === "C") items.push("<li>" + u.name + " (ẩn, giả định ngược chiều kim đồng hồ) → dấu (+): <strong>+ " + u.name + "</strong>.</li>");
      else forceNote(u.name + " (ẩn, giả định hướng lên)", true, u.x, u.name + "·" + fmt(Math.abs(u.x - p)));
    });
    if (atP.length) items.push("<li>" + atP.join(", ") + " đặt tại " + pn + " → cánh tay đòn bằng 0, không có trong phương trình.</li>");
    return "<ul class=\"guide-list sign-notes\">" + items.join("") + "</ul>";
  }

  function whyBox(html, open) {
    return "<details class=\"sign-why\"" + (open ? " open" : "") + "><summary>Vì sao mỗi số hạng mang dấu này?</summary>" + html + "</details>";
  }

  // Bước kiểm tra: thay số phản lực vào một phương trình chưa dùng để giải.
  // items: { sym, num, sg, val } với sg = ±1, val = trị số của số hạng (chưa làm tròn).
  function numTerm(v) { return v < 0 ? "(" + fmt(v) + ")" : fmt(v); }
  function checkEq(title, items) {
    var sym = items.map(function (t, k) { return (k === 0 ? (t.sg > 0 ? "" : "− ") : (t.sg > 0 ? " + " : " − ")) + t.sym; }).join("");
    // C2 (rà soát độc lập 24/12): phản lực bằng 0 thì bỏ số hạng đó ở dòng thay số và ghi rõ lý do
    var zero = items.filter(function (t) { return t.zn && Math.abs(t.val) < 1e-12; });
    var live = items.filter(function (t) { return zero.indexOf(t) < 0; });
    var num = live.map(function (t, k) { return (k === 0 ? (t.sg > 0 ? "" : "− ") : (t.sg > 0 ? " + " : " − ")) + t.num; }).join("") || "0";
    var zNote = zero.length ? " (" + zero.map(function (t) { return t.zn; }).join(", ") + " = 0 nên " + (zero.length > 1 ? "các số hạng này bằng 0" : "số hạng này bằng 0") + ")" : "";
    var exact = items.reduce(function (a, t) { return a + t.sg * t.val; }, 0);
    var shown = items.reduce(function (a, t) { return a + t.sg * t.shownVal; }, 0);
    var ok = Math.abs(exact) < 1e-6;
    // C1 (rà soát độc lập 24/12): số thay vào đã làm tròn thì ghi "≈ 0 ✔" (dù tổng các số đã làm tròn ra đúng 0)
    var roundedIn = items.some(function (t) { return Math.abs(t.shownVal - t.val) > 1e-9; });
    var tail = !ok ? " = " + fmt(exact) + " ✘" : Math.abs(shown) < 1e-9 ? (roundedIn ? " ≈ 0 ✔" : " = 0 ✔") : " ≈ 0 ✔ (khác 0 một chút do làm tròn các phản lực)";
    return "<p class=\"" + (ok ? "check-ok" : "check-bad") + "\">Kiểm tra " + title + ": " + sym + " = " + num + tail + zNote + "</p>";
  }
  function rnd(v) { return rAbs(clean(v), 1000); }

  function checkStep(r) {
    var model = r.model, s = model.support, rc = r.reactions, items = [];
    function load(fn) {
      model.loads.forEach(function (ld, i) { fn(ld, loadName(model, i)); });
    }
    if (s.type === "goi") {
      // ΣY = 0 (chưa dùng khi giải)
      load(function (ld, nm) {
        var up = ld.dir === "up" ? 1 : -1;
        if (ld.kind === "P") items.push({ sym: nm, num: fmt(ld.val), sg: up, val: ld.val, shownVal: rnd(ld.val) });
        if (ld.kind === "q") { var len = ld.x2 - ld.x; items.push({ sym: nm + "·" + fmt(len), num: fmt(ld.val) + "·" + fmt(len), sg: up, val: ld.val * len, shownVal: rnd(ld.val) * rnd(len) }); }
      });
      [rc[1], rc[2]].forEach(function (c) { items.push({ sym: c.name, num: numTerm(c.value), sg: 1, val: c.value, shownVal: rnd(c.value), zn: c.name }); });
      return checkEq("ΣY = 0", items);
    }
    // Ngàm: Σm tại đầu kia của dầm = 0 (chưa dùng khi giải)
    var xf = s.type === "ngam-trai" ? 0 : r.L, po = s.type === "ngam-trai" ? r.L : 0, pn = nameAt(r.points, po);
    function forceAt(sym, symF, valF, up, x, zn) {
      var arm = x - po;
      if (near(arm, 0)) return;
      var sg = up * arm > 0 ? 1 : -1, a = Math.abs(arm);
      items.push({ sym: sym + "·" + fmt(a), num: symF + "·" + fmt(a), sg: sg, val: valF * a, shownVal: rnd(valF) * rnd(a), zn: zn });
    }
    load(function (ld, nm) {
      var up = ld.dir === "up" ? 1 : -1;
      if (ld.kind === "P") forceAt(nm, fmt(ld.val), ld.val, up, ld.x);
      else if (ld.kind === "m") items.push({ sym: nm, num: fmt(ld.val), sg: ld.dir === "ccw" ? 1 : -1, val: ld.val, shownVal: rnd(ld.val) });
      else { var len = ld.x2 - ld.x; forceAt(nm + "·" + fmt(len), fmt(ld.val) + "·" + fmt(len), ld.val * len, up, (ld.x + ld.x2) / 2); }
    });
    forceAt(rc[1].name, numTerm(rc[1].value), rc[1].value, 1, xf, rc[1].name);
    items.push({ sym: rc[2].name, num: numTerm(rc[2].value), sg: 1, val: rc[2].value, shownVal: rnd(rc[2].value), zn: rc[2].name });
    return checkEq("Σm<sub>" + pn + "</sub> = 0 (mômen lấy tại đầu " + pn + ")", items);
  }

  function reactionSteps(r) {
    var s = r.model.support, pts = r.points, rc = r.reactions;
    if (s.type === "goi") {
      var pin = nameAt(pts, s.pin), rol = nameAt(pts, s.roller);
      var eqA = eqTerms(r, s.pin, { sign: s.roller > s.pin ? "+" : "−", text: rc[2].name + "·" + fmt(Math.abs(s.roller - s.pin)) });
      var eqC = eqTerms(r, s.roller, { sign: s.pin > s.roller ? "+" : "−", text: rc[1].name + "·" + fmt(Math.abs(s.pin - s.roller)) });
      return "<ul class=\"guide-list\"><li>ΣX = 0 ⇒ " + rc[0].name + " = 0.</li>" +
        "<li>Σm<sub>" + pin + "</sub> = 0: " + eqA + " = 0 ⇒ <strong>" + rc[2].name + " = " + fmt(rc[2].value) + " kN</strong>" +
        whyBox(signNotes(r, s.pin, [{ name: rc[2].name, x: s.roller }]), true) + "</li>" +
        "<li>Σm<sub>" + rol + "</sub> = 0: " + eqC + " = 0 ⇒ <strong>" + rc[1].name + " = " + fmt(rc[1].value) + " kN</strong>" +
        whyBox(signNotes(r, s.roller, [{ name: rc[1].name, x: s.pin }]), false) + "</li></ul>";
    }
    var xf = s.type === "ngam-trai" ? 0 : r.L;
    var fx = nameAt(pts, xf);
    var termsY = r.model.loads.map(function (ld, i) {
      var nm = loadName(r.model, i);
      if (ld.kind === "P") return (ld.dir === "up" ? " + " : " − ") + nm;
      if (ld.kind === "q") return (ld.dir === "up" ? " + " : " − ") + nm + "·" + fmt(ld.x2 - ld.x);
      return "";
    }).join("").replace(/^ \+ /, "").trim();
    var eqY = (termsY ? termsY + " + " : "") + rc[1].name;
    var eqM = eqTerms(r, xf, { sign: "+", text: rc[2].name });
    return "<ul class=\"guide-list\"><li>ΣX = 0 ⇒ " + rc[0].name + " = 0.</li>" +
      "<li>ΣY = 0: " + eqY + " = 0 ⇒ <strong>" + rc[1].name + " = " + fmt(rc[1].value) + " kN</strong>" +
      "<p class=\"field-note\">Lực hướng lên mang dấu (+), hướng xuống mang dấu (−).</p></li>" +
      "<li>Σm<sub>" + fx + "</sub> = 0: " + eqM + " = 0 ⇒ <strong>" + rc[2].name + " = " + fmt(rc[2].value) + " kN·m</strong>" +
      whyBox(signNotes(r, xf, [{ name: rc[1].name, x: xf }, { name: rc[2].name, kind: "C" }]), true) + "</li></ul>";
  }

  function shapeQ(sg) {
    return sg.qShape === "linear" ? "đoạn thẳng xiên (có q)" : sg.qShape === "zero" ? QY + " = 0" : "song song trục (q = 0)";
  }

  function shapeM(sg) {
    return sg.mShape === "parabol" ? "cung parabol (có q)" : sg.mShape === "const" ? "song song trục (" + QY + " = 0)" : "đoạn thẳng xiên bậc nhất";
  }

  // Lời giải "Hướng dẫn tôi vẽ" (hàm thuần): mỗi bước { title, html, view }
  /* Khung mới (khung-moi): mỗi bước của "Học từng bước" là một thẻ: một quy tắc ngắn, một câu hỏi bấm chọn.
   * Chỉ là chữ hướng dẫn và câu hỏi khái niệm; không đổi lời giải hay số liệu của bước. */
  function stepCard(stage, r) {
    var goi = r.model.support.type === "goi";
    // Mỗi phương án sai có nhận xét riêng. Quy tắc (rule) chỉ hiện sau khi trả lời, không đặt sẵn phía trên câu hỏi.
    var C = {
      0: { rule: "Trước khi vẽ biểu đồ, phải tìm đủ phản lực liên kết.",
        q: "Trước khi vẽ biểu đồ " + QY + ", " + MX + ", em cần tìm gì?",
        opts: [["Phản lực liên kết", true, "Biểu đồ dựng từ mọi lực tác dụng lên dầm, kể cả phản lực của gối, ngàm."],
          ["Ứng suất σ lớn nhất", false, "σ tính sau cùng, từ |" + MX + "|<sub>max</sub>. Muốn có " + MX + " phải biết đủ lực trước."],
          ["Mặt cắt nguy hiểm", false, "Mặt cắt nguy hiểm đọc trên biểu đồ " + MX + ", nên chỉ tìm được sau khi vẽ."]],
        hints: ["Biểu đồ được dựng từ tất cả các lực tác dụng lên dầm.", "Gối và ngàm cũng tác dụng lực lên dầm.", "Đáp án: phản lực liên kết."] },
      1: goi ? { rule: "Lấy mômen tại gối cố định: phương trình chỉ còn phản lực của gối di động.",
        q: "Lấy mômen tại gối cố định, phương trình còn mấy ẩn?",
        opts: [["1", true, "X, Y của gối cố định đi qua tâm lấy mômen nên có mômen bằng 0; chỉ còn phản lực gối di động."],
          ["2", false, "Hai phản lực của gối cố định đều đi qua tâm lấy mômen, nên cả hai đều không có mặt trong phương trình."],
          ["3", false, "Lực đi qua tâm lấy mômen có mômen bằng 0. Hai trong ba phản lực đi qua gối cố định."]],
        hints: ["Lực đi qua tâm lấy mômen thì có mômen bằng 0.", "Phản lực của gối cố định đi qua chính gối đó.", "Đáp án: 1 ẩn (phản lực gối di động)."] }
      : { rule: "Ngàm có ba phản lực: X, Y và mômen m.",
        q: "Dầm ngàm có mấy phản lực cần tìm?",
        opts: [["1", false, "Một phản lực chỉ ứng với gối di động. Ngàm giữ dầm chặt hơn."],
          ["2", false, "Gối cố định có 2 phản lực. Ngàm còn cản cả sự quay nên có thêm mômen."],
          ["3", true, "X, Y và mômen m tại ngàm."]],
        hints: ["Ngàm không cho dầm dịch chuyển và không cho dầm quay.", "Dịch chuyển ngang, dịch chuyển dọc, quay: mỗi cái một phản lực.", "Đáp án: 3 phản lực."] },
      2: { rule: "Lực hướng lên: " + QY + " nhảy lên. Hướng xuống: nhảy xuống.",
        q: "Đi từ trái qua phải, gặp lực tập trung hướng lên thì " + QY + " thế nào?",
        opts: [["Nhảy lên", true, QY + " nhảy cùng chiều lực, bằng độ lớn lực."],
          ["Nhảy xuống", false, "Nhảy xuống ứng với lực hướng xuống. Bước nhảy cùng chiều với lực."],
          ["Không đổi", false, "Lực tập trung luôn tạo bước nhảy " + QY + " ngay tại điểm đặt."]],
        hints: ["Bước nhảy của " + QY + " cùng chiều với lực.", "Lực hướng lên làm biểu đồ đi lên.", "Đáp án: nhảy lên."] },
      3: { rule: "Trên mỗi đoạn, " + MX + " thay đổi một lượng bằng diện tích biểu đồ " + QY + ".",
        q: "Trên một đoạn, " + MX + " thay đổi một lượng bằng gì?",
        opts: [["Diện tích biểu đồ " + QY + " trên đoạn", true, "Diện tích " + QY + " dương: " + MX + " tăng; âm: giảm."],
          ["Giá trị " + QY + " ở đầu đoạn", false, "Giá trị " + QY + " chỉ cho độ dốc của " + MX + "; lượng thay đổi là diện tích " + QY + " trên cả đoạn."],
          ["Tổng lực tập trung trên đoạn", false, "Lực tập trung làm " + QY + " nhảy. " + MX + " chỉ nhảy khi có mômen tập trung."]],
        hints: [QY + " cho biết " + MX + " tăng nhanh hay chậm.", "Cộng dồn " + QY + " trên cả đoạn là lấy diện tích.", "Đáp án: diện tích biểu đồ " + QY + "."] },
      4: { rule: "Mặt cắt nguy hiểm: chỗ |" + MX + "| lớn nhất, vì σ<sub>max</sub> = |" + MX + "|<sub>max</sub> / W<sub>x</sub>.",
        q: "Mặt cắt nguy hiểm khi uốn nằm ở đâu?",
        opts: [["Chỗ |" + MX + "| lớn nhất", true, "σ<sub>max</sub> = |" + MX + "|<sub>max</sub> / W<sub>x</sub>."],
          ["Chỗ |" + QY + "| lớn nhất", false, "Ứng suất pháp khi uốn phụ thuộc " + MX + ", không phụ thuộc " + QY + "."],
          ["Luôn ở giữa dầm", false, "Chỉ đúng với vài trường hợp đối xứng. Phải đọc trên biểu đồ " + MX + "."]],
        hints: ["Ứng suất uốn tỉ lệ với " + MX + ".", "Lấy trị tuyệt đối: " + MX + " âm cũng tính.", "Đáp án: chỗ |" + MX + "| lớn nhất."] }
    };
    var c = C[stage];
    if (!c) return null;
    return { rule: c.rule, ask: { q: c.q, hints: c.hints, opts: c.opts.map(function (o) {
      return { t: o[0], ok: o[1] === true, fb: o[1] === true ? "Chính xác. " + o[2] : o[2] };
    }) } };
  }

function buildGuide(r) {
    var pts = r.points, segs = r.segments, model = r.model;
    var steps = [];
    steps.push({ title: "Nhìn sơ đồ: dầm, liên kết, tải trọng",
      html: "<p>" + supportText(r) + " Dầm dài L = " + fmt(r.L) + " m. Các điểm đặc biệt: " + pts.map(function (p) { return p.name + " (x = " + fmt(p.x) + " m)"; }).join(", ") + ".</p>" +
        "<ul class=\"guide-list\">" + model.loads.map(function (ld, i) { return "<li>" + loadText(model, pts, i) + "</li>"; }).join("") + "</ul>" +
        "<p class=\"field-note\">Trước khi vẽ biểu đồ phải xác định phản lực liên kết.</p>", view: { stage: 0 } });
    steps.push({ title: "Tính phản lực liên kết",
      html: "<p>Giả định các phản lực Y hướng lên" + (model.support.type === "goi" ? "" : ", mômen ngàm ngược chiều kim đồng hồ") + "; mômen ngược chiều kim đồng hồ mang dấu (+) trong phương trình cân bằng.</p>" +
        reactionSteps(r) + "<ul class=\"guide-list\">" + r.reactions.map(function (rc) { return "<li>" + reactionLine(rc) + "</li>"; }).join("") + "</ul>" +
        checkStep(r), view: { stage: 1 } });
    var qList = [];
    pts.forEach(function (p, i) {
      var jumps = p.forces.filter(function (f) { return f.F !== 0; });
      if (jumps.length) {
        qList.push("<li>Tại " + p.name + ": " + jumps.map(function (f) {
          var nm = f.reaction ? f.reaction.name : loadName(model, f.idx);
          return nm + " = " + fmt(Math.abs(f.F)) + " kN hướng " + (f.F > 0 ? "lên → nhảy lên" : "xuống → nhảy xuống");
        }).join("; ") + ": " + QY + " " + fmt(p.QL) + " → <strong>" + fmt(p.QR) + "</strong> kN.</li>");
      }
      var sg = segs[i];
      if (sg) {
        qList.push("<li>Đoạn " + sg.name + ": " + shapeQ(sg) + (sg.q !== 0 ? "; biến thiên = diện tích q = " + (function (k) { return k.t + eqU(k.v) + fmtS(k.v); })(trungGian(fmtS(sg.q) + " · " + fmt(sg.len), sg.q * sg.len)) + " kN" : "") +
          ": " + fmt(sg.Q0) + " → " + fmt(sg.Q1) + " kN.</li>");
      }
    });
    steps.push({ title: "Vẽ biểu đồ " + QY + " từ trái qua phải",
      html: "<p>Bắt đầu tại trục (" + QY + " = 0). Lực tập trung tạo <strong>bước nhảy theo chiều lực</strong>; đoạn có q thì " + QY + " thay đổi bằng diện tích q.</p>" +
        "<ul class=\"guide-list\">" + qList.join("") + "</ul><p class=\"check-ok\">✔ Kết thúc tại trục: " + QY + " = 0 ở cuối dầm.</p>", view: { stage: 2 } });
    var mList = [];
    pts.forEach(function (p, i) {
      var ms = p.moments.filter(function (c) { return c.c !== 0; });
      if (ms.length) {
        mList.push("<li>Tại " + p.name + ": " + ms.map(function (c) {
          var nm = c.reaction ? c.reaction.name : loadName(model, c.idx);
          return nm + " = " + fmt(Math.abs(c.c)) + " kN·m " + (c.c < 0 ? "cùng chiều kim đồng hồ → nhảy lên" : "ngược chiều kim đồng hồ → nhảy xuống");
        }).join("; ") + ": " + MX + " " + fmt(p.ML) + " → <strong>" + fmt(p.MR) + "</strong> kN·m.</li>");
      }
      var sg = segs[i];
      if (sg) {
        var area = sg.M1 - sg.M0;
        // C2 (rà soát độc lập 24/12): đoạn có Q_y = 0 thì không viết số hạng nhân 0
        var zeroQ = sg.q === 0 && Math.abs(sg.Q0) < 1e-9;
        mList.push("<li>Đoạn " + sg.name + ": " + shapeM(sg) + "; diện tích " + QY + (zeroQ ? " bằng 0 (" + QY + " = 0 trên đoạn này)" : " = " +
          (function (k) { return k.t + eqU(k.v) + fmtS(k.v); })(trungGian(sg.q === 0 ? fmtS(sg.Q0) + " · " + fmt(sg.len) : "(" + cong(sg.Q0, sg.Q1) + ")/2 · " + fmt(sg.len), area))) +
          " ⇒ " + MX + " " + fmt(sg.M0) + " → <strong>" + fmt(sg.M1) + "</strong> kN·m.</li>");
      }
    });
    steps.push({ title: "Vẽ biểu đồ " + MX + " từ trái qua phải",
      html: "<p>Bắt đầu tại trục. Ở biểu đồ " + MX + ", đi từ trái sang phải: gặp mômen <strong>cùng chiều kim đồng hồ thì nhảy lên</strong>, ngược chiều thì nhảy xuống. Trên mỗi đoạn, " + MX +
        " thay đổi bằng <strong>diện tích biểu đồ " + QY + "</strong>.</p><ul class=\"guide-list\">" + mList.join("") + "</ul>" +
        "<p class=\"check-ok\">✔ Kết thúc tại trục: " + MX + " = 0 ở cuối dầm.</p>", view: { stage: 3 } });
    var zs = segs.filter(function (sg) { return sg.zero; });
    steps.push({ title: "Điểm " + QY + " = 0 và " + MX + " cực trị",
      html: (zs.length
        ? "<ul class=\"guide-list\">" + zs.map(function (sg) {
            return "<li>Đoạn " + sg.name + " có q, " + QY + " đổi dấu tại cách " + nameAt(pts, sg.x0) + " một đoạn " + fmt(sg.zero.d) + " m (= |" + fmt(sg.Q0) + "| / " + fmt(Math.abs(sg.q)) +
              "). Tại đó " + MX + " đạt cực trị: " + MX + " = " + khopIn(cong(sg.M0, sg.Q0) + " · " + fmt(sg.zero.d) + " / 2", sg.zero.M) + eqU(sg.zero.M) + "<strong>" + fmt(sg.zero.M) + " kN·m</strong>.</li>";
          }).join("") + "</ul>"
        : "<p>Dầm này không có chỗ nào " + QY + " = 0 ở giữa đoạn, nên chỉ cần xem " + MX + " tại các điểm " + pts.map(function (p) { return p.name; }).join(", ") + ".</p>") +
        "<p>|" + MX + "|<sub>max</sub> = <strong>" + fmt(r.Mmax) + " kN·m</strong>" + (r.MmaxAt.length ? " tại " + r.MmaxAt.map(function (w) { return w.at; }).join(", ") : "") +
        " → <strong>mặt cắt nguy hiểm</strong>.</p>", view: { stage: 4 } });
    return steps;
  }

  /* ===================== Ứng suất uốn, điều kiện bền (giáo trình mục 6.2.2–6.2.4; docs/05 mục D.2) =====================
   * σz = Mx·y/Jx (Bernoulli); σmax = |Mx|max / Wx ≤ [σ] (vật liệu dẻo [σ]k = [σ]n = [σ]).
   * Wx: chữ nhật b·h²/6; chữ nhật rỗng Jx/(h₁/2) với Jx = (b₁h₁³ − b₂h₂³)/12 (như Ví dụ 4); tròn πD³/32 ≈ 0,1D³;
   * vành khăn πD³/32·(1 − η⁴) ≈ 0,1D³(1 − η⁴); thép định hình: nhập Wx theo bảng tra.
   * Giảng viên quyết định (15/12/2026): mặt cắt tròn/vành khăn tính và kết luận theo giáo trình Wx ≈ 0,1D³(1 − η⁴);
   * giá trị chính xác có π (πD³/32) chỉ ghi chú tham khảo (Wpi). Chữ nhật b·h²/6 không đổi.
   */
  var SECTION_KINDS = [
    { v: "rect", t: "Chữ nhật b × h", fields: [["b", "b (cm)"], ["h", "h (cm)"]] },
    { v: "box", t: "Chữ nhật rỗng b₁ × h₁ bỏ đi b₂ × h₂ (lỗ ở giữa, đối xứng)", fields: [["b1", "b₁ (cm)"], ["h1", "h₁ (cm)"], ["b2", "b₂ (cm)"], ["h2", "h₂ (cm)"]] },
    { v: "circle", t: "Tròn đặc D", fields: [["D", "D (cm)"]] },
    { v: "ring", t: "Tròn rỗng (vành khăn) D, d", fields: [["D", "D (cm)"], ["d", "d (cm)"]] },
    { v: "wx", t: "Thép định hình: nhập Wx (bảng tra)", fields: [["W", "W<sub>x</sub> (cm³)"]] }
  ];

  function validateSection(raw) {
    var kind = SECTION_KINDS.filter(function (k) { return k.v === raw.kind; })[0];
    var errors = {};
    var v = { kind: raw.kind };
    if (!kind) return { ok: false, errors: { kind: "Hãy chọn dạng mặt cắt." } };
    kind.fields.forEach(function (f) {
      var n = parseNum(raw[f[0]] === undefined ? "" : raw[f[0]]);
      if (String(raw[f[0]] === undefined ? "" : raw[f[0]]).trim() === "") errors[f[0]] = "Hãy nhập " + f[1].replace(/<[^>]+>/g, "").replace(/ \(.*\)/, "") + ".";
      else if (isNaN(n)) errors[f[0]] = "Hãy nhập một số.";
      else if (n <= 0) errors[f[0]] = "Phải lớn hơn 0.";
      v[f[0]] = n;
    });
    if (raw.kind === "box" && !errors.b2 && !errors.b1 && v.b2 >= v.b1) errors.b2 = "b₂ phải nhỏ hơn b₁.";
    if (raw.kind === "box" && !errors.h2 && !errors.h1 && v.h2 >= v.h1) errors.h2 = "h₂ phải nhỏ hơn h₁.";
    if (raw.kind === "ring" && !errors.d && !errors.D && v.d >= v.D) errors.d = "d phải nhỏ hơn D.";
    var ok = Object.keys(errors).length === 0;
    return { ok: ok, errors: errors, sec: ok ? v : null };
  }

  // Đặc trưng hình học: Jx (cm⁴, nếu có), ymax (cm), Wx (cm³, theo giáo trình), Wpi (chính xác có π, để tham khảo)
  function sectionWx(sec) {
    if (sec.kind === "rect") return { J: sec.b * Math.pow(sec.h, 3) / 12, y: sec.h / 2, W: sec.b * sec.h * sec.h / 6,
      text: "W<sub>x</sub> = b·h²/6 = " + fmt(sec.b) + " · " + fmt(sec.h) + "² / 6" };
    if (sec.kind === "box") {
      var J = (sec.b1 * Math.pow(sec.h1, 3) - sec.b2 * Math.pow(sec.h2, 3)) / 12;
      return { J: J, y: sec.h1 / 2, W: J / (sec.h1 / 2),
        text: "J<sub>x</sub> = (b₁h₁³ − b₂h₂³)/12 = (" + fmt(sec.b1) + "·" + fmt(sec.h1) + "³ − " + fmt(sec.b2) + "·" + fmt(sec.h2) + "³)/12 = " + fmt(J) +
          " cm⁴; y<sub>max</sub> = h₁/2 = " + fmt(sec.h1 / 2) + " cm; W<sub>x</sub> = J<sub>x</sub>/y<sub>max</sub>" };
    }
    if (sec.kind === "circle") return { J: Math.PI * Math.pow(sec.D, 4) / 64, y: sec.D / 2, W: 0.1 * Math.pow(sec.D, 3),
      Wpi: Math.PI * Math.pow(sec.D, 3) / 32, text: "W<sub>x</sub> ≈ 0,1D³ = 0,1 · " + fmt(sec.D) + "³" };
    if (sec.kind === "ring") {
      var k = 1 - Math.pow(sec.d / sec.D, 4);
      return { J: Math.PI * Math.pow(sec.D, 4) / 64 * k, y: sec.D / 2, W: 0.1 * Math.pow(sec.D, 3) * k, Wpi: Math.PI * Math.pow(sec.D, 3) / 32 * k, eta: sec.d / sec.D,
        text: "η = d/D = " + fmt(sec.d / sec.D) + "; W<sub>x</sub> ≈ 0,1D³(1 − η⁴) = 0,1 · " + fmt(sec.D) + "³ · (1 − " + fmt(sec.d / sec.D) + "⁴)" };
    }
    return { J: null, y: null, W: sec.W, text: "W<sub>x</sub> theo bảng tra" };
  }

  function fmtD(x, d) {
    var s = Math.abs(x).toFixed(d);
    if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
    if (Number(s) === 0) return "0";
    return (x < 0 ? "−" : "") + s.replace(".", ",");
  }

  // So sánh với giới hạn cho phép: a ≤ b. Chỉ bỏ sai số biểu diễn số thực của máy (tương đối 10⁻¹²),
  // ví dụ 972/108 = 9,000000000000002 vẫn là 9 (rà soát lần 3). Không phải dung sai kỹ thuật.
  function leqLimit(a, b) {
    return a <= b || Math.abs(a - b) <= 1e-12 * Math.max(Math.abs(a), Math.abs(b));
  }
  function sameNum(a, b) { return a === b || Math.abs(a - b) <= 1e-12 * Math.max(Math.abs(a), Math.abs(b)); }

  function fmtPair(a, b) {
    var d = 3;
    while (d < 15 && !sameNum(a, b) && fmtD(a, d) === fmtD(b, d)) d++;
    return { a: fmtD(a, d), b: fmtD(b, d), extra: d > 3 };
  }

  // Kiểm tra bền: σmax = |Mx|max·100 / Wx ≤ [σ]
  function checkBend(r, sec, allow) {
    var g = sectionWx(sec);
    var Mcm = r.Mmax * 100;
    var sigma = Mcm / g.W;
    var ok = leqLimit(sigma, allow);
    var sh = fmtPair(sigma, allow);
    var res = { sec: sec, geo: g, M: r.Mmax, Mcm: Mcm, sigma: sigma, allow: allow, ok: ok, sign: ok ? "≤" : ">", sText: sh.a, aText: sh.b, extra: sh.extra,
      where: r.MmaxAt.map(function (w) { return w.at; }).join(", ") };
    if (g.Wpi) {
      res.sPi = Mcm / g.Wpi;
      res.okPi = leqLimit(res.sPi, allow);
      res.differs = res.okPi !== ok;
    }
    return res;
  }

  function bendVerdict(c) {
    var v = c.ok ? "thỏa điều kiện bền." : "không thỏa điều kiện bền.";
    return c.sPi !== undefined ? "Theo công thức giáo trình (" + wName(c, false) + "): dầm " + v : "Dầm " + v;
  }

  // Tên công thức W của mặt cắt tròn, viết cạnh kết luận
  function wName(c, pi) {
    var ring = c.sec.kind === "ring" ? (pi ? " · (1 − η⁴)" : "(1 − η⁴)") : "";
    return pi ? "W<sub>x</sub> = πD³/32" + ring : "W<sub>x</sub> ≈ 0,1D³" + ring;
  }

  /* D6 (rà soát lần 5, ưu tiên 2): hai công thức khác kết luận thì thẻ cảnh báo nền hổ phách đứng đầu, không có dấu tích
   * xanh chung. Hai kết quả đặt cạnh nhau, nêu nguyên nhân (xấp xỉ của giáo trình), tách kết luận bài tập với quyết định
   * thiết kế thật. o: { what (kiểm tra gì), obj, qty, apx {formula, value, ok}, pi {...}, vA, vP (giá trị đầy đủ), lines } */
  function warnCard(o) {
    var lead = o.apx.ok && !o.pi.ok ? "Theo xấp xỉ của giáo trình, bài đạt. Theo công thức có π, " + o.qty + " vượt giới hạn."
      : "Theo xấp xỉ của giáo trình, bài chưa đạt. Theo công thức có π, " + o.qty + " không vượt giới hạn.";
    var side = function (lab, r) {
      return "<div class=\"warn-side " + (r.ok ? "is-ok" : "is-fail") + "\"><p class=\"warn-side-lab\">" + lab + "</p><p class=\"warn-side-f\">" + r.formula + "</p>" +
        "<p class=\"warn-side-v\">" + r.value + "</p><p class=\"warn-side-c\"><span aria-hidden=\"true\">" + (r.ok ? "✔ " : "✘ ") + "</span>" + (r.ok ? "Thỏa" : "Không thỏa") + "</p></div>";
    };
    var dv = Math.abs(1 - o.vA / o.vP) * 100, dw = Math.abs(o.vP / o.vA - 1) * 100;
    return "<div class=\"strength-result warn-card\" role=\"status\">" +
      "<div class=\"tau-check-head\"><span class=\"tau-check-icon warn-icon\" aria-hidden=\"true\">!</span>" +
      "<p class=\"strength-verdict\">Hai công thức cho kết luận khác nhau</p></div>" +
      "<p class=\"warn-lead\">" + lead + " Hãy so sánh hai dòng dưới đây trước khi kết luận.</p>" +
      "<div class=\"warn-two\">" + side("Giáo trình (xấp xỉ)", o.apx) + side("Công thức có π", o.pi) + "</div>" +
      "<p class=\"warn-why\"><strong>Vì sao khác:</strong> giáo trình lấy " + o.apx.formula + ", lớn hơn công thức có π khoảng " + fmtD(dw, 1) + " %, nên " + o.qty +
      " tính theo giáo trình nhỏ hơn khoảng " + fmtD(dv, 1) + " %. " + o.qty + " lại rất sát giới hạn, nên chênh lệch nhỏ này đổi kết luận.</p>" +
      (o.lines || "") +
      "<p class=\"warn-concl\"><strong>Kết luận của bài tập (theo giáo trình):</strong> " + o.obj + " " + (o.apx.ok ? "thỏa" : "không thỏa") + " điều kiện " + o.what + ".</p>" +
      "<p class=\"warn-design\"><strong>Khi thiết kế thật:</strong> kết quả sát giới hạn như thế này chưa đủ để kết luận an toàn. Cần chọn kích thước lớn hơn rồi kiểm tra lại. Website chỉ minh họa cách làm bài theo giáo trình.</p></div>";
  }

  function bendResult(c) {
    var top = Math.max(c.sigma, c.allow) * 1.12;
    var pct = function (v) { return v > 0 ? Math.max(1.5, Math.round(v / top * 1000) / 10) : 0; };
    if (c.differs) {
      var pp = fmtPair(c.sPi, c.allow), pg = fmtPair(c.sigma, c.allow);
      var dd = Math.max(pp.a.split(",")[1] ? pp.a.split(",")[1].length : 0, pg.a.split(",")[1] ? pg.a.split(",")[1].length : 0, 3);
      return warnCard({ what: "bền", obj: "dầm", qty: "σ<sub>max</sub>", vA: c.sigma, vP: c.sPi,
        apx: { formula: wName(c, false), value: "σ<sub>max</sub> = " + fmtD(c.sigma, dd) + " " + (c.ok ? "≤" : ">") + " [σ] = " + fmtD(c.allow, dd) + " kN/cm²", ok: c.ok },
        pi: { formula: wName(c, true), value: "σ<sub>max</sub> = " + fmtD(c.sPi, dd) + " " + (c.okPi ? "≤" : ">") + " [σ] = " + fmtD(c.allow, dd) + " kN/cm²", ok: c.okPi },
        lines: "<p class=\"strength-line\">Mặt cắt nguy hiểm: <strong>" + (c.where || "—") + "</strong>, |" + MX + "|<sub>max</sub> = " + fmt(c.M) + " kN·m = " + fmt(c.Mcm) + " kN·cm; " +
          wName(c, false) + " = " + fmt(c.geo.W) + " cm³, " + wName(c, true) + " = " + fmt(c.geo.Wpi) + " cm³.</p>" +
          "<p class=\"field-note\">Kết luận dựa trên giá trị tính đầy đủ, không dựa trên số đã làm tròn.</p>" });
    }
    var zeroNote = c.M === 0 ? "<p class=\"field-note\">|" + MX + "|<sub>max</sub> = 0: tải truyền thẳng vào gối nên σ<sub>max</sub> = 0. Kết luận đúng cho mô hình dầm này, nhưng không cho biết mặt cắt cần lớn bao nhiêu.</p>" : "";
    return "<div class=\"strength-result tau-check " + (c.ok ? "is-ok" : "is-fail") + "\" role=\"status\">" +
      "<div class=\"tau-check-head\"><span class=\"tau-check-icon\" aria-hidden=\"true\">" + (c.ok ? "✔" : "✘") + "</span>" +
      "<p class=\"strength-verdict tau-verdict\">" + bendVerdict(c) + "</p></div>" +
      "<p class=\"strength-line\">Mặt cắt nguy hiểm: <strong>" + (c.where || "—") + "</strong>, |" + MX + "|<sub>max</sub> = " + fmt(c.M) + " kN·m = " + fmt(c.Mcm) + " kN·cm</p>" +
      "<p class=\"strength-line\">" + (c.sPi !== undefined ? wName(c, false) : "W<sub>x</sub>") + " = " + fmt(c.geo.W) + " cm³ → σ<sub>max</sub> = <strong>" + c.sText + "</strong> kN/cm²; [σ] = <strong>" + c.aText + "</strong> kN/cm²</p>" +
      "<p class=\"strength-compare\">σ<sub>max</sub> = " + c.sText + " " + c.sign + " [σ] = " + c.aText + "</p>" + zeroNote +
      (c.sPi !== undefined && !c.differs ? "<p class=\"field-note\">Đối chiếu công thức chính xác " + wName(c, true) + ": σ<sub>max</sub> = " + fmtD(c.sPi, 3) + " kN/cm², cùng kết luận.</p>" : "") +
      "<div class=\"tau-meter\" aria-hidden=\"true\"><div class=\"tau-meter-row\"><span class=\"tau-meter-name\">σ<sub>max</sub></span><span class=\"tau-meter-track\">" +
      "<span class=\"tau-meter-bar " + (c.ok ? "is-ok" : "is-fail") + "\" style=\"width:" + pct(c.sigma) + "%\"></span><span class=\"tau-meter-limit\" style=\"left:" + pct(c.allow) + "%\"></span></span>" +
      "<span class=\"tau-meter-val\">" + c.sText + "</span></div><div class=\"tau-meter-row\"><span class=\"tau-meter-name\">[σ]</span><span class=\"tau-meter-track\">" +
      "<span class=\"tau-meter-bar is-allow\" style=\"width:" + pct(c.allow) + "%\"></span><span class=\"tau-meter-limit\" style=\"left:" + pct(c.allow) + "%\"></span></span>" +
      "<span class=\"tau-meter-val\">" + c.aText + "</span></div></div></div>";
  }

  // "Hướng dẫn tôi kiểm tra bền" (4 bước)
  function bendSteps(r, c) {
    var g = c.geo;
    return [
      { title: "Tìm |" + MX + "|<sub>max</sub> trên biểu đồ",
        html: "<p>Mặt cắt nguy hiểm là mặt cắt có |" + MX + "| lớn nhất: <strong>" + (c.where || "—") + "</strong>.</p>" +
          "<p>|" + MX + "|<sub>max</sub> = " + fmt(c.M) + " kN·m = <strong>" + fmt(c.Mcm) + " kN·cm</strong> (đổi 1 kN·m = 100 kN·cm vì W<sub>x</sub> tính bằng cm³).</p>" },
      { title: "Tính W<sub>x</sub> của mặt cắt",
        html: "<p>" + g.text + " = <strong>" + fmt(g.W) + " cm³</strong>" + (g.J ? " (J<sub>x</sub> = " + fmt(g.J) + " cm⁴)" : "") + ".</p>" +
          (g.Wpi ? "<p class=\"approx\">Tham khảo – chính xác có π: W<sub>x</sub> = πD³/32" + (c.sec.kind === "ring" ? "·(1 − η⁴)" : "") + " = " + fmt(g.Wpi) + " cm³.</p>" : "") },
      { title: "Tính σ<sub>max</sub> = |" + MX + "|<sub>max</sub> / W<sub>x</sub>",
        html: "<p>σ<sub>max</sub> = " + fmt(c.Mcm) + " / " + fmt(g.W) + " = <strong>" + c.sText + " kN/cm²</strong>.</p>" +
          "<p class=\"field-note\">Bỏ qua ảnh hưởng của lực cắt (như giáo trình). Ứng suất lớn nhất ở thớ ngoài cùng: σ = " + MX + "·y<sub>max</sub>/J<sub>x</sub> = " + MX + "/W<sub>x</sub>.</p>" +
          (c.sPi !== undefined ? "<p class=\"approx\">Tham khảo – chính xác có π: σ<sub>max</sub> = " + fmtD(c.sPi, 3) + " kN/cm².</p>" : "") },
      { title: "So sánh với [σ] và kết luận",
        html: bendResult(c) + "<p class=\"field-note\">Điều kiện bền: σ<sub>max</sub> = |" + MX + "|<sub>max</sub>/W<sub>x</sub> ≤ [σ]. Bằng nhau vẫn thỏa.</p>" }
    ];
  }

  // Chọn kích thước theo điều kiện bền: Wx ≥ |Mx|max / [σ]
  function chooseSize(r, allow, kind, param) {
    var Wmin = r.Mmax * 100 / allow;
    var out = { Wmin: Wmin, Mcm: r.Mmax * 100, kind: kind, zero: !(r.Mmax > 1e-9) };
    if (kind === "circle") { out.D = Math.cbrt(Wmin / 0.1); out.Dpi = Math.cbrt(32 * Wmin / Math.PI); }
    else if (kind === "ring") { var k = 1 - Math.pow(param, 4); out.D = Math.cbrt(Wmin / (0.1 * k)); out.Dpi = Math.cbrt(32 * Wmin / (Math.PI * k)); out.d = out.D * param; out.eta = param; }
    else if (kind === "rect") { out.b = Math.cbrt(6 * Wmin / (param * param)); out.h = out.b * param; out.k = param; }
    if (!out.zero) out.pick = pickSize(out);
    return out;
  }

  /* Rà soát 23/12 (việc 2, đã duyệt): kích thước chọn = giá trị tính được làm tròn LÊN theo bước 0,1 cm.
   * Tròn đặc, vành khăn: D lên; vành khăn d = η·D (giữ tỉ số của đề). Chữ nhật h = k·b: h lên, b = h/k.
   * Chỉ đổi cách hiển thị: công thức, hệ số, đáp số và cách chấm D/h tính được không đổi. */
  var STEP = 0.1;
  function upStep(x) { return Math.ceil(x / STEP - 1e-6) * STEP; }
  function r3(x) { return rAbs(x, 1000); }
  // W của kích thước chọn theo giáo trình (và theo π để tham khảo)
  function wOf(o, v) {
    if (o.kind === "circle") return { W: 0.1 * v * v * v, Wpi: Math.PI * v * v * v / 32 };
    if (o.kind === "ring") { var k = 1 - Math.pow(o.eta, 4); return { W: 0.1 * v * v * v * k, Wpi: Math.PI * v * v * v * k / 32 }; }
    var b = v / o.k; return { W: b * v * v / 6 };
  }
  function pickSize(o) {
    var p = {}, v = r3(upStep(o.kind === "rect" ? o.h : o.D));
    var w = wOf(o, v);
    while (!leqLimit(o.Wmin, w.W)) { v = r3(v + STEP); w = wOf(o, v); }
    if (o.kind === "rect") { p.h = v; p.b = v / o.k; } else { p.D = v; if (o.kind === "ring") p.d = o.eta * v; }
    p.W = w.W; p.Wpi = w.Wpi;
    return p;
  }
  // Câu "chọn kích thước" (loại B): kiểm tra bền bằng công thức của giáo trình với số em chọn
  function pickRule(o, allow) {
    var nm = o.kind === "rect" ? "h" : "D";
    function sig(v) { return o.Mcm / wOf(o, v).W; }
    function sigPi(v) { return o.Mcm / wOf(o, v).Wpi; }
    return { min: o.kind === "rect" ? o.h : o.D,
      ok: function (v) { return v > 0 && leqLimit(sig(v), allow); },
      okPi: o.kind === "rect" ? null : function (v) { return v > 0 && leqLimit(sigPi(v), allow); },
      why: function (v) { var sv = sig(v), pr = fmtPair(sv, allow);
        return "Với " + nm + " = " + String(v).replace(".", ",") + " cm: σ<sub>max</sub> = |" + MX + "|<sub>max</sub> / W<sub>x</sub> = " + fmt(o.Mcm) + " / " + fmtD(wOf(o, v).W, 3) + " ≈ " + pr.a +
          " kN/cm² " + (leqLimit(sv, allow) ? "≤" : "&gt;") + " [σ] = " + pr.b + " kN/cm²."; } };
  }

  /* Giá trị tính được ghi 3 chữ số thập phân; nếu 3 chữ số làm nó trông bằng số tròn của bước 0,1 (ví dụ 10,000333 → "10")
   * thì ghi thêm chữ số và giải thích vì sao vẫn phải làm tròn lên (hiệu chỉnh D7, mục II). */
  function fmtMinD(x) {
    var g = Math.floor(x * 10 + 1e-9) / 10, d = 3;
    if (!(x > g + 1e-12)) return fmtD(x, 3) + " cm";
    while (d < 9 && Number(x.toFixed(d)) <= g) d++;
    return fmtD(x, d) + " cm" + (d > 3 ? " (lớn hơn " + fmt(g) + " cm một chút, nên phải làm tròn lên)" : "");
  }
  /* Sửa 26/12 (thầy chọn "Làm theo đề xuất"): giá trị nhỏ nhất chỉ lớn hơn số tròn bước 0,1 một chút (ví dụ 7,60003):
   * không in thêm chữ số mà so sánh lập phương, tối đa 4 chữ số thập phân: "∛(6·1,5·48,776) > 7,6 cm, vì 6·1,5·48,776 = 438,984 > 7,6³ = 438,976".
   * rText: biểu thức dưới căn như đã in; rVal: giá trị bấm máy của đúng biểu thức đã in. */
  function sauCan(x, rText, rVal) {
    var g = Math.floor(x * 10 + 1e-9) / 10;
    if (!(x > g + 1e-12) || Number(x.toFixed(3)) > g || !(g > 0)) return " ≈ " + fmtMinD(x);
    var g3 = Number(Math.pow(g, 3).toFixed(3));
    for (var d = 3; d <= 4; d++) {
      var rs = fmtD(rVal, d), rv = Number(rs.replace(",", "."));
      if (rv > g3) return " > " + fmt(g) + " cm, vì " + rText + (Math.abs(rv - rVal) > 1e-9 * Math.max(1, rVal) ? " ≈ " : " = ") + rs +
        " &gt; " + fmt(g) + "³ = " + fmtD(g3, 3) + " (lớn hơn " + fmt(g) + " cm một chút, nên phải làm tròn lên)";
    }
    return " ≈ " + fmtMinD(x);
  }
  // σmax = M / W sát [σ] (ví dụ 0,99998 ≤ 1): so sánh M với [σ]·W thay cho in thêm chữ số
  function kiemChon(M, W, allow) {
    var pr = fmtPair(M / W, allow), Ws = fmtD(W, 3), Wv = Number(Ws.replace(",", ".")), Mv = rAbs(M, 1000);
    var head = "σ<sub>max</sub> = " + fmt(M) + " / " + Ws;
    if (pr.extra) {
      var P = allow * Wv;
      for (var d = 2; d <= 4; d++) {
        var ps = fmtD(P, d), pv = Number(ps.replace(",", "."));
        if (Mv < pv || sameNum(Mv, pv) && sameNum(Mv, P)) return head + " ≤ [σ] = " + fmt(allow) + " kN/cm², vì " + fmt(M) + (sameNum(Mv, pv) ? " = " : " &lt; ") +
          fmt(allow) + " · " + Ws + (Math.abs(pv - P) > 1e-9 * Math.max(1, P) ? " ≈ " : " = ") + ps + " → thỏa.";
      }
    }
    return head + " ≈ " + pr.a + " kN/cm² ≤ [σ] = " + pr.b + " kN/cm² → thỏa.";
  }
  function chooseText(o, book) {
    if (o.zero) {
      return "<p>|" + MX + "|<sub>max</sub> = 0: tải truyền trực tiếp vào gối, dầm không bị uốn trong mô hình này.</p>" +
        "<p class=\"field-note\">Điều kiện bền uốn trong mô hình này chưa đủ để chọn kích thước mặt cắt (W<sub>x</sub> ≥ 0 đúng với mọi mặt cắt).</p>";
    }
    var p = o.pick, allow = o.Mcm / o.Wmin, ring = o.kind === "ring", rect = o.kind === "rect";
    var pk = rect ? "h = " + fmt(p.h) + " cm, b = h/" + fmt(o.k) + " ≈ " + fmt(p.b) + " cm"
      : "D = " + fmt(p.D) + " cm" + (ring ? ", d = " + fmt(o.eta) + "·D" + (Math.abs(rAbs(p.d, 1000) - p.d) > 1e-9 ? " ≈ " : " = ") + fmt(p.d) + " cm" : "");
    var s = (book ? "<p class=\"size-book\">Theo giáo trình: <strong>" + book + "</strong></p>" : "") +
      "<p class=\"size-pick\">Chọn: <strong>" + pk + "</strong></p>" +
      "<p>Đổi |" + MX + "|<sub>max</sub> = " + fmt(o.Mcm / 100) + " kN·m = " + fmt(o.Mcm) + " kN·cm. Điều kiện bền: W<sub>x</sub> ≥ |" + MX + "|<sub>max</sub> / [σ] = " +
      fmt(o.Mcm) + " / " + fmt(allow) + " ≈ " + fmtD(o.Wmin, 3) + " cm³.</p>";
    if (o.kind === "circle")
      s += "<p>Tròn đặc, W<sub>x</sub> ≈ 0,1D³ (giáo trình): D ≥ ∛(" + fmtD(o.Wmin, 3) + " / 0,1)" + sauCan(o.D, fmtD(o.Wmin, 3) + " / 0,1", Number(o.Wmin.toFixed(3)) / 0.1) + ". Làm tròn lên theo bước 0,1 cm: D = " + fmt(p.D) + " cm.</p>";
    if (ring)
      s += "<p>Vành khăn d = " + fmt(o.eta) + "D, W<sub>x</sub> ≈ 0,1D³(1 − η⁴) (giáo trình): D ≥ ∛(" + fmtD(o.Wmin, 3) + " / (0,1·(1 − " + fmt(o.eta) + "⁴)))" + sauCan(o.D, fmtD(o.Wmin, 3) + " / (0,1·(1 − " + fmt(o.eta) + "⁴))", Number(o.Wmin.toFixed(3)) / (0.1 * (1 - Math.pow(rAbs(o.eta, 1000), 4)))) +
        ". Làm tròn lên theo bước 0,1 cm: D = " + fmt(p.D) + " cm, d = " + fmt(o.eta) + " · " + fmt(p.D) + (Math.abs(rAbs(p.d, 1000) - p.d) > 1e-9 ? " ≈ " : " = ") + fmt(p.d) + " cm.</p>";
    if (rect)
      s += "<p>Chữ nhật b = h/" + fmt(o.k) + ": W<sub>x</sub> = b·h²/6 = h³/(6·" + fmt(o.k) + ") ≥ " + fmtD(o.Wmin, 3) + " ⇒ h ≥ ∛(6·" + fmt(o.k) + "·" + fmtD(o.Wmin, 3) + ")" + sauCan(o.h, "6·" + fmt(o.k) + "·" + fmtD(o.Wmin, 3), 6 * rAbs(o.k, 1000) * Number(o.Wmin.toFixed(3))) +
        ", b = h/" + fmt(o.k) + " ≈ " + fmtD(o.b, 3) + " cm. Làm tròn lên theo bước 0,1 cm: h = " + fmt(p.h) + " cm, b = " + fmt(p.h) + "/" + fmt(o.k) + " ≈ " + fmt(p.b) + " cm.</p>";
    s += "<p>Kiểm tra với kích thước chọn: W<sub>x</sub> ≈ " + fmtD(p.W, 3) + " cm³ → " + kiemChon(o.Mcm, p.W, allow) + "</p>";
    if (!rect) {
      var sPi = o.Mcm / p.Wpi, okPi = leqLimit(sPi, allow), pp = fmtPair(sPi, allow);
      s += "<details class=\"size-more\"><summary>Mở rộng (không bắt buộc)</summary>" +
        "<p>Nếu dùng công thức có π (W<sub>x</sub> = πD³/32" + (ring ? " · (1 − η⁴)" : "") + "): D ≥ " + fmtD(Math.ceil(o.Dpi * 1000 - 1e-9) / 1000, 3) + " cm. Với " + pk + ": σ<sub>max</sub> ≈ " + pp.a + " kN/cm² " +
        (okPi ? "≤" : "&gt;") + " [σ] = " + pp.b + " kN/cm².</p>" +
        "<p>Bài tập kết luận theo công thức của giáo trình (W<sub>x</sub> ≈ 0,1D³). Khi thiết kế thật, kích thước sát giới hạn cần chọn lớn hơn rồi kiểm tra lại.</p></details>";
    }
    return s;
  }

  /* ===================== Vẽ hình ===================== */
  function el(tag, attrs, parent) {
    var node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(node);
    return node;
  }

  function txt(parent, x, y, str, cls, anchor) {
    var t = el("text", { x: x, y: y, "class": cls || "uon-lab", "text-anchor": anchor || "middle" }, parent);
    t.textContent = str;
    return t;
  }

  // Nhãn đặt ở x mong muốn nhưng không tràn khỏi khung hình (ước lượng bề rộng chữ)
  function safeTxt(parent, x, y, str, cls, W) {
    var w = str.length * 6.4;
    var anchor = "middle";
    if (x - w / 2 < 4) { anchor = "start"; x = Math.max(4, x - 6); }
    else if (x + w / 2 > W - 4) { anchor = "end"; x = Math.min(W - 4, x + 6); }
    return txt(parent, x, y, str, cls, anchor);
  }

  // view: { stage: 0..4, reactions: bool, W }
  // Hình vẽ theo kiểu TikZ của tập bài giảng (js/tikz-ve.js): tải trọng xanh, phản lực đỏ, biểu đồ posfill/negfill
  function draw(svg, r, view) {
    drawFigure(svg, r, view);
    // Ghi chú dưới hình: hình vẽ chiều thật, phương trình dùng chiều giả định (chỉ khi có phản lực âm đang hiện)
    var dirNote = typeof document !== "undefined" ? document.getElementById("uon-dir-note") : null;
    if (dirNote && svg.id === "uon-svg") {
      var st = view.stage === undefined ? 4 : view.stage;
      var negs = st >= 1 && view.reactions !== false ? r.reactions.filter(function (rc) { return rc.kind !== "X" && rc.value < 0; }) : [];
      dirNote.hidden = negs.length === 0;
      if (negs.length) {
        dirNote.innerHTML = "Hình vẽ phản lực theo <strong>chiều thật</strong>. Phương trình cân bằng dùng <strong>chiều giả định</strong> (" +
          (r.model.support.type === "goi" ? "hướng lên" : "lực hướng lên, mômen ngàm ngược chiều kim đồng hồ") + "). " +
          negs.map(function (rc) {
            var u = rc.kind === "C" ? " kN·m" : " kN", d = rc.kind === "C" ? " cùng chiều kim đồng hồ" : " hướng xuống";
            return "Ở hình: " + rc.name + " = " + fmt(-rc.value) + u.replace(" ", "\u00a0") + d + "; trong phương trình: " + rc.name + " = −" + fmt(-rc.value) + u.replace(" ", "\u00a0") + ".";
          }).join(" ");
      }
    }
    if (typeof window !== "undefined" && window.TikzVe) window.TikzVe.typeset(svg);
  }

  var TZ_S = 44;   // số px cho 1 cm của hình TikZ khi vẽ gối, ngàm
  var MOM_R = 24;  // bán kính nửa vòng mômen (vẽ to hơn tập bài giảng một chút cho dễ nhìn trên điện thoại)

  // Mômen tập trung vẽ trên hay dưới dầm: dưới dầm khi cùng điểm có lực P hoặc nằm trong vùng q
  // (để mũi tên lực không xuyên qua nửa vòng), trừ khi điểm đó là gối/ngàm (dưới dầm đã có gối)
  function momLayout(model, L) {
    var s = model.support;
    var same = function (a, b) { return Math.abs(a - b) < 1e-9; };
    return model.loads.map(function (ld) {
      if (ld.kind !== "m") return null;
      var hasP = model.loads.some(function (o) { return o.kind === "P" && same(o.x, ld.x); });
      var inQ = model.loads.some(function (o) { return o.kind === "q" && ld.x > o.x - 1e-9 && ld.x < o.x2 + 1e-9; });
      var atSup = s.type === "goi" ? (same(s.pin, ld.x) || same(s.roller, ld.x))
        : same(ld.x, s.type === "ngam-trai" ? 0 : L);
      // Mômen đặt ngay tại ngàm: lệch nửa vòng sang phía tự do (không vẽ vào tường), khác phía với mômen ngàm
      var atWall = s.type !== "goi" && atSup;
      if (atWall) {
        var rgt = s.type === "ngam-phai";
        var qWall = model.loads.some(function (o) { return o.kind === "q" && (rgt ? same(o.x2, L) : same(o.x, 0)); });
        return { hasP: hasP, inQ: inQ, atSup: true, wall: rgt ? -1 : 1, below: !qWall };
      }
      return { hasP: hasP, inQ: inQ, atSup: atSup, below: (hasP || inQ) && !atSup };
    });
  }

  function drawFigure(svg, r, view) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = view.W || 640;
    var small = W < 480;
    var X0 = small ? 32 : 50, X1 = W - (small ? 34 : 40);
    var L = r.L;
    var sc = (X1 - X0) / L;
    function X(x) { return X0 + x * sc; }
    var stage = view.stage === undefined ? 4 : view.stage;
    var showQ = stage >= 2, showM = stage >= 3, showR = stage >= 1;
    // Nhiều lực P đứng gần nhau: thêm chỗ phía trên dầm cho các hàng chữ tên lực
    var pXs = r.model.loads.filter(function (o) { return o.kind === "P"; }).map(function (o) { return X(o.x); }).sort(function (a, b) { return a - b; });
    var crowd = 0;
    pXs.forEach(function (x, i) { var n = 0; for (var j = i; j < pXs.length && pXs[j] - x < 110; j++) n++; crowd = Math.max(crowd, n); });
    var BY = 92 + 16 * Math.max(0, Math.min(2, crowd - 2));
    var TOP0 = BY + 136;
    var H = TOP0 + (showQ ? 146 : 0) + (showM ? 146 : 0);
    var model = r.model, pts = r.points;
    var mLay = momLayout(model, L);
    // Hình đề (bài tập): không có phản lực, biểu đồ nên kéo đường kích thước lên sát dầm
    // (chừa chỗ khi có mômen vẽ dưới dầm)
    var compactDY = 0;
    // Hiệu chỉnh 20/12 (mục XI.3): chưa hiện phản lực và biểu đồ (Tự làm, bước đầu) thì đường kích thước cũng sát dầm
    var tight = view.compact || (!showR && !showQ && !showM);
    if (tight) {
      var below0 = mLay.some(function (m) { return m && m.below; });
      compactDY = BY + (below0 ? 92 : 62);
      H = compactDY + 24;
    }
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var g = el("g", {}, svg);
    // Nhãn chữ trên sơ đồ dầm (D3): xếp sau cùng theo thứ tự ưu tiên, tránh gối, mũi tên, cung mômen, dải q
    // và chữ đã đặt (TikzVe.placer)
    var PL = window.TikzVe.placer(W);
    var labs = [];
    function lab(cands, str, cls, prio) { labs.push({ cands: cands, str: str, cls: cls, prio: prio, n: labs.length }); }
    var DYb = tight ? compactDY : BY + 108;
    PL.block(0, DYb - 16, W, DYb + 24);
    PL.block(X0, BY - 4, X1, BY + 4);
    // Dầm
    el("rect", { x: X0, y: BY - 4, width: X1 - X0, height: 8, rx: 2, "class": "uon-beam" }, g);
    // Liên kết
    var s = model.support;
    // Gối cố định, gối di động, ngàm: như \pinsup, \rollsup, \fixleft / \fixright của tập bài giảng
    // Vật cản của gối theo hình tam giác (hẹp ở đỉnh, rộng ở đế) để tên điểm đặt sát gối được
    function supBlock(x, h) {
      PL.block(X(x) - 0.1 * TZ_S, BY + 2, X(x) + 0.1 * TZ_S, BY + 4 + 0.15 * TZ_S);
      PL.block(X(x) - 0.24 * TZ_S, BY + 4 + 0.15 * TZ_S, X(x) + 0.24 * TZ_S, BY + 4 + 0.33 * TZ_S);
      PL.block(X(x) - 0.36 * TZ_S, BY + 4 + 0.33 * TZ_S, X(x) + 0.36 * TZ_S, BY + 6 + h * TZ_S);
    }
    function pinAt(x) { window.TikzVe.pin(g, X(x), BY + 4, TZ_S); supBlock(x, 0.5); }
    function rollerAt(x) { window.TikzVe.roller(g, X(x), BY + 4, TZ_S); supBlock(x, 0.6); }
    if (s.type === "goi") { pinAt(s.pin); rollerAt(s.roller); }
    else if (s.type === "ngam-trai") { window.TikzVe.wall(g, X0, BY - 30, BY + 30, "left", TZ_S); PL.block(X0 - 0.18 * TZ_S, BY - 30, X0, BY + 30); }
    else { window.TikzVe.wall(g, X1, BY - 30, BY + 30, "right", TZ_S); PL.block(X1, BY - 30, X1 + 0.18 * TZ_S, BY + 30); }
    // Nửa vòng mômen vẽ trên dầm: mũi tên q, P tại đó phải dừng ngoài nửa vòng
    var upArcs = [];
    model.loads.forEach(function (ld, i) { if (mLay[i] && !mLay[i].below) upArcs.push(X(ld.x) + (mLay[i].wall || 0) * (MOM_R + 3)); });
    var wallMomBelow = model.loads.some(function (ld, i) { return mLay[i] && mLay[i].wall && mLay[i].below; });
    // Tải q
    var qTop = BY - 40;
    model.loads.forEach(function (ld, i) {
      if (ld.kind !== "q") return;
      var a = X(ld.x), b = X(ld.x2);
      el("rect", { x: a, y: qTop, width: b - a, height: 34, "class": "uon-qband" }, g);
      PL.block(a, qTop + 2, b, BY - 4);
      el("line", { x1: a, y1: qTop, x2: b, y2: qTop, "class": "uon-qline" }, g);
      var nArr = Math.max(2, Math.round((b - a) / 22));
      for (var k = 0; k <= nArr; k++) {
        var xx = a + (b - a) * k / nArr;
        // mũi tên q rơi vào nửa vòng mômen (trên dầm) thì dừng trên đỉnh nửa vòng
        var yEnd = upArcs.some(function (ax) { return Math.abs(xx - ax) < MOM_R + 4; }) ? BY - MOM_R - 6 : BY - 5;
        if (yEnd - qTop < 10) continue;
        if (ld.dir === "down") el("line", { x1: xx, y1: qTop, x2: xx, y2: yEnd, "class": "uon-qarr", "marker-end": "url(#tz-load-s)" }, g);
        else el("line", { x1: xx, y1: yEnd, x2: xx, y2: qTop + 1, "class": "uon-qarr", "marker-end": "url(#tz-load-s)" }, g);
      }
      lab([[(a + b) / 2, qTop - 6, "middle"], [a, qTop - 6, "start"], [b, qTop - 6, "end"], [(a + b) / 2, qTop - 22, "middle"],
        [a, qTop - 22, "start"], [b, qTop - 22, "end"]], loadName(model, i) + " = " + fmt(ld.val) + " kN/m", "uon-lab uon-lab-q", 1);
    });
    // Lực P, mômen m
    var momBelow = [];
    var wallMom = 0;   // 1: mômen ngàm vẽ trên dầm, -1: dưới dầm
    model.loads.forEach(function (ld, i) {
      var px = X(ld.x);
      if (ld.kind === "P") {
        // Cùng điểm có nửa vòng mômen trên dầm (chỉ xảy ra ở gối): mũi tên dừng/bắt đầu trên đỉnh nửa vòng
        var yB = upArcs.some(function (ax) { return Math.abs(ax - px) < 0.5; }) ? BY - MOM_R - 6 : BY - 5;
        if (ld.dir === "down") el("line", { x1: px, y1: BY - 66, x2: px, y2: yB, "class": "uon-force", "marker-end": "url(#tz-load)" }, g);
        else el("line", { x1: px, y1: yB, x2: px, y2: BY - 66, "class": "uon-force", "marker-end": "url(#tz-load)" }, g);
        // Ghi tên lực bên phải mũi tên; nếu lực kế bên quá gần thì ghi sang trái, vẫn chật thì nâng chữ lên
        var pLab = loadName(model, i) + " = " + fmt(ld.val) + " kN";
        var plw = pLab.length * 6.4 + 12;
        var dR = Infinity, dL = Infinity;
        model.loads.forEach(function (o, j) {
          if (j === i || o.kind !== "P") return;
          var d = X(o.x) - px;
          if (d > 0.5) dR = Math.min(dR, d); else if (d < -0.5) dL = Math.min(dL, -d);
        });
        var rightFits = plw < dR && px + plw <= W - 4, leftFits = plw < dL && px - plw >= 4;
        var pRight = rightFits || !leftFits && px <= W - 70;
        var pY = (rightFits || leftFits) ? BY - 70 : BY - 70 - 16 * (i % 2);
        PL.block(px - 2, BY - 66, px + 2, BY);
        var c0 = [px + (pRight ? 6 : -6), pY, pRight ? "start" : "end"], c1 = [px + (pRight ? -6 : 6), pY, pRight ? "end" : "start"];
        lab([c0, c1, [c0[0], pY - 16, c0[2]], [c1[0], pY - 16, c1[2]], [c0[0], BY - 70, c0[2]], [c1[0], BY - 70, c1[2]],
          [c0[0], BY - 86, c0[2]], [c1[0], BY - 86, c1[2]], [c0[0], BY - 102, c0[2]], [c1[0], BY - 102, c1[2]],
          [c0[0], BY - 118, c0[2]], [c1[0], BY - 118, c1[2]]], pLab, "uon-lab uon-lab-f", 2);
      } else if (ld.kind === "m") {
        // Mômen tập trung như tập bài giảng: nửa vòng tròn màu xanh lá, tâm tại điểm đặt, hai đầu chạm dầm
        var R = MOM_R;
        var cw = ld.dir === "cw";
        var lay = mLay[i];
        var below = lay.below;
        if (lay.wall) px += lay.wall * (R + 3);
        if (below && !lay.wall) momBelow.push(ld.x);
        // Sát đầu dầm (E4): cung không vượt ra ngoài đầu dầm. Còn chỗ thì thu nhỏ bán kính; sát hẳn đầu dầm thì vẽ
        // nửa vòng đứng phía ngoài đầu dầm (như mômen ở ngàm)
        var dEnd = Math.min(px - X0, X1 - px), endSide = "";
        if (!lay.wall && dEnd < R + 2) {
          if (dEnd < 9) { endSide = px - X0 < X1 - px ? "left" : "right"; R = Math.round(MOM_R * 0.8); }
          else R = Math.max(8, dEnd - 2);
        }
        if (endSide) {
          var ex = endSide === "left" ? X0 : X1, sg = endSide === "left" ? -1 : 1;
          el("path", { d: window.TikzVe.momSemiD(ex, BY, R, cw, endSide), "class": "uon-mom", "marker-end": "url(#tz-mom)" }, g);
          PL.block(Math.min(ex, ex + sg * (R + 3)), BY - R - 3, Math.max(ex, ex + sg * (R + 3)), BY + R + 3);
          lab([[ex - sg * 4, BY - R - 6, endSide === "left" ? "start" : "end"], [ex + sg * (R + 4), BY - R - 6, endSide === "left" ? "end" : "start"],
            [ex - sg * 4, BY + R + 18, endSide === "left" ? "start" : "end"]], loadName(model, i) + " = " + fmt(ld.val) + " kN·m", "uon-lab uon-lab-m", 3);
          return;
        }
        el("path", { d: window.TikzVe.momSemiD(px, BY, R, cw, below ? "down" : "up"), "class": "uon-mom", "marker-end": "url(#tz-mom)" }, g);
        PL.block(px - R - 3, below ? BY : BY - R - 3, px + R + 3, below ? BY + R + 3 : BY);
        var mLab = loadName(model, i) + " = " + fmt(ld.val) + " kN·m";
        var mAlt = below ? [[px, BY + R + 24, "middle"], [px + R + 6, BY + R + 2, "start"], [px - R - 6, BY + R + 2, "end"], [px, BY + R + 40, "middle"]]
          : [[px, BY - R - 8, "middle"], [px + R + 6, BY - R + 8, "start"], [px - R - 6, BY - R + 8, "end"], [px, BY - R - 24, "middle"],
            [px + R + 6, BY - R - 8, "start"], [px - R - 6, BY - R - 8, "end"]];
        var mPut = function (x, y, an) { lab([[x, y, an || "middle"]].concat(mAlt), mLab, "uon-lab uon-lab-m", 3); };
        if (lay.wall) {
          if (below) mPut(px - lay.wall * (R - 5), BY + R + 20, lay.wall > 0 ? "start" : "end");
          else mPut(px + lay.wall * (R + 8), BY - R + 8, lay.wall > 0 ? "start" : "end");
        }
        else if (below) mPut(px, BY + R + 24);
        else if (lay.hasP || lay.inQ) {
          // Có lực P (hoặc q) cùng vị trí (ở gối): ghi tên mômen bên cạnh nửa vòng, chọn bên không vướng mũi tên lực P;
          // ưu tiên phía không có đầu mũi tên (cùng chiều kim đồng hồ: đầu bên phải; ngược lại: đầu bên trái).
          // Trong vùng q thì ghi phía trên dải q cho khỏi đè lên mũi tên q
          var lw = mLab.length * 6.4;
          var ly = lay.inQ ? qTop - 24 : BY - R + 8;
          var clearOf = function (x0, x1) {
            return x0 >= 4 && x1 <= W - 4 && !model.loads.some(function (o) {
              return o.kind === "P" && !near(o.x, ld.x) && X(o.x) > x0 - 4 && X(o.x) < x1 + 4;
            });
          };
          var leftOk = clearOf(px - R - 8 - lw, px - R - 8), rightOk = clearOf(px + R + 8, px + R + 8 + lw);
          if (lay.inQ) { leftOk = clearOf(px - lw, px); rightOk = clearOf(px, px + lw); }
          var goL = cw ? (leftOk || !rightOk) : (!rightOk && leftOk);
          if (lay.inQ) mPut(px, ly, goL ? "end" : "start");
          else if (goL) mPut(px - R - 8, ly, "end");
          else mPut(px + R + 8, ly, "start");
        } else mPut(px, BY - R - 8);
      }
    });
    // Phản lực (sau bước tính phản lực)
    if (showR && view.reactions !== false) {
      r.reactions.forEach(function (rc) {
        if (rc.kind === "X" || rc.value === 0) return;
        var px = X(rc.x);
        if (rc.kind === "F") {
          var up = rc.value > 0;
          if (up) el("line", { x1: px, y1: BY + 62, x2: px, y2: BY + 34, "class": "uon-react", "marker-end": "url(#tz-react)" }, g);
          else el("line", { x1: px, y1: BY + 34, x2: px, y2: BY + 62, "class": "uon-react", "marker-end": "url(#tz-react)" }, g);
          PL.block(px - 2, BY + 32, px + 2, BY + 62);
          lab([[px, BY + 76, "middle"], [px + 6, BY + 76, "start"], [px - 6, BY + 76, "end"], [px + 6, BY + 56, "start"],
            [px - 6, BY + 56, "end"], [px, BY + 92, "middle"]], rc.plain + " = " + fmt(Math.abs(rc.value)) + " kN", "uon-lab uon-lab-r", 1);
        } else {
          // Mômen phản lực tại ngàm: nửa vòng màu đỏ phía tự do của tường (lệch khỏi tường), hai đầu chạm dầm,
          // vẽ trên dầm; nếu q phủ tới ngàm thì vẽ dưới dầm cho khỏi rối với mũi tên q.
          // Giá trị dương là ngược chiều kim đồng hồ
          var R2 = MOM_R, ccw = rc.value > 0, rgt = s.type === "ngam-phai";
          var qAtWall = model.loads.some(function (o) { return o.kind === "q" && (rgt ? near(o.x2, L) : near(o.x, 0)); });
          wallMom = qAtWall ? -1 : 1;
          var wcx = rgt ? px - R2 - 3 : px + R2 + 3;
          el("path", { d: window.TikzVe.momSemiD(wcx, BY, R2, !ccw, qAtWall ? "down" : "up"), "class": "uon-react", "marker-end": "url(#tz-react)" }, g);
          var wLab = rc.plain + " = " + fmt(Math.abs(rc.value)) + " kN·m";
          var wx = rgt ? px - 2 : px + 2, wy = qAtWall ? BY + R2 + 20 : BY - R2 - 10;
          // Chữ trên dầm mà vướng mũi tên lực P gần ngàm thì ghi dưới dầm
          var wlw = wLab.length * 6.4 + 8;
          var hitP = !qAtWall && model.loads.some(function (o) {
            if (o.kind !== "P") return false;
            var d = rgt ? px - X(o.x) : X(o.x) - px;
            return d > 0.5 && d < wlw;
          });
          if (qAtWall || hitP) { wx = rgt ? px - 8 : px + 8; wy = BY + 44; }   // tránh mũi tên phản lực Y dưới ngàm
          PL.block(wcx - R2 - 3, qAtWall ? BY : BY - R2 - 3, wcx + R2 + 3, qAtWall ? BY + R2 + 3 : BY);
          var wan = rgt ? "end" : "start";
          lab([[wx, wy, wan], [rgt ? px - 8 : px + 8, BY + 44, wan], [wx, qAtWall ? wy + 16 : wy - 16, wan],
            [rgt ? wcx - R2 - 6 : wcx + R2 + 6, qAtWall ? BY + R2 : BY - R2 + 8, wan]], wLab, "uon-lab uon-lab-r", 1);
        }
      });
    }
    // Tên điểm, kích thước
    var DY = tight ? compactDY : BY + 108;
    // Tên điểm: chỗ đặt theo quy tắc cũ là lựa chọn đầu; vướng gối, mũi tên, chữ khác thì thử dưới dầm hai bên,
    // xa hơn, rồi phía trên dầm
    var nmAlt = function (x) {
      return [[x + 14, BY + 22, "middle"], [x - 14, BY + 22, "middle"], [x + 26, BY + 22, "middle"], [x - 26, BY + 22, "middle"],
        [x + 8, BY - 9, "start"], [x - 8, BY - 9, "end"], [x, BY + 40, "middle"], [x + 38, BY + 22, "middle"], [x - 38, BY + 22, "middle"]];
    };
    pts.forEach(function (p) {
      var nm = function (x, y, an) { lab([[x, y, an || "middle"]].concat(nmAlt(X(p.x))), p.name, "uon-pt", 4); };
      var onSup = s.type === "goi" && (near(p.x, s.pin) || near(p.x, s.roller));
      var atWall = (s.type === "ngam-trai" && near(p.x, 0)) || (s.type === "ngam-phai" && near(p.x, L));
      var atEnd = near(p.x, 0) || near(p.x, L);
      if (onSup && atEnd) {
        // Gối ở đầu dầm: tên điểm ra ngoài đầu dầm, ngang dầm; nếu có nửa vòng mômen ở đó thì xuống cạnh gối
        var lft = near(p.x, 0);
        var mHere = model.loads.some(function (o) { return o.kind === "m" && near(o.x, p.x); });
        if (mHere) nm(lft ? X0 - 19 : X1 + 19, BY + 22, lft ? "end" : "start");
        else nm(lft ? X0 - 8 : X1 + 8, BY + 5, lft ? "end" : "start");
      }
      // Tên điểm tại gối giữa dầm đặt lệch sang phải để không bị mũi tên phản lực che
      else if (onSup) nm(X(p.x) + (X(p.x) > X1 - 26 ? -26 : 26), BY + 24);
      else if (atWall) nm(X(p.x) + (s.type === "ngam-phai" ? -1 : 1) * (wallMom < 0 || wallMomBelow ? 2 * MOM_R + 3 + 17 : 12), BY + 22);
      else if (momBelow.some(function (mx) { return near(mx, p.x); })) {
        // Mômen vẽ dưới dầm: đặt tên điểm sang bên còn trống (xa tên các điểm bên cạnh hơn)
        var nameX = function (q) {
          if (s.type === "goi" && (near(q.x, s.pin) || near(q.x, s.roller))) {
            if (near(q.x, 0)) return X0 - 12;
            if (near(q.x, L)) return X1 + 12;
            return X(q.x) + (X(q.x) > X1 - 26 ? -26 : 26);
          }
          return X(q.x);
        };
        var gapL = Infinity, gapR = Infinity, xl = X(p.x) - MOM_R - 12, xr = X(p.x) + MOM_R + 12;
        pts.forEach(function (q) {
          if (q === p) return;
          var qx = nameX(q);
          if (qx < X(p.x)) gapL = Math.min(gapL, xl - qx); else gapR = Math.min(gapR, qx - xr);
        });
        var goLeft = gapL >= 16 || gapL >= gapR;
        nm(goLeft ? xl : xr, BY + 22);
      }
      else nm(X(p.x), BY + 22);
      el("line", { x1: X(p.x), y1: DY - 8, x2: X(p.x), y2: DY + 4, "class": "uon-ext" }, g);
    });
    // Đặt các nhãn đã gom: ưu tiên phản lực, q, lực P, mômen, tên điểm
    labs.sort(function (p1, p2) { return p1.prio - p2.prio || p1.n - p2.n; });
    labs.forEach(function (o) {
      var w = (window.TikzVe.measure ? window.TikzVe.measure(o.str, o.cls === "uon-pt" ? 15 : 14) : o.str.length * 6.4) + 4;
      var cands = [];
      o.cands.forEach(function (c) {
        cands.push(c);
        var x0 = c[2] === "start" ? c[0] : c[2] === "end" ? c[0] - w : c[0] - w / 2;
        var dx = x0 < 3 ? 3 - x0 : x0 + w > W - 3 ? W - 3 - x0 - w : 0;
        if (dx) cands.push([c[0] + dx, c[1], c[2]]);
      });
      var pk = PL.put(cands, w);
      txt(g, pk[0], pk[1], o.str, o.cls, pk[2]);
    });
    // Đường kích thước từng đoạn, hai đầu mũi tên Latex (đoạn quá ngắn thì bỏ mũi tên)
    // Chữ kích thước xếp theo quy tắc bản vẽ (TikzVe.dimLayout): đoạn ngắn mũi tên ra ngoài, chữ cạnh đó hoặc xuống dưới
    var dLay = window.TikzVe.dimLayout(r.segments.map(function (sg) {
      return { a: X(sg.x0), b: X(sg.x1), w: (window.TikzVe.measure ? window.TikzVe.measure(fmt(sg.len) + " m", 13) : 40) + 2 };
    }), pts.map(function (p) { return { x: X(p.x), low: false }; }), W);
    r.segments.forEach(function (sg, i) {
      var a = X(sg.x0), b = X(sg.x1), at = { x1: a, y1: DY, x2: b, y2: DY, "class": "uon-dim" };
      if (dLay[i].out) {
        el("line", { x1: a - 12, y1: DY, x2: a, y2: DY, "class": "uon-dim", "marker-end": "url(#tz-dim)" }, g);
        el("line", { x1: b + 12, y1: DY, x2: b, y2: DY, "class": "uon-dim", "marker-end": "url(#tz-dim)" }, g);
      } else if (b - a >= 16) { at["marker-start"] = "url(#tz-dim)"; at["marker-end"] = "url(#tz-dim)"; }
      el("line", at, g);
      txt(g, dLay[i].x, dLay[i].row ? DY + 15 : DY - 5, fmt(sg.len) + " m", "uon-lab uon-lab-dim", dLay[i].anchor);
    });
    // Biểu đồ
    var top = TOP0;
    // Việc 2 (24/12 chiều): chữ kích thước xếp xuống hàng dưới đường kích thước thì dời biểu đồ xuống 16 px,
    // để tên biểu đồ "Qy (kN)" không đè lên chữ đó (trước đây bộ dàn nhãn đẩy chữ kích thước lên trùng đường kích thước)
    if (!tight && (showQ || showM) && dLay.some(function (d) { return d.row; })) {
      top += 16; H += 16;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    }
    var clipN = 0;
    function diagram(kind, y0) {
      var H2 = 110;
      var AY = y0 + H2 / 2 + 6;
      var vals = [];
      r.points.forEach(function (p) { vals.push(kind === "Q" ? p.QL : p.ML, kind === "Q" ? p.QR : p.MR); });
      r.segments.forEach(function (sg) { if (kind === "M" && sg.zero) vals.push(sg.zero.M); });
      var mx = vals.reduce(function (m, v) { return Math.max(m, Math.abs(v)); }, 0) || 1;
      var k = (H2 / 2 - 8) / mx;
      function Y(v) { return AY - v * k; }
      var gd = el("g", { "class": "uon-diagram" }, svg);
      var uid = "uon-clip-" + kind + "-" + (clipN++);
      var defs = el("defs", {}, gd);
      var cpU = el("clipPath", { id: uid + "-u" }, defs);
      el("rect", { x: 0, y: y0 - 10, width: W, height: AY - y0 + 10 }, cpU);
      var cpD = el("clipPath", { id: uid + "-d" }, defs);
      el("rect", { x: 0, y: AY, width: W, height: H2 }, cpD);
      var gPos = el("g", { "clip-path": "url(#" + uid + "-u)" }, gd);
      var gNeg = el("g", { "clip-path": "url(#" + uid + "-d)" }, gd);
      txt(gd, 8, y0 - 6, kind === "Q" ? "Qy (kN)" : "Mx (kN·m)", "uon-dtitle", "start");
      // Dấu ⊕/⊖ của một đoạn: đặt trong vùng cùng dấu, chỗ vùng đủ cao để vòng tròn cách đường biểu đồ, trục,
      // nét đứng ở hai đầu đoạn và đường đứt tại cực trị; vùng quá mỏng thì không ghi (màu nền đã cho biết dấu)
      // Vùng mỏng không đủ chỗ cho vòng tròn: ghi dấu +/− không có vòng (chữ nhỏ hơn vòng)
      function signMark(sg, sgn) { return signTry(sg, sgn, 6) || signTry(sg, sgn, 0); }
      function signTry(sg, sgn, RING) {
        var a = X(sg.x0), b = X(sg.x1);
        var BOX = RING || 4.5, NEED = 2 * BOX + (RING ? 6 : 4), EDGE = 14, HALF = BOX + 3;
        var vAt = function (px) {
          var x = sg.x0 + (px - a) / sc;
          return kind === "Q" ? r.Qat(x, "L") : r.Mat(x, "L");
        };
        var avoid = kind === "M" && sg.zero ? X(sg.zero.x) : null;
        var best = null;
        for (var cx = a + EDGE; cx <= b - EDGE + 1e-6; cx += 2) {
          if (avoid !== null && Math.abs(cx - avoid) < BOX + 8) continue;
          var hmin = Infinity;
          for (var t = -HALF; t <= HALF; t += 1.5) {
            var h = sgn * (AY - Y(vAt(Math.min(b, Math.max(a, cx + t)))));
            hmin = Math.min(hmin, h);
          }
          if (hmin < NEED) continue;
          var cy0 = AY - sgn * Math.min(hmin, 60) / 2;
          if (labBox.some(function (bx) { return cx + BOX + 3 > bx[0] && cx - BOX - 3 < bx[1] && cy0 + BOX + 3 > bx[2] && cy0 - BOX - 3 < bx[3]; })) continue;
          // Việc 2: dấu ⊕/⊖ không nằm trên đường dẫn của nhãn số
          if (leaders.some(function (sgm) { return catHop(sgm, [cx - BOX - 2, cx + BOX + 2, cy0 - BOX - 2, cy0 + BOX + 2]); })) continue;
          var score = Math.min(hmin, NEED + 8) - Math.abs(cx - (a + b) / 2) * 0.05;
          if (!best || score > best.score) best = { score: score, x: cx, h: Math.min(hmin, 60) };
        }
        if (!best) return false;
        var scy = AY - sgn * best.h / 2;
        // Hai đoạn liền nhau cùng dấu dồn dấu về sát nhau (đỉnh chung): chỉ ghi một dấu cho cả vùng
        if (placed.some(function (q) { return q.s === sgn && Math.abs(q.x - best.x) < 40; })) return true;
        placed.push({ s: sgn, x: best.x });
        if (RING) el("circle", { cx: best.x, cy: scy, r: RING, "class": "uon-sign-ring" }, gd);
        txt(gd, best.x, scy + 4, sgn > 0 ? "+" : "−", "uon-sign");
        return true;
      }
      /* Nhãn giá trị (D3, rà soát lần 3): Q không đổi trên một đoạn thì ghi một số ở giữa đoạn; đoạn Q bậc nhất
       * ghi hai đầu; M ghi tại các điểm và cực trị. Mỗi nhãn thử vài chỗ (xa trục dần, lệch ngang), chọn chỗ không
       * chồng nhãn khác, chấm tiết diện nguy hiểm, tên biểu đồ; nhãn phải dời xa thì có đường dẫn về điểm của nó. */
      var labBox = [], placed = [], vals = [];
      var VPX = 14;   // D6: trị số trên biểu đồ 14 px (rà soát lần 5: số nhỏ hơn rõ so với chữ của thẻ)
      var vW = function (str) { return (window.TikzVe && window.TikzVe.measure ? window.TikzVe.measure(str, VPX) : String(str).length * 7) + 2; };
      var reqs = [];
      var addReq = function (x, v, anchor, cls) {
        if (Math.abs(v) < 5e-4) return;
        if (reqs.some(function (q) { return Math.abs(q.x - x) < 1 && near(q.v, v); })) return;
        reqs.push({ x: x, v: v, anchor: anchor, cls: cls || "" });
      };
      if (kind === "Q") {
        var runA = null;
        r.segments.forEach(function (sg, si) {
          var a0 = X(sg.x0), b0 = X(sg.x1);
          if (near(sg.Q0, sg.Q1)) {
            // Các đoạn liền nhau cùng một giá trị Q không đổi (không có bước nhảy): một số ở giữa cả vùng
            var nx = r.segments[si + 1];
            if (runA === null) runA = a0;
            if (nx && near(nx.Q0, nx.Q1) && near(nx.Q0, sg.Q1)) return;
            addReq((runA + b0) / 2, sg.Q0, "middle"); runA = null; return;
          }
          runA = null;
          var prev = r.segments[si - 1], next = r.segments[si + 1];
          var flat = function (o, v) { return o && near(o.Q0, o.Q1) && near(o.Q0, v); };
          if (!flat(prev, sg.Q0)) addReq(a0 + 3, sg.Q0, "start");
          if (!flat(next, sg.Q1)) addReq(b0 - 3, sg.Q1, "end");
        });
      } else {
        r.points.forEach(function (p) {
          var jump = !near(p.ML, p.MR);
          addReq(X(p.x) - (jump ? 4 : 0), p.ML, jump ? "end" : "middle");
          addReq(X(p.x) + (jump ? 4 : 0), p.MR, jump ? "start" : "middle");
        });
        r.segments.forEach(function (sg) { if (sg.zero) addReq(X(sg.zero.x), sg.zero.M, "middle", " uon-val-ext"); });
      }
      // Vật cản: tên biểu đồ, chấm tiết diện nguy hiểm
      labBox.push([0, 16 + vW(kind === "Q" ? "Qy (kN)" : "Mx (kN·m)") * 1.2, y0 - 22, y0 - 1]);   // D6: hộp tên biểu đồ rộng hơn (chữ KaTeX rộng hơn ước lượng)
      // Chấm tiết diện nguy hiểm: chừa phía trên/dưới sát chấm cho chính giá trị của nó
      // (sửa 25/12: hộp chấm cao bằng cả chấm bán kính 5, để số khác không chạm vào chấm)
      if (kind === "M") r.MmaxAt.forEach(function (w) { labBox.push([X(w.x) - 6, X(w.seg ? w.x2 : w.x) + 6, Y(w.M) - 6, Y(w.M) + 6]); });
      // D6: chấm đỏ bán kính 5: trị số của chính điểm đó đặt cách chấm thêm vài px, không chạm chấm
      var dotGap = function (q) { return kind === "M" && r.MmaxAt.some(function (w) { return Math.abs(X(w.x) - q.x) < 8 && near(w.M, q.v); }) ? 5 : 0; };
      reqs.sort(function (p1, p2) { return Math.abs(p2.v) - Math.abs(p1.v); });
      /* Sửa 24/12 chiều (việc 2): nhãn số không được để nét vẽ đi qua. Trước khi chọn chỗ cho nhãn, dựng các nét của
       * biểu đồ (đường biểu đồ, nét đứng tại bước nhảy, trục); chỗ đặt nhãn phải: không chạm các nét đó, nằm trong dải
       * của biểu đồ (không lên hàng kích thước phía trên), đường dẫn (nếu có) không đi qua nhãn khác hay tên biểu đồ,
       * và đường dẫn đã có không đi qua nhãn mới. */
      var net = [];
      r.segments.forEach(function (sg) {
        var N = kind === "M" && sg.q !== 0 ? 16 : 1, prevPt = null;
        for (var j = 0; j <= N; j++) {
          var x = sg.x0 + sg.len * j / N;
          var v = kind === "Q" ? (j === 0 ? sg.Q0 : j === N ? sg.Q1 : r.Qat(x, "L")) : (j === 0 ? sg.M0 : j === N ? sg.M1 : r.Mat(x, "L"));
          var pt = [X(x), Y(v)];
          if (prevPt) net.push([prevPt[0], prevPt[1], pt[0], pt[1]]);
          prevPt = pt;
        }
      });
      r.points.forEach(function (p) {
        var a1 = kind === "Q" ? p.QL : p.ML, b1 = kind === "Q" ? p.QR : p.MR;
        if (!near(a1, b1)) net.push([X(p.x), Y(a1), X(p.x), Y(b1)]);
        else if (Math.abs(a1) > 1e-9 && (p.x < 1e-9 || p.x > r.L - 1e-9)) net.push([X(p.x), AY, X(p.x), Y(a1)]);
      });
      r.segments.forEach(function (sg) {   // nét đứng ở hai đầu vùng tô (đầu dầm, chỗ biểu đồ bắt đầu khác 0)
        var v0 = kind === "Q" ? sg.Q0 : sg.M0, v1 = kind === "Q" ? sg.Q1 : sg.M1;
        if (Math.abs(v0) > 1e-9) net.push([X(sg.x0), AY, X(sg.x0), Y(v0)]);
        if (Math.abs(v1) > 1e-9) net.push([X(sg.x1), AY, X(sg.x1), Y(v1)]);
      });
      net.push([X0, AY, X1, AY]);
      if (kind === "M") r.segments.forEach(function (sg) { if (sg.zero) net.push([X(sg.zero.x), AY, X(sg.zero.x), Y(sg.zero.M)]); });
      var leaders = [];
      var catHop = function (sgm, b1) {   // đoạn thẳng đi qua bên trong hộp b1 = [trái, phải, trên, dưới] (Liang–Barsky)
        var x0 = sgm[0], y0s = sgm[1], dx = sgm[2] - x0, dy = sgm[3] - y0s, t0 = 0, t1 = 1;
        var pp = [-dx, dx, -dy, dy], qq = [x0 - b1[0], b1[1] - x0, y0s - b1[2], b1[3] - y0s];
        for (var i2 = 0; i2 < 4; i2++) {
          if (pp[i2] === 0) { if (qq[i2] <= 0) return false; continue; }
          var rr = qq[i2] / pp[i2];
          if (pp[i2] < 0) { if (rr > t1) return false; if (rr > t0) t0 = rr; } else { if (rr < t0) return false; if (rr < t1) t1 = rr; }
        }
        return t1 - t0 > 1e-6;
      };
      var BAND_TOP = y0 - 20, BAND_BOT = AY + H2 / 2 + 16;
      reqs.forEach(function (q) {
        var str = fmt(q.v), w = vW(str), side = q.v > 0 ? -1 : 1, py = Y(q.v);
        var bx = function (x, yb, an) {
          var l = an === "end" ? x - w : an === "start" ? x : x - w / 2;
          return [l, l + w, yb - 12, yb + 3];
        };
        var clampX = function (x, an) {
          var b1 = bx(x, 0, an);
          return b1[0] < 2 ? x + 2 - b1[0] : b1[1] > W - 2 ? x - (b1[1] - (W - 2)) : x;
        };
        var cands = [];
        for (var k = 0; k < 6; k++) {
          var yb = py + (side < 0 ? -5 - dotGap(q) - 16 * k : 14 + dotGap(q) + 16 * k);
          cands.push([q.x, yb, q.anchor, k]);
          if (q.anchor === "middle") { cands.push([q.x - 3, yb, "end", k + 0.5], [q.x + 3, yb, "start", k + 0.5]); }
          else cands.push([q.x + (q.anchor === "start" ? -1 : 1) * (w + 6), yb, q.anchor, k + 0.5]);
        }
        // Việc 2: thêm chỗ ở phía bên kia của điểm (bên trong vùng biểu đồ) và lùi ra xa theo chiều ngang
        for (var k2 = 0; k2 < 3; k2++) {
          var yb2 = py + (side < 0 ? 14 + 16 * k2 : -5 - 16 * k2);
          cands.push([q.x + 4, yb2, "start", k2 + 0.75], [q.x - 4, yb2, "end", k2 + 0.75]);
          if (q.anchor === "middle") cands.push([q.x, yb2, "middle", k2 + 0.7]);
          // ngay bên phải tên biểu đồ (điểm nằm sát mép trái, chỗ phía trên bị tên biểu đồ chiếm)
          var tR = labBox[0][1] + 6;
          if (k2 < 2 && tR > q.x - w && tR < W - w) cands.push([tR, py + (side < 0 ? -5 - 16 * k2 : 14 + 16 * k2), "start", k2 + 0.6]);
          var yb3 = py + (side < 0 ? -5 - 16 * k2 : 14 + 16 * k2);
          cands.push([q.x + 2 * w + 12, yb3, "start", k2 + 0.8], [q.x - 2 * w - 12, yb3, "end", k2 + 0.8]);
        }
        var laXa = function (c) { return c[3] >= 1 || (c[3] % 1 > 0 && q.anchor !== "middle") || c[3] % 1 >= 0.75 - 1e-9 || Math.abs(c[3] % 1 - 0.6) < 1e-9; };
        var dan = function (c) {   // đường dẫn của chỗ c (nếu chỗ đó xa điểm)
          if (!laXa(c)) return null;
          var ly = c[1] < py ? c[1] + 4 : c[1] - 12;
          var lx = c[2] === "start" ? c[0] + 3 : c[2] === "end" ? c[0] - 3 : c[0];
          return [q.x, py + (ly < py ? -3 : 3), lx, ly];
        };
        var free = function (c) {
          var b1 = bx(c[0], c[1], c[2]);
          if (labBox.some(function (o) { return b1[0] < o[1] + 2 && b1[1] > o[0] - 2 && b1[2] < o[3] && b1[3] > o[2]; })) return false;
          // Việc 2: trong dải biểu đồ, không chạm nét biểu đồ, không bị đường dẫn có sẵn đi qua
          if (b1[2] < BAND_TOP || b1[3] > BAND_BOT) return false;
          var hop = [b1[0] - 1, b1[1] + 1, b1[2] + 1, b1[3]];
          if (net.some(function (sgm) { return catHop(sgm, hop); })) return false;
          if (leaders.some(function (sgm) { return catHop(sgm, hop); })) return false;
          var d = dan(c);
          if (d && labBox.some(function (o) { return catHop(d, [o[0] - 1, o[1] + 1, o[2], o[3]]); })) return false;
          return true;
        };
        // Lần lượt nới điều kiện nếu không có chỗ nào thỏa hết (giữ cách cũ: không chồng nhãn)
        var free0 = function (c) {
          var b1 = bx(c[0], c[1], c[2]);
          return !labBox.some(function (o) { return b1[0] < o[1] + 2 && b1[1] > o[0] - 2 && b1[2] < o[3] && b1[3] > o[2]; });
        };
        cands = cands.map(function (c) { return [clampX(c[0], c[2]), c[1], c[2], c[3]]; });
        // Trong các chỗ thỏa điều kiện: chọn chỗ gần điểm nhất (đường dẫn ngắn), ưu tiên phía ngoài vùng biểu đồ
        var diem = function (c) { var d = dan(c); return Math.floor(c[3]) * 10 + (c[3] % 1 >= 0.7 - 1e-9 ? 4 : c[3] % 1 > 0 ? 2 : 0) + (d ? Math.hypot(d[2] - d[0], d[3] - d[1]) * 0.15 : 0); };
        var tot = cands.filter(free).sort(function (c1, c2) { return diem(c1) - diem(c2); });
        // (sửa 25/12) không chỗ nào thỏa hết: trong các chỗ không chồng nhãn, chọn chỗ ít nét đi qua nhất (nét biểu đồ, đường dẫn
        // có sẵn, đường dẫn của chính nó đi qua nhãn khác), thay vì lấy chỗ đầu tiên
        var soNet = function (c) {
          var b1 = bx(c[0], c[1], c[2]), hop = [b1[0] - 1, b1[1] + 1, b1[2] + 1, b1[3]], n = 0;
          net.forEach(function (sgm) { if (catHop(sgm, hop)) n++; });
          leaders.forEach(function (sgm) { if (catHop(sgm, hop)) n++; });
          var d = dan(c);
          if (d) labBox.forEach(function (o) { if (catHop(d, [o[0] - 1, o[1] + 1, o[2], o[3]])) n++; });
          if (b1[2] < BAND_TOP || b1[3] > BAND_BOT) n += 0.5;
          return n;
        };
        var pick = tot[0] || cands.filter(free0).sort(function (c1, c2) { return soNet(c1) * 100 + diem(c1) - soNet(c2) * 100 - diem(c2); })[0] || cands[0];
        labBox.push(bx(pick[0], pick[1], pick[2]));
        var dPick = dan(pick);
        if (dPick) leaders.push(dPick);
        vals.push({ q: q, str: str, x: pick[0], y: pick[1], an: pick[2], far: !!dPick, py: py, side: side, dan: dPick });
      });
      // Đường cong theo từng đoạn
      r.segments.forEach(function (sg) {
        var N = kind === "M" && sg.q !== 0 ? 16 : 1;
        var path = [];
        for (var j = 0; j <= N; j++) {
          var x = sg.x0 + sg.len * j / N;
          var v = kind === "Q" ? (j === 0 ? sg.Q0 : j === N ? sg.Q1 : r.Qat(x, "L")) : (j === 0 ? sg.M0 : j === N ? sg.M1 : r.Mat(x, "L"));
          path.push([X(x), Y(v)]);
        }
        var poly = "M" + X(sg.x0) + " " + AY + " " + path.map(function (pt) { return "L" + pt[0].toFixed(1) + " " + pt[1].toFixed(1); }).join(" ") + " L" + X(sg.x1) + " " + AY + " Z";
        el("path", { d: poly, "class": "uon-pos" }, gPos);
        el("path", { d: poly, "class": "uon-neg" }, gNeg);
        // Đường biểu đồ: phần trên trục viền amblue, phần dưới trục viền đỏ (diagpos / diagneg)
        var curve = "M" + path.map(function (pt) { return pt[0].toFixed(1) + " " + pt[1].toFixed(1); }).join(" L");
        el("path", { d: curve, "class": "uon-curve is-pos" }, gPos);
        el("path", { d: curve, "class": "uon-curve is-neg" }, gNeg);
        var midV = kind === "Q" ? (sg.Q0 + sg.Q1) / 2 : r.Mat((sg.x0 + sg.x1) / 2, "L");
        if (Math.abs(midV) > mx * 0.12 && !signMark(sg, midV > 0 ? 1 : -1)) signMark(sg, midV > 0 ? -1 : 1);
      });
      // Nét đứng tại bước nhảy
      r.points.forEach(function (p) {
        var a = kind === "Q" ? p.QL : p.ML, b = kind === "Q" ? p.QR : p.MR;
        if (!near(a, b)) {
          el("line", { x1: X(p.x), y1: Y(a), x2: X(p.x), y2: Y(b), "class": "uon-curve is-pos" }, gPos);
          el("line", { x1: X(p.x), y1: Y(a), x2: X(p.x), y2: Y(b), "class": "uon-curve is-neg" }, gNeg);
        }
      });
      el("line", { x1: X0, y1: AY, x2: X1, y2: AY, "class": "uon-axis" }, gd);
      // Nhãn giá trị (vị trí đã chọn ở trên); nhãn dời xa điểm của nó có đường dẫn mảnh
      vals.forEach(function (o) {
        if (o.dan) el("line", { x1: o.dan[0], y1: o.dan[1], x2: o.dan[2], y2: o.dan[3], "class": "uon-leader" }, gd);
        txt(gd, o.x, o.y, o.str, "uon-val" + o.q.cls, o.an);
      });
      if (kind === "M") {
        r.segments.forEach(function (sg) {
          if (!sg.zero) return;
          var zx = X(sg.zero.x);
          el("line", { x1: zx, y1: AY, x2: zx, y2: Y(sg.zero.M), "class": "uon-zero" }, gd);
        });
        if (view.danger !== false && stage >= 4) {
          r.MmaxAt.forEach(function (w) {
            if (w.seg) el("line", { x1: X(w.x), y1: Y(w.M), x2: X(w.x2), y2: Y(w.M), "class": "uon-danger-seg" }, gd);
            el("circle", { cx: X(w.x), cy: Y(w.M), r: 5, "class": "uon-danger" }, gd);
            if (w.seg) el("circle", { cx: X(w.x2), cy: Y(w.M), r: 5, "class": "uon-danger" }, gd);
          });
        }
      }
      if (kind === "Q") {
        r.segments.forEach(function (sg) {
          if (!sg.zero) return;
          el("circle", { cx: X(sg.zero.x), cy: AY, r: 3.5, "class": "uon-zero-dot" }, gd);
        });
      }
      return y0 + H2 + 36;
    }
    if (showQ) top = diagram("Q", top);
    if (showM) diagram("M", top);
    // Bỏ khoảng trống thừa dưới hình (phần dành cho giá trị âm khi biểu đồ cuối không có phần âm)
    if (showQ && svg.getBBox) {
      try {
        var bb = svg.getBBox();
        if (bb && bb.height > 0 && bb.y + bb.height + 14 < H) svg.setAttribute("viewBox", "0 0 " + W + " " + Math.ceil(bb.y + bb.height + 14));
      } catch (e) { /* hình chưa gắn vào trang: giữ khung cũ */ }
    }
  }

  /* ===================== Ví dụ của giáo trình (mục 6.1.2, 6.2.4) ===================== */
  // Bài mở đầu (không có trong giáo trình): dầm đơn giản, một lực ở giữa nhịp.
  // YA = YB = 10 kN, Mx max = 20 kN·m tại giữa nhịp. Dùng cho nút "Ví dụ mẫu" và lần mở trang đầu tiên.
  var EXAMPLE = { L: "4", support: { type: "goi", pin: "0", roller: "4" },
    loads: [{ kind: "P", x: "2", x2: "", val: "20", dir: "down" }] };

  var TEXTBOOK_VD1 = { L: "3", support: { type: "goi", pin: "0", roller: "2" },
    loads: [{ kind: "m", x: "0", x2: "", val: "22", dir: "cw" }, { kind: "P", x: "1", x2: "", val: "18", dir: "up" }, { kind: "P", x: "3", x2: "", val: "12", dir: "down" }] };

  var TEXTBOOK = [
    { label: "Bài mở đầu", note: "Dầm đơn giản · 1 lực giữa nhịp", data: EXAMPLE, intro: true },
    { label: "Ví dụ 1", note: "Hình 6.3: m, P₁ lên, P₂ xuống", data: TEXTBOOK_VD1 },
    { label: "Ví dụ 2", note: "Hình 6.4: m tại gối C", data: { L: "3", support: { type: "goi", pin: "0", roller: "2" },
      loads: [{ kind: "P", x: "1", x2: "", val: "10", dir: "down" }, { kind: "m", x: "2", x2: "", val: "20", dir: "cw" }, { kind: "P", x: "3", x2: "", val: "30", dir: "up" }] } },
    { label: "Ví dụ 3", note: "Hình 6.13: P, m", data: { L: "3", support: { type: "goi", pin: "0", roller: "3" },
      loads: [{ kind: "P", x: "1", x2: "", val: "40", dir: "down" }, { kind: "m", x: "2", x2: "", val: "25", dir: "ccw" }] } },
    { label: "Ví dụ 4", note: "Hình 6.14: q trên AB", data: { L: "3", support: { type: "goi", pin: "0", roller: "3" },
      loads: [{ kind: "q", x: "0", x2: "1", val: "20", dir: "down" }, { kind: "P", x: "2", x2: "", val: "10", dir: "down" }] } },
    { label: "Ví dụ 5", note: "Hình 6.15: ngàm phải, q, M cực trị", data: { L: "6", support: { type: "ngam-phai" },
      loads: [{ kind: "P", x: "0", x2: "", val: "6", dir: "up" }, { kind: "m", x: "2", x2: "", val: "20", dir: "cw" }, { kind: "q", x: "2", x2: "4", val: "8", dir: "down" }] } },
    { label: "Ví dụ 6", note: "Hình 6.16: m tại A", data: { L: "3", support: { type: "goi", pin: "0", roller: "2" },
      loads: [{ kind: "m", x: "0", x2: "", val: "16", dir: "cw" }, { kind: "P", x: "1", x2: "", val: "20", dir: "down" }, { kind: "P", x: "3", x2: "", val: "8", dir: "up" }] } },
    { label: "Ví dụ 7", note: "Hình 6.17: Y<sub>A</sub> hướng xuống", data: { L: "3", support: { type: "goi", pin: "0", roller: "2" },
      loads: [{ kind: "m", x: "1", x2: "", val: "30", dir: "cw" }, { kind: "P", x: "1", x2: "", val: "10", dir: "up" }, { kind: "P", x: "3", x2: "", val: "20", dir: "down" }] } }
  ];

  /* ===================== Bài tập tự luyện (giáo trình mục 6.3) =====================
   * Chiều tải đọc từ Hình 6.18–6.27 (ảnh phóng to) và đã đối chiếu với đáp số phản lực của giáo trình.
   * Bài 1c không đưa vào: hình vẽ m ngược chiều KĐH nhưng đáp số giáo trình ứng với m cùng chiều KĐH.
   * Bài 2, 3: giáo trình in "N_D" nhưng gối di động ở C. Bài 8 không cho d nên chỉ hỏi phản lực và |Mx|max.
   */
  function L_(kind, x, val, dir, x2) { return { kind: kind, x: x, x2: x2 || "", val: val, dir: dir }; }
  var EXERCISES_UON = [
    { title: "Bài 1a (Hình 6.18a)", data: { L: "3", support: { type: "goi", pin: "0", roller: "2" }, loads: [L_("m", "1", "20", "cw"), L_("P", "1", "15", "down"), L_("P", "3", "25", "up")] },
      book: "X<sub>A</sub> = 0, Y<sub>A</sub> = 10 kN, Y<sub>C</sub> = 20 kN." },
    { title: "Bài 1b (Hình 6.18b)", data: { L: "4,5", support: { type: "goi", pin: "0", roller: "3" }, loads: [L_("m", "0", "20", "ccw"), L_("P", "1,5", "15", "up"), L_("P", "4,5", "25", "down")] },
      book: "X<sub>A</sub> = 0, Y<sub>A</sub> = 13,3 kN, Y<sub>C</sub> = 23,3 kN." },
    { title: "Bài 1d (Hình 6.18d)", data: { L: "3", support: { type: "goi", pin: "0", roller: "2" }, loads: [L_("P", "1", "15", "up"), L_("m", "2", "20", "cw"), L_("P", "3", "25", "down")] },
      book: "X<sub>A</sub> = 0, Y<sub>A</sub> = 30 kN, Y<sub>C</sub> = 40 kN." },
    { title: "Bài 1e (Hình 6.18e)", data: { L: "6", support: { type: "goi", pin: "2", roller: "6" }, loads: [L_("P", "0", "15", "down"), L_("P", "4", "25", "up"), L_("m", "6", "20", "ccw")] },
      book: "X<sub>B</sub> = 0, Y<sub>B</sub> = 15 kN, Y<sub>D</sub> = 25 kN." },
    { title: "Bài 1f (Hình 6.18f)", data: { L: "3", support: { type: "goi", pin: "1", roller: "2" }, loads: [L_("P", "0", "15", "up"), L_("m", "1", "20", "cw"), L_("P", "3", "25", "down")] },
      book: "X<sub>B</sub> = 0, Y<sub>B</sub> = 75 kN, Y<sub>C</sub> = 85 kN." },
    { title: "Bài 2 (Hình 6.19)", data: { L: "3", support: { type: "goi", pin: "0", roller: "2" }, loads: [L_("m", "1", "20", "ccw"), L_("P", "1", "15", "down"), L_("P", "3", "25", "down")] },
      size: { kind: "rect", k: 1.5, text: "mặt cắt chữ nhật đặc, b = 2/3·h (h = 1,5·b)", book: "h ≥ 11,2 cm, b ≥ 7,5 cm" }, allow: "16",
      book: "X<sub>A</sub> = 0, Y<sub>A</sub> = 5 kN, Y<sub>C</sub> = 35 kN (giáo trình ký hiệu N<sub>D</sub>), h ≥ 11,2 cm, b ≥ 7,5 cm." },
    { title: "Bài 3 (Hình 6.20)", data: { L: "3", support: { type: "goi", pin: "0", roller: "2" }, loads: [L_("m", "0", "20", "cw"), L_("P", "1", "12", "up"), L_("P", "3", "30", "down")] },
      size: { kind: "circle", text: "mặt cắt tròn đặc D", book: "D ≥ 12,9 cm" }, allow: "14",
      book: "X<sub>A</sub> = 0, Y<sub>A</sub> = 31 kN, Y<sub>C</sub> = 49 kN (giáo trình ký hiệu N<sub>D</sub>), D ≥ 12,9 cm." },
    { title: "Bài 4 (Hình 6.21)", data: { L: "3", support: { type: "goi", pin: "0", roller: "2" }, loads: [L_("m", "1", "20", "cw"), L_("P", "1", "10", "down"), L_("P", "3", "30", "up")] },
      check: { sec: { kind: "ring", D: "12", d: "7,2" }, text: "tròn rỗng D = 12 cm, d = 0,6D = 7,2 cm", altSec: { kind: "circle", D: "12" },
        note: "Đề cho D = 12 cm và d = 0,6D; website tính theo mặt cắt tròn rỗng (vành khăn). Nếu tính theo tròn đặc D = 12 cm thì σ<sub>max</sub> = 17,36 kN/cm², kết luận vẫn là thỏa." },
      allow: "20", acceptBoth: true,
      book: "X<sub>A</sub> = 0, Y<sub>A</sub> = 10 kN, Y<sub>C</sub> = 30 kN. Dầm AD thỏa điều kiện bền." },
    { title: "Bài 5 (Hình 6.22)", data: { L: "4", support: { type: "goi", pin: "0", roller: "3" }, loads: [L_("P", "1", "12", "down"), L_("m", "2", "19", "ccw"), L_("P", "4", "28", "down")] },
      check: { sec: { kind: "circle", D: "9" }, text: "tròn đặc D = 9 cm" }, allow: "20",
      book: "X<sub>A</sub> = 0, Y<sub>A</sub> = 5 kN, Y<sub>D</sub> = 35 kN. Giáo trình không cho đáp số câu c (kết luận bền ở trên do website tính)." },
    { title: "Bài 6 (Hình 6.23)", data: { L: "6", support: { type: "goi", pin: "0", roller: "4" }, loads: [L_("q", "0", "5", "down", "4"), L_("P", "2", "10", "down"), L_("P", "6", "4", "down")] },
      size: { kind: "ring", eta: 0.6, text: "mặt cắt tròn rỗng d = 0,6D" }, allow: "12",
      book: "X<sub>A</sub> = 0, Y<sub>A</sub> = 13 kN, Y<sub>C</sub> = 21 kN." },
    { title: "Bài 7 (Hình 6.24)", data: { L: "6", support: { type: "ngam-phai" }, loads: [L_("q", "0", "4", "down", "3"), L_("P", "4,5", "6", "down")] },
      check: { sec: { kind: "rect", b: "5", h: "7" }, text: "chữ nhật b = 5 cm, h = 7 cm" }, allow: "12",
      book: "X<sub>D</sub> = 0, Y<sub>D</sub> = 18 kN, m<sub>D</sub> = 63 kN·m. Giáo trình không cho đáp số câu c (kết luận bền ở trên do website tính)." },
    { title: "Bài 8 (Hình 6.25)", data: { L: "6", support: { type: "goi", pin: "2", roller: "6" }, loads: [L_("q", "0", "10", "down", "2"), L_("P", "4", "8", "down"), L_("m", "6", "12", "ccw")] },
      book: "X<sub>B</sub> = 0, Y<sub>B</sub> = 32 kN, Y<sub>D</sub> = 4 kN." },
    { title: "Bài 9 (Hình 6.26)", data: { L: "6", support: { type: "ngam-phai" }, loads: [L_("P", "0", "6", "up"), L_("m", "2", "10", "ccw"), L_("q", "2", "4", "down", "6")] },
      check: { sec: { kind: "box", b1: "5", h1: "9", b2: "3", h2: "6" }, text: "chữ nhật rỗng b₁ = 5, h₁ = 9, b₂ = 3, h₂ = 6 cm" }, allow: "12",
      book: "X<sub>C</sub> = 0, Y<sub>C</sub> = 10 kN, m<sub>C</sub> = 6 kN·m. Giáo trình không cho đáp số câu c (kết luận bền ở trên do website tính)." },
    { title: "Bài 10 (Hình 6.27)", data: { L: "4", support: { type: "goi", pin: "1", roller: "4" }, loads: [L_("q", "0", "20", "down", "2"), L_("m", "2", "30", "cw"), L_("P", "2", "10", "up"), L_("P", "3", "20", "down")] },
      check: { sec: { kind: "circle", D: "12" }, text: "tròn đặc D = 12 cm" }, allow: "12",
      book: "X<sub>B</sub> = 0, Y<sub>B</sub> = 30 kN, Y<sub>E</sub> = 20 kN, dầm AE thỏa điều kiện bền." }
  ];

  // Dựng câu hỏi, đáp án và lời giải (hàm thuần, kiểm thử được bằng Node)
  function buildExerciseUon(ex) {
    var r = solve(validate(ex.data).model);
    var pts = r.points;
    var allow = ex.allow ? parseNum(ex.allow) : null;
    var text = "<p>" + supportText(r) + " Dầm dài L = " + fmt(r.L) + " m (" + r.segments.map(function (sg) { return sg.name + " = " + fmt(sg.len) + " m"; }).join(", ") + "). Tải: " +
      r.model.loads.map(function (ld, i) { return loadText(r.model, pts, i); }).join("; ") + "." +
      (ex.check ? " Mặt cắt: " + ex.check.text + "; [σ] = " + ex.allow + " kN/cm²." : ex.size ? " Mặt cắt: " + ex.size.text + "; [σ] = " + ex.allow + " kN/cm²." : "") + "</p>" +
      "<p class=\"field-note\">Chiều tải đọc từ " + ex.title.replace(/^.*\(/, "").replace(")", "") + " của giáo trình. Phản lực nhập <strong>dấu (+) nếu hướng lên</strong> (mômen ngàm: (+) nếu ngược chiều kim đồng hồ).</p>";
    var qs = [];
    r.reactions.forEach(function (rc) {
      if (rc.kind === "X") return;
      qs.push({ label: rc.name, unit: rc.kind === "C" ? "kN·m" : "kN", answer: rc.value, abs: 0.05, tol: 0.005, signCheck: true,
        signWhy: (rc.kind === "C" ? "Mômen ngàm ngược chiều kim đồng hồ ghi (+)." : "Phản lực hướng lên ghi (+), hướng xuống ghi (−).") +
          " Đáp số giáo trình thường chỉ ghi độ lớn, nên em xem chiều thật trên hình để thêm dấu.",
        fix: r.model.support.type !== "goi" ? (rc.kind === "C"
          ? ["Lấy mômen tại ngàm: mỗi lực nhân khoảng cách từ ngàm đến lực. Lực làm dầm quay ngược chiều kim đồng hồ ghi (+), cùng chiều ghi (−); mômen tập trung cộng thẳng.",
            "Viết Σm = 0 (có cả " + rc.name + ") rồi giải ra " + rc.name + "."]
          : ["Chiếu mọi lực lên phương đứng: hướng lên ghi (+), hướng xuống ghi (−).", "Viết ΣY = 0. Với ngàm, phương trình này chỉ còn một ẩn " + rc.name + ".",
            "Giải ra " + rc.name + ". Số âm nghĩa là phản lực thật hướng xuống."]) : ["Vẽ phản lực tại mỗi liên kết, giả định hướng lên (mômen ngàm: ngược chiều kim đồng hồ).",
          "Lấy mômen tại liên kết còn lại để phương trình chỉ còn một ẩn. Mỗi lực: F × khoảng cách vuông góc đến giá lực; ngược chiều kim đồng hồ ghi (+), cùng chiều ghi (−); mômen tập trung cộng thẳng.",
          "Giải ra phản lực. Số âm nghĩa là phản lực thật ngược chiều giả định: vẫn ghi số âm.",
          "Kiểm tra lại bằng ΣY = 0."],
        hint: "Chưa đúng. Lập phương trình mômen tại gối/ngàm (ngược chiều kim đồng hồ dương)." });
    });
    qs.push({ label: "|" + MX + "|<sub>max</sub>", unit: "kN·m", answer: r.Mmax, abs: 0.05, tol: 0.005, hint: "Chưa đúng. Vẽ " + QY + " rồi " + MX + " (biến thiên = diện tích " + QY + ").",
      fix: ["Kiểm tra lại phản lực ở các ô trên trước.", "Vẽ " + QY + " từ trái sang phải: tại lực tập trung, " + QY + " nhảy một bước bằng trị số lực.",
        MX + " tại điểm sau = " + MX + " tại điểm trước + diện tích biểu đồ " + QY + " giữa hai điểm. Tại mômen tập trung, " + MX + " nhảy một bước.",
        "Ghi " + MX + " ở mọi điểm (cả hai bên bước nhảy), lấy số có trị tuyệt đối lớn nhất."] });
    var sol = "<p><strong>Website:</strong> " + r.reactions.filter(function (rc) { return rc.kind !== "X"; }).map(function (rc) { return reactionLine(rc); }).join("; ") +
      ". |" + MX + "|<sub>max</sub> = " + fmt(r.Mmax) + " kN·m tại " + r.MmaxAt.map(function (w) { return w.at; }).join(", ") + ".</p>";
    var req = "a. Xác định phản lực liên kết. b. Vẽ biểu đồ " + QY + ", " + MX + " (tìm |" + MX + "|<sub>max</sub>).";
    var c = null, z = null;
    if (ex.check) {
      c = checkBend(r, validateSection(ex.check.sec).sec, allow);
      var both = ex.acceptBoth && c.differs;
      var jS = qs.length;
      var altS = c.sPi !== undefined ? [c.sPi] : [];
      var cSolid = ex.check.altSec ? checkBend(r, validateSection(ex.check.altSec).sec, allow) : null;
      if (cSolid) altS.push(cSolid.sigma);
      qs.push({ label: "σ<sub>max</sub> = |" + MX + "|<sub>max</sub> / W<sub>x</sub>", unit: "kN/cm²", answer: c.sigma, alt: altS, limit: allow, limitName: "[σ]",
        altMsg: "Đúng nếu em dùng công thức chính xác có π (" + wName(c, true) + "). Theo giáo trình (" + wName(c, false) + "): σ<sub>max</sub> = " + c.sText + " kN/cm².",
        altMsgs: cSolid ? [null, "Đúng nếu hiểu mặt cắt là tròn đặc như chữ trong giáo trình. Website hiểu là tròn rỗng: σ<sub>max</sub> = " + c.sText + " kN/cm²."] : null,
        hint: "Chưa đúng. Đổi |" + MX + "|<sub>max</sub> sang kN·cm (nhân 100), tính W<sub>x</sub> theo giáo trình rồi chia.",
        fix: ["Đổi |" + MX + "|<sub>max</sub> sang kN·cm (nhân 100).", "Tính W<sub>x</sub> (cm³): tròn đặc ≈ 0,1D³; vành khăn ≈ 0,1D³(1 − η⁴); chữ nhật = b·h²/6.",
          "σ<sub>max</sub> = |" + MX + "|<sub>max</sub> / W<sub>x</sub> (kN/cm²)."] });
      qs.push({ label: "Kết luận kiểm tra bền", type: "choice", choices: [{ v: "ok", t: "Thỏa" }, { v: "fail", t: "Không thỏa" }], answer: c.ok ? "ok" : "fail", link: jS,
        mixMsg: "Chưa đúng. Kết luận phải theo cùng cách tính với σmax em đã nhập. Theo giáo trình (0,1D³): σmax = " + c.sText + " " + c.sign + " " + c.aText + " → " + (c.ok ? "thỏa" : "không thỏa") + ".",
        alt: both ? [c.okPi ? "ok" : "fail"] : [], altMsg: "Đúng nếu em tính bằng công thức chính xác có π (σmax = " + fmtD(c.sPi, 3) + "). Theo giáo trình (0,1D³): σmax = " + c.sText + " " + c.sign + " " + c.aText + ".",
        hint: "Chưa đúng. So sánh σmax với [σ] = " + ex.allow + " kN/cm²." });
      sol += "<p>W<sub>x</sub> = " + fmt(c.geo.W) + " cm³ → σ<sub>max</sub> = " + fmt(c.Mcm) + " / " + fmt(c.geo.W) + " = " + c.sText + " kN/cm² " + c.sign + " [σ] = " + c.aText + " → " +
        (c.ok ? "thỏa" : "không thỏa") + " điều kiện bền" + (c.sPi !== undefined ? " (tham khảo – chính xác có π: " + fmtD(c.sPi, 3) + " kN/cm²" + (c.differs ? ", kết luận khác vì σ rất gần [σ]" : "") + ")" : "") + ".</p>";
      req += " c. Bỏ qua ảnh hưởng của lực cắt, tính σ<sub>max</sub> và kiểm tra bền.";
      if (ex.check.note) text += "<p class=\"field-note\">" + ex.check.note + "</p>";
    } else if (ex.size) {
      z = chooseSize(r, allow, ex.size.kind, ex.size.kind === "rect" ? ex.size.k : ex.size.eta);
      var conv = "Đổi |" + MX + "|<sub>max</sub> sang kN·cm (nhân 100): " + fmt(r.Mmax) + " kN·m = " + fmt(z.Mcm) + " kN·cm.";
      if (ex.size.kind === "rect") {
        qs.push({ label: "h<sub>min</sub> (tính được)", unit: "cm", answer: z.h, tol: 0.02, cubeRoot: true,
          hint: "Chưa đúng. Thay b = h/" + fmt(z.k) + " vào W<sub>x</sub> = b·h²/6 rồi giải bất phương trình theo h.",
          fix: [conv, "W<sub>x</sub> = b·h²/6 với b = h/" + fmt(z.k) + ", nên W<sub>x</sub> = h³/(6·" + fmt(z.k) + ").",
            "Từ h³/(6·" + fmt(z.k) + ") ≥ |" + MX + "|<sub>max</sub> / [σ] suy ra h ≥ ∛(6·" + fmt(z.k) + "·|" + MX + "|<sub>max</sub> / [σ])."] });
        qs.push({ label: "b<sub>min</sub> (tính được)", unit: "cm", answer: z.b, tol: 0.02, hint: "Chưa đúng. b<sub>min</sub> = h<sub>min</sub>/" + fmt(z.k) + " (dùng h<sub>min</sub> tính ra, chưa làm tròn)." });
      } else {
        qs.push({ label: "D<sub>min</sub> (tính được)", unit: "cm", answer: z.D, tol: 0.02, alt: [z.Dpi], cubeRoot: true,
          wrongCoef: { ratio: Math.cbrt(0.5), msg: "Số của em nhỏ hơn khoảng 1,26 lần (= ∛2). Nguyên nhân thường gặp: dùng 0,2D³ (W<sub>o</sub> của xoắn) thay cho W<sub>x</sub> ≈ 0,1D³ của uốn." },
          hint: "Chưa đúng. Từ W<sub>x</sub> ≥ |" + MX + "|<sub>max</sub> / [σ] với W<sub>x</sub> ≈ 0,1D³" + (ex.size.kind === "ring" ? "(1 − η⁴)" : "") + ", giải theo D.",
          fix: [conv, "D ≥ ∛(|" + MX + "|<sub>max</sub> / (0,1" + (ex.size.kind === "ring" ? "·(1 − η⁴)" : "") + "·[σ]))."] });
      }
      // Loại B: kích thước chọn, chấm bằng điều kiện bền của giáo trình (σmax = |Mx|max/Wx ≤ [σ], Wx ≈ 0,1D³ hoặc b·h²/6)
      qs.push({ label: "Chọn " + (ex.size.kind === "rect" ? "h (b = h/" + fmt(z.k) + ")" : "D") + ", làm tròn lên", unit: "cm", answer: ex.size.kind === "rect" ? z.pick.h : z.pick.D,
        pick: pickRule(z, allow),
        fix: [conv, "Làm tròn LÊN giá trị tính được (bước 0,1 cm), không làm tròn xuống.", "Thay kích thước chọn vào W<sub>x</sub> rồi kiểm tra σ<sub>max</sub> = |" + MX + "|<sub>max</sub> / W<sub>x</sub> ≤ [σ]."] });
      sol += chooseText(z, ex.size.book);
      req += " c. Tính kích thước mặt cắt theo điều kiện bền.";
    }
    sol += "<p><strong>Đáp số giáo trình:</strong> " + ex.book + "</p>";
    // Rà soát 23/12 (việc 3): website ghi phản lực có dấu, giáo trình ghi độ lớn theo chiều vẽ: thêm đúng một câu khi hai bên khác dấu
    var negF = r.reactions.some(function (rc) { return rc.kind === "F" && rc.value < -1e-9; });
    var negM = r.reactions.some(function (rc) { return rc.kind === "C" && rc.value < -1e-9; });
    if (negF || negM) sol += "<p class=\"sign-same\">Giáo trình ghi độ lớn theo chiều vẽ trên hình; website ghi dấu theo chiều giả định " +
      (negF ? "hướng lên" : "ngược chiều kim đồng hồ") + ". Hai kết quả là một.</p>";
    return { title: ex.title, tag: ex.check ? "Phản lực · " + MX + " · Kiểm tra bền" : ex.size ? "Phản lực · " + MX + " · Chọn kích thước" : "Phản lực · " + QY + ", " + MX,
      text: text + "<p><strong>Yêu cầu:</strong> " + req + "</p>", questions: qs, solution: sol, data: ex, result: { r: r, c: c, z: z } };
  }

  /* ===================== Giao diện ===================== */
  // Việc 5 (24/12 chiều): báo "Số quá lớn" ở đúng ô
  validate = (function (f) { return function (raw) { var r = f(raw); markBig(raw, r.errors); return r; }; })(validate);
  validateSection = (function (f) { return function (raw) { var r = f(raw); markBig(raw, r.errors); return r; }; })(validateSection);

  function init() {
    var form = document.getElementById("uon-form");
    if (!form) return;
    var svg = document.getElementById("uon-svg");
    var inL = document.getElementById("uon-L");
    var supType = document.getElementById("uon-sup");
    var inPin = document.getElementById("uon-pin");
    var inRol = document.getElementById("uon-roller");
    var goiBox = document.getElementById("uon-goi");
    var box = document.getElementById("uon-loads");
    var msg = document.getElementById("uon-message");
    var panel = document.getElementById("uon-panel");
    var placeholder = document.getElementById("uon-placeholder");
    var stale = document.getElementById("uon-stale");
    var title = document.getElementById("uon-title");
    var btnFull = document.getElementById("uon-btn-full");
    var btnGuide = document.getElementById("uon-btn-guide");
    var btnSelf = document.getElementById("uon-btn-self");
    var btnBen = document.getElementById("uon-btn-ben");
    var modeButtons = [btnFull, btnGuide, btnSelf, btnBen];
    // Rà soát 23/12 (việc 5): điền sẵn mặt cắt và [σ] theo Ví dụ 7 (Hình 6.17) của giáo trình: tròn đặc D = 12 cm, [σ] = 20 kN/cm²
    var BEN_DEFAULT = { kind: "circle", D: "12" }, BEN_ALLOW = "20";
    var ben = { sec: { kind: BEN_DEFAULT.kind, D: BEN_DEFAULT.D }, allow: BEN_ALLOW, res: null, mode: null, step: 0, sizeKind: "circle", sizeParam: "" };
    var rows = [];
    var nextId = 1;
    var current = null;
    var mode = null;
    var guide = null;
    // Tự làm: hình chỉ hiện đến phần em đã làm đúng (1 phản lực, 2 lực cắt, 3 mômen, 4 mặt cắt nguy hiểm), hoặc toàn bộ khi bấm Xem đáp số
    var selfStage = { k: 0, shown: false };

    function svgWidth() {
      var w = svg.getBoundingClientRect().width;
      return Math.max(340, Math.min(680, Math.round(w || 640)));
    }

    function render() {
      if (!current) return;
      var view = mode === "guide" ? guide.steps[guide.i].view : mode === "self" ? { stage: selfStage.shown ? 4 : selfStage.k } : mode ? { stage: 4 } : { stage: 0 };
      // Khung mới: câu hỏi của bước chưa trả lời thì hình giữ như bước trước (chưa lộ phản lực, biểu đồ của bước này)
      if (mode === "guide" && document.querySelector(".khung") && guide.i > 0 && !(guide.seen || {})[guide.i]) view = guide.steps[guide.i - 1].view;
      view.W = svgWidth();
      draw(svg, current, view);
      var w = svgWidth();
      if (Math.abs(w - view.W) > 8) { view.W = w; draw(svg, current, view); }
    }

    function setMsg(html, kind) {
      msg.innerHTML = html;
      msg.className = "form-message" + (kind ? " is-" + kind : "");
    }

    // D6: đánh dấu đã tự làm đúng hết phản lực, Qy, Mx (khung.js mới mở công cụ Kiểm tra bền khi đang Tự làm)
    function setSelfDone(v) {
      var t = document.getElementById("uon-tool");
      if (!t) return;
      if (v) t.setAttribute("data-self-done", "1"); else t.removeAttribute("data-self-done");
    }

    function markStale() {
      setSelfDone(false);
      if (!current) return;
      current = null;
      if (ben.res) { ben.res = null; ben.mode = null; ben.step = 0; ben.wasRes = true; }
      setMode(null);
      modeButtons.forEach(function (b) { b.disabled = true; });
      svg.classList.add("is-stale");
      stale.hidden = false;
      // D6 (rà soát lần 5, trang 7): bỏ dòng "Đã vẽ…" của lần vẽ trước, để không cùng lúc báo "đã vẽ" và "vẽ lại" trên hình cũ
      setMsg("", "");
    }

    function showGoi() { goiBox.hidden = supType.value !== "goi"; }
    supType.addEventListener("change", function () { showGoi(); markStale(); });
    [inL, inPin, inRol].forEach(function (i) { i.addEventListener("input", markStale); });

    function renderRows(errors) {
      box.innerHTML = "";
      rows.forEach(function (r, i) {
        var e = errors && errors[i] ? errors[i] : {};
        var d = document.createElement("div");
        d.className = "load-row uon-load-row";
        var dirOpts = r.kind === "m"
          ? "<option value=\"cw\">↻ Cùng chiều kim đồng hồ</option><option value=\"ccw\">↺ Ngược chiều kim đồng hồ</option>"
          : "<option value=\"down\">Hướng xuống ↓</option><option value=\"up\">Hướng lên ↑</option>";
        d.innerHTML = "<p class=\"load-name\">Tải " + (i + 1) + "</p>" +
          "<div class=\"field\"><label for=\"uon-k-" + r.id + "\">Loại</label><select id=\"uon-k-" + r.id + "\" data-k=\"kind\">" +
          "<option value=\"P\">Lực tập trung P (kN)</option><option value=\"m\">Mômen tập trung m (kN·m)</option><option value=\"q\">Lực phân bố đều q (kN/m)</option></select></div>" +
          "<div class=\"field\"><label for=\"uon-x-" + r.id + "\">" + (r.kind === "q" ? "Từ x (m)" : "Vị trí x (m)") + "</label><input id=\"uon-x-" + r.id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"x\"><p class=\"field-error\">" + (e.x || "") + "</p></div>" +
          (r.kind === "q" ? "<div class=\"field\"><label for=\"uon-x2-" + r.id + "\">Đến x (m)</label><input id=\"uon-x2-" + r.id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"x2\"><p class=\"field-error\">" + (e.x2 || "") + "</p></div>" : "") +
          "<div class=\"field\"><label for=\"uon-v-" + r.id + "\">Trị số</label><input id=\"uon-v-" + r.id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"val\"><p class=\"field-error\">" + (e.val || "") + "</p></div>" +
          "<div class=\"field\"><label for=\"uon-d-" + r.id + "\">Chiều</label><select id=\"uon-d-" + r.id + "\" data-k=\"dir\">" + dirOpts + "</select><p class=\"field-error\">" + (e.dir || "") + "</p></div>" +
          "<button type=\"button\" class=\"btn btn-outline btn-small load-del\" aria-label=\"Xóa tải " + (i + 1) + "\">Xóa</button>";
        ["kind", "x", "x2", "val", "dir"].forEach(function (k) {
          var inp = d.querySelector("[data-k=" + k + "]");
          if (!inp) return;
          inp.value = r[k];
          var h = function () {
            r[k] = inp.value;
            if (k === "kind") {
              r.dir = r.kind === "m" ? "cw" : "down";
              renderRows();
            }
            markStale();
          };
          inp.addEventListener(k === "kind" || k === "dir" ? "change" : "input", h);
        });
        d.querySelector(".load-del").addEventListener("click", function () {
          rows = rows.filter(function (q) { return q !== r; });
          renderRows();
          markStale();
        });
        box.appendChild(d);
      });
      var add = document.getElementById("uon-add");
      add.disabled = rows.length >= MAX_LOADS;
      add.textContent = rows.length >= MAX_LOADS ? "Đã đủ " + MAX_LOADS + " tải" : "+ Thêm tải trọng";
    }

    document.getElementById("uon-add").addEventListener("click", function () {
      if (rows.length >= MAX_LOADS) return;
      rows.push({ id: nextId++, kind: "P", x: "", x2: "", val: "", dir: "down" });
      renderRows();
      markStale();
    });

    function fill(p) {
      inL.value = p.L;
      supType.value = p.support.type;
      inPin.value = p.support.pin || "";
      inRol.value = p.support.roller || "";
      showGoi();
      rows = p.loads.map(function (l) { return { id: nextId++, kind: l.kind, x: l.x, x2: l.x2 || "", val: l.val, dir: l.dir }; });
      renderRows();
    }

    function submit() {
      setSelfDone(false);
      var v = validate({ L: inL.value, support: { type: supType.value, pin: inPin.value, roller: inRol.value },
        loads: rows.map(function (r) { return { kind: r.kind, x: r.x, x2: r.x2, val: r.val, dir: r.dir }; }) });
      document.getElementById("uon-err-L").textContent = v.errors.L;
      document.getElementById("uon-err-pin").textContent = v.errors.pin;
      document.getElementById("uon-err-roller").textContent = v.errors.roller;
      document.getElementById("uon-err-loads").textContent = v.errors.general;
      renderRows(v.errors.loads);
      if (!v.ok) {
        setMsg("Dữ liệu chưa hợp lệ. Hãy sửa các ô có thông báo màu đỏ.", "error");
        current = null;
        return false;
      }
      current = solve(v.model);
      // Rà soát lần 3: đổi dữ kiện thì kết quả bền cũ không còn đúng. Giữ tiết diện và [σ], xóa kết quả.
      if (ben.res) { ben.res = null; ben.mode = null; ben.step = 0; ben.wasRes = true; }
      placeholder.hidden = true;
      stale.hidden = true;
      svg.classList.remove("is-stale");
      modeButtons.forEach(function (b) { b.disabled = false; });
      setMsg("Đã vẽ sơ đồ tĩnh. Chọn <strong>Học từng bước</strong>, <strong>Tự luyện</strong> hoặc <strong>Xem lời giải đầy đủ</strong>.", "ok");
      setMode(null);
      return true;
    }

    form.addEventListener("submit", function (e) { e.preventDefault(); submit(); });
    document.getElementById("uon-example").addEventListener("click", function () { fill(EXAMPLE); submit(); });

    function setMode(m) {
      mode = m;
      [[btnFull, "full"], [btnGuide, "guide"], [btnSelf, "self"], [btnBen, "ben"]].forEach(function (p) {
        p[0].setAttribute("aria-pressed", String(m === p[1]));
        p[0].classList.toggle("btn-outline", m !== p[1]);
      });
      title.innerHTML = m === "full" ? "Sơ đồ tĩnh, biểu đồ " + QY + " và " + MX : m === "guide" ? "Hướng dẫn vẽ biểu đồ " + QY + ", " + MX : m === "self" ? "Tự làm: phản lực, " + QY + ", " + MX : m === "ben" ? "Biểu đồ " + MX + " và mặt cắt nguy hiểm" : "Sơ đồ tĩnh";
      if (!m) { panel.hidden = true; panel.innerHTML = ""; }
      render();
    }

    function showFull() {
      var r = current;
      var segRows = r.segments.map(function (sg) {
        return "<tr><td><strong>" + sg.name + "</strong></td><td>" + fmt(sg.len) + " m</td><td>" + (sg.q ? fmtS(sg.q) + " kN/m" : "0") + "</td><td>" + fmt(sg.Q0) + " → " + fmt(sg.Q1) +
          "</td><td>" + shapeQ(sg) + "</td><td>" + fmt(sg.M0) + " → " + fmt(sg.M1) + (sg.zero ? " (cực trị " + fmt(sg.zero.M) + " tại x = " + fmt(sg.zero.x) + " m)" : "") +
          "</td><td>" + shapeM(sg) + "</td></tr>";
      }).join("");
      // Hiệu chỉnh 20/12 (mục VI): kết quả chính một dòng ở trên; các bước giải mở lần lượt (js/khung.js dựng nút Bước tiếp)
      var mainHtml = "<p class=\"sol-main\">" + r.reactions.filter(function (rc) { return rc.kind !== "X"; }).map(function (rc) {
        return rc.name + " = <strong>" + fmt(rc.value) + (rc.kind === "C" ? " kN·m" : " kN") + "</strong>";
      }).join(", ") + ". |" + MX + "|<sub>max</sub> = <strong>" + fmt(r.Mmax) + " kN·m</strong>" +
        (r.MmaxAt.length ? " tại " + r.MmaxAt.map(function (w) { return w.at; }).join(", ") : "") + ".</p>";
      panel.innerHTML = "<div class=\"solution-block\"><h3>Kết quả</h3>" + mainHtml +
        textbookChips() +
        "<h4>Phản lực liên kết</h4>" + reactionSteps(r) + "<ul class=\"guide-list\">" + r.reactions.map(function (rc) { return "<li>" + reactionLine(rc) + "</li>"; }).join("") + "</ul>" +
        checkStep(r) +
        "<h4>" + QY + " và " + MX + " từng đoạn</h4><div class=\"table-wrap\"><table class=\"summary-table nz-table uon-table\"><thead><tr><th scope=\"col\">Đoạn</th><th scope=\"col\">Dài</th><th scope=\"col\">q</th>" +
        "<th scope=\"col\">" + QY + " (kN)</th><th scope=\"col\">Dạng " + QY + "</th><th scope=\"col\">" + MX + " (kN·m)</th><th scope=\"col\">Dạng " + MX + "</th></tr></thead><tbody>" + segRows + "</tbody></table></div>" +
        "<p class=\"field-note\">Giá trị đầu đoạn lấy ngay bên phải điểm đầu, cuối đoạn lấy ngay bên trái điểm cuối: tại điểm có lực hoặc mômen tập trung, giá trị hai bên khác nhau (bước nhảy).</p>" +
        "<h4>Mặt cắt nguy hiểm và kiểm tra</h4>" +
        "<p class=\"danger-note\">|" + MX + "|<sub>max</sub> = " + fmt(r.Mmax) + " kN·m" + (r.MmaxAt.length ? " tại " + r.MmaxAt.map(function (w) { return w.at; }).join(", ") : "") + " (mặt cắt nguy hiểm, chấm đỏ trên biểu đồ).</p>" +
        "<p class=\"check-ok\">✔ Biểu đồ " + QY + " và " + MX + " khởi đầu tại trục và kết thúc tại trục.</p></div>";
      panel.hidden = false;
      bindChips();
    }

    function showGuide() {
      var st = guide.steps[guide.i];
      if (!guide.seen) guide.seen = {};
      // Khung mới: chỉ trang có khung 3 tab mới dùng thẻ câu hỏi (các trang khác giữ cách cũ)
      var card = document.querySelector(".khung") && window.Predict ? stepCard(st.view.stage, current) : null;
      panel.innerHTML = "<div class=\"solution-block guide-block\">" +
        "<div class=\"progress\" aria-hidden=\"true\"><div class=\"progress-bar\" style=\"width:" + Math.round((guide.i + 1) / guide.steps.length * 100) + "%\"></div></div>" +
        "<div class=\"guide-step\" aria-live=\"polite\"><h3>Bước " + (guide.i + 1) + ". " + st.title + "</h3>" +
        // Quy tắc chỉ hiện sau khi trả lời đúng (không đặt sẵn phía trên câu hỏi, tránh lộ đáp án)
        (card ? window.Predict.html(card.ask, "uon-pd") +
          "<div class=\"step-after\"" + (guide.seen[guide.i] ? "" : " hidden") + "><p class=\"step-rule\">" + card.rule + "</p>" +
          "<details class=\"step-detail\"><summary>Xem cách làm trên bài này</summary>" + st.html + "</details></div>" : st.html) + "</div>" +
        "<div class=\"step-controls\"><button type=\"button\" class=\"btn btn-outline\" id=\"uon-g-prev\"" + (guide.i === 0 ? " disabled" : "") + ">← Trước</button>" +
        "<span class=\"step-counter\">Bước " + (guide.i + 1) + " / " + guide.steps.length + "</span>" +
        "<button type=\"button\" class=\"btn\" id=\"uon-g-next\">" + (guide.i === guide.steps.length - 1 ? "Làm lại ↺" : "Tiếp →") + "</button></div>" +
        // Bước cuối: chỉ đường sang phần tính tiếp (không để em dừng ở biểu đồ)
        (guide.i === guide.steps.length - 1 ? "<p class=\"guide-next\">Đã vẽ xong biểu đồ. Phần tiếp theo: <button type=\"button\" class=\"btn btn-outline btn-small\" data-go=\"uon-btn-ben\"><span>Ứng suất · Bền →</span></button></p>" : "") +
        "</div>";
      panel.hidden = false;
      if (card) {
        // Làm đúng câu hỏi mới mở thẻ kế (nút Tiếp) và phần cách làm chi tiết; gợi ý mức 3 nêu đáp án
        var nextB = document.getElementById("uon-g-next"), det = panel.querySelector(".step-after");
        if (!guide.seen[guide.i]) nextB.disabled = true;
        window.Predict.bind(panel.querySelector(".predict"), card.ask, guide.seen[guide.i], function () {
          var first = !guide.seen[guide.i];
          guide.seen[guide.i] = true; nextB.disabled = false; if (det) det.hidden = false;
          if (first) render();
        }, { noSkip: true });
      }
      document.getElementById("uon-g-prev").addEventListener("click", function () { guide.i = Math.max(0, guide.i - 1); render(); showGuide(); });
      document.getElementById("uon-g-next").addEventListener("click", function () {
        guide.i = guide.i === guide.steps.length - 1 ? 0 : guide.i + 1;
        render();
        showGuide();
      });
    }

    function showSelf() {
      panel.innerHTML = "<div class=\"solution-block\"><h3>Tự luyện</h3><p class=\"hint\">Tính phản lực (dấu (+) nếu hướng lên; mômen ngàm (+) nếu ngược chiều kim đồng hồ), " +
        "giá trị " + QY + " ở đầu và cuối mỗi đoạn và " + MX + " tại các điểm, rồi bấm Kiểm tra đáp án. Bí thì chọn <strong>Học từng bước</strong>.</p><div id=\"uon-self\"></div></div>";
      panel.hidden = false;
      selfStage = { k: 0, shown: false };
      setSelfDone(false);
      render();
      if (window.LuyenTap) window.LuyenTap.render(document.getElementById("uon-self"), [selfExercise(current)], { prefix: "uonself",
        onCheck: function (ok, ex) {
          var k = selfRevealStage(ex.questions, ok, selfStage.k);
          setSelfDone(selfStage.shown || ok.every(Boolean));
          if (k !== selfStage.k) { selfStage.k = k; render(); }
        },
        onShow: function (open) { selfStage.shown = open; setSelfDone(open); render(); },
        // D6: sửa một ô sau khi đã đúng thì hình thôi hiện phần đó và các phần sau (phần trước độc lập vẫn giữ)
        onEdit: function (j, ex) {
          setSelfDone(selfStage.shown);
          var g = ex.questions[j] && ex.questions[j].grp;
          if (g && selfStage.k >= g) { selfStage.k = g - 1; render(); }
        } });
    }

    function textbookChips() {
      // Khung mới: một ô chọn đề thay cho 8 nút (ít chỗ bấm hơn trên điện thoại)
      if (document.querySelector(".khung")) {
        return "<div class=\"tb-pick\"><label for=\"uon-tb-pick\">Chọn đề khác</label><select id=\"uon-tb-pick\"><option value=\"\">Chọn đề khác: bài mở đầu, Ví dụ 1–7 giáo trình</option>" +
          TEXTBOOK.map(function (ex, i) { return "<option value=\"" + i + "\">" + ex.label + " · " + ex.note.replace(/<[^>]+>/g, "") + "</option>"; }).join("") + "</select></div>";
      }
      return "<div class=\"tb-examples\"><p class=\"tb-examples-title\">Thử nhanh: bắt đầu từ bài mở đầu, rồi đến Ví dụ 1–7 của giáo trình</p><div class=\"tb-examples-list\">" +
        TEXTBOOK.map(function (ex, i) { return "<button type=\"button\" class=\"tb-chip\" data-ex=\"" + i + "\"><strong>" + ex.label + "</strong><span>" + ex.note + "</span></button>"; }).join("") +
        "</div></div>";
    }

    function bindChips() {
      var pick = document.getElementById("uon-tb-pick");
      if (pick) pick.addEventListener("change", function () {
        if (pick.value !== "") loadProblem(TEXTBOOK[Number(pick.value)].data, "full");
      });
      panel.querySelectorAll(".tb-chip").forEach(function (b) {
        b.addEventListener("click", function () { loadProblem(TEXTBOOK[Number(b.getAttribute("data-ex"))].data, "full"); });
      });
    }

    function loadProblem(data, m) {
      fill(data);
      if (!submit()) return;
      if (m === "guide") { guide = { steps: buildGuide(current), i: 0 }; setMode("guide"); showGuide(); }
      else { setMode("full"); showFull(); }
      var fig = document.getElementById("uon-svg");
      if (fig && fig.scrollIntoView) fig.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    window.UonTool = { load: loadProblem };

    /* ----- Câu hỏi khởi động khi bấm "Làm thử 1 bài" (rà soát lần 2, trang 2): một câu hỏi, ba lựa chọn, phản hồi ngay ----- */
    var WARMUP = [
      { data: EXAMPLE, step: "Câu khởi động 1 · Bài mở đầu",
        q: "Hai gối chia nhau tải trọng thế nào?", sub: "Bỏ qua trọng lượng dầm. Chỉ có một lực 20 kN đặt chính giữa.",
        opts: ["A đỡ nhiều hơn", "Hai gối bằng nhau", "C đỡ nhiều hơn"], ok: 1, hint: "So sánh khoảng cách từ B đến hai gối.",
        bad: "AB và BC đều dài 2 m. Lực nằm chính giữa. Em thử chọn lại nhé.",
        good: "Đúng. Tổng lực đỡ là 20 kN. Mỗi gối đỡ bao nhiêu?", ask: "Mỗi gối đỡ", ans: 10,
        done: "Đúng: Y<sub>A</sub> = Y<sub>C</sub> = 10 kN. Giờ vẽ biểu đồ theo các bước bên dưới.",
        // D6 (rà soát lần 5, trang 5): ba mức gợi ý theo ba lần bấm; mức 3 là phương trình còn thiếu một bước, chưa ghi đáp số
        hints: ["Lực đặt chính giữa nhịp. Hai gối ở hai bên, cách lực bằng nhau.", "Tổng hai phản lực bằng tải trọng: Y<sub>A</sub> + Y<sub>C</sub> = 20 kN, và Y<sub>A</sub> = Y<sub>C</sub>.",
          "Em hãy hoàn thành phương trình 2 × Y<sub>A</sub> = 20."],
        why: "<p>Lấy mômen tại A: 4·Y<sub>C</sub> − 20·2 = 0, suy ra Y<sub>C</sub> = 10 kN. Cân bằng lực đứng: Y<sub>A</sub> = 20 − 10 = 10 kN.</p>" +
          "<p>Nếu dời tải khỏi giữa nhịp, hai phản lực sẽ khác nhau.</p>",
        next: "Thử dời lực đến cách A 1 m" },
      { data: { L: "4", support: { type: "goi", pin: "0", roller: "4" }, loads: [L_("P", "1", "20", "down")] }, step: "Câu khởi động 2 · Dời lực",
        q: "Lực dời đến cách A 1 m. Gối nào đỡ nhiều hơn?", sub: "Lực vẫn là 20 kN, hướng xuống. Lực cách A 1 m, cách C 3 m.",
        opts: ["A đỡ nhiều hơn", "Hai gối bằng nhau", "C đỡ nhiều hơn"], ok: 0, hint: "Gối nào ở gần lực hơn thì đỡ nhiều hơn.",
        bad: "Lực cách A 1 m nhưng cách C 3 m, tức là gần A hơn. Em thử chọn lại nhé.",
        good: "Đúng. A gần lực hơn nên đỡ nhiều hơn. Y<sub>A</sub> bằng bao nhiêu?", ask: "Y<sub>A</sub> =", ans: 15,
        done: "Đúng: Y<sub>A</sub> = 15 kN. Kiểm tra bằng Y<sub>C</sub> = 20 − Y<sub>A</sub> = 5 kN. Gối A gần lực (1 m) nên đỡ phần lớn; gối C xa lực (3 m) nên đỡ phần nhỏ. Giờ vẽ biểu đồ theo các bước bên dưới.",
        hints: ["Em thử lấy mômen tại C. Phản lực nào sẽ biến mất?", "Từ C đến A dài 4 m. Từ C đến lực P dài 3 m.",
          "Em hãy hoàn thành phương trình 4 × Y<sub>A</sub> = 20 × 3."],
        // Sai thường gặp có nhận xét riêng (không đoán: chỉ khi số nhập trùng đúng giá trị của lỗi đó)
        errs: [[10, "Tổng lực đứng đã cân bằng. Em hãy lấy mômen tại C. Từ C đến lực P và từ C đến gối A dài bao nhiêu mét?"],
          [20, "20 kN là cả tải trọng. Gối C cũng đỡ một phần, nên Y<sub>A</sub> nhỏ hơn 20 kN."],
          [5, "Gối A ở gần lực hơn nên đỡ phần lớn hơn của 20 kN. Em hãy lấy mômen tại C để tính Y<sub>A</sub>."]],
        why: "<p>Lấy mômen tại C: Y<sub>C</sub> đi qua C nên không có mặt trong phương trình. 4·Y<sub>A</sub> = 20·3, suy ra Y<sub>A</sub> = 15 kN. Kiểm tra: Y<sub>C</sub> = 20 − 15 = 5 kN; lấy mômen tại A: 4·Y<sub>C</sub> = 20·1 = 20, đúng.</p>" +
          "<p>Vì sao gối gần lực đỡ nhiều hơn: với gối A, cánh tay đòn của P đối với gối kia (C) là 3 m, gần bằng cả nhịp 4 m, nên Y<sub>A</sub> = 20·3/4. Với gối C, cánh tay đòn của P đối với A chỉ 1 m, nên Y<sub>C</sub> = 20·1/4.</p>" }
    ];
    var warmBox = document.getElementById("uon-warmup");
    function warmup(k) {
      var w = WARMUP[k], panelEl = document.getElementById("uon-panel"), figSvg = document.getElementById("uon-svg");
      if (!warmBox || !w) return;
      if (k > 0) loadProblem(w.data, "guide");
      figSvg.classList.remove("warm-dims");
      panelEl.classList.add("warmup-wait");
      warmBox.hidden = false;
      warmBox.innerHTML = "<p class=\"warmup-step\">" + w.step + "</p><h3 class=\"warmup-q\">" + w.q + "</h3><p class=\"warmup-sub\">" + w.sub + "</p>" +
        "<div class=\"warmup-opts\" role=\"group\" aria-label=\"" + w.q + "\">" + w.opts.map(function (o, i) {
          return "<button type=\"button\" class=\"warmup-opt\" data-i=\"" + i + "\" aria-pressed=\"false\">" + o + "</button>"; }).join("") + "</div>" +
        "<p class=\"warmup-hint\"><strong>Gợi ý:</strong> " + w.hint + "</p>" +
        "<p class=\"warmup-msg\" role=\"status\"></p><div class=\"warmup-more\"></div>";
      var msg = warmBox.querySelector(".warmup-msg"), more = warmBox.querySelector(".warmup-more");
      warmBox.querySelectorAll(".warmup-opt").forEach(function (b) {
        b.addEventListener("click", function () {
          var ok = Number(b.getAttribute("data-i")) === w.ok;
          warmBox.querySelectorAll(".warmup-opt").forEach(function (o) { o.classList.remove("is-ok", "is-bad"); o.setAttribute("aria-pressed", "false"); });
          b.classList.add(ok ? "is-ok" : "is-bad");
          b.setAttribute("aria-pressed", "true");
          msg.innerHTML = ok ? w.good : w.bad;
          msg.className = "warmup-msg " + (ok ? "is-ok" : "is-bad");
          figSvg.classList.toggle("warm-dims", !ok);
          if (!ok) { more.innerHTML = ""; return; }
          more.innerHTML = "<div class=\"warmup-num\"><label for=\"uon-warm-in\">" + w.ask + "</label>" +
            "<input id=\"uon-warm-in\" class=\"lt-input\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\"> kN " +
            "<button type=\"button\" class=\"btn btn-small\" id=\"uon-warm-go\">Kiểm tra</button></div><p class=\"warmup-msg\" id=\"uon-warm-res\" role=\"status\"></p>";
          var inp = document.getElementById("uon-warm-in"), res = document.getElementById("uon-warm-res");
          var hintBox = document.createElement("div");
          hintBox.className = "lt-hint-box warm-hints";
          hintBox.innerHTML = "<button type=\"button\" class=\"btn btn-outline btn-small lt-hint-btn\" id=\"uon-warm-hint\">Gợi ý 1/3</button><ol class=\"lt-hints\" aria-live=\"polite\"></ol>";
          more.insertBefore(hintBox, res.nextSibling);
          var hintBtn = document.getElementById("uon-warm-hint"), hintList = hintBox.querySelector(".lt-hints"), hintN = 0;
          // Ba lần bấm: Gợi ý 1 (nhớ kiến thức), 2 (cách làm + số liệu), 3 (phương trình còn thiếu một bước); bấm thêm mới hiện đáp số
          hintBtn.addEventListener("click", function () {
            if (hintN < w.hints.length) {
              var li = document.createElement("li");
              li.innerHTML = "<strong>Gợi ý " + (hintN + 1) + ":</strong> " + w.hints[hintN];
              hintList.appendChild(li);
              hintN++;
              hintBtn.textContent = hintN < w.hints.length ? "Gợi ý " + (hintN + 1) + "/3" : "Xem đáp số";
            } else {
              var la = document.createElement("li");
              la.innerHTML = "<strong>Đáp số:</strong> " + w.ask.replace(/\s*=\s*$/, "") + " = " + w.ans + " kN.";
              hintList.appendChild(la);
              hintBtn.disabled = true;
              hintBtn.textContent = "Đã hiện đáp số";
            }
          });
          inp.focus();
          // Hiệu chỉnh 20/12 (mục X.1) và D6: sửa số đã nhập thì xóa ngay kết luận cũ và khóa lại bước phụ thuộc
          // (nút sang câu sau, phản lực trên hình) cho tới khi kiểm tra lại đúng. Không bao giờ để dòng đúng và dòng sai cùng hiện.
          var solved = false, advanced = false;
          function relock() {
            if (!solved) return;
            solved = false;
            var ex = more.querySelector(".warm-extra");
            if (ex) ex.parentNode.removeChild(ex);
            panelEl.classList.add("warmup-wait");
            if (advanced && mode === "guide" && guide && guide.i === 1) { guide.i = 0; render(); showGuide(); }
            advanced = false;
          }
          inp.addEventListener("input", function () { res.textContent = ""; res.className = "warmup-msg"; relock(); });
          function check() {
            var v = window.LuyenTap ? window.LuyenTap.parseNum(inp.value) : parseNum(inp.value);
            relock();
            if (isNaN(v)) { res.textContent = "Hãy nhập một số (ví dụ 10)."; res.className = "warmup-msg is-bad"; return; }
            if (Math.abs(v - w.ans) > 1e-6) {
              var known = (w.errs || []).filter(function (e) { return Math.abs(v - e[0]) < 1e-6; })[0];
              res.innerHTML = Math.abs(v + w.ans) < 1e-6 ? "Đúng trị số nhưng sai dấu: phản lực hướng lên nên mang dấu (+). Em thử lại nhé."
                : known ? known[1] + " Em thử lại nhé."
                : "Chưa đúng. Em bấm <strong>Gợi ý</strong> để xem bước còn thiếu.";
              res.className = "warmup-msg is-bad"; return;
            }
            res.innerHTML = w.done;
            res.className = "warmup-msg is-ok";
            solved = true;
            panelEl.classList.remove("warmup-wait");
            // Đáp đúng: hiện hai phản lực trên hình (bước 2 của hướng dẫn), rồi mới sang biểu đồ
            if (mode === "guide" && guide && guide.i === 0) { guide.i = 1; advanced = true; render(); showGuide(); }
            var extra = document.createElement("div");
            extra.className = "warm-extra";
            extra.innerHTML = "<details class=\"tier tier-why\"><summary>Vì sao? Kiểm tra bằng phương trình</summary>" + w.why + "</details>" +
              (w.next ? "<div class=\"builder-actions\"><button type=\"button\" class=\"btn btn-outline btn-small\" id=\"uon-warm-next\">" + w.next + "</button></div>" : "");
            more.appendChild(extra);
            var nx = document.getElementById("uon-warm-next");
            if (nx) nx.addEventListener("click", function () { warmup(k + 1); });
          }
          document.getElementById("uon-warm-go").addEventListener("click", check);
          inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); check(); } });
        });
      });
    }
    function endWarmup() {
      document.getElementById("uon-panel").classList.remove("warmup-wait");
      document.getElementById("uon-svg").classList.remove("warm-dims");
    }
    [btnFull, btnGuide, btnSelf, btnBen].forEach(function (b) { b.addEventListener("click", endWarmup); });
    document.getElementById("uon-form").addEventListener("submit", function () { endWarmup(); if (warmBox) warmBox.hidden = true; });
    document.querySelectorAll("a.btn-try").forEach(function (a) {
      a.addEventListener("click", function () { setTimeout(function () { warmup(0); }, 0); });
    });

    btnFull.addEventListener("click", function () { if (current) { setMode("full"); showFull(); } });
    btnGuide.addEventListener("click", function () {
      if (!current) return;
      // Hiệu chỉnh 20/12 (mục X.2): cùng một đề thì quay lại đúng bước đang học (chuyển tab rồi quay lại không về bước 1)
      if (!guide || guide.src !== current) guide = { steps: buildGuide(current), i: 0, src: current };
      setMode("guide"); showGuide();
    });
    btnSelf.addEventListener("click", function () { if (current) { setMode("self"); showSelf(); } });
    btnBen.addEventListener("click", function () { if (current) { setMode("ben"); showBen(); } });

    /* ----- Chế độ 4: ứng suất uốn, kiểm tra bền, chọn kích thước ----- */
    function showBen() {
      var kindOpts = SECTION_KINDS.map(function (k) { return "<option value=\"" + k.v + "\">" + k.t + "</option>"; }).join("");
      panel.innerHTML = "<div class=\"solution-block\"><h3>Ứng suất uốn và điều kiện bền</h3>" +
        "<p class=\"unit-line\">σ<sub>max</sub> = |" + MX + "|<sub>max</sub> / W<sub>x</sub> ≤ [σ]. Đơn vị: " + MX + " (kN·m → kN·cm), W<sub>x</sub> (cm³), σ (kN/cm²). Chỉ kiểm tra ứng suất pháp, bỏ qua ảnh hưởng của lực cắt; áp dụng cho dầm một tiết diện, vật liệu dẻo ([σ]<sub>k</sub> = [σ]<sub>n</sub> = [σ])</p>" +
        "<p class=\"danger-note\">|" + MX + "|<sub>max</sub> = " + fmt(current.Mmax) + " kN·m" + (current.MmaxAt.length ? " tại " + current.MmaxAt.map(function (w) { return w.at; }).join(", ") : "") + " (mặt cắt nguy hiểm).</p>" +
        "<div class=\"strength-block tau-strength\"><h3>Kiểm tra bền</h3>" +
        "<div class=\"field\"><label for=\"uon-sk\">Dạng mặt cắt</label><select id=\"uon-sk\">" + kindOpts + "</select></div>" +
        "<div class=\"uon-sec-fields\" id=\"uon-sec-fields\"></div>" +
        "<div class=\"field f0-field\"><label for=\"uon-allow\">Ứng suất cho phép [σ] (kN/cm²)</label><input id=\"uon-allow\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" aria-describedby=\"uon-allow-err\"><p class=\"field-error\" id=\"uon-allow-err\"></p></div>" +
        "<p class=\"field-note\">Ô điền sẵn theo Ví dụ 7 (Hình 6.17) của giáo trình: tròn đặc D = 12 cm, [σ] = 20 kN/cm². Đề khác thì sửa ô.</p>" +
        "<p class=\"form-message\" id=\"uon-ben-msg\" role=\"alert\"></p>" +
        "<div class=\"builder-actions\"><button type=\"button\" class=\"btn\" id=\"uon-ben-go\">Kiểm tra bền</button><button type=\"button\" class=\"btn btn-outline\" id=\"uon-ben-guide\">Hướng dẫn tôi kiểm tra bền</button></div>" +
        "<div id=\"uon-ben-out\"></div></div>" +
        "<div class=\"strength-block tau-strength twist-block\"><h3>Chọn kích thước theo điều kiện bền</h3>" +
        "<p class=\"unit-line\">W<sub>x</sub> ≥ |" + MX + "|<sub>max</sub> / [σ] (dùng [σ] ở trên)</p>" +
        "<div class=\"stiff-fields\"><div class=\"field\"><label for=\"uon-zk\">Dạng mặt cắt cần chọn</label><select id=\"uon-zk\"><option value=\"circle\">Tròn đặc D</option><option value=\"ring\">Vành khăn, biết η = d/D</option><option value=\"rect\">Chữ nhật, biết h = k·b</option></select></div>" +
        "<div class=\"field\" id=\"uon-zp-f\"><label for=\"uon-zp\" id=\"uon-zp-l\">Tham số</label><input id=\"uon-zp\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\"></div></div>" +
        "<p class=\"form-message\" id=\"uon-size-msg\" role=\"alert\"></p>" +
        "<div class=\"builder-actions\"><button type=\"button\" class=\"btn\" id=\"uon-size-go\">Tính kích thước nhỏ nhất</button></div><div id=\"uon-size-out\"></div></div></div>";
      panel.hidden = false;
      var sk = document.getElementById("uon-sk"), sf = document.getElementById("uon-sec-fields"), al = document.getElementById("uon-allow");
      var out = document.getElementById("uon-ben-out"), bm = document.getElementById("uon-ben-msg");
      sk.value = ben.sec.kind;
      al.value = ben.allow;
      function clearRes() { ben.res = null; out.innerHTML = ""; bm.textContent = ""; bm.className = "form-message"; }
      function renderFields(errs) {
        var kind = SECTION_KINDS.filter(function (k) { return k.v === ben.sec.kind; })[0];
        sf.innerHTML = kind.fields.map(function (f) {
          return "<div class=\"field\"><label for=\"uon-s-" + f[0] + "\">" + f[1] + "</label><input id=\"uon-s-" + f[0] + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"" + f[0] + "\">" +
            "<p class=\"field-error\">" + ((errs || {})[f[0]] || "") + "</p></div>";
        }).join("");
        sf.querySelectorAll("input").forEach(function (inp) {
          var k = inp.getAttribute("data-k");
          inp.value = ben.sec[k] === undefined ? "" : ben.sec[k];
          inp.addEventListener("input", function () { ben.sec[k] = inp.value; clearRes(); });
        });
      }
      sk.addEventListener("change", function () { ben.sec = { kind: sk.value }; renderFields(); clearRes(); });
      al.addEventListener("input", function () { ben.allow = al.value; clearRes(); document.getElementById("uon-size-out").innerHTML = ""; });
      renderFields();
      function run(m) {
        var v = validateSection(ben.sec);
        renderFields(v.errors);
        var a = parseNum(ben.allow);
        var aErr = String(ben.allow).trim() === "" ? "Hãy nhập [σ]." : isNaN(a) ? "Hãy nhập một số." : a <= 0 ? "[σ] phải lớn hơn 0." : "";
        document.getElementById("uon-allow-err").textContent = aErr;
        if (!v.ok || aErr) { clearRes(); bm.textContent = "Dữ liệu chưa hợp lệ. Hãy sửa các ô có thông báo màu đỏ."; bm.className = "form-message is-error"; return; }
        ben.res = checkBend(current, v.sec, a);
        ben.mode = m;
        ben.step = 0;
        renderBen();
      }
      function renderBen() {
        var c = ben.res;
        if (!c) { out.innerHTML = ""; return; }
        if (ben.mode === "result") { out.innerHTML = bendResult(c); return; }
        var steps = bendSteps(current, c), st = steps[ben.step];
        out.innerHTML = "<div class=\"guide-block\"><h4>Hướng dẫn tôi kiểm tra bền</h4>" +
          "<div class=\"progress\" aria-hidden=\"true\"><div class=\"progress-bar\" style=\"width:" + Math.round((ben.step + 1) / steps.length * 100) + "%\"></div></div>" +
          "<div class=\"guide-step\" aria-live=\"polite\"><h3>Bước " + (ben.step + 1) + ". " + st.title + "</h3>" + st.html + "</div>" +
          "<div class=\"step-controls\"><button type=\"button\" class=\"btn btn-outline\" id=\"uon-b-prev\"" + (ben.step === 0 ? " disabled" : "") + ">← Trước</button>" +
          "<span class=\"step-counter\">Bước " + (ben.step + 1) + " / " + steps.length + "</span>" +
          "<button type=\"button\" class=\"btn\" id=\"uon-b-next\">" + (ben.step === steps.length - 1 ? "Làm lại ↺" : "Tiếp →") + "</button></div></div>";
        document.getElementById("uon-b-prev").addEventListener("click", function () { ben.step = Math.max(0, ben.step - 1); renderBen(); });
        document.getElementById("uon-b-next").addEventListener("click", function () { ben.step = ben.step === steps.length - 1 ? 0 : ben.step + 1; renderBen(); });
      }
      document.getElementById("uon-ben-go").addEventListener("click", function () { run("result"); });
      document.getElementById("uon-ben-guide").addEventListener("click", function () { run("guide"); });
      if (ben.res) renderBen();
      else if (ben.wasRes) {
        bm.textContent = "Đã đổi dữ kiện. Bấm Kiểm tra bền để tính lại.";
        bm.className = "form-message is-info";
        ben.wasRes = false;
      }
      // Chọn kích thước
      var zk = document.getElementById("uon-zk"), zp = document.getElementById("uon-zp"), zl = document.getElementById("uon-zp-l"), zf = document.getElementById("uon-zp-f");
      var zm = document.getElementById("uon-size-msg"), zo = document.getElementById("uon-size-out");
      zk.value = ben.sizeKind;
      zp.value = ben.sizeParam;
      function showParam() {
        zf.hidden = zk.value === "circle";
        zl.textContent = zk.value === "ring" ? "η = d/D (0 < η < 1)" : "k = h/b";
      }
      showParam();
      zk.addEventListener("change", function () { ben.sizeKind = zk.value; showParam(); zo.innerHTML = ""; });
      zp.addEventListener("input", function () { ben.sizeParam = zp.value; zo.innerHTML = ""; });
      document.getElementById("uon-size-go").addEventListener("click", function () {
        var a = parseNum(ben.allow);
        var p = parseNum(ben.sizeParam);
        var err = isNaN(a) || a <= 0 ? "Hãy nhập [σ] > 0 ở khu Kiểm tra bền phía trên." :
          zk.value === "ring" && !(p > 0 && p < 1) ? "Hãy nhập η = d/D trong khoảng 0 < η < 1." :
          zk.value === "rect" && !(p > 0) ? "Hãy nhập k = h/b lớn hơn 0." : "";
        if (err) { zm.textContent = err; zm.className = "form-message is-error"; zo.innerHTML = ""; return; }
        zm.textContent = ""; zm.className = "form-message";
        var zz = chooseSize(current, a, zk.value, p);
        zo.innerHTML = "<div class=\"guide-block\">" + chooseText(zz) +
          (zz.pick ? "<div class=\"builder-actions\"><button type=\"button\" class=\"btn btn-outline btn-small\" id=\"uon-size-use\">Dùng kích thước này để kiểm tra</button></div>" : "") + "</div>";
        var use = document.getElementById("uon-size-use");
        if (use) use.addEventListener("click", function () {
          var q = zz.pick;
          // b làm tròn lên, d làm tròn xuống (3 chữ số): mặt cắt điền lại không yếu hơn mặt cắt vừa chọn
          var up3 = function (x) { return String(Math.ceil(x * 1000 - 1e-9) / 1000).replace(".", ","); };
          var dn3 = function (x) { return String(Math.floor(x * 1000 + 1e-9) / 1000).replace(".", ","); };
          ben.sec = zz.kind === "circle" ? { kind: "circle", D: fmt(q.D) } : zz.kind === "ring" ? { kind: "ring", D: fmt(q.D), d: dn3(q.d) } : { kind: "rect", b: up3(q.b), h: fmt(q.h) };
          sk.value = ben.sec.kind;
          renderFields();
          clearRes();
          document.getElementById("uon-ben-go").click();
          var blk = document.getElementById("uon-ben-out");
          if (blk && blk.scrollIntoView) blk.scrollIntoView({ behavior: "smooth", block: "center" });
        });
      });
    }

    // Nạp đề cho chế độ "Ứng suất · Bền" (dùng cho bài tập)
    function loadBen(data, sec, allow) {
      fill(data);
      if (!submit()) return;
      ben = { sec: sec, allow: allow, res: null, mode: null, step: 0, sizeKind: "circle", sizeParam: "" };
      setMode("ben");
      showBen();
      document.getElementById("uon-ben-go").click();
      var fig = document.getElementById("uon-svg");
      if (fig && fig.scrollIntoView) fig.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    window.UonTool.loadBen = loadBen;

    // Bài tập tự luyện
    var ltBox = document.getElementById("uon-luyen-tap");
    if (ltBox && window.LuyenTap) {
      window.LuyenTap.render(ltBox, EXERCISES_UON.map(function (ex) {
        var b = buildExerciseUon(ex);
        // Hình đề: chỉ sơ đồ tĩnh, gối, tải trọng và kích thước (chưa có phản lực, chưa có biểu đồ)
        b.figure = function (fsvg, w) { draw(fsvg, b.result.r, { stage: 0, reactions: false, compact: true, W: w }); };
        b.open = function () {
          if (ex.check) loadBen(ex.data, JSON.parse(JSON.stringify(ex.check.sec)), ex.allow);
          else loadProblem(ex.data, "full");
        };
        return b;
      }), { prefix: "uonlt", figureClass: "uon-svg", fold: true, save: true });
    }

    var lastW = 0, timer = null;
    window.addEventListener("resize", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { var w = svgWidth(); if (Math.abs(w - lastW) > 8) { lastW = w; render(); } }, 120);
    });

    fill(EXAMPLE);
    lastW = svgWidth();
  }

  // Bài "Tôi tự làm" cho đề hiện tại (dùng khung js/luyen-tap.js)
  // Tự làm (hiệu chỉnh 20/12): hình hiện đến phần nào. Mỗi phần (1 phản lực, 2 lực cắt, 3 mômen, 4 |Mx|max) chỉ hiện khi
  // đúng HẾT các ô của phần đó và mọi phần trước; đúng một phản lực chưa hiện phản lực còn lại. Đã hiện thì giữ (k cũ).
  function selfRevealStage(questions, ok, k) {
    k = k || 0;
    while (k < 4 && questions.every(function (q, j) { return !(q.grp <= k + 1) || ok[j]; })) k++;
    return k;
  }

  /* Ba mức gợi ý (hiệu chỉnh 20/12, mục IX): 1 nguyên lý, 2 lập phương trình, 3 thay số. Mức 3 chưa ghi đáp số của ô. */
  function loadValues(r) {
    return r.model.loads.map(function (ld, i) { return loadName(r.model, i) + " = " + fmt(ld.val) + (ld.kind === "P" ? " kN" : ld.kind === "m" ? " kN·m" : " kN/m"); }).join(", ");
  }
  function reactionHints(r, rc) {
    var s = r.model.support, pts = r.points, R = r.reactions;
    if (s.type === "goi") {
      // Phản lực tại gối này: lấy mômen tại gối kia (phản lực gối kia đi qua điểm lấy mômen nên không có mặt)
      var atPin = rc === R[1], p = atPin ? s.roller : s.pin, other = atPin ? s.pin : s.roller;
      var pName = nameAt(pts, p);
      var eqx = eqTerms(r, p, { sign: (atPin ? s.pin > s.roller : s.roller > s.pin) ? "+" : "−", text: rc.name + "·" + fmt(Math.abs(other - p)) });
      var dist = r.model.loads.map(function (ld, i) {
        var nm = loadName(r.model, i);
        if (ld.kind === "m") return nm + " là mômen tập trung: cộng thẳng, không nhân khoảng cách";
        var xc = ld.kind === "q" ? (ld.x + ld.x2) / 2 : ld.x;
        return (ld.kind === "q" ? "hợp lực " + nm + "·" + fmt(ld.x2 - ld.x) + " đặt giữa đoạn q, " : nm + " ") + "cách " + pName + " " + fmt(Math.abs(xc - p)) + " m";
      });
      dist.push(rc.name + " cách " + pName + " " + fmt(Math.abs(other - p)) + " m");
      return ["Muốn tìm " + rc.name + ", em thử lấy mômen tại " + pName + ": phản lực tại " + pName + " đi qua điểm này nên không có mặt trong phương trình.",
        "Khoảng cách đến " + pName + ": " + dist.join("; ") + ". Ngược chiều kim đồng hồ ghi (+).",
        "Σm<sub>" + pName + "</sub> = 0: " + eqx + " = 0, với " + loadValues(r) + "."];
    }
    var xf = s.type === "ngam-trai" ? 0 : r.L, fx = nameAt(pts, xf);
    if (rc.kind === "C") return ["Lấy mômen tại ngàm " + fx + ": " + R[1].name + " đi qua " + fx + " nên không tạo mômen, phương trình chỉ còn ẩn " + rc.name + ".",
      "Mỗi lực nhân khoảng cách đến " + fx + "; mômen tập trung cộng thẳng. Ngược chiều kim đồng hồ ghi (+).",
      "Σm<sub>" + fx + "</sub> = 0: " + eqTerms(r, xf, { sign: "+", text: rc.name }) + " = 0, với " + loadValues(r) + "."];
    return ["Với ngàm, ΣY = 0 chỉ còn một ẩn " + rc.name + ".", "Lực hướng lên ghi (+), hướng xuống ghi (−); lực phân bố q đổi thành hợp lực q·(chiều dài đoạn).",
      "Cộng các lực đứng (với " + loadValues(r) + ") rồi cho tổng bằng 0."];
  }
  function qHints(r, sg, end) {
    var a = r.points[sg.index], b = r.points[sg.index + 1];
    var h3 = !end ? "Ngay bên trái " + a.name + ": " + QY + " = " + fmt(a.QL) + " kN; tại " + a.name + " " + QY + " nhảy " + fmtS(clean(a.QR - a.QL)) + " kN."
      : "Đầu đoạn " + sg.name + ": " + QY + " = " + fmt(sg.Q0) + " kN; trên đoạn dài " + fmt(sg.len) + " m có q = " + fmtS(sg.q) + " kN/m, " + QY + " thay đổi q·" + fmt(sg.len) + ".";
    return ["Vẽ " + QY + " từ trái sang phải: " + QY + " ngay bên phải một điểm = giá trị ngay bên trái + bước nhảy tại điểm đó.",
      "Lực tập trung hướng lên làm " + QY + " nhảy lên (+), hướng xuống nhảy xuống (−). Trong đoạn có q, " + QY + " biến thiên bậc nhất; không có q thì không đổi.", h3];
  }
  function mHints(r, p, i, side) {
    var prev = i > 0 ? r.segments[i - 1] : null;
    var h3 = side === "R" && i > 0 && !near(p.ML, p.MR) ? "Ngay bên trái " + p.name + ": " + MX + " = " + fmt(p.ML) + " kN·m; mômen tập trung tại " + p.name + " làm " + MX + " nhảy " + fmtS(clean(p.MR - p.ML)) + " kN·m."
      : prev ? MX + " ngay bên phải " + r.points[i - 1].name + " = " + fmt(prev.M0) + " kN·m; diện tích biểu đồ " + QY + " trên đoạn " + prev.name + " = " + fmtS(clean(prev.M1 - prev.M0)) + " kN·m."
      : MX + " tại đầu dầm bằng 0, trừ khi có mômen tập trung hoặc ngàm tại đó.";
    return ["Vẽ " + MX + " từ trái sang phải: " + MX + " tại cuối đoạn = " + MX + " tại đầu đoạn + diện tích biểu đồ " + QY + " trên đoạn đó.",
      "Mômen tập trung cùng chiều kim đồng hồ làm " + MX + " nhảy lên (+), ngược chiều nhảy xuống (−).", h3];
  }

  function selfExercise(r) {
    var qs = [];
    r.reactions.forEach(function (rc) {
      if (rc.kind === "X") return;
      qs.push({ grp: 1, label: rc.name, unit: rc.kind === "C" ? "kN·m" : "kN", answer: rc.value, abs: 0.01, tol: 0.005, signCheck: true,
        hint: "Chưa đúng. Lập phương trình cân bằng mômen (ngược chiều kim đồng hồ dương). Bấm Gợi ý nếu cần.", hints: reactionHints(r, rc) });
    });
    r.segments.forEach(function (sg) {
      if (sg.q === 0) qs.push({ grp: 2, label: QY + " đoạn " + sg.name, unit: "kN", answer: sg.Q0, abs: 0.01, tol: 0.005, signCheck: true, hints: qHints(r, sg, false) });
      else {
        qs.push({ grp: 2, label: QY + " đầu đoạn " + sg.name, unit: "kN", answer: sg.Q0, abs: 0.01, tol: 0.005, signCheck: true, hints: qHints(r, sg, false) });
        qs.push({ grp: 2, label: QY + " cuối đoạn " + sg.name, unit: "kN", answer: sg.Q1, abs: 0.01, tol: 0.005, signCheck: true, hints: qHints(r, sg, true) });
      }
    });
    r.points.forEach(function (p, i) {
      if (i === 0 && Math.abs(p.MR) < 1e-6) return;
      if (i === r.points.length - 1 && Math.abs(p.ML) < 1e-6) return;
      if (near(p.ML, p.MR)) qs.push({ grp: 3, label: MX + " tại " + p.name, unit: "kN·m", answer: p.ML, abs: 0.01, tol: 0.005, signCheck: true, hints: mHints(r, p, i, "L") });
      else {
        if (i > 0) qs.push({ grp: 3, label: MX + " ngay bên trái " + p.name, unit: "kN·m", answer: p.ML, abs: 0.01, tol: 0.005, signCheck: true, hints: mHints(r, p, i, "L") });
        if (i < r.points.length - 1) qs.push({ grp: 3, label: MX + " ngay bên phải " + p.name, unit: "kN·m", answer: p.MR, abs: 0.01, tol: 0.005, signCheck: true, hints: mHints(r, p, i, "R") });
      }
    });
    qs.push({ grp: 4, label: "|" + MX + "|<sub>max</sub>", unit: "kN·m", answer: r.Mmax, abs: 0.01, tol: 0.005 });
    return { title: "Đề hiện tại", tag: "Phản lực · " + QY + " · " + MX, text: "<p>" + supportText(r) + " " + r.model.loads.map(function (ld, i) { return loadText(r.model, r.points, i); }).join("; ") + ".</p>",
      questions: qs, solution: "<p>" + r.reactions.filter(function (rc) { return rc.kind !== "X"; }).map(function (rc) { return rc.name + " = " + fmt(rc.value) + (rc.kind === "F" && rc.value < 0 ? " (dấu − nghĩa là phản lực thật hướng xuống)" : ""); }).join("; ") +
        ". |" + MX + "|<sub>max</sub> = " + fmt(r.Mmax) + " kN·m.</p><p>Xem chi tiết ở <strong>Học từng bước</strong>.</p>" };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { parseNum: parseNum, fmt: fmt, validate: validate, solve: solve, buildGuide: buildGuide, selfExercise: selfExercise, selfRevealStage: selfRevealStage,
      validateSection: validateSection, sectionWx: sectionWx, checkBend: checkBend, bendSteps: bendSteps, bendResult: bendResult,
      chooseSize: chooseSize, chooseText: chooseText, EXERCISES_UON: EXERCISES_UON, buildExerciseUon: buildExerciseUon,
      reactionSteps: reactionSteps, checkStep: checkStep, signNotes: signNotes, TEXTBOOK: TEXTBOOK, EXAMPLE: EXAMPLE };
    module.exports.fmtAll = { fmt: fmt, fmtS: fmtS, fmtD: fmtD, rnd: rnd, r3: r3 };   // kiểm thử làm tròn đối xứng (B2)
  }
  if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", init);
})();
