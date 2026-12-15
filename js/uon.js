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
    var s = String(text).trim().replace(",", ".");
    if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(s)) return NaN;
    return Number(s);
  }

  function clean(x) {
    var r = Math.round(x * 1e9) / 1e9;
    return Math.abs(r) < EPS ? 0 : r;
  }

  function fmt(x) {
    var r = Math.round(clean(x) * 1000) / 1000;
    if (r === 0) r = 0;
    return String(r).replace(".", ",").replace("-", "−");
  }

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
    if (raw.loads.length > MAX_LOADS) errors.general = "Giới hạn giao diện: tối đa " + MAX_LOADS + " tải trọng.";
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
      reactions.push({ key: "N", name: "N<sub>" + rol + "</sub>", plain: "N" + rol, x: s.roller, value: N, kind: "F", at: rol });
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
    var cands = [];
    pts.forEach(function (p) { cands.push({ M: p.ML, at: p.name, x: p.x }); cands.push({ M: p.MR, at: p.name, x: p.x }); });
    segs.forEach(function (sg) { if (sg.zero) cands.push({ M: sg.zero.M, at: "x = " + fmt(sg.zero.x) + " m (" + QY + " = 0 trên đoạn " + sg.name + ")", x: sg.zero.x, extr: true }); });
    var Mmax = cands.reduce(function (m, c) { return Math.max(m, Math.abs(c.M)); }, 0);
    var where = [];
    cands.forEach(function (c) { if (Mmax > EPS && near(Math.abs(c.M), Mmax) && !where.some(function (w) { return near(w.x, c.x); })) where.push(c); });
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
    return rc.value > 0 ? "dương → hướng lên, đúng chiều giả định" : "âm → chiều thực hướng xuống, ngược chiều giả định";
  }

  function reactionLine(rc) {
    return rc.name + " = " + fmt(rc.value) + (rc.kind === "C" ? " kN·m" : " kN") + (rc.kind === "X" ? " (không có tải nằm ngang)" : " – " + reactionWord(rc));
  }

  function reactionSteps(r) {
    var s = r.model.support, pts = r.points, rc = r.reactions;
    if (s.type === "goi") {
      var pin = nameAt(pts, s.pin), rol = nameAt(pts, s.roller);
      var eqA = eqTerms(r, s.pin, { sign: s.roller > s.pin ? "+" : "−", text: rc[2].name + "·" + fmt(Math.abs(s.roller - s.pin)) });
      var eqC = eqTerms(r, s.roller, { sign: s.pin > s.roller ? "+" : "−", text: rc[1].name + "·" + fmt(Math.abs(s.pin - s.roller)) });
      return "<ul class=\"guide-list\"><li>ΣX = 0 ⇒ " + rc[0].name + " = 0.</li>" +
        "<li>Σm<sub>" + pin + "</sub> = 0: " + eqA + " = 0 ⇒ <strong>" + rc[2].name + " = " + fmt(rc[2].value) + " kN</strong></li>" +
        "<li>Σm<sub>" + rol + "</sub> = 0: " + eqC + " = 0 ⇒ <strong>" + rc[1].name + " = " + fmt(rc[1].value) + " kN</strong></li></ul>";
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
      "<li>ΣY = 0: " + eqY + " = 0 ⇒ <strong>" + rc[1].name + " = " + fmt(rc[1].value) + " kN</strong></li>" +
      "<li>Σm<sub>" + fx + "</sub> = 0: " + eqM + " = 0 ⇒ <strong>" + rc[2].name + " = " + fmt(rc[2].value) + " kN·m</strong></li></ul>";
  }

  function shapeQ(sg) {
    return sg.qShape === "linear" ? "đoạn thẳng xiên (có q)" : sg.qShape === "zero" ? QY + " = 0" : "song song trục (q = 0)";
  }

  function shapeM(sg) {
    return sg.mShape === "parabol" ? "cung parabol (có q)" : sg.mShape === "const" ? "song song trục (" + QY + " = 0)" : "đoạn thẳng xiên bậc nhất";
  }

  // Lời giải "Hướng dẫn tôi vẽ" (hàm thuần): mỗi bước { title, html, view }
  function buildGuide(r) {
    var pts = r.points, segs = r.segments, model = r.model;
    var steps = [];
    steps.push({ title: "Nhìn sơ đồ: dầm, liên kết, tải trọng",
      html: "<p>" + supportText(r) + " Dầm dài L = " + fmt(r.L) + " m. Các điểm đặc biệt: " + pts.map(function (p) { return p.name + " (x = " + fmt(p.x) + " m)"; }).join(", ") + ".</p>" +
        "<ul class=\"guide-list\">" + model.loads.map(function (ld, i) { return "<li>" + loadText(model, pts, i) + "</li>"; }).join("") + "</ul>" +
        "<p class=\"field-note\">Trước khi vẽ biểu đồ phải xác định phản lực liên kết.</p>", view: { stage: 0 } });
    steps.push({ title: "Tính phản lực liên kết",
      html: "<p>Giả định Y, N hướng lên" + (model.support.type === "goi" ? "" : ", mômen ngàm ngược chiều kim đồng hồ") + "; mômen ngược chiều kim đồng hồ mang dấu (+) trong phương trình cân bằng.</p>" +
        reactionSteps(r) + "<ul class=\"guide-list\">" + r.reactions.map(function (rc) { return "<li>" + reactionLine(rc) + "</li>"; }).join("") + "</ul>" +
        "<p class=\"check-ok\">✔ Kiểm tra ΣY = 0: tổng lực theo phương đứng bằng " + fmt(r.checkY) + ".</p>", view: { stage: 1 } });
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
        qList.push("<li>Đoạn " + sg.name + ": " + shapeQ(sg) + (sg.q !== 0 ? "; biến thiên = diện tích q = " + fmtS(sg.q) + " · " + fmt(sg.len) + " = " + fmtS(sg.q * sg.len) + " kN" : "") +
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
          return nm + " = " + fmt(Math.abs(c.c)) + " kN·m " + (c.c < 0 ? "cùng chiều KĐH → (+) nhảy lên" : "ngược chiều KĐH → (−) nhảy xuống");
        }).join("; ") + ": " + MX + " " + fmt(p.ML) + " → <strong>" + fmt(p.MR) + "</strong> kN·m.</li>");
      }
      var sg = segs[i];
      if (sg) {
        var area = sg.M1 - sg.M0;
        mList.push("<li>Đoạn " + sg.name + ": " + shapeM(sg) + "; diện tích " + QY + " = " +
          (sg.q === 0 ? fmtS(sg.Q0) + " · " + fmt(sg.len) : "(" + fmt(sg.Q0) + " + " + fmt(sg.Q1) + ")/2 · " + fmt(sg.len)) + " = " + fmtS(area) +
          " ⇒ " + MX + " " + fmt(sg.M0) + " → <strong>" + fmt(sg.M1) + "</strong> kN·m.</li>");
      }
    });
    steps.push({ title: "Vẽ biểu đồ " + MX + " từ trái qua phải",
      html: "<p>Bắt đầu tại trục. Mômen tập trung tạo bước nhảy: <strong>cùng chiều kim đồng hồ mang dấu (+)</strong> (nhảy lên). Trên mỗi đoạn, " + MX +
        " thay đổi bằng <strong>diện tích biểu đồ " + QY + "</strong>.</p><ul class=\"guide-list\">" + mList.join("") + "</ul>" +
        "<p class=\"check-ok\">✔ Kết thúc tại trục: " + MX + " = 0 ở cuối dầm.</p>", view: { stage: 3 } });
    var zs = segs.filter(function (sg) { return sg.zero; });
    steps.push({ title: "Điểm " + QY + " = 0 và " + MX + " cực trị",
      html: (zs.length
        ? "<ul class=\"guide-list\">" + zs.map(function (sg) {
            return "<li>Đoạn " + sg.name + " có q, " + QY + " đổi dấu tại cách " + nameAt(pts, sg.x0) + " một đoạn " + fmt(sg.zero.d) + " m (= |" + fmt(sg.Q0) + "| / " + fmt(Math.abs(sg.q)) +
              "). Tại đó " + MX + " đạt cực trị: " + MX + " = " + fmt(sg.M0) + " + " + fmt(sg.Q0) + " · " + fmt(sg.zero.d) + " / 2 = <strong>" + fmt(sg.zero.M) + " kN·m</strong>.</li>";
          }).join("") + "</ul>"
        : "<p>Không có đoạn nào có q mà " + QY + " đổi dấu bên trong đoạn, nên " + MX + " lớn nhất nằm tại các điểm A, B, C….</p>") +
        "<p>|" + MX + "|<sub>max</sub> = <strong>" + fmt(r.Mmax) + " kN·m</strong>" + (r.MmaxAt.length ? " tại " + r.MmaxAt.map(function (w) { return w.at; }).join(", ") : "") +
        " → <strong>mặt cắt nguy hiểm</strong>.</p>", view: { stage: 4 } });
    return steps;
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
  function draw(svg, r, view) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = view.W || 640;
    var small = W < 480;
    var X0 = small ? 30 : 50, X1 = W - (small ? 24 : 40);
    var L = r.L;
    var sc = (X1 - X0) / L;
    function X(x) { return X0 + x * sc; }
    var stage = view.stage === undefined ? 4 : view.stage;
    var showQ = stage >= 2, showM = stage >= 3, showR = stage >= 1;
    var BY = 92;
    var TOP0 = BY + 136;
    var H = TOP0 + (showQ ? 140 : 0) + (showM ? 140 : 0);
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var g = el("g", {}, svg);
    var model = r.model, pts = r.points;
    // Dầm
    el("rect", { x: X0, y: BY - 4, width: X1 - X0, height: 8, rx: 2, "class": "uon-beam" }, g);
    // Liên kết
    var s = model.support;
    function pinAt(x) {
      var px = X(x);
      el("path", { d: "M" + px + " " + (BY + 4) + " L" + (px - 11) + " " + (BY + 22) + " L" + (px + 11) + " " + (BY + 22) + " Z", "class": "uon-sup" }, g);
      el("rect", { x: px - 15, y: BY + 22, width: 30, height: 6, "class": "uon-hatch" }, g);
    }
    function rollerAt(x) {
      var px = X(x);
      el("path", { d: "M" + px + " " + (BY + 4) + " L" + (px - 10) + " " + (BY + 18) + " L" + (px + 10) + " " + (BY + 18) + " Z", "class": "uon-sup" }, g);
      el("circle", { cx: px - 6, cy: BY + 22, r: 3.5, "class": "uon-sup" }, g);
      el("circle", { cx: px + 6, cy: BY + 22, r: 3.5, "class": "uon-sup" }, g);
      el("rect", { x: px - 15, y: BY + 26, width: 30, height: 5, "class": "uon-hatch" }, g);
    }
    if (s.type === "goi") { pinAt(s.pin); rollerAt(s.roller); }
    else {
      var wx = s.type === "ngam-trai" ? X0 - 10 : X1;
      el("rect", { x: wx, y: BY - 30, width: 10, height: 60, "class": "uon-hatch" }, g);
    }
    // Tải q
    var qTop = BY - 40;
    model.loads.forEach(function (ld, i) {
      if (ld.kind !== "q") return;
      var a = X(ld.x), b = X(ld.x2);
      el("rect", { x: a, y: qTop, width: b - a, height: 34, "class": "uon-qband" }, g);
      el("line", { x1: a, y1: qTop, x2: b, y2: qTop, "class": "uon-qline" }, g);
      var nArr = Math.max(2, Math.round((b - a) / 22));
      for (var k = 0; k <= nArr; k++) {
        var xx = a + (b - a) * k / nArr;
        if (ld.dir === "down") el("line", { x1: xx, y1: qTop, x2: xx, y2: BY - 6, "class": "uon-qarr", "marker-end": "url(#uon-head)" }, g);
        else el("line", { x1: xx, y1: BY - 6, x2: xx, y2: qTop + 2, "class": "uon-qarr", "marker-end": "url(#uon-head)" }, g);
      }
      safeTxt(g, (a + b) / 2, qTop - 6, loadName(model, i) + " = " + fmt(ld.val) + " kN/m", "uon-lab uon-lab-q", W);
    });
    // Lực P, mômen m
    model.loads.forEach(function (ld, i) {
      var px = X(ld.x);
      if (ld.kind === "P") {
        if (ld.dir === "down") el("line", { x1: px, y1: BY - 66, x2: px, y2: BY - 6, "class": "uon-force", "marker-end": "url(#uon-head-red)" }, g);
        else el("line", { x1: px, y1: BY - 6, x2: px, y2: BY - 66, "class": "uon-force", "marker-end": "url(#uon-head-red)" }, g);
        txt(g, px + (px > W - 70 ? -6 : 6), BY - 70, loadName(model, i) + " = " + fmt(ld.val) + " kN", "uon-lab uon-lab-f", px > W - 70 ? "end" : "start");
      } else if (ld.kind === "m") {
        var cy = BY - 22, R = 15;
        var cw = ld.dir === "cw";
        // Cung phía trên dầm; đầu mũi tên chỉ chiều quay
        var d = cw ? "M" + (px - R) + " " + cy + " A" + R + " " + R + " 0 0 1 " + (px + R) + " " + cy
          : "M" + (px + R) + " " + cy + " A" + R + " " + R + " 0 0 0 " + (px - R) + " " + cy;
        el("path", { d: d, "class": "uon-mom", "marker-end": "url(#uon-head-purple)" }, g);
        safeTxt(g, px, cy - R - 6, loadName(model, i) + " = " + fmt(ld.val) + " kN·m", "uon-lab uon-lab-m", W);
      }
    });
    // Phản lực (sau bước tính phản lực)
    if (showR && view.reactions !== false) {
      r.reactions.forEach(function (rc) {
        if (rc.kind === "X" || rc.value === 0) return;
        var px = X(rc.x);
        if (rc.kind === "F") {
          var up = rc.value > 0;
          if (up) el("line", { x1: px, y1: BY + 62, x2: px, y2: BY + 34, "class": "uon-react", "marker-end": "url(#uon-head-green)" }, g);
          else el("line", { x1: px, y1: BY + 34, x2: px, y2: BY + 62, "class": "uon-react", "marker-end": "url(#uon-head-green)" }, g);
          safeTxt(g, px, BY + 76, rc.plain + " = " + fmt(Math.abs(rc.value)) + " kN", "uon-lab uon-lab-r", W);
        } else {
          var cy2 = BY + 46, R2 = 13, ccw = rc.value > 0;
          // Cung phía dưới dầm: trái → đáy → phải là ngược chiều KĐH; phải → đáy → trái là cùng chiều KĐH
          var d2 = ccw ? "M" + (px - R2) + " " + cy2 + " A" + R2 + " " + R2 + " 0 0 0 " + (px + R2) + " " + cy2
            : "M" + (px + R2) + " " + cy2 + " A" + R2 + " " + R2 + " 0 0 1 " + (px - R2) + " " + cy2;
          el("path", { d: d2, "class": "uon-react", "marker-end": "url(#uon-head-green)" }, g);
          safeTxt(g, px, BY + 90, rc.plain + " = " + fmt(Math.abs(rc.value)) + " kN·m", "uon-lab uon-lab-r", W);
        }
      });
    }
    // Tên điểm, kích thước
    var DY = BY + 108;
    pts.forEach(function (p) {
      var onSup = s.type === "goi" && (near(p.x, s.pin) || near(p.x, s.roller));
      // Tên điểm tại gối đặt lệch sang phải để không bị mũi tên phản lực che
      if (onSup) txt(g, X(p.x) + (X(p.x) > X1 - 20 ? -20 : 20), BY + 24, p.name, "uon-pt");
      else txt(g, X(p.x), BY + 22, p.name, "uon-pt");
      el("line", { x1: X(p.x), y1: DY - 6, x2: X(p.x), y2: DY + 6, "class": "uon-dim" }, g);
    });
    el("line", { x1: X0, y1: DY, x2: X1, y2: DY, "class": "uon-dim" }, g);
    r.segments.forEach(function (sg, i) {
      txt(g, (X(sg.x0) + X(sg.x1)) / 2, DY - 5 + (i % 2 && (X(sg.x1) - X(sg.x0)) < 40 ? 18 : 0), fmt(sg.len) + " m", "uon-lab uon-lab-dim");
    });
    // Biểu đồ
    var top = TOP0;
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
        el("path", { d: "M" + path.map(function (pt) { return pt[0].toFixed(1) + " " + pt[1].toFixed(1); }).join(" L"), "class": "uon-curve" }, gd);
        var mid = path[Math.floor(path.length / 2)];
        var midV = kind === "Q" ? (sg.Q0 + sg.Q1) / 2 : r.Mat((sg.x0 + sg.x1) / 2, "L");
        if (Math.abs(midV) > mx * 0.12 && X(sg.x1) - X(sg.x0) > 26) txt(gd, (X(sg.x0) + X(sg.x1)) / 2, (AY + mid[1]) / 2 + 4, midV > 0 ? "+" : "−", "uon-sign");
      });
      // Nét đứng tại bước nhảy
      r.points.forEach(function (p) {
        var a = kind === "Q" ? p.QL : p.ML, b = kind === "Q" ? p.QR : p.MR;
        if (!near(a, b)) el("line", { x1: X(p.x), y1: Y(a), x2: X(p.x), y2: Y(b), "class": "uon-curve" }, gd);
      });
      el("line", { x1: X0, y1: AY, x2: X1, y2: AY, "class": "uon-axis" }, gd);
      // Nhãn giá trị tại các điểm
      r.points.forEach(function (p) {
        var a = kind === "Q" ? p.QL : p.ML, b = kind === "Q" ? p.QR : p.MR;
        var shown = [];
        [[a, -1], [b, 1]].forEach(function (vv) {
          var v = vv[0];
          if (v === 0 || shown.some(function (s2) { return near(s2, v); })) return;
          shown.push(v);
          var dx = near(a, b) ? 0 : vv[1] * 4;
          txt(gd, X(p.x) + dx, Y(v) + (v > 0 ? -5 : 13), fmt(v), "uon-val", dx < 0 ? "end" : dx > 0 ? "start" : "middle");
        });
      });
      if (kind === "M") {
        r.segments.forEach(function (sg) {
          if (!sg.zero) return;
          var zx = X(sg.zero.x);
          el("line", { x1: zx, y1: AY, x2: zx, y2: Y(sg.zero.M), "class": "uon-zero" }, gd);
          txt(gd, zx, Y(sg.zero.M) + (sg.zero.M > 0 ? -5 : 13), fmt(sg.zero.M), "uon-val uon-val-ext");
        });
        if (view.danger !== false && stage >= 4) {
          r.MmaxAt.forEach(function (w) {
            el("circle", { cx: X(w.x), cy: Y(w.M), r: 5, "class": "uon-danger" }, gd);
          });
        }
      }
      if (kind === "Q") {
        r.segments.forEach(function (sg) {
          if (!sg.zero) return;
          el("circle", { cx: X(sg.zero.x), cy: AY, r: 3.5, "class": "uon-zero-dot" }, gd);
        });
      }
      return y0 + H2 + 30;
    }
    if (showQ) top = diagram("Q", top);
    if (showM) diagram("M", top);
  }

  /* ===================== Ví dụ của giáo trình (mục 6.1.2, 6.2.4) ===================== */
  var EXAMPLE = { L: "3", support: { type: "goi", pin: "0", roller: "2" },
    loads: [{ kind: "m", x: "0", x2: "", val: "22", dir: "cw" }, { kind: "P", x: "1", x2: "", val: "18", dir: "up" }, { kind: "P", x: "3", x2: "", val: "12", dir: "down" }] };

  var TEXTBOOK = [
    { label: "Ví dụ 1", note: "Hình 6.3 · m, P₁ lên, P₂ xuống", data: EXAMPLE },
    { label: "Ví dụ 2", note: "Hình 6.4 · m tại gối C", data: { L: "3", support: { type: "goi", pin: "0", roller: "2" },
      loads: [{ kind: "P", x: "1", x2: "", val: "10", dir: "down" }, { kind: "m", x: "2", x2: "", val: "20", dir: "cw" }, { kind: "P", x: "3", x2: "", val: "30", dir: "up" }] } },
    { label: "Ví dụ 3", note: "Hình 6.13 · P, m", data: { L: "3", support: { type: "goi", pin: "0", roller: "3" },
      loads: [{ kind: "P", x: "1", x2: "", val: "40", dir: "down" }, { kind: "m", x: "2", x2: "", val: "25", dir: "ccw" }] } },
    { label: "Ví dụ 4", note: "Hình 6.14 · q trên AB", data: { L: "3", support: { type: "goi", pin: "0", roller: "3" },
      loads: [{ kind: "q", x: "0", x2: "1", val: "20", dir: "down" }, { kind: "P", x: "2", x2: "", val: "10", dir: "down" }] } },
    { label: "Ví dụ 5", note: "Hình 6.15 · ngàm phải, q, M cực trị", data: { L: "6", support: { type: "ngam-phai" },
      loads: [{ kind: "P", x: "0", x2: "", val: "6", dir: "up" }, { kind: "m", x: "2", x2: "", val: "20", dir: "cw" }, { kind: "q", x: "2", x2: "4", val: "8", dir: "down" }] } },
    { label: "Ví dụ 6", note: "Hình 6.16 · m tại A", data: { L: "3", support: { type: "goi", pin: "0", roller: "2" },
      loads: [{ kind: "m", x: "0", x2: "", val: "16", dir: "cw" }, { kind: "P", x: "1", x2: "", val: "20", dir: "down" }, { kind: "P", x: "3", x2: "", val: "8", dir: "up" }] } },
    { label: "Ví dụ 7", note: "Hình 6.17 · Y<sub>A</sub> hướng xuống", data: { L: "3", support: { type: "goi", pin: "0", roller: "2" },
      loads: [{ kind: "m", x: "1", x2: "", val: "30", dir: "cw" }, { kind: "P", x: "1", x2: "", val: "10", dir: "up" }, { kind: "P", x: "3", x2: "", val: "20", dir: "down" }] } }
  ];

  /* ===================== Giao diện ===================== */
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
    var modeButtons = [btnFull, btnGuide, btnSelf];
    var rows = [];
    var nextId = 1;
    var current = null;
    var mode = null;
    var guide = null;

    function svgWidth() {
      var w = svg.getBoundingClientRect().width;
      return Math.max(340, Math.min(680, Math.round(w || 640)));
    }

    function render() {
      if (!current) return;
      var view = mode === "guide" ? guide.steps[guide.i].view : mode ? { stage: 4 } : { stage: 0 };
      view.W = svgWidth();
      draw(svg, current, view);
      var w = svgWidth();
      if (Math.abs(w - view.W) > 8) { view.W = w; draw(svg, current, view); }
    }

    function setMsg(html, kind) {
      msg.innerHTML = html;
      msg.className = "form-message" + (kind ? " is-" + kind : "");
    }

    function markStale() {
      if (!current) return;
      current = null;
      setMode(null);
      modeButtons.forEach(function (b) { b.disabled = true; });
      svg.classList.add("is-stale");
      stale.hidden = false;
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
          ? "<option value=\"cw\">Cùng chiều KĐH</option><option value=\"ccw\">Ngược chiều KĐH</option>"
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
      placeholder.hidden = true;
      stale.hidden = true;
      svg.classList.remove("is-stale");
      modeButtons.forEach(function (b) { b.disabled = false; });
      setMsg("Đã vẽ sơ đồ dầm. Chọn <strong>Vẽ biểu đồ</strong>, <strong>Hướng dẫn tôi vẽ</strong> hoặc <strong>Tôi tự làm</strong>.", "ok");
      setMode(null);
      return true;
    }

    form.addEventListener("submit", function (e) { e.preventDefault(); submit(); });
    document.getElementById("uon-example").addEventListener("click", function () { fill(EXAMPLE); submit(); });

    function setMode(m) {
      mode = m;
      [[btnFull, "full"], [btnGuide, "guide"], [btnSelf, "self"]].forEach(function (p) {
        p[0].setAttribute("aria-pressed", String(m === p[1]));
        p[0].classList.toggle("btn-outline", m !== p[1]);
      });
      title.innerHTML = m === "full" ? "Sơ đồ dầm, biểu đồ " + QY + " và " + MX : m === "guide" ? "Hướng dẫn vẽ biểu đồ " + QY + ", " + MX : m === "self" ? "Tự làm: phản lực, " + QY + ", " + MX : "Sơ đồ dầm";
      if (!m) { panel.hidden = true; panel.innerHTML = ""; }
      render();
    }

    function showFull() {
      var r = current;
      var segRows = r.segments.map(function (sg) {
        return "<tr><td><strong>" + sg.name + "</strong></td><td>" + (sg.q ? fmtS(sg.q) + " kN/m" : "0") + "</td><td>" + fmt(sg.Q0) + " → " + fmt(sg.Q1) +
          "</td><td>" + shapeQ(sg) + "</td><td>" + fmt(sg.M0) + " → " + fmt(sg.M1) + (sg.zero ? " (cực trị " + fmt(sg.zero.M) + " tại x = " + fmt(sg.zero.x) + " m)" : "") +
          "</td><td>" + shapeM(sg) + "</td></tr>";
      }).join("");
      panel.innerHTML = "<div class=\"solution-block\"><h3>Kết quả</h3>" +
        textbookChips() +
        "<h4>Phản lực liên kết</h4>" + reactionSteps(r) + "<ul class=\"guide-list\">" + r.reactions.map(function (rc) { return "<li>" + reactionLine(rc) + "</li>"; }).join("") + "</ul>" +
        "<h4>" + QY + " và " + MX + " từng đoạn</h4><div class=\"table-wrap\"><table class=\"summary-table nz-table uon-table\"><thead><tr><th scope=\"col\">Đoạn</th><th scope=\"col\">q</th>" +
        "<th scope=\"col\">" + QY + " (kN)</th><th scope=\"col\">Dạng " + QY + "</th><th scope=\"col\">" + MX + " (kN·m)</th><th scope=\"col\">Dạng " + MX + "</th></tr></thead><tbody>" + segRows + "</tbody></table></div>" +
        "<p class=\"danger-note\">|" + MX + "|<sub>max</sub> = " + fmt(r.Mmax) + " kN·m" + (r.MmaxAt.length ? " tại " + r.MmaxAt.map(function (w) { return w.at; }).join(", ") : "") + " (mặt cắt nguy hiểm, chấm đỏ trên biểu đồ).</p>" +
        "<p class=\"check-ok\">✔ Biểu đồ " + QY + " và " + MX + " khởi đầu tại trục và kết thúc tại trục.</p></div>";
      panel.hidden = false;
      bindChips();
    }

    function showGuide() {
      var st = guide.steps[guide.i];
      panel.innerHTML = "<div class=\"solution-block guide-block\">" +
        "<div class=\"progress\" aria-hidden=\"true\"><div class=\"progress-bar\" style=\"width:" + Math.round((guide.i + 1) / guide.steps.length * 100) + "%\"></div></div>" +
        "<div class=\"guide-step\" aria-live=\"polite\"><h3>Bước " + (guide.i + 1) + ". " + st.title + "</h3>" + st.html + "</div>" +
        "<div class=\"step-controls\"><button type=\"button\" class=\"btn btn-outline\" id=\"uon-g-prev\"" + (guide.i === 0 ? " disabled" : "") + ">← Trước</button>" +
        "<span class=\"step-counter\">Bước " + (guide.i + 1) + " / " + guide.steps.length + "</span>" +
        "<button type=\"button\" class=\"btn\" id=\"uon-g-next\">" + (guide.i === guide.steps.length - 1 ? "Làm lại ↺" : "Tiếp →") + "</button></div></div>";
      panel.hidden = false;
      document.getElementById("uon-g-prev").addEventListener("click", function () { guide.i = Math.max(0, guide.i - 1); render(); showGuide(); });
      document.getElementById("uon-g-next").addEventListener("click", function () {
        guide.i = guide.i === guide.steps.length - 1 ? 0 : guide.i + 1;
        render();
        showGuide();
      });
    }

    function showSelf() {
      panel.innerHTML = "<div class=\"solution-block\"><h3>Tôi tự làm</h3><p class=\"hint\">Tính phản lực (dấu (+) nếu hướng lên; mômen ngàm (+) nếu ngược chiều KĐH), " +
        "giá trị " + QY + " ở đầu và cuối mỗi đoạn và " + MX + " tại các điểm, rồi bấm Kiểm tra đáp án. Bí thì chọn <strong>Hướng dẫn tôi vẽ</strong>.</p><div id=\"uon-self\"></div></div>";
      panel.hidden = false;
      if (window.LuyenTap) window.LuyenTap.render(document.getElementById("uon-self"), [selfExercise(current)], { prefix: "uonself" });
    }

    function textbookChips() {
      return "<div class=\"tb-examples\"><p class=\"tb-examples-title\">📘 Thử nhanh với ví dụ của giáo trình</p><div class=\"tb-examples-list\">" +
        TEXTBOOK.map(function (ex, i) { return "<button type=\"button\" class=\"tb-chip\" data-ex=\"" + i + "\"><strong>" + ex.label + "</strong><span>" + ex.note + "</span></button>"; }).join("") +
        "</div></div>";
    }

    function bindChips() {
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

    btnFull.addEventListener("click", function () { if (current) { setMode("full"); showFull(); } });
    btnGuide.addEventListener("click", function () { if (current) { guide = { steps: buildGuide(current), i: 0 }; setMode("guide"); showGuide(); } });
    btnSelf.addEventListener("click", function () { if (current) { setMode("self"); showSelf(); } });

    var lastW = 0, timer = null;
    window.addEventListener("resize", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { var w = svgWidth(); if (Math.abs(w - lastW) > 8) { lastW = w; render(); } }, 120);
    });

    fill(EXAMPLE);
    lastW = svgWidth();
  }

  // Bài "Tôi tự làm" cho đề hiện tại (dùng khung js/luyen-tap.js)
  function selfExercise(r) {
    var qs = [];
    r.reactions.forEach(function (rc) {
      if (rc.kind === "X") return;
      qs.push({ label: rc.name, unit: rc.kind === "C" ? "kN·m" : "kN", answer: rc.value, abs: 0.01, tol: 0.005, signCheck: true,
        hint: "Chưa đúng. Lập phương trình cân bằng mômen (ngược chiều KĐH dương)." });
    });
    r.segments.forEach(function (sg) {
      if (sg.q === 0) qs.push({ label: QY + " đoạn " + sg.name, unit: "kN", answer: sg.Q0, abs: 0.01, tol: 0.005, signCheck: true });
      else {
        qs.push({ label: QY + " đầu đoạn " + sg.name, unit: "kN", answer: sg.Q0, abs: 0.01, tol: 0.005, signCheck: true });
        qs.push({ label: QY + " cuối đoạn " + sg.name, unit: "kN", answer: sg.Q1, abs: 0.01, tol: 0.005, signCheck: true });
      }
    });
    r.points.forEach(function (p, i) {
      if (i === 0 && p.MR === 0) return;
      if (i === r.points.length - 1 && p.ML === 0) return;
      if (near(p.ML, p.MR)) qs.push({ label: MX + " tại " + p.name, unit: "kN·m", answer: p.ML, abs: 0.01, tol: 0.005, signCheck: true });
      else {
        if (i > 0) qs.push({ label: MX + " ngay bên trái " + p.name, unit: "kN·m", answer: p.ML, abs: 0.01, tol: 0.005, signCheck: true });
        if (i < r.points.length - 1) qs.push({ label: MX + " ngay bên phải " + p.name, unit: "kN·m", answer: p.MR, abs: 0.01, tol: 0.005, signCheck: true });
      }
    });
    qs.push({ label: "|" + MX + "|<sub>max</sub>", unit: "kN·m", answer: r.Mmax, abs: 0.01, tol: 0.005 });
    return { title: "Đề hiện tại", tag: "Phản lực · " + QY + " · " + MX, text: "<p>" + supportText(r) + " " + r.model.loads.map(function (ld, i) { return loadText(r.model, r.points, i); }).join("; ") + ".</p>",
      questions: qs, solution: "<p>" + r.reactions.filter(function (rc) { return rc.kind !== "X"; }).map(function (rc) { return rc.name + " = " + fmt(rc.value); }).join("; ") +
        ". |" + MX + "|<sub>max</sub> = " + fmt(r.Mmax) + " kN·m.</p><p>Xem chi tiết ở <strong>Hướng dẫn tôi vẽ</strong>.</p>" };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { parseNum: parseNum, fmt: fmt, validate: validate, solve: solve, buildGuide: buildGuide, selfExercise: selfExercise,
      reactionSteps: reactionSteps, TEXTBOOK: TEXTBOOK, EXAMPLE: EXAMPLE };
  }
  if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", init);
})();
