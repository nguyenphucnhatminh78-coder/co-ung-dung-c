/* Cơ ứng dụng C – Xoắn thuần túy: mômen xoắn nội lực Mz và vẽ nhanh biểu đồ Mz
 * Nguồn chuyên môn: docs/03_XOAN.md (mục 2, 3, 4, 10) và docs/05_QUY_UOC_WEBSITE.md (mục C).
 * Mô hình trục của website (docs/05 mục C.1): đầu trái tự do, đầu phải ngàm, vẽ từ trái sang phải;
 * chỉ có mômen xoắn tập trung, 0 ≤ x < L; tối đa 6 mômen (giới hạn giao diện).
 * Dấu tính toán chỉ lấy từ lựa chọn (+)/(−) của người dùng.
 * Ký hiệu mũi tên trên hình chỉ để minh họa, không dùng để suy ra dấu Mz.
 * Bộ tính Mz viết riêng, không dùng bộ tính Nz của module Kéo – nén.
 */
(function () {
  "use strict";

  var EPS = 1e-9;
  var MAX_MOMENTS = 6;
  var UNIT = "kN·m";
  var SUBS = "₀₁₂₃₄₅₆₇₈₉";

  /* ===================== Tiện ích số ===================== */

  // Đọc số, chấp nhận dấu phẩy thập phân (2,5) và dấu chấm (2.5)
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


  // Làm tròn để tránh sai số dấu phẩy động khi cộng dồn
  function clean(x) {
    var r = Math.round(x * 1e9) / 1e9;
    return Math.abs(r) < EPS ? 0 : r;
  }

  // Làm tròn đối xứng: làm tròn trị tuyệt đối rồi gắn dấu, để x và −x in ra cùng chữ số (rà soát độc lập 24/12, B2)
  function rAbs(x, k) { var a = Math.round(Math.abs(x) * k) / k; return x < 0 ? -a : a; }
  function fmt(x) {
    var r = rAbs(clean(x), 1000);
    if (r === 0) r = 0;
    return String(r).replace(".", ",").replace("-", "−");
  }

  // Có dấu: "+15", "−10", "0"
  // Giá trị tối thiểu (D ≥, W ≥) làm tròn LÊN, giá trị tối đa ([M] ≤) làm tròn XUỐNG ở 3 chữ số thập phân,
  // để số hiển thị vẫn thỏa điều kiện (rà soát lần 4: "D ≥ 12,899" mà cần 12,8993 thì 12,899 không đủ)
  function fmtUp(x) { var c = clean(x); var r = Math.ceil(c * 1000 - 1e-6) / 1000; return fmt(r); }
  function fmtDown(x) { var c = clean(x); var r = Math.floor(c * 1000 + 1e-6) / 1000; return fmt(r); }

  function fmtS(x) {
    var c = clean(x);
    return c > 0 ? "+" + fmt(c) : fmt(c);
  }

  function near(a, b) {
    return Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
  }

  // Mômen xoắn ngoại lực: m1 → "m₁" (nội lực luôn là Mz)
  function mName(i) {
    return "m" + String(i).split("").map(function (d) { return SUBS[Number(d)]; }).join("");
  }

  function signWord(n) {
    return n > EPS ? "dương" : n < -EPS ? "âm" : "bằng 0";
  }

  function dirText(sign) {
    return sign > 0 ? "mũi tên ở mặt trước trục hướng lên ↑, chọn (+)" : "mũi tên ở mặt trước trục hướng xuống ↓, chọn (−)";
  }

  var MZ = "M<sub>z</sub>";

  /* ===================== Bộ tính Mz ===================== */

  /* model = { L, moments: [{ name, x, M, sign }] }
   *   sign = +1 (Mômen dương) hoặc −1 (Mômen âm), do người dùng chọn.
   * Vẽ từ trái (đầu tự do, x = 0) sang phải (ngàm, x = L), bắt đầu Mz = 0:
   *   seg   – đoạn giữa hai vị trí đặt mômen; Mz không đổi trên đoạn (giá trị m)
   *   jump  – bước nhảy tại vị trí có mômen tập trung; dương → lên (cộng), âm → xuống (trừ);
   *           nhiều mômen cùng vị trí → bước nhảy bằng tổng đại số
   *   close – tại ngàm, mômen phản lực cân bằng tổng các mômen ngoài nên biểu đồ trở về trục
   * reaction = −Σ(mômen ngoài có dấu): mômen phản lực tại ngàm (website tự suy ra, người dùng không nhập).
   */
  function buildMz(model) {
    var points = model.moments
      .map(function (m, i) { return { name: m.name, x: m.x, M: m.M, sign: m.sign, order: i }; })
      .sort(function (a, b) { return a.x - b.x || a.order - b.order; });

    var pieces = [];
    var segments = [];
    var jumps = [];
    var Mz = 0;         // khởi đầu tại trục, ở đầu trái
    var cur = 0;
    var lastJump = null;

    function addSegment(x0, x1) {
      var seg = { type: "seg", x0: x0, x1: x1, m: Mz, index: segments.length,
        jumpBefore: lastJump && near(lastJump.x, x0) ? lastJump : null };
      pieces.push(seg);
      segments.push(seg);
    }

    // Gom các mômen đặt đúng cùng một vị trí x
    var groups = [];
    points.forEach(function (p) {
      var g = groups[groups.length - 1];
      if (g && near(g.x, p.x)) g.moments.push(p);
      else groups.push({ x: p.x, moments: [p] });
    });

    groups.forEach(function (g) {
      if (g.x > cur + EPS) addSegment(cur, g.x);
      var delta = clean(g.moments.reduce(function (s, p) { return s + p.sign * p.M; }, 0));
      var jump = { type: "jump", x: g.x, from: Mz, to: clean(Mz + delta), delta: delta, moments: g.moments, index: jumps.length };
      pieces.push(jump);
      jumps.push(jump);
      Mz = jump.to;
      cur = g.x;
      lastJump = jump;
    });
    if (model.L > cur + EPS) addSegment(cur, model.L);

    var sumExt = Mz;    // tổng đại số các mômen ngoài
    var close = { type: "close", x: model.L, from: Mz, to: 0, reaction: clean(-sumExt) };
    pieces.push(close);

    return { L: model.L, points: points, pieces: pieces, segments: segments, jumps: jumps, close: close,
      sumExt: sumExt, reaction: close.reaction };
  }

  /* ===================== Tên điểm A, B, C… ===================== */

  /* Vị trí đặc biệt theo x tăng dần: đầu tự do, vị trí đặt mômen, ngàm.
   * Đặt tên A, B, C… từ trái sang phải; đoạn giữa hai điểm liên tiếp gọi là AB, BC, … (docs/05 mục C.1).
   */
  function specialPoints(res) {
    var xs = [0, res.L];
    res.jumps.forEach(function (j) { xs.push(j.x); });
    xs.sort(function (a, b) { return a - b; });
    var pts = [];
    xs.forEach(function (x) {
      var last = pts[pts.length - 1];
      if (!(last && near(last.x, x))) pts.push({ x: x });
    });
    pts.forEach(function (p, i) {
      p.name = String.fromCharCode(65 + i);
      p.moment = res.jumps.some(function (j) { return near(j.x, p.x); });
    });
    return pts;
  }

  function nameAt(pts, x) {
    for (var i = 0; i < pts.length; i++) if (near(pts[i].x, x)) return pts[i].name;
    return "?";
  }

  function segName(pts, x0, x1) {
    return nameAt(pts, x0) + nameAt(pts, x1);
  }

  /* ===================== Đặc trưng tiết diện Jρ, Wo và ứng suất tiếp τ ===================== */

  /* Nguồn: docs/03_XOAN_REFERENCE_GIAO_TRINH.md (Chương 8, mục 8.2) và docs/05 mục C.2.
   * Đơn vị: D, d (cm) → Jρ (cm⁴), Wo (cm³); Mz (kN·m) đổi sang kN·cm (×100); τ (kN/cm²).
   * Giảng viên quyết định (15/12/2026): tính và kết luận theo công thức của giáo trình, như khi sinh viên làm bài:
   *   Jρ ≈ 0,1D⁴(1 − η⁴),  Wo ≈ 0,2D³(1 − η⁴),  η = d/D (tròn đặc: η = 0)  → J, W
   * Giá trị chính xác có π (πD⁴/32·(1 − η⁴), πD³/16·(1 − η⁴)) giữ trong Jpi, Wpi để ghi chú tham khảo.
   * τmax = |Mz| / Wo. Mỗi đoạn tròn đặc hoặc tròn rỗng là quy ước mở rộng của website.
   */
  var MAX_SECTIONS = 6;
  var JR = "J<sub>ρ</sub>";
  var WO = "W<sub>o</sub>";
  var TMAX = "τ<sub>max</sub>";

  function sectionProps(sec) {
    var D = sec.D;
    var eta = sec.kind === "rong" ? sec.d / D : 0;
    var k = 1 - Math.pow(eta, 4);
    return { kind: sec.kind, D: D, d: sec.kind === "rong" ? sec.d : 0, eta: eta,
      J: 0.1 * Math.pow(D, 4) * k, W: 0.2 * Math.pow(D, 3) * k,
      Jpi: Math.PI * Math.pow(D, 4) / 32 * k, Wpi: Math.PI * Math.pow(D, 3) / 16 * k };
  }

  // Tiết diện ban đầu { kind, D, d } và các điểm đổi tiết diện [{ x, kind, D, d }] (chuỗi nhập)
  function validateShaftSections(raw0, rawChanges, L) {
    var notNumber = "Hãy nhập một số (ví dụ: 6 hoặc 2,5).";
    function checkSec(raw) {
      var e = { D: "", d: "", kind: "" };
      var D = parseNum(raw.D);
      if (raw.kind !== "dac" && raw.kind !== "rong") e.kind = "Hãy chọn tròn đặc hoặc tròn rỗng.";
      if (String(raw.D).trim() === "") e.D = "Hãy nhập đường kính D.";
      else if (isNaN(D)) e.D = notNumber;
      else if (D <= 0) e.D = "Đường kính D phải lớn hơn 0.";
      var d = NaN;
      if (raw.kind === "rong") {
        d = parseNum(raw.d);
        if (String(raw.d).trim() === "") e.d = "Hãy nhập đường kính trong d.";
        else if (isNaN(d)) e.d = notNumber;
        else if (d <= 0) e.d = "Đường kính trong d phải lớn hơn 0.";
        else if (!e.D && d >= D) e.d = "Đường kính trong d phải nhỏ hơn D.";
      }
      return { e: e, sec: { kind: raw.kind, D: D, d: raw.kind === "rong" ? d : 0 } };
    }
    var c0 = checkSec(raw0);
    var errors = { s0: c0.e, changes: [], general: "" };
    if (rawChanges.length > MAX_SECTIONS) errors.general = "Công cụ này nhận tối đa " + MAX_SECTIONS + " điểm đổi tiết diện.";
    var changes = rawChanges.map(function (r) {
      var c = checkSec(r);
      var x = parseNum(r.x);
      if (String(r.x).trim() === "") c.e.x = "Hãy nhập vị trí x.";
      else if (isNaN(x)) c.e.x = notNumber;
      else if (x <= EPS || x >= L - EPS) c.e.x = "Vị trí điểm đổi tiết diện phải thỏa 0 < x < L = " + fmt(L) + " m.";
      else c.e.x = "";
      errors.changes.push(c.e);
      c.sec.x = x;
      return c.sec;
    });
    // Chỉ cấm hai điểm đổi tiết diện riêng biệt trùng x (được phép trùng vị trí mômen)
    changes.forEach(function (c, i) {
      if (errors.changes[i].x) return;
      for (var k = 0; k < i; k++) {
        if (!errors.changes[k].x && near(changes[k].x, c.x)) {
          errors.changes[i].x = "Đã có điểm đổi tiết diện tại x = " + fmt(c.x) + " m.";
          break;
        }
      }
    });
    function clean0(e) { return !e.D && !e.d && !e.kind && !e.x; }
    var ok = clean0(errors.s0) && !errors.general && errors.changes.every(clean0);
    return { ok: ok, errors: errors, sec0: ok ? c0.sec : null,
      changes: ok ? changes.slice().sort(function (a, b) { return a.x - b.x; }) : null };
  }

  // Điểm A, B, C… gồm đầu tự do, vị trí mômen, điểm đổi tiết diện, ngàm; cùng x thì gộp thành một điểm
  function shaftPoints(res, changes) {
    var raw = [{ x: 0 }, { x: res.L }];
    res.jumps.forEach(function (j) { raw.push({ x: j.x, moment: true }); });
    (changes || []).forEach(function (c) { raw.push({ x: c.x, change: true }); });
    raw.sort(function (a, b) { return a.x - b.x; });
    var pts = [];
    raw.forEach(function (p) {
      var last = pts[pts.length - 1];
      if (last && near(last.x, p.x)) { last.moment = last.moment || !!p.moment; last.change = last.change || !!p.change; }
      else pts.push({ x: p.x, moment: !!p.moment, change: !!p.change });
    });
    pts.forEach(function (p, i) { p.name = String.fromCharCode(65 + i); });
    return pts;
  }

  /* Chia các đoạn Mz tại điểm chỉ đổi tiết diện (không có mômen) để mọi nơi đều gọi AB, BC, …
   * Chỉ ở tầng hiển thị: không đổi kết quả buildMz, không tạo bước nhảy. Đoạn con nằm sau
   * điểm đổi tiết diện có viaSection = tên điểm đó.
   */
  function splitMzAtSections(res, pts) {
    var cuts = pts.filter(function (p) { return p.change && !p.moment; });
    if (!cuts.length) return res;
    var pieces = [];
    var segments = [];
    res.pieces.forEach(function (pc) {
      if (pc.type !== "seg") { pieces.push(pc); return; }
      var inner = cuts.filter(function (c) { return c.x > pc.x0 + EPS && c.x < pc.x1 - EPS; });
      var xs = [pc.x0].concat(inner.map(function (c) { return c.x; })).concat([pc.x1]);
      for (var i = 0; i + 1 < xs.length; i++) {
        var sg = { type: "seg", x0: xs[i], x1: xs[i + 1], m: pc.m, index: segments.length,
          jumpBefore: i === 0 ? pc.jumpBefore : null, viaSection: i === 0 ? null : inner[i - 1].name };
        pieces.push(sg);
        segments.push(sg);
      }
    });
    var out = {};
    Object.keys(res).forEach(function (k) { out[k] = res[k]; });
    out.pieces = pieces;
    out.segments = segments;
    return out;
  }

  /* τmax từng đoạn: tiết diện của đoạn = tiết diện ban đầu hoặc tiết diện của điểm đổi gần nhất phía trước.
   * "Đoạn có τmax lớn nhất": mọi đoạn bằng giá trị lớn nhất; mọi τ = 0 thì không có.
   */
  function computeTau(res, sec0, changes) {
    var ch = (changes || []).slice().sort(function (a, b) { return a.x - b.x; });
    var pts = shaftPoints(res, ch);
    var rows = [];
    for (var i = 0; i + 1 < pts.length; i++) {
      var x0 = pts[i].x;
      var x1 = pts[i + 1].x;
      var mid = (x0 + x1) / 2;
      var seg = res.segments.filter(function (sg) { return sg.x0 - EPS <= mid && mid <= sg.x1 + EPS; })[0];
      var Mz = seg ? seg.m : 0;
      var sec = sec0;
      var from = null;
      ch.forEach(function (c) { if (c.x <= x0 + EPS) { sec = c; from = nameAt(pts, c.x); } });
      var sp = sectionProps(sec);
      var MzCm = Mz * 100;
      rows.push({ index: i, name: pts[i].name + pts[i + 1].name, x0: x0, x1: x1, Mz: Mz, MzCm: MzCm,
        kind: sp.kind, D: sp.D, d: sp.d, eta: sp.eta, J: sp.J, W: sp.W, Jpi: sp.Jpi, Wpi: sp.Wpi,
        tau: Math.abs(MzCm) / sp.W, from: from });
    }
    var maxTau = rows.reduce(function (m, q) { return Math.max(m, q.tau); }, 0);
    var danger = maxTau > EPS ? rows.filter(function (q) { return near(q.tau, maxTau); }).map(function (q) { return q.index; }) : [];
    return { points: pts, changes: ch, sec0: sec0, rows: rows, maxTau: maxTau, danger: danger };
  }

  // Hiển thị tối đa 3 chữ số thập phân (Jρ, Wo, τ), không ghi số 0 thừa ở cuối
  function fmt3(x) {
    var s = (Math.abs(x) < 5e-4 ? 0 : Math.abs(x)).toFixed(3);
    s = s.replace(/\.?0+$/, "");          // bỏ số 0 thừa ở cuối: 62,500 → 62,5; 1000,000 → 1000 (rà soát độc lập 24/12, B4)
    return (x <= -5e-4 && s !== "0" ? "−" : "") + s.replace(".", ",");
  }

  function secText(q) {
    return q.kind === "rong" ? "tròn rỗng D = " + fmt(q.D) + " cm, d = " + fmt(q.d) + " cm" : "tròn đặc D = " + fmt(q.D) + " cm";
  }

  // Tên các đoạn có τmax lớn nhất
  function tauMaxNames(r) {
    return r.danger.map(function (i) { return r.rows[i].name; }).join(", ");
  }

  function tauConclusion(r) {
    return r.danger.length
      ? "Đoạn có " + TMAX + " lớn nhất trong bài toán hiện tại: " + tauMaxNames(r) + " (" + TMAX + " = " + fmt3(r.maxTau) + " kN/cm²)."
      : "Mọi đoạn đều có " + MZ + " = 0 nên " + TMAX + " = 0 ở mọi đoạn.";
  }

  var PI_NOTE = "Website tính theo công thức của giáo trình (0,1D⁴ và 0,2D³), giống cách làm bài. Giá trị tính chính xác có π (πD⁴/32, πD³/16) ghi trong ngoặc để tham khảo.";

  // Các bước "Hướng dẫn tôi tính ứng suất tiếp" (hàm thuần, kiểm thử được bằng Node)
  function tauSteps(r) {
    var list = function (fn) { return "<ul class=\"guide-list\">" + r.rows.map(function (q) { return "<li>" + fn(q) + "</li>"; }).join("") + "</ul>"; };
    var nm = function (q) { return "Đoạn <strong>" + q.name + "</strong>"; };
    var pure = r.points.filter(function (p) { return p.change && !p.moment; });
    var eta4 = function (q) { return "(1 − η⁴) = (1 − " + fmt(q.eta) + "⁴)"; };
    return [
      { title: "Đọc " + MZ + " của từng đoạn",
        html: "<p>Đọc " + MZ + " (kN·m) trên biểu đồ:</p>" +
          list(function (q) { return nm(q) + ": " + MZ + " = " + fmtS(q.Mz) + " kN·m; " + secText(q); }) +
          (pure.length ? "<p class=\"section-note\">" + pure.map(function (p) { return p.name; }).join(", ") +
            " là điểm đổi tiết diện, không phải mômen ngoài: " + MZ + " <strong>không có bước nhảy</strong>, nhưng tiết diện thay đổi nên phải tính lại " +
            JR + ", " + WO + ", " + TMAX + ".</p>" : "") },
      { title: "Đổi đơn vị " + MZ + " sang kN·cm",
        html: "<p>Vì " + WO + " tính bằng cm³, đổi 1 kN·m = 100 kN·cm:</p>" +
          list(function (q) { return nm(q) + ": " + MZ + " = " + fmtS(q.Mz) + " kN·m = " + fmtS(q.MzCm) + " kN·cm"; }) },
      { title: "Tính " + JR + " của từng đoạn",
        html: list(function (q) {
          return q.kind === "rong"
            ? nm(q) + " (tròn rỗng): η = d/D = " + fmt(q.d) + "/" + fmt(q.D) + " = " + fmt(q.eta) + "; " + JR + " ≈ 0,1D⁴ · " + eta4(q) + " = <strong>" + fmt3(q.J) + " cm⁴</strong>" +
              " <span class=\"approx\">(chính xác có π: πD⁴/32 · (1 − η⁴) = " + fmt3(q.Jpi) + " cm⁴)</span>"
            : nm(q) + " (tròn đặc): " + JR + " ≈ 0,1D⁴ = 0,1 · " + fmt(q.D) + "⁴ = <strong>" + fmt3(q.J) + " cm⁴</strong>" +
              " <span class=\"approx\">(chính xác có π: πD⁴/32 = " + fmt3(q.Jpi) + " cm⁴)</span>";
        }) + "<p class=\"field-note\">" + PI_NOTE + "</p>" },
      { title: "Tính " + WO + " của từng đoạn",
        html: "<p>" + WO + " = " + JR + "/R với R = D/2 (môđun chống xoắn của mặt cắt ngang).</p>" +
          list(function (q) {
            return q.kind === "rong"
              ? nm(q) + ": " + WO + " ≈ 0,2D³ · " + eta4(q) + " = <strong>" + fmt3(q.W) + " cm³</strong>" +
                " <span class=\"approx\">(chính xác có π: πD³/16 · (1 − η⁴) = " + fmt3(q.Wpi) + " cm³)</span>"
              : nm(q) + ": " + WO + " ≈ 0,2D³ = 0,2 · " + fmt(q.D) + "³ = <strong>" + fmt3(q.W) + " cm³</strong>" +
                " <span class=\"approx\">(chính xác có π: πD³/16 = " + fmt3(q.Wpi) + " cm³)</span>";
          }) + "<p class=\"field-note\">" + PI_NOTE + "</p>" },
      { title: "Tính " + TMAX + " = |" + MZ + "| / " + WO,
        html: "<p>Ứng suất tiếp lớn nhất ở chu vi mặt cắt (ρ = R):</p>" +
          list(function (q) {
            return nm(q) + ": " + TMAX + " = |" + fmtS(q.MzCm) + "| / " + fmt3(q.W) + " = <strong>" + fmt3(q.tau) + " kN/cm²</strong>" +
              (q.Mz !== 0 ? " <span class=\"approx\">(chính xác có π: " + fmt(Math.abs(q.MzCm)) + " / " + fmt3(q.Wpi) + " = " + fmt3(Math.abs(q.MzCm) / q.Wpi) + " kN/cm²)</span>" : "");
          }) + "<p class=\"field-note\">Giá trị có π chênh nhẹ vì giáo trình dùng công thức gần đúng; website kết luận theo cách tính của giáo trình.</p>" },
      { title: "Tìm đoạn có " + TMAX + " lớn nhất",
        html: "<p>So sánh " + TMAX + " giữa các đoạn:</p>" +
          list(function (q) { return nm(q) + ": " + TMAX + " = " + fmt3(q.tau) + " kN/cm²" + (r.danger.indexOf(q.index) >= 0 ? " <span class=\"danger-tag\">lớn nhất</span>" : ""); }) +
          "<p class=\"tau-conclusion\"><strong>" + tauConclusion(r) + "</strong></p>" }
    ];
  }

  // Chẩn đoán "Tôi tự vẽ" khi có điểm đổi tiết diện: dùng diagnose cho các đoạn thường,
  // đoạn đi qua điểm chỉ đổi tiết diện thì giải thích riêng (không sửa diagnose)
  function diagnoseWithSections(res, student, pts) {
    var base = diagnose(res, student, pts);
    return res.segments.map(function (s, i) {
      if (!s.viaSection) return base[i];
      if (near(student[i], s.m)) return { ok: true, msg: "Đúng: " + MZ + " = " + fmtS(s.m) + " " + UNIT + "." };
      var prevNm = segName(pts, res.segments[i - 1].x0, res.segments[i - 1].x1);
      var prevStudent = student[i - 1];
      if (!near(prevStudent, res.segments[i - 1].m) && near(student[i], prevStudent)) {
        return { ok: false, msg: "Qua " + s.viaSection + " (điểm đổi tiết diện) bạn giữ " + MZ + " không đổi là đúng, nhưng đoạn " + prevNm +
          " phía trước đã sai nên giá trị đoạn này sai theo. Sửa đoạn " + prevNm + " trước." };
      }
      return { ok: false, msg: s.viaSection + " là điểm đổi tiết diện, không phải mômen ngoài: " + MZ + " không có bước nhảy tại " + s.viaSection +
        ". " + MZ + " của đoạn " + segName(pts, s.x0, s.x1) + " bằng " + MZ + " của đoạn " + prevNm + " = " + fmtS(res.segments[i - 1].m) + " " + UNIT + "." };
    });
  }

  /* ===================== Điều kiện bền khi xoắn — kiểm tra bền (docs/05 mục C.3) =====================
   * Giáo trình mục 8.3.1.1: τmax = |Mz| / Wo ≤ [τ]. Phiên bản này chỉ làm dạng kiểm tra bền.
   * τmax lấy từ computeTau (công thức của giáo trình Wo ≈ 0,2D³(1 − η⁴)). Bằng nhau vẫn thỏa; không dùng dung sai tự đặt.
   * Kết quả tính chính xác có π (Wpi) chỉ để ghi chú tham khảo.
   */
  var ALLOW_T = "[τ]";

  // Ứng suất tiếp cho phép [τ] (kN/cm²): bắt buộc [τ] > 0
  function validateAllowTau(raw) {
    var error = "";
    var v = parseNum(raw);
    if (String(raw).trim() === "") error = "Hãy nhập ứng suất tiếp cho phép [τ].";
    else if (isNaN(v)) error = "Hãy nhập một số (ví dụ: 12 hoặc 6,5).";
    else if (v <= 0) error = "Ứng suất tiếp cho phép [τ] phải lớn hơn 0.";
    return { ok: !error, error: error, value: error ? null : v };
  }

  // Hai số để so sánh: mặc định 3 chữ số thập phân; nếu khác nhau mà làm tròn ra giống nhau thì thêm chữ số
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
    return { a: fmtD(a, d), b: fmtD(b, d), digits: d, extra: d > 3 };
  }

  function checkTau(r, allow) {
    var maxTau = r.maxTau;
    var ok = leqLimit(maxTau, allow);
    var shown = fmtPair(maxTau, allow);
    var piMax = r.rows.reduce(function (m, q) { return Math.max(m, Math.abs(q.MzCm) / q.Wpi); }, 0);
    var okPi = leqLimit(piMax, allow);
    var shownA = fmtPair(piMax, allow);
    return { maxTau: maxTau, allow: allow, ok: ok, sign: ok ? "≤" : ">",
      maxText: shown.a, allowText: shown.b, digits: shown.digits, extraDigits: shown.extra,
      danger: r.danger.map(function (i) { return r.rows[i]; }),
      piMax: piMax, okPi: okPi, piText: fmtD(piMax, Math.max(shown.digits, shownA.digits)), piAllowText: fmtD(allow, Math.max(shown.digits, shownA.digits)),
      cmpText: fmtD(maxTau, Math.max(shown.digits, shownA.digits)),
      piSign: okPi ? "≤" : ">", differs: ok !== okPi, hollow: r.rows.some(function (q) { return q.kind === "rong"; }) };
  }

  // Tên công thức đặt cạnh kết luận (rà soát lần 4, trang 6)
  function woName(c, pi) { return pi ? WO + " = πD³/16" + (c.hollow ? " · (1 − η⁴)" : "") : WO + " ≈ 0,2D³" + (c.hollow ? "(1 − η⁴)" : ""); }
  function jrName(c, pi) { return pi ? JR + " = πD⁴/32" + (c.hollow ? " · (1 − η⁴)" : "") : JR + " ≈ 0,1D⁴" + (c.hollow ? "(1 − η⁴)" : ""); }

  function tauVerdict(c) {
    return "Theo công thức giáo trình (" + woName(c, false) + "): trục " + (c.ok ? "thỏa" : "không thỏa") + " điều kiện bền.";
  }

  /* Hai công thức cho hai kết luận khác nhau: bảng đối chiếu nằm ngoài khung kết luận */
  function formulaCompare(rows, what) {
    return "<div class=\"formula-compare\" role=\"note\"><p class=\"fc-head\">Hai công thức cho hai kết luận khác nhau vì " + what + " rất gần giới hạn</p>" +
      "<div class=\"table-wrap\"><table class=\"fc-table\"><thead><tr><th scope=\"col\"></th><th scope=\"col\">Công thức</th><th scope=\"col\">Giá trị</th><th scope=\"col\">Kết luận</th></tr></thead><tbody>" +
      rows.map(function (r) {
        return "<tr><th scope=\"row\">" + r.label + "</th><td>" + r.formula + "</td><td>" + r.value + "</td><td class=\"" + (r.ok ? "fc-ok" : "fc-fail") + "\">" + (r.ok ? "✔ Thỏa" : "✘ Không thỏa") + "</td></tr>";
      }).join("") + "</tbody></table></div>" +
      "<p class=\"field-note\">Website kết luận theo công thức của giáo trình, giống cách làm bài. Dòng đối chiếu chỉ để tham khảo.</p></div>";
  }

  function tauDangerText(c) {
    if (!c.danger.length) return "không có (mọi đoạn đều có " + TMAX + " = 0)";
    return c.danger.map(function (q) { return "<strong>" + q.name + "</strong> (" + TMAX + " = " + fmtD(q.tau, c.digits) + " kN/cm²)"; }).join(", ");
  }

  function tauCompareText(c) {
    return "<p class=\"strength-compare\">" + TMAX + " = " + c.maxText + " " + c.sign + " " + ALLOW_T + " = " + c.allowText + "</p>" +
      (c.differs ? "" : "<p class=\"field-note\">Đối chiếu công thức chính xác " + woName(c, true) + ": " + TMAX + " = " + c.piText + " kN/cm², cùng kết luận.</p>") +
      (c.extraDigits ? "<p class=\"field-note\">Hai số rất gần nhau nên hiển thị thêm chữ số để thấy rõ sự khác biệt. " +
        "Kết luận dựa trên giá trị tính đầy đủ, không dựa trên số đã làm tròn.</p>" : "");
  }

  // Hai công thức khác kết luận (ví dụ Ví dụ 8 của giáo trình): bảng đối chiếu ngoài khung
  function tauApproxNote(c) {
    if (!c.differs) return "";
    return formulaCompare([
      { label: "Giáo trình", formula: woName(c, false), value: TMAX + " = " + c.cmpText + " " + c.sign + " " + c.piAllowText, ok: c.ok },
      { label: "Đối chiếu", formula: woName(c, true), value: TMAX + " = " + c.piText + " " + c.piSign + " " + c.piAllowText, ok: c.okPi }
    ], TMAX);
  }

  // Thanh so sánh trực quan τmax và [τ] (chỉ minh họa; số liệu đã ghi bằng chữ)
  function tauMeter(c) {
    var top = Math.max(c.maxTau, c.allow) * 1.12;
    var pct = function (v) { return v > 0 ? Math.max(1.5, Math.round(v / top * 1000) / 10) : 0; };
    return "<div class=\"tau-meter\" aria-hidden=\"true\">" +
      "<div class=\"tau-meter-row\"><span class=\"tau-meter-name\">" + TMAX + "</span><span class=\"tau-meter-track\">" +
      "<span class=\"tau-meter-bar " + (c.ok ? "is-ok" : "is-fail") + "\" style=\"width:" + pct(c.maxTau) + "%\"></span>" +
      "<span class=\"tau-meter-limit\" style=\"left:" + pct(c.allow) + "%\"></span></span><span class=\"tau-meter-val\">" + c.maxText + "</span></div>" +
      "<div class=\"tau-meter-row\"><span class=\"tau-meter-name\">" + ALLOW_T + "</span><span class=\"tau-meter-track\">" +
      "<span class=\"tau-meter-bar is-allow\" style=\"width:" + pct(c.allow) + "%\"></span>" +
      "<span class=\"tau-meter-limit\" style=\"left:" + pct(c.allow) + "%\"></span></span><span class=\"tau-meter-val\">" + c.allowText + "</span></div>" +
      "</div>";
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

  function tauCheckResult(c) {
    if (c.differs) {
      return warnCard({ what: "bền", obj: "trục", qty: TMAX, vA: c.maxTau, vP: c.piMax,
        apx: { formula: woName(c, false), value: TMAX + " = " + c.cmpText + " " + c.sign + " " + ALLOW_T + " = " + c.piAllowText + " kN/cm²", ok: c.ok },
        pi: { formula: woName(c, true), value: TMAX + " = " + c.piText + " " + c.piSign + " " + ALLOW_T + " = " + c.piAllowText + " kN/cm²", ok: c.okPi },
        lines: "<p class=\"strength-line\">" + (c.danger.length > 1 ? "Các đoạn nguy hiểm" : "Đoạn nguy hiểm") + ": " + tauDangerText(c) + "</p>" +
          "<p class=\"field-note\">Kết luận dựa trên giá trị tính đầy đủ, không dựa trên số đã làm tròn.</p>" });
    }
    return "<div class=\"strength-result tau-check " + (c.ok ? "is-ok" : "is-fail") + "\" role=\"status\">" +
      "<div class=\"tau-check-head\"><span class=\"tau-check-icon\" aria-hidden=\"true\">" + (c.ok ? "✔" : "✘") + "</span>" +
      "<p class=\"strength-verdict tau-verdict\">" + tauVerdict(c) + "</p></div>" +
      "<p class=\"strength-line\">" + (c.danger.length > 1 ? "Các đoạn nguy hiểm" : "Đoạn nguy hiểm") + ": " + tauDangerText(c) + "</p>" +
      "<p class=\"strength-line\">" + TMAX + " = <strong>" + c.maxText + "</strong> kN/cm²; " + ALLOW_T + " = <strong>" + c.allowText + "</strong> kN/cm²</p>" +
      tauCompareText(c) + tauMeter(c) + "</div>" + tauApproxNote(c);
  }

  // Các bước "Hướng dẫn tôi kiểm tra bền" (hàm thuần, kiểm thử được bằng Node)
  function tauCheckSteps(r, c) {
    var list = function (fn) { return "<ul class=\"guide-list\">" + r.rows.map(function (q) { return "<li>" + fn(q) + "</li>"; }).join("") + "</ul>"; };
    var isMax = function (q) { return r.danger.indexOf(q.index) >= 0; };
    var where = c.danger.length ? " (đoạn " + c.danger.map(function (q) { return q.name; }).join(", ") + ")" : "";
    return [
      { title: "Lấy " + TMAX + " của từng đoạn",
        html: "<p>" + TMAX + " = |" + MZ + "| / " + WO + " đã tính ở bảng kết quả (đổi " + MZ + " sang kN·cm, " + WO + " tính bằng cm³):</p>" +
          list(function (q) {
            return "Đoạn <strong>" + q.name + "</strong>: " + TMAX + " = |" + fmtS(q.MzCm) + "| / " + fmt3(q.W) + " = <strong>" + fmtD(q.tau, c.digits) + " kN/cm²</strong>";
          }) },
      { title: "Tìm " + TMAX + " lớn nhất của trục",
        html: list(function (q) {
            return "Đoạn <strong>" + q.name + "</strong>: " + fmtD(q.tau, c.digits) + " kN/cm²" + (isMax(q) ? " <span class=\"danger-tag\">lớn nhất</span>" : "");
          }) +
          "<p><strong>" + TMAX + " = " + c.maxText + " kN/cm²</strong>" + where + ". " +
          (c.danger.length ? "Đây là <strong>đoạn nguy hiểm</strong> (tô cam trên hình và trong bảng)." : "") + "</p>" },
      { title: "So sánh " + TMAX + " với " + ALLOW_T,
        html: "<p>" + TMAX + " = " + c.maxText + " kN/cm²</p><p>" + ALLOW_T + " = " + c.allowText + " kN/cm²</p>" + tauCompareText(c) +
          "<p>" + (c.ok ? (c.maxTau === c.allow ? TMAX + " bằng " + ALLOW_T + "." : TMAX + " nhỏ hơn " + ALLOW_T + ".") : TMAX + " lớn hơn " + ALLOW_T + ".") + "</p>" +
          "<p class=\"approx\">Đối chiếu – tính chính xác (" + woName(c, true) + "): " + TMAX + " = " + c.piText + " kN/cm² " +
          c.piSign + " " + c.piAllowText + ".</p>" },
      { title: "Kết luận",
        html: tauCheckResult(c) +
          "<p class=\"field-note\">Điều kiện bền: " + TMAX + " = |" + MZ + "| / " + WO + " ≤ " + ALLOW_T + ". Nếu " + TMAX + " = " + ALLOW_T +
          " thì trục vẫn thỏa điều kiện bền.</p>" }
    ];
  }

  /* ===================== Góc xoắn φ, góc xoắn tỷ đối θ, kiểm tra cứng [θ] (docs/05 mục C.4) =====================
   * Giáo trình mục 8.1.3.2 và 8.3.1.2:
   *   φ = Mz·l / (G·Jρ) (rad), trục nhiều đoạn cộng φ từng đoạn, giữ dấu Mz;
   *   θ = Mz / (G·Jρ) (rad/cm → ×100 rad/m; ×180/π → độ/m);  kiểm tra cứng θmax = |Mz|/(G·Jρ) ≤ [θ].
   * Đơn vị: Mz kN·cm, l cm, G kN/cm², Jρ cm⁴ (theo giáo trình Jρ ≈ 0,1D⁴(1 − η⁴)). Giá trị có π chỉ để tham khảo.
   * Chiều quay ghi theo cách của giáo trình (Ví dụ 6, 7, 8): φ > 0 → theo chiều kim đồng hồ; φ < 0 → ngược chiều kim đồng hồ.
   * φ toàn trục = tổng φ các đoạn = góc xoắn của mặt cắt đầu tự do A so với ngàm.
   */
  var G_DEFAULT = "8000";
  var ALLOW_TH = "[θ]";
  var TH = "θ";
  var THMAX = "θ<sub>max</sub>";
  var DEG = 180 / Math.PI;

  function validatePositive(raw, name, example) {
    var error = "";
    var v = parseNum(raw);
    if (String(raw).trim() === "") error = "Hãy nhập " + name + ".";
    else if (isNaN(v)) error = "Hãy nhập một số (ví dụ: " + example + ").";
    else if (v <= 0) error = name.charAt(0).toUpperCase() + name.slice(1) + " phải lớn hơn 0.";
    return { ok: !error, error: error, value: error ? null : v };
  }

  function validateG(raw) { return validatePositive(raw, "môđun đàn hồi trượt G", "8000"); }
  function validateAllowTheta(raw) { return validatePositive(raw, "góc xoắn tỷ đối cho phép [θ]", "0,1 hoặc 0,25"); }

  // Số rất nhỏ: n chữ số có nghĩa; |x| < 0,001 viết dạng a·10⁻ⁿ (như giáo trình: −5,5·10⁻⁴ rad)
  var SUP = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  /* Rà soát 23/12 (quy tắc hiển thị số): không truyền n thì |x| ≥ 0,1 ghi 4 chữ số có nghĩa nhưng tối đa 3 chữ số thập phân,
   * |x| < 0,1 ghi 3 chữ số có nghĩa (0,0173), |x| < 0,001 ghi a·10⁻ⁿ. Truyền n khi cần thêm chữ số để phân biệt hai số.
   * Sửa 25/12 (thầy chọn): số cần quá 4 chữ số thập phân cũng ghi a·10⁻ⁿ (0,00223 → 2,23·10⁻³). */
  function fmtSig(x, n) {
    if (x === 0 || Math.abs(x) < 1e-15) return "0";
    if (!n) {
      var ax = Math.abs(x);
      if (ax < 0.1) n = 3;
      else {
        var r4 = Number(ax.toPrecision(4));
        if ((String(r4).split(".")[1] || "").length > 3) r4 = Math.round(ax * 1000) / 1000;
        return (x < 0 ? "−" : "") + String(r4).replace(".", ",");
      }
    }
    var sign = x < 0 ? "−" : "";
    var a = Math.abs(x);
    // Sửa 25/12 (thầy chọn "−1,25·10⁻³"): số cần quá 4 chữ số thập phân (0,00125) cũng viết dạng a·10⁻ⁿ
    var sThuong = String(Number(a.toPrecision(n)));
    if (a < 1e-3 || /e/.test(sThuong) && a < 1 || (sThuong.split(".")[1] || "").length > 4) {
      var e = Math.floor(Math.log10(a));
      var m = a / Math.pow(10, e);
      var ms = Number(m.toPrecision(n));
      if (ms >= 10) { ms = ms / 10; e += 1; }
      var mt = String(Number(ms.toPrecision(n))).replace(".", ",");
      return sign + mt + "·10" + String(e).split("").map(function (ch) { return SUP[ch]; }).join("");
    }
    var s = String(Number(a.toPrecision(n)));
    if (/e/.test(s)) s = a.toFixed(0);
    return sign + s.replace(".", ",");
  }

  function fmtSigPair(a, b) {
    if (sameNum(a, b) || fmtSig(a) !== fmtSig(b)) return { a: fmtSig(a), b: fmtSig(b), sig: 0, extra: false };
    var n = 4;
    while (n < 15 && fmtSig(a, n) === fmtSig(b, n)) n++;
    return { a: fmtSig(a, n), b: fmtSig(b, n), sig: n, extra: true };
  }

  function dirWord(phi) {
    return phi > 1e-15 ? "theo chiều kim đồng hồ" : phi < -1e-15 ? "ngược chiều kim đồng hồ" : "không xoay";
  }

  // r: kết quả computeTau; G (kN/cm²)
  function computeTwist(r, G) {
    var rows = r.rows.map(function (q) {
      var lcm = (q.x1 - q.x0) * 100;
      var GJ = G * q.J;
      var phi = q.MzCm * lcm / GJ;
      var thetaCm = q.MzCm / GJ;
      var Jpi = q.Jpi;
      return { index: q.index, name: q.name, Mz: q.Mz, MzCm: q.MzCm, lcm: lcm, kind: q.kind, D: q.D, d: q.d, eta: q.eta,
        J: q.J, Jpi: Jpi, GJ: GJ, phi: phi, phiPi: q.MzCm * lcm / (G * Jpi),
        theta: thetaCm * 100, thetaDeg: thetaCm * 100 * DEG, thetaPi: q.MzCm / (G * Jpi) * 100 };
    });
    var phiTotal = rows.reduce(function (s, q) { return s + q.phi; }, 0);
    var phiTotalPi = rows.reduce(function (s, q) { return s + q.phiPi; }, 0);
    var thetaMax = rows.reduce(function (m, q) { return Math.max(m, Math.abs(q.theta)); }, 0);
    var thetaMaxPi = rows.reduce(function (m, q) { return Math.max(m, Math.abs(q.thetaPi)); }, 0);
    var danger = thetaMax > 1e-15 ? rows.filter(function (q) { return near(Math.abs(q.theta), thetaMax); }).map(function (q) { return q.index; }) : [];
    var pts = r.points;
    return { G: G, rows: rows, phiTotal: phiTotal, phiTotalPi: phiTotalPi, thetaMax: thetaMax, thetaMaxPi: thetaMaxPi,
      danger: danger, freeName: pts[0].name, fixedName: pts[pts.length - 1].name };
  }

  // unit: "radm" (rad/m) hoặc "degm" (độ/m)
  function checkStiff(t, allow, unit) {
    var f = unit === "degm" ? DEG : 1;
    var maxV = t.thetaMax * f;
    var apx = t.thetaMaxPi * f;
    var ok = leqLimit(maxV, allow);
    var okPi = leqLimit(apx, allow);
    var shown = fmtSigPair(maxV, allow);
    var shownA = fmtSigPair(apx, allow);
    return { unit: unit, unitText: unit === "degm" ? "độ/m" : "rad/m", maxV: maxV, allow: allow, ok: ok, sign: ok ? "≤" : ">",
      maxText: shown.a, allowText: shown.b, extra: shown.extra,
      danger: t.danger.map(function (i) { return t.rows[i]; }),
      piV: apx, okPi: okPi, piText: fmtSig(apx, Math.max(shown.sig, shownA.sig)), piAllowText: fmtSig(allow, Math.max(shown.sig, shownA.sig)), piSign: okPi ? "≤" : ">",
      cmpText: fmtSig(maxV, Math.max(shown.sig, shownA.sig)),
      differs: ok !== okPi, hollow: t.rows.some(function (q) { return q.kind === "rong"; }) };
  }

  // Hình nhỏ: mặt cắt đầu tự do và mũi tên chiều xoay (chỉ minh họa cho câu chữ "theo/ngược chiều kim đồng hồ")
  function twistIcon(phi) {
    if (Math.abs(phi) < 1e-15) {
      return "<svg class=\"twist-icon\" viewBox=\"0 0 64 64\" aria-hidden=\"true\"><circle cx=\"32\" cy=\"32\" r=\"20\" class=\"tw-face\"/>" +
        "<circle cx=\"32\" cy=\"32\" r=\"2.5\" class=\"tw-dot\"/></svg>";
    }
    var cw = phi > 0;
    // Cung 270° quanh tâm, đầu mũi tên ở cuối cung
    var p = cw ? "M32 6 A26 26 0 1 1 6 32" : "M32 6 A26 26 0 1 0 58 32";
    var head = cw ? "M6 22 L0 33 L12 33 Z" : "M58 22 L52 33 L64 33 Z";
    return "<svg class=\"twist-icon " + (cw ? "is-cw" : "is-ccw") + "\" viewBox=\"0 0 64 64\" aria-hidden=\"true\">" +
      "<circle cx=\"32\" cy=\"32\" r=\"16\" class=\"tw-face\"/><circle cx=\"32\" cy=\"32\" r=\"2.5\" class=\"tw-dot\"/>" +
      "<path d=\"" + p + "\" class=\"tw-arc\"/><path d=\"" + head + "\" class=\"tw-head\"/></svg>";
  }

  function phiDegText(phi) {
    return fmtSig(phi * DEG, 4) + "°";
  }

  function twistResult(t) {
    return "<div class=\"twist-result\" role=\"status\">" + twistIcon(t.phiTotal) +
      "<div><p class=\"twist-main\">Góc xoắn tuyệt đối tại mặt cắt " + t.freeName + " (đầu tự do, so với ngàm " + t.fixedName + "):</p>" +
      "<p class=\"twist-value\">φ<sub>" + t.freeName + "</sub> = " + fmtSig(t.phiTotal) + " rad ≈ " + phiDegText(t.phiTotal) + "</p>" +
      "<p class=\"twist-dir\">" + (Math.abs(t.phiTotal) < 1e-15 ? "Mặt cắt " + t.freeName + " không xoay so với ngàm."
        : "Mặt cắt " + t.freeName + " xoắn một góc " + fmtSig(Math.abs(t.phiTotal)) + " rad <strong class=\"" + (t.phiTotal > 0 ? "dir-cw" : "dir-ccw") + "\">" + dirWord(t.phiTotal) + "</strong>.") + "</p></div></div>";
  }

  function stiffVerdict(c) {
    return "Theo công thức giáo trình (" + jrName(c, false) + "): trục " + (c.ok ? "thỏa" : "không thỏa") + " điều kiện cứng.";
  }

  function stiffCompare(c) {
    return "<p class=\"strength-compare\">" + THMAX + " = " + c.maxText + " " + c.sign + " " + ALLOW_TH + " = " + c.allowText + " " + c.unitText + "</p>" +
      (c.differs ? "" : "<p class=\"field-note\">Đối chiếu công thức chính xác " + jrName(c, true) + ": " + THMAX + " = " + c.piText + " " + c.unitText + ", cùng kết luận.</p>") +
      (c.extra ? "<p class=\"field-note\">Hai số rất gần nhau nên hiển thị thêm chữ số để thấy rõ sự khác biệt. " +
        "Kết luận dựa trên giá trị tính đầy đủ, không dựa trên số đã làm tròn.</p>" : "");
  }

  function stiffMeter(c) {
    return tauMeter({ maxTau: c.maxV, allow: c.allow, ok: c.ok, maxText: c.maxText, allowText: c.allowText })
      .replace(TMAX, THMAX).replace(ALLOW_T, ALLOW_TH);
  }

  function stiffResult(c) {
    var dn = c.danger.length
      ? c.danger.map(function (q) { return "<strong>" + q.name + "</strong>"; }).join(", ")
      : "không có (mọi đoạn đều có " + TH + " = 0)";
    if (c.differs) {
      return warnCard({ what: "cứng", obj: "trục", qty: THMAX, vA: c.maxV, vP: c.piV,
        apx: { formula: jrName(c, false), value: THMAX + " = " + c.cmpText + " " + c.sign + " " + ALLOW_TH + " = " + c.piAllowText + " " + c.unitText, ok: c.ok },
        pi: { formula: jrName(c, true), value: THMAX + " = " + c.piText + " " + c.piSign + " " + ALLOW_TH + " = " + c.piAllowText + " " + c.unitText, ok: c.okPi },
        lines: "<p class=\"strength-line\">Đoạn có |" + TH + "| lớn nhất: " + dn + "</p>" +
          "<p class=\"field-note\">Kết luận dựa trên giá trị tính đầy đủ, không dựa trên số đã làm tròn.</p>" });
    }
    var approx = c.differs ? formulaCompare([
      { label: "Giáo trình", formula: jrName(c, false), value: THMAX + " = " + c.cmpText + " " + c.sign + " " + c.piAllowText + " " + c.unitText, ok: c.ok },
      { label: "Đối chiếu", formula: jrName(c, true), value: THMAX + " = " + c.piText + " " + c.piSign + " " + c.piAllowText + " " + c.unitText, ok: c.okPi }
    ], THMAX) : "";
    return "<div class=\"strength-result tau-check " + (c.ok ? "is-ok" : "is-fail") + "\" role=\"status\">" +
      "<div class=\"tau-check-head\"><span class=\"tau-check-icon\" aria-hidden=\"true\">" + (c.ok ? "✔" : "✘") + "</span>" +
      "<p class=\"strength-verdict tau-verdict\">" + stiffVerdict(c) + "</p></div>" +
      "<p class=\"strength-line\">Đoạn có |" + TH + "| lớn nhất: " + dn + "</p>" +
      "<p class=\"strength-line\">" + THMAX + " = <strong>" + c.maxText + "</strong> " + c.unitText + "; " + ALLOW_TH + " = <strong>" + c.allowText + "</strong> " + c.unitText + "</p>" +
      stiffCompare(c) + stiffMeter(c) + "</div>" + approx;
  }

  // "Hướng dẫn tôi tính góc xoắn" (4 bước)
  function twistSteps(t) {
    var list = function (fn) { return "<ul class=\"guide-list\">" + t.rows.map(function (q) { return "<li>" + fn(q) + "</li>"; }).join("") + "</ul>"; };
    var nm = function (q) { return "Đoạn <strong>" + q.name + "</strong>"; };
    var sum = t.rows.map(function (q) { return "(" + fmtSig(q.phi) + ")"; }).join(" + ");
    return [
      { title: "Đổi đơn vị cho thống nhất",
        html: "<p>" + MZ + " đổi sang <strong>kN·cm</strong> (1 kN·m = 100 kN·cm), chiều dài đoạn đổi sang <strong>cm</strong> (1 m = 100 cm), " +
          "G (kN/cm²), " + JR + " (cm⁴).</p>" +
          list(function (q) { return nm(q) + ": " + MZ + " = " + fmtS(q.MzCm) + " kN·cm; l = " + fmt(q.lcm) + " cm; " + JR + " ≈ 0,1D⁴" + (q.kind === "rong" ? "(1 − η⁴)" : "") + " = " + fmt3(q.J) + " cm⁴"; }) +
          "<p>G = " + fmt(t.G) + " kN/cm².</p>" },
      { title: "Tính góc xoắn từng đoạn φ = " + MZ + "·l / (G·" + JR + ")",
        html: "<p><strong>Giữ nguyên dấu của " + MZ + "</strong> (giáo trình nhắc: phải chú ý dấu của " + MZ + " và tiết diện của từng đoạn).</p>" +
          list(function (q) {
            return nm(q) + ": φ = " + fmtS(q.MzCm) + " · " + fmt(q.lcm) + " / (" + fmt(t.G) + " · " + fmt3(q.J) + ") = <strong>" + fmtSig(q.phi) + " rad</strong>" +
              (q.Mz !== 0 ? " <span class=\"approx\">(chính xác có π: " + fmtSig(q.phiPi) + " rad)</span>" : "");
          }) },
      { title: "Cộng góc xoắn các đoạn",
        html: "<p>Góc xoắn tại mặt cắt " + t.freeName + " (đầu tự do) so với ngàm " + t.fixedName + " bằng tổng góc xoắn của các đoạn từ " + t.freeName + " đến " + t.fixedName + ":</p>" +
          "<p class=\"formula\">φ<sub>" + t.freeName + "</sub> = " + sum + " ≈ " + fmtSig(t.phiTotal) + " rad</p>" +
          "<p class=\"approx\">Tham khảo – tính chính xác có π: φ<sub>" + t.freeName + "</sub> = " + fmtSig(t.phiTotalPi) + " rad.</p>" },
      { title: "Đọc chiều xoay và đổi sang độ",
        html: "<p>Cách ghi của giáo trình: φ <strong>dương</strong> → xoắn <strong>theo chiều kim đồng hồ</strong>; φ <strong>âm</strong> → xoắn <strong>ngược chiều kim đồng hồ</strong>.</p>" +
          "<p>Đổi sang độ: nhân với 180°/π ≈ 57,3.</p>" + twistResult(t) }
    ];
  }

  // "Hướng dẫn tôi kiểm tra cứng" (4 bước)
  function stiffSteps(t, c) {
    var list = function (fn) { return "<ul class=\"guide-list\">" + t.rows.map(function (q) { return "<li>" + fn(q) + "</li>"; }).join("") + "</ul>"; };
    var isMax = function (q) { return t.danger.indexOf(q.index) >= 0; };
    var deg = c.unit === "degm";
    var val = function (q) { return deg ? q.thetaDeg : q.theta; };
    return [
      { title: "Tính " + TH + " = " + MZ + " / (G·" + JR + ") cho từng đoạn",
        html: "<p>" + TH + " tính ra rad/cm; nhân 100 để ra <strong>rad/m</strong>" + (deg ? ", rồi nhân 180/π để ra <strong>độ/m</strong>" : "") + ".</p>" +
          list(function (q) {
            return "Đoạn <strong>" + q.name + "</strong>: " + TH + " = " + fmtS(q.MzCm) + " / (" + fmt(t.G) + " · " + fmt3(q.J) + ") × 100 = <strong>" +
              fmtSig(q.theta) + " rad/m</strong>" + (deg ? " = <strong>" + fmtSig(q.thetaDeg) + " độ/m</strong>" : "");
          }) },
      { title: "Tìm |" + TH + "| lớn nhất",
        html: "<p>Khi kiểm tra cứng, bỏ dấu: dùng |" + TH + "|.</p>" +
          list(function (q) { return "Đoạn <strong>" + q.name + "</strong>: |" + TH + "| = " + fmtSig(Math.abs(val(q))) + " " + c.unitText + (isMax(q) ? " <span class=\"danger-tag\">lớn nhất</span>" : ""); }) +
          "<p><strong>" + THMAX + " = " + c.maxText + " " + c.unitText + "</strong>.</p>" +
          "<p class=\"field-note\">Trục bậc: đoạn có |" + MZ + "| lớn nhất chưa chắc có " + TH + " lớn nhất, vì " + JR + " của từng đoạn khác nhau.</p>" },
      { title: "So sánh " + THMAX + " với " + ALLOW_TH + " (cùng đơn vị " + c.unitText + ")",
        html: stiffCompare(c) +
          "<p class=\"approx\">Đối chiếu – tính chính xác (" + jrName(c, true) + "): " + THMAX + " = " + c.piText + " " + c.unitText + " " + c.piSign + " " + c.piAllowText + ".</p>" },
      { title: "Kết luận",
        html: stiffResult(c) + "<p class=\"field-note\">Điều kiện cứng: " + THMAX + " = |" + MZ + "| / (G·" + JR + ") ≤ " + ALLOW_TH +
          ". Nếu " + THMAX + " = " + ALLOW_TH + " thì trục vẫn thỏa điều kiện cứng.</p>" }
    ];
  }

  /* ===================== Đơn vị theo giáo trình, chọn kích thước, tải trọng cho phép (docs/05 mục C.5) =====================
   * Giáo trình mục 8.3.1.1–8.3.1.2: Mz ≤ [τ]·Wo; D ≥ ∛(Mz / (0,2(1 − η⁴)[τ])); Mz ≤ [θ]·G·Jρ; D ≥ ⁴√(Mz / (0,1·G·(1 − η⁴)·[θ])).
   * Website tính theo công thức của giáo trình (0,2D³, 0,1D⁴), kèm giá trị chính xác có π để tham khảo.
   * Đơn vị nhập được chọn như giáo trình rồi đổi về kN, cm trước khi tính: 1 kN·m = 1000 N·m; 1 cm = 10 mm;
   * 1 kN/cm² = 10 MPa = 10⁷ N/m²; [θ]: rad/m hoặc độ/m (đổi sang rad/cm khi tính).
   */
  var UNIT_M = { kNm: { t: "kN·m", f: 1 }, Nm: { t: "N·m", f: 0.001 } };
  var UNIT_D = { cm: { t: "cm", f: 1 }, mm: { t: "mm", f: 0.1 } };
  var UNIT_S = { kNcm2: { t: "kN/cm²", f: 1 }, MPa: { t: "MPa (N/mm²)", f: 0.1 }, Nm2: { t: "N/m²", f: 1e-7 } };

  // Đổi chuỗi số nhập theo đơn vị đã chọn sang đơn vị chuẩn; giữ nguyên chuỗi nếu không đọc được (để báo lỗi như cũ)
  function toBase(raw, factor) {
    var v = parseNum(raw);
    if (isNaN(v) || factor === 1) return raw;
    // Sửa 24/12 chiều: 87 mm × 0,1 = 8.700000000000001 (17 ký tự) bị bước "Số quá lớn" từ chối nhầm; làm tròn 12 chữ số có nghĩa
    // (số người dùng gõ quá 15 ký tự hoặc quá 10⁹ đã trả NaN ở parseNum nên vẫn bị từ chối như cũ)
    return String(Number((v * factor).toPrecision(12)));
  }

  function unitOptions(map, sel) {
    return Object.keys(map).map(function (k) { return "<option value=\"" + k + "\"" + (k === sel ? " selected" : "") + ">" + map[k].t + "</option>"; }).join("");
  }

  // [θ] (rad/m hoặc độ/m) → rad/cm
  function thetaPerCm(val, unit) { return (unit === "degm" ? val / DEG : val) / 100; }

  // |Mz|max (kN·m) của bài toán
  function mzMax(res) { return res.segments.reduce(function (m, sg) { return Math.max(m, Math.abs(sg.m)); }, 0); }

  // Chọn đường kính theo điều kiện bền: Wo ≥ |Mz|/[τ]
  function chooseDTau(MzkNm, allowTau, eta) {
    var k = 1 - Math.pow(eta, 4), M = MzkNm * 100;
    var D = Math.cbrt(M / (0.2 * k * allowTau));
    var Dp = Math.cbrt(16 * M / (Math.PI * k * allowTau));
    return { D: D, Dpi: Dp, d: D * eta, dPi: Dp * eta, Wmin: M / allowTau, M: M, eta: eta };
  }

  // Chọn đường kính theo điều kiện cứng: Jρ ≥ |Mz|/(G·[θ]) ([θ] tính bằng rad/cm)
  function chooseDTheta(MzkNm, G, thCm, eta) {
    var k = 1 - Math.pow(eta, 4), M = MzkNm * 100;
    var D = Math.pow(M / (0.1 * G * k * thCm), 0.25);
    var Dp = Math.pow(32 * M / (Math.PI * G * k * thCm), 0.25);
    return { D: D, Dpi: Dp, d: D * eta, dPi: Dp * eta, Jmin: M / (G * thCm), M: M, eta: eta };
  }

  // Tải trọng cho phép từng đoạn: [Mz] = [τ]·Wo (bền), [Mz] = [θ]·G·Jρ (cứng), đơn vị kN·m
  function allowLoads(r, allowTau, G, thCm) {
    return r.rows.map(function (q) {
      var b = allowTau ? allowTau * q.W / 100 : null;
      var c = G && thCm ? thCm * G * q.J / 100 : null;
      var lim = b !== null && c !== null ? Math.min(b, c) : b !== null ? b : c;
      // D6: cùng giới hạn nhưng tính bằng công thức có π (W_o = πD³/16, J_ρ = πD⁴/32), để phát hiện khác kết luận
      var bp = allowTau && q.Wpi ? allowTau * q.Wpi / 100 : null;
      var cp = G && thCm && q.Jpi ? thCm * G * q.Jpi / 100 : null;
      var limPi = bp !== null && cp !== null ? Math.min(bp, cp) : bp !== null ? bp : cp;
      return { name: q.name, Mz: q.Mz, ben: b, cung: c, lim: lim, ok: lim === null ? null : leqLimit(Math.abs(q.Mz), lim),
        limPi: limPi, okPi: limPi === null ? null : leqLimit(Math.abs(q.Mz), limPi) };
    });
  }

  /* Rà soát 23/12 (việc 2, đã duyệt): đường kính chọn = giá trị tính được làm tròn LÊN theo bước 0,1 cm; d = η·D.
   * So sánh với công thức có π gấp vào "Mở rộng (không bắt buộc)", lời trung tính. Công thức và đáp số không đổi. */
  var STEP = 0.1;
  function upStep(x) { return Math.round(Math.ceil(clean(x) / STEP - 1e-6) * STEP * 1000) / 1000; }
  function geoD(D, eta, kind, pi) {
    var k = 1 - Math.pow(eta, 4);
    return kind === "ben" ? (pi ? Math.PI * Math.pow(D, 3) / 16 : 0.2 * Math.pow(D, 3)) * k : (pi ? Math.PI * Math.pow(D, 4) / 32 : 0.1 * Math.pow(D, 4)) * k;
  }
  function pickD(o, kind) {
    var need = kind === "ben" ? o.Wmin : o.Jmin, D = upStep(o.D);
    while (!leqLimit(need, geoD(D, o.eta, kind, false))) D = Math.round((D + STEP) * 1000) / 1000;
    return D;
  }
  function piMore(o, kind, D) {
    var hollow = o.eta > 0, need = kind === "ben" ? o.Wmin : o.Jmin, v = geoD(D, o.eta, kind, true), ok = leqLimit(need, v);
    var nm = kind === "ben" ? WO : JR, unit = kind === "ben" ? "cm³" : "cm⁴";
    var f = kind === "ben" ? WO + " = πD³/16" : JR + " = πD⁴/32";
    return "<details class=\"size-more\"><summary>Mở rộng (không bắt buộc)</summary>" +
      "<p>Nếu dùng công thức có π (" + f + (hollow ? " · (1 − η⁴)" : "") + "): D ≥ " + fmtUp(o.Dpi) + " cm. Với D = " + fmt(D) + " cm: " + nm + " ≈ " + fmt3(v) + " " + unit + " " +
      (ok ? "≥" : "&lt;") + " " + fmt3(need) + " " + unit + " cần có.</p>" +
      "<p>Bài tập kết luận theo công thức của giáo trình (" + (kind === "ben" ? WO + " ≈ 0,2D³" : JR + " ≈ 0,1D⁴") + "). Khi thiết kế thật, đường kính sát giới hạn cần chọn lớn hơn rồi kiểm tra lại.</p></details>";
  }

  /* Tải trọng cho phép: đoạn nào đạt theo giáo trình nhưng không đạt theo công thức có π thì ghi trong "Mở rộng" */
  function loadWarn(rows) {
    var bad = rows.filter(function (q) { return q.ok === true && q.okPi === false; });
    if (!bad.length) return "";
    return "<details class=\"size-more\"><summary>Mở rộng (không bắt buộc)</summary>" +
      bad.map(function (q) {
        return "<p>Đoạn " + q.name + ": theo giáo trình |" + MZ + "| = " + fmt(Math.abs(q.Mz)) + " ≤ [" + MZ + "] ≈ " + fmt3(q.lim) + " kN·m; theo công thức có π [" + MZ + "] ≈ " + fmt3(q.limPi) + " kN·m.</p>";
      }).join("") +
      "<p>Giáo trình lấy " + WO + " ≈ 0,2D³, " + JR + " ≈ 0,1D⁴, lớn hơn công thức có π khoảng 1,9 %. Bài tập kết luận theo giáo trình; khi thiết kế thật, tải sát giới hạn cần kiểm tra lại.</p></details>";
  }

  function zeroMz(o) {
    return o.M > 1e-9 ? "" : "<p>|" + MZ + "|<sub>max</sub> = 0: các mômen ngoài tự triệt tiêu, trục không bị xoắn trong mô hình này.</p>" +
      "<p class=\"field-note\">Điều kiện bền và điều kiện cứng đúng với mọi đường kính, nên không chọn được kích thước theo các điều kiện này.</p>";
  }
  function designTextTau(o, allowTau) {
    if (zeroMz(o)) return zeroMz(o);
    var hollow = o.eta > 0, D = pickD(o, "ben"), W = geoD(D, o.eta, "ben", false);
    return "<p class=\"size-pick\">Chọn: <strong>D = " + fmt(D) + " cm" + (hollow ? ", d = " + fmt(o.eta) + "·D ≈ " + fmt3(o.eta * D) + " cm" : "") + "</strong></p>" +
      "<p>|" + MZ + "|<sub>max</sub> = " + fmt(o.M / 100) + " kN·m = " + fmt(o.M) + " kN·cm; [τ] = " + fmt(allowTau) + " kN/cm² ⇒ " + WO + " ≥ |" + MZ + "|<sub>max</sub>/[τ] ≈ " + fmt3(o.Wmin) + " cm³.</p>" +
      "<p>" + (hollow ? "Tròn rỗng η = " + fmt(o.eta) + ": 0,2D³(1 − η⁴) ≥ " + WO : "Tròn đặc: 0,2D³ ≥ " + WO) + " (giáo trình) ⇒ D ≥ ∛(|" + MZ + "|<sub>max</sub> / (0,2" + (hollow ? "(1 − η⁴)" : "") +
      "[τ])) ≈ " + fmt3(o.D) + " cm. Làm tròn lên theo bước 0,1 cm: D = " + fmt(D) + " cm.</p>" +
      "<p>Kiểm tra: " + WO + " ≈ " + fmt3(W) + " cm³ → τ<sub>max</sub> = " + fmt(o.M) + " / " + fmt3(W) + " ≈ " + fmt3(o.M / W) + " kN/cm² ≤ [τ] = " + fmt(allowTau) + " kN/cm² → thỏa.</p>" +
      piMore(o, "ben", D);
  }

  function designTextTheta(o, G, thVal, thUnit) {
    if (zeroMz(o)) return zeroMz(o);
    var hollow = o.eta > 0, D = pickD(o, "cung");
    return "<p class=\"size-pick\">Chọn: <strong>D = " + fmt(D) + " cm" + (hollow ? ", d = " + fmt(o.eta) + "·D ≈ " + fmt3(o.eta * D) + " cm" : "") + "</strong></p>" +
      "<p>[θ] = " + fmt(thVal) + " " + (thUnit === "degm" ? "độ/m" : "rad/m") + " = " + fmtSig(thetaPerCm(thVal, thUnit)) + " rad/cm; G = " + fmt(G) + " kN/cm² ⇒ " + JR + " ≥ |" + MZ +
      "|<sub>max</sub>/(G·[θ]) ≈ " + fmt3(o.Jmin) + " cm⁴.</p>" +
      "<p>" + (hollow ? "Tròn rỗng η = " + fmt(o.eta) + ": 0,1D⁴(1 − η⁴) ≥ " + JR : "Tròn đặc: 0,1D⁴ ≥ " + JR) + " (giáo trình) ⇒ D ≥ ⁴√(|" + MZ + "|<sub>max</sub> / (0,1·G" + (hollow ? "(1 − η⁴)" : "") +
      "[θ])) ≈ " + fmt3(o.D) + " cm. Làm tròn lên theo bước 0,1 cm: D = " + fmt(D) + " cm.</p>" +
      piMore(o, "cung", D);
  }

  /* ===================== Công suất – tốc độ quay – mômen xoắn (giáo trình mục 8.3.1.1) =====================
   * m = 9,55·N/n. Đơn vị do giảng viên xác nhận (15/12/2026): N (kW), n (vòng/phút) → m (kN·m); tương đương m = 9550·N/n (N·m).
   */
  function powerToMoment(N, n) {
    var kNm = 9.55 * N / n;
    return { kNm: kNm, Nm: kNm * 1000 };
  }

  function validatePower(rawN, rawn) {
    var e = { N: "", n: "" };
    var N = parseNum(rawN), n = parseNum(rawn);
    if (String(rawN).trim() === "") e.N = "Hãy nhập công suất N.";
    else if (isNaN(N)) e.N = "Hãy nhập một số (ví dụ: 15 hoặc 7,5).";
    else if (N <= 0) e.N = "Công suất N phải lớn hơn 0.";
    if (String(rawn).trim() === "") e.n = "Hãy nhập tốc độ quay n.";
    else if (isNaN(n)) e.n = "Hãy nhập một số (ví dụ: 1450).";
    else if (n <= 0) e.n = "Tốc độ quay n phải lớn hơn 0.";
    return { ok: !e.N && !e.n, errors: e, N: N, n: n };
  }

  /* ===================== Kiểm tra dữ liệu ===================== */

  function validate(raw) {
    var errors = { L: "", moments: raw.moments.map(function () { return { x: "", M: "", sign: "" }; }), general: "" };
    var notNumber = "Hãy nhập một số (ví dụ: 6 hoặc 2,5).";
    var bad = false;
    var L = parseNum(raw.L);
    var validL = !isNaN(L) && L > 0;

    if (isNaN(L)) { errors.L = notNumber; bad = true; }
    else if (L <= 0) { errors.L = "Chiều dài trục L phải lớn hơn 0."; bad = true; }

    if (!raw.moments.length) { errors.general = "Cần ít nhất một mômen xoắn ngoài."; bad = true; }
    if (raw.moments.length > MAX_MOMENTS) { errors.general = "Công cụ này nhận tối đa " + MAX_MOMENTS + " mômen."; bad = true; }

    var moments = raw.moments.map(function (r, i) {
      var e = errors.moments[i];
      var x = parseNum(r.x);
      var M = parseNum(r.M);
      if (isNaN(x)) e.x = notNumber;
      else if (!validL) e.x = "Hãy nhập chiều dài L hợp lệ trước.";
      else if (validL && Math.abs(x - L) <= EPS) e.x = "Mômen ở đầu phải là mômen phản lực tại ngàm: website tự tính, em không cần nhập. Kiểm tra lại: tổng các mômen phải bằng 0.";
      else if (x < -EPS || x >= L - EPS) e.x = "Vị trí phải nằm trong thanh: 0 ≤ x < L = " + fmt(L) + " m.";
      if (isNaN(M)) e.M = notNumber;
      else if (M <= 0) e.M = "Trị số mômen phải lớn hơn 0.";
      if (r.sign !== "pos" && r.sign !== "neg") e.sign = "Hãy chọn rõ dấu (+) hoặc (−).";
      if (e.x || e.M || e.sign) bad = true;
      return { name: mName(i + 1), x: Math.max(0, x), M: M, sign: r.sign === "pos" ? 1 : -1 };
    });

    if (bad) return { ok: false, errors: errors };
    return { ok: true, errors: errors, model: { L: L, moments: moments } };
  }

  /* ===================== Đo chữ và xếp nhãn ===================== */

  // Chữ trên hình hiển thị theo kiểu TikZ (js/tikz-ve.js): chữ toán KaTeX, tiếng Việt font trang.
  // Cỡ chữ ở đây phải trùng cỡ chữ trong css/theme.css (.nz-t: 14px; .nz-dim, .nz-cap, .mz-lab-sm: 13px).
  var FONT_FAMILY = "KaTeX_Main, \"Be Vietnam Pro\", serif";
  var F_MAIN = "400 14px " + FONT_FAMILY;
  var F_SMALL = "400 13px " + FONT_FAMILY;
  var measureCtx = null;

  // Đo đúng như khi hiển thị (mỗi đoạn chữ một font) để thuật toán xếp nhãn không bị lệch
  var V_FULL = false;   // hình thu nhỏ trên điện thoại hẹp (.is-narrow): chữ tiếng Việt (tz-v) hiện và đo bằng cỡ chữ toán
  function textWidth(str, font) {
    if (typeof window !== "undefined" && window.TikzVe) return window.TikzVe.measure(str, window.TikzVe.pxOf(font), V_FULL ? 1 : undefined);
    if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d");
    measureCtx.font = font;
    return measureCtx.measureText(str).width;
  }

  /* Xếp nhãn vào các hàng để không chồng nhau.
   * item: { left, right, px (vị trí đường dẫn, có thể không có), minRow, key (thứ tự xếp, mặc định = left) }.
   * Xếp theo key để khi phải chồng nhiều hàng, nhãn vẫn theo thứ tự từ trái sang phải.
   * Nhãn ở hàng thấp không che đường dẫn của nhãn hàng cao và ngược lại; nếu không xếp được
   * sau 5 hàng thì chỉ còn tránh chồng chữ (vòng lặp luôn dừng).
   */
  function assignRows(items, gap) {
    var placed = [];
    var rows = 0;
    function key(it) { return it.key !== undefined ? it.key : it.left; }
    items.slice().sort(function (a, b) { return key(a) - key(b); }).forEach(function (it) {
      var r0 = it.minRow || 0;
      var r = r0;
      var strict = true;
      for (;;) {
        var ok = placed.every(function (q) {
          if (q.row === r) return it.right + gap <= q.left || it.left - gap >= q.right;
          if (!strict) return true;
          if (q.row > r && q.px !== undefined) return q.px < it.left - gap || q.px > it.right + gap;
          if (q.row < r && it.px !== undefined) return it.px < q.left - gap || it.px > q.right + gap;
          return true;
        });
        if (ok) break;
        r++;
        if (strict && r > r0 + 5) { strict = false; r = r0; }
      }
      it.row = r;
      placed.push(it);
      rows = Math.max(rows, r + 1);
    });
    return rows;
  }

  /* ===================== Vẽ SVG ===================== */

  var SVG_NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, parent) {
    var node = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(node);
    return node;
  }

  function text(parent, x, y, str, cls, anchor) {
    var t = el("text", { x: x, y: y, "class": cls }, parent);
    if (anchor) t.setAttribute("text-anchor", anchor);
    t.textContent = str;
    return t;
  }

  // Chữ "Mz" có chỉ số dưới
  function textMz(parent, x, y, before, after, cls, anchor) {
    var t = el("text", { x: x, y: y, "class": cls }, parent);
    if (anchor) t.setAttribute("text-anchor", anchor);
    el("tspan", {}, t).textContent = before + "M";
    el("tspan", { dy: 4, "class": "nz-sub" }, t).textContent = "z";
    el("tspan", { dy: -4 }, t).textContent = after;
    return t;
  }

  /* view = {
   *   W        – bề rộng viewBox
   *   diagram  – có vẽ khu vực biểu đồ hay không
   *   upto     – số mảnh (pieces) đã vẽ
   *   labels   – ghi giá trị Mz cho các đoạn đã vẽ
   *   signs    – kí hiệu ⊕/⊖ trong vùng biểu đồ
   *   dir      – hiện mũi tên "chiều vẽ"
   *   hl       – { free, moments, start, jump, segs, close, signs }
   *   student  – mảng Mz sinh viên nhập (chế độ tự vẽ), có thể chứa null
   *   wrong    – mảng boolean đoạn sai sau khi kiểm tra
   *   points   – các điểm A, B, C… (specialPoints)
   *   badgeSegs – [{ x0, x1, name, wrong }] ghi tên đoạn dưới biểu đồ
   * }
   */
  function draw(svg, res, view) {
    var out = drawFigure(svg, res, view);
    if (typeof window !== "undefined" && window.TikzVe) window.TikzVe.typeset(svg);
    return out;
  }

  // Đường kích thước giữa a và b (đoạn quá ngắn thì bỏ đầu mũi tên cho khỏi chồng nhau)
  function dimLine(parent, a, b, y) {
    var attrs = { x1: a, y1: y, x2: b, y2: y, "class": "dim-line" };
    if (b - a >= 16) { attrs["marker-start"] = "url(#tz-dim)"; attrs["marker-end"] = "url(#tz-dim)"; }
    return el("line", attrs, parent);
  }

  function drawFigure(svg, res, view) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = view.W;
    // Sửa 24/12 chiều: hình bị thu dưới 80 % (màn ≈ 320 px) thì chữ tiếng Việt bằng cỡ chữ toán, để trên màn không nhỏ hơn 9,5 px
    var shown = svg.getBoundingClientRect ? svg.getBoundingClientRect().width : 0;
    V_FULL = !view.compact && shown > 0 && shown < W * 0.8;
    if (svg.classList) svg.classList.toggle("is-narrow", V_FULL);
    var X0 = 64;
    var X1 = W - 54;
    var L = res.L;
    var sc = (X1 - X0) / L;
    function X(x) { return X0 + x * sc; }
    var hl = view.hl || {};

    /* ----- Mômen xoắn ngoại lực: vẽ theo macro \torque của tập bài giảng -----
     * Tại vị trí đặt mômen: một vòng elip quanh trục (nửa sau nét đứt, nửa trước có đầu mũi tên) và đường gióng
     * thẳng đứng từ nhãn xuống trục.
     *   (+): đầu mũi tên ở phía trên (mặt trước đi lên); (−): đầu mũi tên ở phía dưới (mặt trước đi xuống).
     * Hình chỉ biểu diễn dấu đã chọn (+)/(−); không đọc ngược hình để tính dấu.
     * Các mômen quá gần nhau (kể cả cùng vị trí) vẽ thành các vòng lồng nhau, bán trục tăng dần; khi chật,
     * vòng thu nhỏ vừa phải. Nhãn ngắn "m₁" đặt phía trên, bên phải đường gióng (không vượt qua ngàm),
     * xếp nhiều tầng nếu cần sao cho không chồng chữ và không đường gióng nào cắt qua nhãn khác.
     * Trị số và dấu ghi chung một dòng dưới trục: "m₁ = 20 kN·m (+) · m₂ = 30 kN·m (−) · …" (hẹp thì xuống dòng).
     */
    var barSec = view.barSec && view.barSec.length ? view.barSec : null;   // tiết diện từng đoạn (chế độ ứng suất tiếp)
    var SH = barSec ? 10 : 7;            // nửa bề dày trục (hai nét song song); trục bậc: lớn nhất 10
    var R_BASE = W < 500 ? 28 : 32;      // bán trục đứng của vòng mômen (\torque) khi đủ chỗ (B3: to hơn để dễ thấy chiều)
    var R_STEP = 7;                      // chênh lệch bán trục giữa các vòng lồng nhau
    var TQ_A = 0.41;                     // bán trục ngang = TQ_A · bán trục đứng (tỉ lệ 0,32 / 0,78 của \torque)
    var KX = 0.9;                        // khoảng ngang dành cho một vòng mômen: KX·R (gồm cả hai bên đường gióng)
    var NEST = 10;                       // hai vị trí gần hơn khoảng này (px) thì vẽ cung lồng nhau
    var TIER_H = 17;
    var SMALL = W < 500;                 // khung hẹp (điện thoại): chữ nhãn nhỏ hơn một chút
    var F_LAB = SMALL ? "400 13px " + FONT_FAMILY : F_MAIN;

    function nameText(m) { return m.name + " = " + fmt(m.M) + " " + UNIT; }
    // Hình đề bài tập (view.noSign) không ghi (+)/(−): sinh viên tự đọc dấu theo mũi tên ở mặt trước trục
    function signText(m) { return view.noSign ? "" : m.sign > 0 ? " (+)" : " (−)"; }
    var LAB_MAX = X1 - 3;                // nhãn ngắn không vượt qua đường ngàm

    // Cụm: các mômen có vị trí gần nhau hơn NEST (cung lồng nhau)
    var clusters = [];
    res.points.forEach(function (m) {
      var px = X(m.x);
      var c = clusters[clusters.length - 1];
      if (c && px - c.p1 < NEST) { c.members.push(m); c.p1 = px; }
      else clusters.push({ members: [m], p0: px, p1: px });
    });
    function extent(c, f) {
      var rMax = f * (R_BASE + (c.members.length - 1) * R_STEP);
      return KX * rMax + 7 + (c.p1 - c.p0);
    }
    // Chọn kiểu bố trí cung: tất cả bên phải, hoặc xen kẽ trái/phải; thu nhỏ nếu cần
    function fits(pattern, f) {
      for (var k = 1; k < clusters.length; k++) {
        var s0 = pattern(k - 1);
        var s1 = pattern(k);
        var d = clusters[k].p0 - clusters[k - 1].p1;
        var need = s0 > 0 && s1 > 0 ? extent(clusters[k - 1], f)
          : s0 < 0 && s1 < 0 ? extent(clusters[k], f)
          : s0 > 0 && s1 < 0 ? extent(clusters[k - 1], f) + extent(clusters[k], f) : 0;
        if (d < need + 4) return false;
      }
      return true;
    }
    var allRight = function () { return 1; };
    var alternate = function (k) { return k % 2 === 0 ? -1 : 1; };
    var side = allRight;
    var scale = 1;
    for (var guard = 0; guard < 20; guard++) {
      var found = false;
      for (var f = 1; f >= 0.6 - 1e-9 && !found; f -= 0.05) {
        if (fits(allRight, f)) { side = allRight; scale = f; found = true; }
        else if (fits(alternate, f)) { side = alternate; scale = f; found = true; }
      }
      if (found) break;
      // Không đủ chỗ: gộp hai cụm gần nhau nhất thành cung lồng nhau
      var best = 1;
      for (var q = 2; q < clusters.length; q++) {
        if (clusters[q].p0 - clusters[q - 1].p1 < clusters[best].p0 - clusters[best - 1].p1) best = q;
      }
      clusters[best - 1].members = clusters[best - 1].members.concat(clusters[best].members);
      clusters[best - 1].p1 = clusters[best].p1;
      clusters.splice(best, 1);
    }
    // Cung của từng mômen: trong một cụm, mômen đứng trước (bên trái) có cung lớn nhất
    var arcs = [];
    clusters.forEach(function (c, k) {
      var n = c.members.length;
      c.members.forEach(function (m, j) {
        arcs.push({ m: m, px: X(m.x), side: side(k), R: scale * (R_BASE + (n - 1 - j) * R_STEP) });
      });
    });
    var rTop = arcs.reduce(function (mx, a) { return Math.max(mx, a.R); }, 0);
    var halfZone = Math.max(SH + 4, rTop + 2);

    /* Nhãn: mặc định ở bên phải đường gióng (như Hình 8.5). Sát mép phải thì lùi vào trong nhưng không
     * vượt qua vị trí của mômen bên trái; nếu vẫn không đủ chỗ thì đặt nhãn bên trái đường gióng.
     * Không để hai nhãn phủ lên vị trí của nhau (khi đó giao cắt là không tránh được): nhãn nào bị phủ
     * lẫn nhau thì chuyển sang bên trái đường gióng. Nhãn nằm trên hoặc bên trái đường gióng có nét
     * gạch chân nối vào đỉnh đường gióng. Nhãn phủ lên vị trí của mômen khác ở tầng cao hơn mômen đó.
     */
    var labels = arcs.map(function (a, i) {
      return { a: a, i: i, px: a.px, w: textWidth(a.m.name, F_MAIN) + 4, side: "R" };
    });
    var byX = labels.slice().sort(function (p1, p2) { return p1.px - p2.px || p1.i - p2.i; });
    function place(lb) {
      if (lb.side === "L") lb.left = Math.max(2, lb.px - 4 - lb.w);
      else lb.left = Math.min(lb.px + 4, LAB_MAX - lb.w);
      lb.right = lb.left + lb.w;
    }
    function covers(p1, p2) { return p1 !== p2 && p2.px >= p1.left - 2 && p2.px <= p1.right + 2; }
    byX.forEach(place);
    for (var it = 0; it < labels.length * labels.length; it++) {
      var pair = null;
      for (var u = byX.length - 1; u > 0 && !pair; u--) {
        for (var v = u - 1; v >= 0; v--) {
          if (covers(byX[u], byX[v]) && covers(byX[v], byX[u])) { pair = [byX[v], byX[u]]; break; }
        }
      }
      if (!pair) break;
      var lft = pair[0];
      var rgt = pair[1];
      if (rgt.side === "R" && rgt.px - 4 - rgt.w >= 2 && rgt.left < rgt.px) { rgt.side = "L"; place(rgt); }
      else if (lft.side === "R" && lft.px - 4 - lft.w >= 2) { lft.side = "L"; place(lft); }
      else break;
    }
    labels.forEach(function (lb) {
      lb.deps = labels.filter(function (q) { return covers(lb, q); });
      lb.shelf = lb.left < lb.px;   // nhãn nằm trên hoặc bên trái đường gióng của chính nó
    });
    var placedL = [];
    var tiers = 0;
    while (placedL.length < labels.length) {
      var rest = labels.filter(function (lb) { return placedL.indexOf(lb) < 0; });
      var ready = rest.filter(function (lb) { return lb.deps.every(function (q) { return placedL.indexOf(q) >= 0; }); });
      var pool = ready.length ? ready : rest;
      var lb = pool.reduce(function (m, q) { return q.px > m.px || (q.px === m.px && q.i > m.i) ? q : m; });
      var t0 = lb.deps.reduce(function (m, q) { return placedL.indexOf(q) >= 0 ? Math.max(m, q.t + 1) : m; }, 0);
      for (var t = t0; ; t++) {
        var strict = t < t0 + 12;
        var free = placedL.every(function (q) {
          if (q.t === t) return lb.right + 6 <= q.left || lb.left - 6 >= q.right;
          if (!strict) return true;
          if (q.t < t) return lb.px < q.left - 2 || lb.px > q.right + 2;
          return q.px < lb.left - 2 || q.px > lb.right + 2;
        });
        if (free) { lb.t = t; break; }
      }
      placedL.push(lb);
      tiers = Math.max(tiers, lb.t + 1);
    }

    var y = 8;
    var dirY = y + 14;
    y += 26;
    var labTop = y;
    var BY = labTop + tiers * TIER_H + 10 + rTop;   // trục thanh
    function tierBase(t) { return BY - rTop - 10 - t * TIER_H; }
    var wallH = Math.max(20, halfZone + 6);
    var wallDraw = Math.max(20, SH + 14);   // ngàm vẽ vừa trùm qua trục cho khỏi chạm nhãn mômen phía trên

    /* ----- Tên điểm A, B, C… dưới trục ----- */
    var pts = view.points || specialPoints(res);
    var letters = pts.map(function (pt) {
      var w = textWidth(pt.name, F_MAIN) + 4;
      var cx = X(pt.x);
      return { p: pt, cx: cx, key: cx, left: cx - w / 2, right: cx + w / 2 };
    });
    var letterRows = Math.max(1, assignRows(letters, 3));
    var letterBase = BY + wallH + 14;
    var LETTER_ROW = 18;
    var lettersBottom = letterBase + (letterRows - 1) * LETTER_ROW + 4;

    /* ----- Kích thước dưới trục ----- */
    var bounds = pts.map(function (pt) { return pt.x; });
    var dims = [];
    for (var i = 1; i < bounds.length; i++) {
      var a = X(bounds[i - 1]);
      var b = X(bounds[i]);
      var t = fmt(bounds[i] - bounds[i - 1]) + " m";
      var w = textWidth(t, F_SMALL) + 4;
      var cx = (a + b) / 2;
      dims.push({ a: a, b: b, t: t, cx: cx, left: cx - w / 2, right: cx + w / 2, minRow: w + 6 <= b - a ? 0 : 1 });
    }
    var dimRows = assignRows(dims, 6);
    var chainY = lettersBottom + 20;
    var extraRows = Math.max(0, dimRows - 1);
    function dimRowBase(r) { return chainY + 19 + (r - 1) * 16; }
    var lastBottom = extraRows ? dimRowBase(extraRows) + 4 : chainY + 6;

    /* ----- Hàng tiết diện từng đoạn: mặt cắt nhỏ (đặc: tô kín, rỗng: có lỗ) + D, d (cm) ----- */
    var secItems = [];
    var secBase = 0;
    var SEC_ROW = 18;
    if (barSec) {
      barSec.forEach(function (q) {
        var st = q.kind === "rong" ? "D = " + fmt(q.D) + " cm, d = " + fmt(q.d) + " cm" : "D = " + fmt(q.D) + " cm";
        var sw = 16 + textWidth(st, F_SMALL) + 4;
        var scx = (X(q.x0) + X(q.x1)) / 2;
        scx = Math.min(Math.max(scx, sw / 2 + 2), W - sw / 2 - 2);
        secItems.push({ q: q, t: st, w: sw, cx: scx, key: scx, left: scx - sw / 2, right: scx + sw / 2 });
      });
      var secRows = Math.max(1, assignRows(secItems, 8));
      secBase = lastBottom + 20;
      lastBottom = secBase + (secRows - 1) * SEC_ROW + 6;
    }
    var totalY = lastBottom + 24;
    var endTextY = totalY + 20;
    y = endTextY + 6;

    /* ----- Dòng trị số mômen dưới trục: m₁ = 20 kN·m (+) · m₂ = … (không đủ chỗ thì xuống dòng) ----- */
    var LEG_GAP = 22;
    var LEG_ROW = 20;
    var legItems = res.points.slice().sort(function (p1, p2) { return p1.order - p2.order; }).map(function (m) {
      return { m: m, w: textWidth(nameText(m) + signText(m), F_LAB) };
    });
    var legRows = [];
    legItems.forEach(function (it) {
      var row = legRows[legRows.length - 1];
      if (row && row.w + LEG_GAP + it.w <= W - 8) { row.items.push(it); row.w += LEG_GAP + it.w; }
      else legRows.push({ items: [it], w: it.w });
    });
    var legBase = endTextY + 26;
    if (legRows.length) y = legBase + (legRows.length - 1) * LEG_ROW + 8;

    /* ----- Khu vực biểu đồ ----- */
    var dg = null;
    if (view.diagram) {
      var drawnSegs = [];
      var drawnJumps = [];
      var closeDrawn = false;
      for (var p = 0; p < Math.min(view.upto || 0, res.pieces.length); p++) {
        var piece = res.pieces[p];
        if (piece.type === "seg") drawnSegs.push(piece);
        else if (piece.type === "jump") drawnJumps.push(piece);
        else closeDrawn = true;
      }
      var values = [];
      res.segments.forEach(function (s) { values.push(s.m); });
      res.jumps.forEach(function (j) { values.push(j.from, j.to); });
      (view.student || []).forEach(function (v) { if (v !== null && v !== undefined) values.push(v); });
      var maxAbs = values.reduce(function (m, v) { return Math.max(m, Math.abs(v)); }, 0);
      var AMP = 64;
      var k = maxAbs > EPS ? AMP / maxAbs : 0;

      // Nhãn giá trị: Mz ≥ 0 ở dải phía trên, Mz < 0 ở dải phía dưới
      var segLabels = [];
      if (view.labels) {
        drawnSegs.forEach(function (s) {
          var t1 = fmtS(s.m) + " " + UNIT;
          var lw = textWidth(t1, F_MAIN) + 6;
          // Đoạn quá hẹp: ghi kèm tên đoạn để biết nhãn thuộc đoạn nào
          if (lw > X(s.x1) - X(s.x0)) {
            t1 = segName(pts, s.x0, s.x1) + ": " + t1;
            lw = textWidth(t1, F_MAIN) + 6;
          }
          var px = (X(s.x0) + X(s.x1)) / 2;
          var lcx = Math.min(Math.max(px, lw / 2 + 2), W - lw / 2 - 2);
          segLabels.push({ s: s, t1: t1, w: lw, px: px, key: px, cx: lcx, left: lcx - lw / 2, right: lcx + lw / 2, up: s.m >= -EPS });
        });
      }
      var upL = segLabels.filter(function (l) { return l.up; });
      var dnL = segLabels.filter(function (l) { return !l.up; });
      var upRows = assignRows(upL, 8);
      var dnRows = assignRows(dnL, 8);
      var ROW_D = 18;

      var maxPos = 0;
      var maxNeg = 0;
      values.forEach(function (v) { maxPos = Math.max(maxPos, v * k); maxNeg = Math.max(maxNeg, -v * k); });

      var titleY = y + 18;
      y = titleY + 32;
      var AY = y + upRows * ROW_D + (upRows ? 8 : 0) + maxPos + 6;
      var badgeItems = (view.badgeSegs || []).map(function (bs) {
        var cxb = (X(bs.x0) + X(bs.x1)) / 2;
        var bw = textWidth(bs.name, F_MAIN) + 14;
        return { b: bs, cx: cxb, key: cxb, w: bw, left: cxb - bw / 2, right: cxb + bw / 2 };
      });
      var badgeRows = assignRows(badgeItems, 3);
      var bottom = AY + maxNeg + (dnRows ? 8 + dnRows * ROW_D : 0) + (badgeRows ? 10 + badgeRows * 24 : 0) + 10;
      dg = { AY: AY, k: k, maxPos: maxPos, maxNeg: maxNeg, titleY: titleY, drawnSegs: drawnSegs, drawnJumps: drawnJumps,
        closeDrawn: closeDrawn, upL: upL, dnL: dnL, ROW_D: ROW_D, badgeItems: badgeItems, dnRows: dnRows };
      y = bottom;
    }

    var H = Math.ceil(y + 4);
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);

    /* ======== Vẽ trục ======== */
    var gBar = el("g", { "class": "nz-bar" }, svg);

    if (view.dir) {
      var gDir = el("g", { "class": "nz-dir" + (hl.free ? " is-hl" : "") }, gBar);
      el("line", { x1: X0, y1: dirY, x2: X1 - 6, y2: dirY, "class": "dir-line" }, gDir);
      text(gDir, (X0 + X1) / 2, dirY - 5, "Chiều vẽ: từ trái sang phải (đầu tự do → ngàm)", "nz-cap", "middle");
    }

    // Ngàm (fixright của tập bài giảng: đường đứng, gạch chéo phía sau)
    if (typeof window !== "undefined" && window.TikzVe) window.TikzVe.wall(gBar, X1, BY - wallDraw, BY + wallDraw, "right", 44);
    else el("line", { x1: X1, y1: BY - wallDraw, x2: X1, y2: BY + wallDraw, "class": "ground-line" }, gBar);
    // Trục
    // Trục (Hình 8.7b / 8.8b): hai nét song song, đường tâm nét chấm gạch, chấm tại các điểm A, B, C…
    if (barSec) {
      // Trục bậc (theo tinh thần Hình 8.16–8.17): bề dày đổi tại điểm đổi tiết diện, chỉ mang tính sơ đồ
      var Dmin = barSec.reduce(function (m, q) { return Math.min(m, q.D); }, Infinity);
      var Dmax = barSec.reduce(function (m, q) { return Math.max(m, q.D); }, 0);
      var halfOf = function (D) { return Dmax - Dmin < EPS ? 9 : 5 + 5 * (D - Dmin) / (Dmax - Dmin); };
      barSec.forEach(function (q, k) {
        var h = halfOf(q.D);
        el("rect", { x: X(q.x0), y: BY - h, width: X(q.x1) - X(q.x0), height: 2 * h, "class": "mz-shaft-fill" }, gBar);
        (view.danger || []).forEach(function (dq) {
          if (dq === q) el("rect", { x: X(q.x0), y: BY - h, width: X(q.x1) - X(q.x0), height: 2 * h, "class": "mz-tau-max" }, gBar);
        });
        el("line", { x1: X(q.x0), y1: BY - h, x2: X(q.x1), y2: BY - h, "class": "mz-shaft" }, gBar);
        el("line", { x1: X(q.x0), y1: BY + h, x2: X(q.x1), y2: BY + h, "class": "mz-shaft" }, gBar);
        var hPrev = k === 0 ? 0 : halfOf(barSec[k - 1].D);
        if (k === 0) el("line", { x1: X0, y1: BY - h, x2: X0, y2: BY + h, "class": "mz-shaft" }, gBar);
        else if (Math.abs(hPrev - h) > 0.01) {
          el("line", { x1: X(q.x0), y1: BY - hPrev, x2: X(q.x0), y2: BY - h, "class": "mz-shaft" }, gBar);
          el("line", { x1: X(q.x0), y1: BY + hPrev, x2: X(q.x0), y2: BY + h, "class": "mz-shaft" }, gBar);
        }
      });
    } else {
      el("rect", { x: X0, y: BY - SH, width: X1 - X0, height: 2 * SH, "class": "mz-shaft-fill" }, gBar);
      el("line", { x1: X0, y1: BY - SH, x2: X1, y2: BY - SH, "class": "mz-shaft" }, gBar);
      el("line", { x1: X0, y1: BY + SH, x2: X1, y2: BY + SH, "class": "mz-shaft" }, gBar);
      el("line", { x1: X0, y1: BY - SH, x2: X0, y2: BY + SH, "class": "mz-shaft" }, gBar);
    }
    el("line", { x1: X0 - 10, y1: BY, x2: X1, y2: BY, "class": "mz-center" }, gBar);
    pts.forEach(function (pt) { el("circle", { cx: X(pt.x), cy: BY, r: 2, "class": "mz-dot" }, gBar); });
    // Tên điểm
    letters.forEach(function (lt) {
      text(gBar, lt.cx, letterBase + lt.row * LETTER_ROW, lt.p.name, "nz-t nz-pt", "middle");
    });

    if (hl.free) el("circle", { cx: X0, cy: BY, r: 17, "class": "nz-ring" }, gBar);
    if (hl.close) el("rect", { x: X1 - 6, y: BY - wallDraw - 5, width: 26, height: 2 * wallDraw + 10, rx: 6, "class": "nz-ring" }, gBar);

    var hlMoments = hl.jump !== undefined && hl.jump !== null && res.jumps[hl.jump] ? res.jumps[hl.jump].moments : [];
    function isHl(m) { return hl.moments || hlMoments.indexOf(m) >= 0; }

    var defs = el("defs", {}, svg);
    [["mz-head", "mz-head-fill"], ["mz-head-hl", "mz-head-fill is-hl-head"]].forEach(function (mkr) {
      var mk = el("marker", { id: mkr[0], viewBox: "0 0 10 7", refX: 8.8, refY: 3.5, markerWidth: 9, markerHeight: 6.3,
        markerUnits: "userSpaceOnUse", orient: "auto" }, defs);
      el("path", { d: "M10 3.5 L0 0 L3.2 3.5 L0 7 Z", "class": mkr[1] }, mk);
    });

    // Mômen xoắn ngoại lực: vòng elip quanh trục như macro \torque của tập bài giảng
    // (nửa sau nét đứt, nửa trước có đầu mũi tên). Dấu đã chọn: (+) đầu mũi tên ở phía trên, (−) ở phía dưới.
    arcs.forEach(function (a) {
      var hlA = isHl(a.m);
      var g = el("g", { "class": "nz-force mz-moment" + (hlA ? " is-hl" : "") }, gBar);
      var tq = window.TikzVe.torqueD(a.px, BY, TQ_A * a.R, a.R, a.m.sign > 0 ? 1 : -1);
      el("path", { d: tq.back, "class": "mz-arc-back" }, g);
      el("path", { d: tq.front, "class": "mz-arc", "marker-end": hlA ? "url(#mz-head-hl)" : "url(#mz-head)" }, g);
    });

    // Nhãn mômen và đường gióng (từ nhãn xuống tới trục)
    labels.forEach(function (lb) {
      var g = el("g", { "class": "nz-flabel mz-label" + (isHl(lb.a.m) ? " is-hl" : "") }, gBar);
      var base = tierBase(lb.t);
      if (lb.shelf) {
        // Nhãn trên hoặc bên trái đường gióng: nét gạch chân nối nhãn vào đỉnh đường gióng
        // (sửa 24/12 chiều: base + 7 thay cho base + 4, để nét gạch chân không cắt chỉ số dưới của m₃)
        el("line", { x1: lb.left, y1: base + 7, x2: Math.max(lb.px, lb.right), y2: base + 7, "class": "mz-vline" }, g);
        el("line", { x1: lb.px, y1: base + 7, x2: lb.px, y2: BY, "class": "mz-vline" }, g);
      } else {
        el("line", { x1: lb.px, y1: base - 12, x2: lb.px, y2: BY, "class": "mz-vline" }, g);
      }
      var t = el("text", { x: lb.left, y: base, "class": "nz-t lbl-blue" }, g);
      t.textContent = lb.a.m.name;
    });

    // Dòng trị số và dấu của các mômen (dưới trục)
    legRows.forEach(function (row, r) {
      var lx = Math.max(4, (W - row.w) / 2);
      var ly = legBase + r * LEG_ROW;
      row.items.forEach(function (it, n) {
        if (n > 0) {
          text(gBar, lx - LEG_GAP / 2, ly, "·", "nz-cap mz-leg-sep", "middle");
        }
        var g = el("g", { "class": "nz-flabel mz-label mz-leg" + (isHl(it.m) ? " is-hl" : "") }, gBar);
        var t = el("text", { x: lx, y: ly, "class": "nz-t lbl-blue" + (SMALL ? " mz-lab-sm" : "") }, g);
        el("tspan", {}, t).textContent = nameText(it.m);
        if (signText(it.m)) el("tspan", { "class": "mz-sign" }, t).textContent = signText(it.m);
        lx += it.w + LEG_GAP;
      });
    });

    // Kích thước
    var gDim = el("g", { "class": "nz-dims" + (hl.moments ? " is-hl" : "") }, gBar);
    // Sửa 24/12 chiều (bộ đề ngẫu nhiên): đường gióng ở hai đầu thanh đi xuống tới kích thước L, có thể đi qua chữ kích thước
    // đoạn ngắn đã dời xuống hàng dưới: ngắt đường gióng quanh chữ (cách 2 px), như bản vẽ kỹ thuật.
    var dimBoxes = dims.filter(function (dm) { return dm.row > 0; }).map(function (dm) {
      var yb = dimRowBase(dm.row);
      return { x1: dm.left - 2, x2: dm.right + 2, y1: yb - 12, y2: yb + 4 };
    });
    bounds.forEach(function (bx, bi) {
      var end = bi === 0 || bi === bounds.length - 1;
      var xx = X(bx), y0 = lettersBottom + 2, y1 = (end ? totalY : chainY) + 4;
      var cuts = dimBoxes.filter(function (bb) { return xx >= bb.x1 && xx <= bb.x2 && bb.y2 > y0 && bb.y1 < y1; })
        .sort(function (p, q) { return p.y1 - q.y1; });
      var ya = y0;
      cuts.forEach(function (bb) {
        if (bb.y1 > ya) el("line", { x1: xx, y1: ya, x2: xx, y2: bb.y1, "class": "ext-line" }, gDim);
        ya = Math.max(ya, bb.y2);
      });
      if (y1 > ya) el("line", { x1: xx, y1: ya, x2: xx, y2: y1, "class": "ext-line" }, gDim);
    });
    dims.forEach(function (dm) {
      dimLine(gDim, dm.a, dm.b, chainY);
      text(gDim, dm.cx, dm.row === 0 ? chainY - 5 : dimRowBase(dm.row), dm.t, "nz-dim", "middle");
    });
    dimLine(gDim, X0, X1, totalY);
    text(gDim, (X0 + X1) / 2, totalY - 5, "L = " + fmt(L) + " m", "nz-dim", "middle");
    // Tiết diện từng đoạn
    secItems.forEach(function (it) {
      var g = el("g", { "class": "mz-sec" + ((view.danger || []).indexOf(it.q) >= 0 ? " is-max" : "") }, gBar);
      var cy = secBase + it.row * SEC_ROW - 4;
      var ix = it.left + 7;
      el("circle", { cx: ix, cy: cy, r: 6, "class": it.q.kind === "rong" ? "mz-sec-rong" : "mz-sec-dac" }, g);
      if (it.q.kind === "rong") el("circle", { cx: ix, cy: cy, r: 3, "class": "mz-sec-hole" }, g);
      text(g, it.left + 16, cy + 4, it.t, "nz-dim", "start");
    });
    if (!view.noEnds) {
      text(gBar, X0, endTextY, "Đầu tự do", "nz-cap" + (hl.free ? " is-hl-text" : ""), "start");
      text(gBar, X1 + 14, endTextY, "Ngàm", "nz-cap" + (hl.close ? " is-hl-text" : ""), "end");
    }

    if (!dg) return { H: H };

    /* ======== Vẽ biểu đồ Mz ======== */
    var gD = el("g", { "class": "nz-diagram" }, svg);
    var AY = dg.AY;
    function Y(n) { return AY - n * dg.k; }

    textMz(gD, X0 - 52, dg.titleY, "Biểu đồ ", " (" + UNIT + ")", "nz-t", "start");
    text(gD, X0 - 52, dg.titleY + 21, "dương ở trên đường chuẩn · âm ở dưới", "nz-cap", "start");

    if (dg.maxPos + dg.maxNeg > 0) {
      pts.forEach(function (pt) {
        el("line", { x1: X(pt.x), y1: AY - dg.maxPos - 4, x2: X(pt.x), y2: AY + dg.maxNeg + 4, "class": "grid-line" }, gD);
      });
    }

    // Biểu đồ của sinh viên (chế độ tự vẽ)
    if (view.student) {
      res.segments.forEach(function (s, n) {
        var v = view.student[n];
        if (v === null || v === undefined) return;
        var cls = "nz-student" + (view.wrong && view.wrong[n] ? " is-wrong" : "");
        if (Math.abs(v) < EPS) el("line", { x1: X(s.x0), y1: AY, x2: X(s.x1), y2: AY, "class": cls + " is-zero" }, gD);
        else el("rect", { x: X(s.x0), y: Math.min(Y(v), AY), width: X(s.x1) - X(s.x0), height: Math.abs(Y(v) - AY), "class": cls }, gD);
      });
    }

    // Các đoạn đã vẽ
    dg.drawnSegs.forEach(function (s) {
      var x0 = X(s.x0);
      var x1 = X(s.x1);
      if (Math.abs(s.m) < EPS) {
        el("line", { x1: x0, y1: AY, x2: x1, y2: AY, "class": "nz-zero" }, gD);
        return;
      }
      // Tô nền; viền vẽ riêng để giữa hai đoạn liền nhau có cùng Mz (các mômen cùng vị trí triệt tiêu)
      // không có cạnh đứng, tránh hiểu nhầm là có bước nhảy
      var yv = Y(s.m);
      el("rect", { x: x0, y: Math.min(yv, AY), width: x1 - x0, height: Math.abs(yv - AY), "class": (s.m > 0 ? "nz-pos" : "nz-neg") + " nz-fill" }, gD);
      var edge = "nz-edge " + (s.m > 0 ? "is-pos" : "is-neg");
      var prevSeg = res.segments[s.index - 1];
      var nextSeg = res.segments[s.index + 1];
      function sameLevel(q) { return q && dg.drawnSegs.indexOf(q) >= 0 && near(q.m, s.m); }
      el("line", { x1: x0, y1: yv, x2: x1, y2: yv, "class": edge }, gD);
      if (!sameLevel(prevSeg)) el("line", { x1: x0, y1: yv, x2: x0, y2: AY, "class": edge }, gD);
      if (!sameLevel(nextSeg)) el("line", { x1: x1, y1: yv, x2: x1, y2: AY, "class": edge }, gD);
      if (view.signs && x1 - x0 >= 22 && Math.abs(yv - AY) >= 20) {
        text(gD, (x0 + x1) / 2, (yv + AY) / 2 + 5, s.m > 0 ? "⊕" : "⊖", "nz-sym", "middle");
      }
    });

    // Bước nhảy đã vẽ
    dg.drawnJumps.forEach(function (j) {
      if (Math.abs(j.delta) > EPS) el("line", { x1: X(j.x), y1: Y(j.from), x2: X(j.x), y2: Y(j.to), "class": "nz-step" }, gD);
    });
    if (dg.closeDrawn && Math.abs(res.close.from) > EPS) {
      el("line", { x1: X(L), y1: Y(res.close.from), x2: X(L), y2: AY, "class": "nz-step" }, gD);
    }

    // Đường chuẩn
    el("line", { x1: X0 - 10, y1: AY, x2: X1 + 10, y2: AY, "class": "nz-axis" }, gD);

    // Làm nổi bật
    if (hl.start) el("circle", { cx: X0, cy: AY, r: 8, "class": "nz-ring" }, gD);
    (hl.segs || []).forEach(function (si) {
      var hs = res.segments[si];
      if (!hs) return;
      var top = Math.min(Y(hs.m), AY);
      el("rect", { x: X(hs.x0) - 3, y: top - 4, width: X(hs.x1) - X(hs.x0) + 6, height: Math.abs(Y(hs.m) - AY) + 8, rx: 4, "class": "nz-ring" }, gD);
    });
    if (hl.jump !== undefined && hl.jump !== null && res.jumps[hl.jump]) {
      var hj = res.jumps[hl.jump];
      el("line", { x1: X(hj.x), y1: Y(hj.from), x2: X(hj.x), y2: Y(hj.to), "class": "nz-hl" }, gD);
      el("circle", { cx: X(hj.x), cy: Y(hj.from), r: 4, "class": "nz-hl-dot" }, gD);
      el("circle", { cx: X(hj.x), cy: Y(hj.to), r: 4, "class": "nz-hl-dot" }, gD);
    }
    if (hl.close) {
      if (Math.abs(res.close.from) > EPS) el("line", { x1: X(L), y1: Y(res.close.from), x2: X(L), y2: AY, "class": "nz-hl" }, gD);
      el("circle", { cx: X(L), cy: AY, r: 8, "class": "nz-ring" }, gD);
    }
    if (hl.signs) {
      res.segments.forEach(function (s) {
        if (Math.abs(s.m) < EPS) return;
        el("rect", { x: X(s.x0), y: Math.min(Y(s.m), AY), width: X(s.x1) - X(s.x0), height: Math.abs(Y(s.m) - AY), "class": "nz-ring-soft" }, gD);
      });
    }

    // Nhãn giá trị
    function drawSegLabel(lb, up) {
      var g = el("g", { "class": "nz-vlabel" }, gD);
      var segEdge = up ? Math.min(Y(lb.s.m), AY) : Math.max(Y(lb.s.m), AY);
      var base;
      if (up) {
        var bottomRow = AY - dg.maxPos - 8 - lb.row * dg.ROW_D;
        base = bottomRow - 2;
        if (bottomRow + 1 < segEdge - 2) el("line", { x1: lb.px, y1: bottomRow + 1, x2: lb.px, y2: segEdge - 2, "class": "leader" }, g);
      } else {
        var topRow = AY + dg.maxNeg + 8 + lb.row * dg.ROW_D;
        base = topRow + 12;
        if (topRow - 1 > segEdge + 2) el("line", { x1: lb.px, y1: segEdge + 2, x2: lb.px, y2: topRow - 1, "class": "leader" }, g);
      }
      var cls = lb.s.m > EPS ? "nz-t lbl-pos" : lb.s.m < -EPS ? "nz-t lbl-neg" : "nz-t";
      text(g, lb.cx, base, lb.t1, cls, "middle");
    }
    dg.upL.forEach(function (lb) { drawSegLabel(lb, true); });
    dg.dnL.forEach(function (lb) { drawSegLabel(lb, false); });

    // Tên đoạn (AB, BC, …) dưới biểu đồ
    if (dg.badgeItems.length) {
      var by0 = AY + dg.maxNeg + (dg.dnRows ? 8 + dg.dnRows * dg.ROW_D : 0) + 22;
      dg.badgeItems.forEach(function (bitem) {
        var cy = by0 + bitem.row * 24;
        var g = el("g", { "class": "nz-badge" + (bitem.b.wrong ? " is-wrong" : "") }, gD);
        el("rect", { x: bitem.cx - bitem.w / 2, y: cy - 10, width: bitem.w, height: 20, rx: 10 }, g);
        text(g, bitem.cx, cy + 4, bitem.b.name, "nz-badge-t", "middle");
      });
    }
    return { H: H };
  }

  /* ===================== Hướng dẫn từng bước ===================== */

  function momentText(m) {
    return "<strong>" + m.name + "</strong> = " + fmt(m.M) + " " + UNIT + " tại x = " + fmt(m.x) + " m";
  }

  // Mô tả bước nhảy tại một vị trí (một mômen, hoặc nhiều mômen cùng vị trí x)
  function jumpInfo(j) {
    var multi = j.moments.length > 1;
    var names = j.moments.map(function (m) { return m.name; }).join(", ");
    var terms = j.moments.map(function (m, n) {
      return (n === 0 ? (m.sign > 0 ? "+" : "−") : (m.sign > 0 ? " + " : " − ")) + fmt(m.M);
    }).join("");
    var m0 = j.moments[0];
    return {
      multi: multi,
      where: multi ? "x = " + fmt(j.x) + " m (" + names + ")" : m0.name + " (x = " + fmt(j.x) + " m)",
      need: multi
        ? "tổng đại số các mômen = " + terms + " = " + fmtS(j.delta) + " " + UNIT
        : (m0.sign > 0 ? "(+) → nhảy lên " : "(−) → nhảy xuống ") + fmt(m0.M) + " " + UNIT,
      size: multi ? "tổng đại số các mômen " + fmtS(j.delta) + " " + UNIT : "trị số mômen " + m0.name + " = " + fmt(m0.M) + " " + UNIT,
      calc: function (prev) {
        return MZ + " = " + fmt(prev) + (j.delta >= 0 ? " + " : " − ") + fmt(Math.abs(j.delta)) + " = " + fmt(prev + j.delta) + " " + UNIT;
      }
    };
  }

  function jumpText(j) {
    if (j.moments.length === 1) {
      var m = j.moments[0];
      return "Gặp " + momentText(m) + ", dấu " + (m.sign > 0 ? "<strong>(+)</strong>" : "<strong>(−)</strong>") +
        " → bước nhảy " + (m.sign > 0 ? "<strong>lên</strong>" : "<strong>xuống</strong>") + " " + fmt(m.M) + " " + UNIT + ": " +
        MZ + " = " + fmt(j.from) + (m.sign > 0 ? " + " : " − ") + fmt(m.M) + " = <strong>" + fmt(j.to) + " " + UNIT + "</strong>.";
    }
    return "Tại x = " + fmt(j.x) + " m có " + j.moments.length + " mômen cùng vị trí: " +
      j.moments.map(function (q) { return "<strong>" + q.name + "</strong> = " + fmt(q.M) + " " + UNIT + " " + (q.sign > 0 ? "(+)" : "(−)"); }).join(", ") +
      ". Bước nhảy bằng " + jumpInfo(j).need + (Math.abs(j.delta) < EPS ? " (không có bước nhảy)" : "") +
      ": " + MZ + " = " + fmt(j.from) + (j.delta >= 0 ? " + " : " − ") + fmt(Math.abs(j.delta)) + " = <strong>" + fmt(j.to) + " " + UNIT + "</strong>.";
  }

  function segText(s, pts) {
    return "Đoạn <strong>" + segName(pts, s.x0, s.x1) + "</strong> (x = " + fmt(s.x0) + " → " + fmt(s.x1) + " m) không có mômen ở giữa → " +
      MZ + " <strong>giữ nguyên</strong> = " + fmt(s.m) + " " + UNIT + ".";
  }

  // Các đoạn liên tiếp ngay sau mảnh thứ idx (đến trước bước nhảy kế tiếp)
  function runAfter(res, idx) {
    var run = [];
    for (var n = idx + 1; n < res.pieces.length && res.pieces[n].type === "seg"; n++) run.push(res.pieces[n]);
    return run;
  }

  function runText(run, pts) {
    return run.map(function (sg) { return "<p>" + segText(sg, pts) + "</p>"; }).join("");
  }

  // Câu về mômen phản lực tại ngàm (website tự suy ra)
  function reactionText(res) {
    var sum = res.sumExt;
    if (Math.abs(sum) < EPS) {
      return "<p>Tổng đại số các mômen ngoài = 0, nên mômen phản lực tại ngàm bằng 0. Đoạn cuối đã có " + MZ + " = 0: biểu đồ đã ở trên đường chuẩn.</p>";
    }
    return "<p>Tổng đại số các mômen ngoài = <strong>" + fmtS(sum) + " " + UNIT + "</strong>. " +
      "Tại ngàm có <strong>mômen phản lực</strong> cân bằng phần này: " + fmtS(res.reaction) + " " + UNIT +
      " (website tự suy ra, không cần nhập).</p>" +
      "<p>Vì vậy tại ngàm biểu đồ nhảy từ " + fmt(sum) + " về 0: biểu đồ <strong>trở về trục</strong>.</p>";
  }

  var GUIDE_TOTAL = 8;

  /* Câu hỏi dự đoán trong "Học từng bước" (yêu cầu 19/12 mục V): dấu của Mz trên đoạn ngay sau một mômen.
   * Không bắt buộc trả lời; ba mức gợi ý. Dấu của từng mômen ngoài là dấu em đã gán ở bước 3. */
  function predictSegX(res, pts, sg) {
    var nm = segName(pts, sg.x0, sg.x1);
    var first = pts[0] ? pts[0].name : "đầu trái";
    var inside = res.points.filter(function (f) { return f.x < sg.x1 - EPS; });
    var outside = res.points.filter(function (f) { return f.x > sg.x1 - EPS; });
    var at = function (x) { var q = pts.filter(function (pp) { return near(pp.x, x); })[0]; return q ? q.name : "x = " + fmt(x) + " m"; };
    var terms = inside.map(function (f, k) { return (f.sign > 0 ? (k ? " + " : "") : (k ? " − " : "−")) + fmt(f.M); }).join("");
    var sgn = Math.abs(sg.m) < 1e-9 ? "zero" : sg.m > 0 ? "pos" : "neg";
    var word = sgn === "pos" ? "dương" : sgn === "neg" ? "âm" : "bằng 0";
    var calc = MZ + " = " + (inside.length > 1 ? terms + " = " : "") + fmtS(sg.m) + " " + UNIT + " → " + word;
    var outText = outside.length ? " " + outside.map(function (f) { return f.name + " = " + fmt(f.M) + " " + UNIT + " ở " + at(f.x); }).join(", ") + " nằm ngoài phần đang xét." : "";
    var opts = [{ v: "pos", t: "Dương (+)" }, { v: "neg", t: "Âm (−)" }, { v: "zero", t: "Bằng 0" }];
    return {
      q: MZ + " trên đoạn " + nm + " mang dấu gì?",
      opts: opts.map(function (o) {
        var fb;
        if (o.v === sgn) fb = "Đúng. " + calc + "." + outText;
        else if (o.v === "zero") fb = "Chưa đúng. Phần từ " + first + " tới mặt cắt có mômen, hãy cộng các mômen này rồi xem tổng có khác 0 không.";
        else if (sgn === "zero") fb = "Chưa đúng. Cộng các mômen trên phần đang xét theo dấu đã gán ở bước 3: tổng bằng 0.";
        else fb = "Chưa đúng. Kiểm tra lại dấu đã gán cho từng mômen ở bước 3, rồi cộng lại.";
        return { t: o.t, ok: o.v === sgn, fb: fb };
      }),
      hints: [
        MZ + " trên một đoạn bằng tổng đại số các mômen ngoài nằm trên phần đang xét, mỗi mômen mang dấu đã gán ở bước 3.",
        "Cắt ngang đoạn " + nm + ", giữ phần từ " + first + " tới mặt cắt. Phần này có " +
          (inside.length ? inside.map(function (f) { return f.name + " = " + fmt(f.M) + " " + UNIT + " (" + (f.sign > 0 ? "+" : "−") + ")"; }).join(", ") : "không có mômen nào") + ".",
        calc + "." + outText
      ]
    };
  }

  /* Khung mới (khung-moi): mỗi bước "Học từng bước" là một thẻ: một quy tắc ngắn, một câu hỏi bấm chọn.
   * Bước nào đã có câu hỏi dự đoán theo số liệu (predictSegX) thì dùng câu đó; bước còn lại dùng câu hỏi khái niệm dưới đây.
   * Chỉ là chữ hướng dẫn; không đổi lời giải hay số liệu của bước. */
  function stepCard(no, sub, atFree) {
    // Mỗi phương án sai có nhận xét riêng, nêu đúng chỗ hiểu nhầm thường gặp. title: tiêu đề trước khi trả lời (không lộ đáp án).
    var C = {
      1: { title: "Chọn chiều vẽ", rule: "Đây là chiều vẽ bài học chọn: từ đầu tự do (trái) sang ngàm (phải), để không cần biết trước mômen phản lực.",
        q: "Theo quy trình của bài học, biểu đồ " + MZ + " vẽ theo chiều nào?",
        opts: [["Từ đầu tự do bên trái sang ngàm", true, "Đi từ đầu tự do thì không cần biết trước mômen phản lực ở ngàm."],
          ["Từ ngàm sang đầu tự do", false, "Đi từ ngàm thì phải tìm mômen phản lực trước. Bài học chọn đi từ đầu tự do để bỏ bước đó."],
          ["Bắt đầu ở mômen lớn nhất", false, "Biểu đồ luôn xuất phát từ một đầu trục, không phải từ mômen lớn nhất."]],
        hints: ["Bắt đầu ở chỗ đã biết " + MZ + ".", "Ở ngàm có mômen phản lực chưa biết.", "Đáp án: từ đầu tự do bên trái sang ngàm."] },
      2: { title: "Chia trục thành các đoạn", rule: "Mỗi mômen ngoài là ranh giới giữa hai đoạn của biểu đồ " + MZ + ".",
        q: "Khi vẽ " + MZ + ", điểm nào chia trục thành các đoạn?",
        opts: [["Điểm đặt mômen ngoài", true, "Giữa hai mômen ngoài, " + MZ + " không đổi."],
          ["Chỗ đổi đường kính trục", false, "Đổi đường kính làm τ đổi, nhưng " + MZ + " không nhảy tại đó. Khi vẽ " + MZ + ", ranh giới là điểm đặt mômen ngoài."],
          ["Trung điểm của trục", false, "Đoạn không chia theo trung điểm; ranh giới là nơi " + MZ + " thay đổi."]],
        hints: [MZ + " chỉ đổi khi gặp mômen ngoài.", "Mỗi chỗ " + MZ + " đổi là ranh giới một đoạn.", "Đáp án: điểm đặt mômen ngoài."] },
      3: { title: "Dấu của mômen ngoài", rule: "Mũi tên ở mặt trước trục hướng lên ↑: (+); hướng xuống ↓: (−).",
        q: "Mũi tên ở mặt trước trục hướng lên ↑ thì mômen mang dấu gì?",
        opts: [["Dương (+)", true, "Theo mẹo đọc hình của bài: mũi tên mặt trước hướng lên là (+)."],
          ["Âm (−)", false, "Âm ứng với mũi tên mặt trước hướng xuống ↓."],
          ["Tùy chiều vẽ biểu đồ", false, "Dấu mômen ngoài đọc theo mũi tên trên hình, không phụ thuộc chiều vẽ biểu đồ."]],
        hints: ["Chỉ nhìn mũi tên ở mặt trước của trục.", "Hướng lên ứng với một dấu, hướng xuống ứng với dấu kia.", "Đáp án: dương (+)."] },
      4: atFree ? { title: "Giá trị ban đầu của " + MZ, rule: "Biểu đồ xuất phát tại trục; có mômen ngay ở đầu trái thì " + MZ + " nhảy ngay tại đó.",
        q: "Có mômen đặt ngay tại đầu trái. Đoạn trục sát đầu trái có " + MZ + " bằng 0 không?",
        opts: [["Không: " + MZ + " bằng mômen đó, kèm dấu", true, "Giá trị 0 chỉ là điểm xuất phát trước bước nhảy. Ngay bên trong trục, " + MZ + " đã bằng mômen đặt tại đầu trái."],
          ["Có, đầu tự do luôn có " + MZ + " = 0", false, "Đầu tự do chỉ cho biết biểu đồ xuất phát từ 0. Mômen đặt ngay tại đó tạo bước nhảy, nên bên trong trục " + MZ + " khác 0."],
          ["Bằng một nửa mômen đó", false, "Bước nhảy bằng đúng trị số mômen, không chia đôi."]],
        hints: ["Phân biệt giá trị trước bước nhảy và giá trị bên trong trục.", "Mômen đặt tại đầu trái vẫn tạo bước nhảy ngay tại đó.", "Đáp án: không, " + MZ + " bằng mômen đặt tại đầu trái."] }
      : { title: "Giá trị ban đầu của " + MZ, rule: "Biểu đồ khởi đầu tại trục: trước mômen thứ nhất, " + MZ + " = 0.",
        q: "Từ đầu trái đến mômen thứ nhất, " + MZ + " bằng bao nhiêu?",
        opts: [["0", true, "Phần trục này chưa chịu mômen nào, nên " + MZ + " = 0."],
          ["Bằng mômen lớn nhất trên trục", false, "Mômen lớn nhất nằm xa hơn, chưa thuộc phần trục đang xét."],
          ["Bằng mômen phản lực ở ngàm", false, "Mômen phản lực ở đầu kia, không thuộc phần trục từ đầu trái đến mặt cắt."]],
        hints: ["Chỉ cộng các mômen nằm giữa đầu trái và mặt cắt.", "Đoạn này chưa có mômen nào.", "Đáp án: 0."] },
      5: { title: "Gặp mômen thứ nhất", rule: "Gặp mômen ngoài: " + MZ + " nhảy đúng bằng trị số mômen; mômen (+) nhảy lên, (−) nhảy xuống.",
        q: "Gặp một mômen ngoài, " + MZ + " nhảy một lượng bằng gì?",
        opts: [["Trị số của mômen đó", true, "Mômen (+) nhảy lên, mômen (−) nhảy xuống."],
          ["Mômen nhân với chiều dài đoạn", false, "Nhân chiều dài dùng khi tính góc xoắn, không dùng cho bước nhảy."],
          ["Tổng các mômen trên trục", false, "Chỉ mômen đặt tại điểm đó tạo bước nhảy ở điểm đó."]],
        hints: ["Bước nhảy xảy ra ngay tại điểm đặt mômen.", "Mỗi mômen tạo một bước nhảy của riêng nó.", "Đáp án: trị số của mômen đó."] },
      6: { title: "Đoạn tiếp theo", rule: "Giữa hai mômen ngoài, " + MZ + " không đổi.",
        q: "Giữa hai mômen ngoài, " + MZ + " thay đổi thế nào?",
        opts: [["Không đổi", true, "Biểu đồ là đoạn song song với trục."],
          ["Tăng dần theo chiều dài", false, "Trục không có mômen phân bố, nên " + MZ + " không tăng theo chiều dài."],
          ["Giảm dần về 0", false, MZ + " chỉ đổi khi gặp mômen ngoài."]],
        hints: [MZ + " chỉ đổi khi gặp mômen ngoài.", "Đoạn này không có mômen nào.", "Đáp án: không đổi."] },
      7: { title: sub ? "Mômen tiếp theo" : "Từ mômen cuối đến ngàm", rule: "Mỗi mômen mới: nhảy thêm, rồi giữ không đổi.",
        q: "Sau mômen ngoài cuối cùng, " + MZ + " thế nào cho tới ngàm?",
        opts: [["Giữ không đổi", true, "Không còn mômen nào nên không còn bước nhảy."],
          ["Về 0 ngay sau mômen đó", false, MZ + " chỉ về 0 ở ngàm, nơi mômen phản lực cân bằng cả trục."],
          ["Đổi dấu", false, "Không còn mômen nào nên không có bước nhảy, dấu giữ nguyên."]],
        hints: [MZ + " chỉ đổi khi gặp mômen ngoài.", "Phía sau mômen cuối không còn mômen nào.", "Đáp án: giữ không đổi."] },
      8: { title: "Tại ngàm", rule: "Khởi đầu tại trục thì kết thúc tại trục: mômen phản lực ở ngàm đưa biểu đồ về 0.",
        q: "Tại ngàm, biểu đồ " + MZ + " kết thúc ở đâu?",
        opts: [["Trở về trục", true, "Mômen phản lực ở ngàm bằng |" + MZ + "| đoạn cuối và kéo biểu đồ về trục."],
          ["Dừng ở giá trị lớn nhất", false, "Giá trị lớn nhất có thể nằm ở đoạn giữa; biểu đồ luôn khép về trục ở ngàm."],
          ["Dừng ở giá trị đoạn cuối", false, "Giá trị đoạn cuối đúng, nhưng mômen phản lực tạo bước nhảy cuối cùng đưa biểu đồ về trục."]],
        hints: ["Ở ngàm có mômen phản lực.", "Mômen phản lực bằng |" + MZ + "| đoạn cuối.", "Đáp án: trở về trục."] }
    };
    var c = C[no];
    if (!c) return null;
    return { title: c.title, rule: c.rule, ask: c.q ? { q: c.q, hints: c.hints, fixed: !!c.fixed, opts: c.opts.map(function (o) {
      return { t: o[0], ok: o[1] === true, fb: o[1] === true ? "Chính xác. " + o[2] : o[2] };
    }) } : null };
  }

function buildGuide(res, pts) {
    pts = pts || specialPoints(res);
    var steps = [];
    var segs = res.segments;
    var jumps = res.jumps;
    var firstJ = res.pieces.indexOf(jumps[0]);
    var zeroRun = runAfter(res, -1);   // các đoạn trước mômen đầu tiên (Mz = 0)
    var idxs = function (run) { return run.map(function (q) { return q.index; }); };

    steps.push({
      no: 1, title: "Xác định đầu trái và chiều vẽ",
      html: "<p>Đầu <strong>bên trái</strong> là đầu tự do, đầu <strong>bên phải</strong> là ngàm.</p>" +
        "<p>Vẽ biểu đồ " + MZ + " <strong>từ trái sang phải</strong>.</p>",
      view: { diagram: false, dir: true, hl: { free: true } }
    });

    var ptList = pts.map(function (p) {
      var what = p.x < EPS ? "đầu tự do" : near(p.x, res.L) ? "ngàm" : "";
      if (p.moment) what += (what ? ", " : "") + "có mômen";
      return p.name + " (x = " + fmt(p.x) + " m" + (what ? ", " + what : "") + ")";
    }).join("; ");
    var segList = segs.map(function (s) {
      return "<strong>" + segName(pts, s.x0, s.x1) + "</strong> (x = " + fmt(s.x0) + " → " + fmt(s.x1) + " m)";
    }).join("; ");
    steps.push({
      no: 2, title: "Xác định vị trí các mômen ngoài",
      html: "<p>Sắp xếp các mômen theo vị trí, đi từ trái sang phải:</p><ol class=\"guide-list\">" +
        res.points.map(function (m) { return "<li>" + momentText(m) + "</li>"; }).join("") + "</ol>" +
        "<p>Tên các điểm: " + ptList + ".</p>" +
        "<p>Các điểm này chia trục thành <strong>" + segs.length + " đoạn</strong>: " + segList + ".</p>",
      view: { diagram: true, upto: 0, hl: { moments: true } }
    });

    steps.push({
      no: 3, title: "Gán dấu (+)/(−) cho từng mômen",
      html: "<ul class=\"guide-list\">" + res.points.map(function (m) {
        return "<li><strong>" + m.name + "</strong>: " + dirText(m.sign) + " → mômen " + (m.sign > 0 ? "<strong>dương</strong>" : "<strong>âm</strong>") +
          " → bước nhảy " + (m.sign > 0 ? "lên" : "xuống") + ".</li>";
      }).join("") + "</ul>" +
        "<p class=\"field-note\">Dấu lấy theo lựa chọn (+)/(−) khi nhập. Hình vẽ theo lựa chọn (+)/(−) của bạn.</p>",
      view: { diagram: true, upto: 0, hl: { moments: true } }
    });

    steps.push({
      no: 4, title: zeroRun.length ? "Bắt đầu tại " + MZ + " = 0" : "Bắt đầu tại trục, nhảy ngay tại đầu trái",
      html: "<p>Biểu đồ <strong>khởi đầu tại trục</strong>: ở đầu trái, " + MZ + " = 0.</p>" +
        (zeroRun.length
          ? "<p>Chưa gặp mômen nào → " + MZ + " = 0.</p>" + runText(zeroRun, pts)
          : "<p>Mômen đầu tiên đặt ngay ở đầu trái (x = 0), nên bước nhảy xảy ra ngay tại đây.</p>"),
      view: { diagram: true, upto: firstJ, labels: true, hl: { start: true, segs: idxs(zeroRun) } }
    });

    steps.push({
      no: 5, title: "Gặp mômen → tạo bước nhảy",
      html: "<p>" + jumpText(jumps[0]) + "</p><p>Trị số bước nhảy bằng trị số mômen ngoài.</p>",
      view: { diagram: true, upto: firstJ + 1, labels: true, hl: { jump: 0 } }
    });

    var run0 = runAfter(res, firstJ);
    steps.push({
      no: 6, title: "Giữa hai mômen → " + MZ + " giữ nguyên",
      html: runText(run0, pts),
      ask: run0.length ? predictSegX(res, pts, run0[0]) : null,
      view: { diagram: true, upto: firstJ + 1 + run0.length, labels: true, hl: { segs: idxs(run0) } }
    });

    if (jumps.length === 1) {
      steps.push({
        no: 7, title: "Tiếp tục đến ngàm",
        html: "<p>Không còn mômen nào khác trước ngàm. " + MZ + " giữ = " + fmt(run0[run0.length - 1].m) + " " + UNIT + " đến ngàm.</p>",
        view: { diagram: true, upto: firstJ + 1 + run0.length, labels: true, hl: { segs: idxs(run0) } }
      });
    } else {
      for (var j = 1; j < jumps.length; j++) {
        var ji = res.pieces.indexOf(jumps[j]);
        var run = runAfter(res, ji);
        steps.push({
          no: 7, sub: j, subTotal: jumps.length - 1, title: "Tiếp tục đến ngàm",
          html: "<p>" + jumpText(jumps[j]) + "</p>" + runText(run, pts),
          ask: run.length ? predictSegX(res, pts, run[0]) : null,
          view: { diagram: true, upto: ji + 1 + run.length, labels: true, hl: { jump: j, segs: idxs(run) } }
        });
      }
    }

    steps.push({
      no: 8, title: "Tại ngàm: biểu đồ trở về trục, kiểm tra",
      html: "<p>Đến ngàm (x = L = " + fmt(res.L) + " m), " + MZ + " của đoạn cuối = <strong>" + fmt(res.close.from) + " " + UNIT + "</strong>.</p>" +
        reactionText(res) +
        "<ul class=\"guide-list\">" + segs.map(function (s) {
          return "<li>Đoạn " + segName(pts, s.x0, s.x1) + ": " + MZ + " = " + fmtS(s.m) + " " + UNIT + " → " + signWord(s.m) + "</li>";
        }).join("") + "</ul>" +
        "<p class=\"check-ok\">✔ Khởi đầu tại trục (đầu trái) · ✔ Kết thúc tại trục (ngàm)</p>",
      view: { diagram: true, upto: res.pieces.length, labels: true, signs: true, hl: { close: true } }
    });
    return steps;
  }

  /* ===================== Chẩn đoán bài sinh viên tự vẽ ===================== */

  /* student[i] = giá trị Mz có dấu sinh viên nhập cho đoạn i.
   * Chẩn đoán: sai dấu, sai trị số bước nhảy, sai chiều bước nhảy, sai dây chuyền từ đoạn trước.
   */
  function diagnose(res, student, pts) {
    pts = pts || specialPoints(res);
    function nm(k) { var sg = res.segments[k]; return segName(pts, sg.x0, sg.x1); }
    return res.segments.map(function (s, i) {
      var c = s.m;
      var v = student[i];
      if (near(v, c)) return { ok: true, msg: "Đúng: " + MZ + " = " + fmtS(c) + " " + UNIT + "." };
      var prevStudent = i === 0 ? 0 : student[i - 1];
      var prevCorrect = i === 0 ? 0 : res.segments[i - 1].m;
      var j = s.jumpBefore;
      if (!j) {
        return { ok: false, msg: "Đoạn " + nm(i) + " nằm giữa đầu trái và mômen đầu tiên: chưa gặp mômen nào, biểu đồ khởi đầu tại trục nên " + MZ + " = 0." };
      }
      var info = jumpInfo(j);
      var calc = info.calc(prevCorrect);
      var studentJump = clean(v - prevStudent);

      if (!near(prevStudent, prevCorrect) && near(studentJump, j.delta)) {
        return { ok: false, msg: "Bước nhảy tại " + info.where + " đúng, nhưng đoạn " + nm(i - 1) + " phía trước đã sai nên giá trị đoạn này sai theo. Sửa đoạn " + nm(i - 1) + " trước." };
      }
      if (!near(prevStudent, prevCorrect)) {
        return { ok: false, msg: "Sai tại " + info.where + ": " + info.need + ". Từ giá trị đúng của đoạn trước: " + calc + "." };
      }
      if (Math.abs(j.delta) > EPS && near(studentJump, -j.delta)) {
        return { ok: false, msg: "Sai chiều bước nhảy tại " + info.where + ": " + info.need +
          ", bạn lại cho nhảy " + (j.delta > 0 ? "xuống" : "lên") + ". Đúng: " + calc + "." };
      }
      if (Math.abs(c) > EPS && near(Math.abs(v), Math.abs(c))) {
        return { ok: false, msg: "Sai dấu: trị số " + fmt(Math.abs(c)) + " " + UNIT + " đúng nhưng dấu phải là " +
          (c > 0 ? "dương (+)" : "âm (−)") + ". Tại " + info.where + ": " + info.need + " → " + calc + "." };
      }
      return { ok: false, msg: "Sai trị số bước nhảy tại " + info.where + ": bước nhảy phải bằng " + info.size +
        (info.multi ? "" : " (" + info.need + ")") + ", bạn đã nhảy " + fmtS(studentJump) + " " + UNIT + ". Đúng: " + calc + "." };
    });
  }

  /* ===================== Giao diện ===================== */

  var EXAMPLE = { L: "6", moments: [{ x: "1", M: "20", sign: "pos" }, { x: "3", M: "30", sign: "neg" }, { x: "5", M: "15", sign: "pos" }] };

  /* Đề lấy từ giáo trình (mục 8.3.1, Ví dụ 4, 6, 8, 9), đã đổi về mô hình của website
   * (đầu trái tự do, đầu phải ngàm; mômen ở đầu phải là mômen phản lực, website tự suy ra) và đơn vị kN·m, cm, kN/cm².
   * Ví dụ 6: giáo trình in [τ] = 10 N/cm², hiểu là 10 kN/cm²; chiều dài CD = 0,1 m, DE = 0,15 m theo Hình 8.16a.
   * Ví dụ 9: d = 0,6D với D = 12 cm đã chọn ở câu c của giáo trình → d = 7,2 cm.
   */
  var TEXTBOOK = [
    { label: "Ví dụ 4", note: "Hình 8.14: N·m, d = 50 mm, [τ] = 14·10⁷ N/m²", L: "1,4", mUnit: "Nm",
      moments: [{ x: "0", M: "150", sign: "pos" }, { x: "0,5", M: "325", sign: "neg" }, { x: "0,9", M: "75", sign: "neg" }],
      s0: { kind: "dac", D: "50", d: "" }, changes: [], allow: "140000000", dUnit: "mm", sUnit: "Nm2" },
    { label: "Ví dụ 5", note: "Hình 8.15: N·m, chọn d theo bền, [τ] = 14", L: "1,2", mUnit: "Nm",
      map: "Tên điểm: A, B, C, D trên website ứng với A, C, D, E trong giáo trình (đoạn AB, BC, CD ứng với AC, CD, DE).",
      moments: [{ x: "0", M: "150", sign: "pos" }, { x: "0,4", M: "280", sign: "neg" }, { x: "0,7", M: "40", sign: "neg" }],
      s0: { kind: "dac", D: "2", d: "" }, changes: [], allow: "14", design: "ben" },
    { label: "Ví dụ 6", note: "Hình 8.16: trục bậc d₁ = 5, d₂ = 6; [τ] = 10; góc xoắn", L: "0,65",
      moments: [{ x: "0", M: "1", sign: "pos" }, { x: "0,2", M: "2,5", sign: "neg" }, { x: "0,5", M: "3,5", sign: "pos" }],
      s0: { kind: "dac", D: "5", d: "" }, changes: [{ x: "0,4", kind: "dac", D: "6", d: "" }], allow: "10", G: "8000" },
    { label: "Ví dụ 7", note: "Hình 8.17: ngàm A đặt bên phải (đổi chiều trục); G = 1,15·10⁴", L: "0,8", mUnit: "Nm",
      map: "Giáo trình đặt ngàm A bên trái; website quay trục 180° để ngàm ở bên phải. A trên website là C trong giáo trình, C trên website là A trong giáo trình; φ<sub>A</sub> trên website là φ<sub>C</sub> của giáo trình. Vì quay trục, chiều mũi tên các mômen trên hình đổi, nhưng M<sub>z</sub> từng đoạn giữ nguyên.",
      moments: [{ x: "0", M: "450", sign: "pos" }, { x: "0,5", M: "250", sign: "neg" }],
      s0: { kind: "dac", D: "3", d: "" }, changes: [{ x: "0,5", kind: "dac", D: "5", d: "" }], allow: "", G: "11500" },
    { label: "Ví dụ 8", note: "Hình 8.18: d = 75 mm; [τ] = 12; [θ] = 0,1 rad/m", L: "0,8",
      moments: [{ x: "0", M: "7", sign: "pos" }, { x: "0,3", M: "3", sign: "pos" }],
      s0: { kind: "dac", D: "7,5", d: "" }, changes: [], allow: "12", G: "8000", allowTh: "0,1", thUnit: "radm" },
    { label: "Ví dụ 9", note: "Hình 8.19: tròn rỗng D = 12, d = 7,2; [τ] = 20; góc xoắn", L: "1,8",
      moments: [{ x: "0", M: "40", sign: "neg" }, { x: "0,6", M: "90", sign: "pos" }, { x: "1,2", M: "20", sign: "neg" }],
      s0: { kind: "rong", D: "12", d: "7,2" }, changes: [], allow: "20", G: "8000" }
  ];

  /* ===================== Bài tập tự luyện (giáo trình mục 8.3) =====================
   * Chiều mômen đọc từ Hình 8.21–8.30 và đã đối chiếu với đáp số của giáo trình (dấu của φ, θ, D).
   * Website: đầu tự do A bên trái, đầu phải là ngàm (mômen ở đầu phải là mômen phản lực, website tự suy ra).
   * Bài 2: giáo trình chọn d = 9,5 cm rồi kiểm tra cứng. Bài 3: chọn D = 8, d = 4 cm. Bài 7: giáo trình in "0024 rad", tính lại ≈ 0,024 rad.
   */
  var EXERCISES_XO = [
    { title: "Bài 2 (Hình 8.21)", mEnd: "m<sub>D</sub> = 8 kN·m", lens: [60, 30, 50], L: "1,4",
      moments: [{ x: "0", M: "6", sign: "pos" }, { x: "0,6", M: "14", sign: "pos" }, { x: "0,9", M: "12", sign: "neg" }],
      s0: { kind: "dac", D: "9,5", d: "" }, changes: [], sec: "tròn đặc D = 9,5 cm (đường kính giáo trình chọn ở câu b)",
      allow: "12", G: "8000", allowTh: "0,1", thUnit: "radm", ask: "stiff",
      book: "b. d ≥ 9,41 cm, chọn d = 9,5 cm. c. θ<sub>max</sub><sup>BC</sup> = 3·10⁻² rad/m ≤ [θ], trục AD thỏa điều kiện cứng." },
    { title: "Bài 3 (Hình 8.22)", mEnd: "m<sub>D</sub> = 8 kN·m", lens: [60, 40, 40], L: "1,4",
      moments: [{ x: "0", M: "5", sign: "neg" }, { x: "0,6", M: "14", sign: "pos" }, { x: "1", M: "17", sign: "neg" }],
      s0: { kind: "rong", D: "8", d: "4" }, changes: [], sec: "tròn rỗng D = 2d, giáo trình chọn D = 8 cm, d = 4 cm",
      allow: "10", G: "8000", ask: "twist",
      book: "b. D ≥ 7,83 cm, d ≥ 3,914 cm. Chọn D = 8 cm, d = 4 cm. c. φ<sub>AD</sub> = −0,0084 rad." },
    { title: "Bài 4 (Hình 8.23)", mEnd: "m<sub>D</sub> = 25 kN·m", lens: [80, 60, 80], L: "2,2",
      moments: [{ x: "0", M: "8", sign: "pos" }, { x: "0,8", M: "12", sign: "pos" }, { x: "1,4", M: "45", sign: "neg" }],
      s0: { kind: "dac", D: "9", d: "" }, changes: [], sec: "tròn đặc D = 9 cm",
      allow: "18", G: "8000", ask: "twist",
      book: "b. Trục AD thỏa điều kiện bền. c. φ<sub>AD</sub> = −0,003 rad." },
    { title: "Bài 5 (Hình 8.24)", lens: [50, 30, 50], L: "1,3",
      moments: [{ x: "0", M: "15", sign: "pos" }, { x: "0,5", M: "22", sign: "neg" }, { x: "0,8", M: "19", sign: "neg" }],
      s0: { kind: "rong", D: "10", d: "6" }, changes: [], sec: "tròn rỗng D = 10 cm, d = 0,6D = 6 cm",
      allow: "15", G: "8000", ask: "twist", acceptBoth: true,
      book: "b. Trục AD thỏa điều kiện bền. c. φ<sub>AD</sub> = −0,0109 rad." },
    { title: "Bài 6 (Hình 8.25)", lens: [30, 30, 30], L: "0,9",
      moments: [{ x: "0", M: "9", sign: "pos" }, { x: "0,3", M: "15", sign: "neg" }, { x: "0,6", M: "4", sign: "pos" }],
      s0: { kind: "dac", D: "8", d: "" }, changes: [{ x: "0,6", kind: "dac", D: "12", d: "" }], sec: "trục bậc: d₁ = 8 cm đoạn AC, d₂ = 12 cm đoạn CD",
      allow: "10", G: "8000", ask: "twist",
      book: "b. Trục AD thỏa điều kiện bền. c. φ<sub>AD</sub> = 2,38·10⁻³ rad." },
    { title: "Bài 7 (Hình 8.26)", lens: [60, 40, 80], L: "1,8",
      moments: [{ x: "0", M: "20", sign: "neg" }, { x: "0,6", M: "72", sign: "pos" }, { x: "1", M: "25", sign: "neg" }],
      s0: { kind: "dac", D: "10", d: "" }, changes: [{ x: "1", kind: "dac", D: "12", d: "" }], sec: "trục bậc: d₁ = 10 cm đoạn AC, d₂ = 12 cm đoạn CD",
      allow: "30", G: "8000", ask: "twist",
      book: "b. Trục AD thỏa điều kiện bền. c. φ<sub>AD</sub>: giáo trình in “0024 rad”; website tính được φ<sub>AD</sub> ≈ 0,024 rad." }
  ];

  function mSign(sign) { return sign === "pos" ? "(+)" : "(−)"; }

  // Dựng câu hỏi, đáp án và lời giải cho một bài (hàm thuần, kiểm thử được bằng Node)
  function buildExerciseXO(ex) {
    var v = validate({ L: ex.L, moments: ex.moments });
    var res = buildMz(v.model);
    var vs = validateShaftSections(ex.s0, ex.changes, res.L);
    var r = computeTau(res, vs.sec0, vs.changes);
    var allow = parseNum(ex.allow);
    var c = checkTau(r, allow);
    var t = computeTwist(r, parseNum(ex.G));
    var pts = r.points.map(function (pt) { return pt.name; });
    var mText = ex.moments.map(function (m, i) {
      var at = pts[r.points.findIndex(function (pt) { return near(pt.x, parseNum(m.x)); })];
      return "tại " + at + ": " + mName(i + 1) + " = " + m.M + " kN·m";
    }).join("; ");
    var mAt = ex.moments.map(function (m) {
      return pts[r.points.findIndex(function (pt) { return near(pt.x, parseNum(m.x)); })];
    });
    var text = "<p>Trục " + pts[0] + pts[pts.length - 1] + ": đầu tự do <strong>" + pts[0] + "</strong> (bên trái), đầu phải <strong>" + pts[pts.length - 1] +
      "</strong> (ngàm). " + r.rows.map(function (q, i) { return q.name + " = " + ex.lens[i] + " cm"; }).join(", ") + ". Mômen ngoài: " + mText +
      ". Tiết diện: " + ex.sec + ". [τ] = " + ex.allow + " kN/cm², G = 8·10³ kN/cm²" + (ex.allowTh ? ", [θ] = " + ex.allowTh + " rad/m" : "") + ".</p>" +
      (ex.mEnd ? "<p class=\"field-note\">Đề cho " + ex.mEnd + " ở đầu " + pts[pts.length - 1] + ". Trên website, đầu " + pts[pts.length - 1] +
        " là ngàm nên mômen này chính là mômen phản lực: website tự tính, em không cần nhập. Kiểm tra: tổng các mômen bằng 0.</p>" : "") +
      "<p class=\"field-note\">Đề không ghi mômen nào dương, mômen nào âm: em nhìn hình để chọn dấu. Mũi tên ở mặt trước trục hướng lên ↑ là (+), hướng xuống ↓ là (−). Chiều mômen lấy từ " +
      ex.title.replace(/^.*\(/, "").replace(")", "") + " của giáo trình.</p>";
    // Bước đầu: nhìn hình, chọn dấu từng mômen (trước khi tính M_z)
    var qs = ex.moments.map(function (m, i) {
      var pos = m.sign === "pos";
      return { label: "Nhìn hình: mômen " + mName(i + 1) + " tại " + mAt[i] + " là", type: "choice",
        choices: [{ v: "pos", t: "Dương (+)" }, { v: "neg", t: "Âm (−)" }], answer: m.sign,
        hint: "Chưa đúng. Trên hình, mũi tên " + mName(i + 1) + " ở mặt trước trục hướng " + (pos ? "lên ↑" : "xuống ↓") +
          ", nên " + mName(i + 1) + " là mômen " + (pos ? "dương (+)" : "âm (−)") + "." };
    }).concat(r.rows.map(function (q) {
      return { label: MZ + " đoạn " + q.name, unit: "kN·m", answer: q.Mz, abs: 0.01, tol: 0, signCheck: true,
        hint: "Chưa đúng. Đi từ đầu tự do " + pts[0] + ": mômen (+) nhảy lên, mômen (−) nhảy xuống.",
        fix: ["Kiểm tra lại dấu từng mômen ngoài ở các ô chọn phía trên.", "Bắt đầu từ đầu tự do " + pts[0] + " với " + MZ + " = 0.",
          "Đi qua mỗi mômen ngoài: mômen (+) thì " + MZ + " nhảy lên đúng bằng trị số của nó, mômen (−) thì nhảy xuống.",
          "Giá trị sau bước nhảy là " + MZ + " của cả đoạn tiếp theo (không đổi đến mômen kế tiếp)."] };
    }));
    var solution = "<p><strong>Dấu các mômen (đọc trên hình):</strong> " + ex.moments.map(function (m, i) {
        return mName(i + 1) + " " + (m.sign === "pos" ? "dương (+)" : "âm (−)");
      }).join("; ") + ".</p>" +
      "<p><strong>Website:</strong> " + r.rows.map(function (q) { return MZ + "(" + q.name + ") = " + fmtS(q.Mz) + " kN·m"; }).join("; ") + ".</p>";
    if (ex.ask === "stiff") {
      var cs = checkStiff(t, parseNum(ex.allowTh), ex.thUnit);
      var jT = qs.length;
      qs.push({ label: THMAX + " = |" + MZ + "|<sub>max</sub> / (G·" + JR + ")", unit: "rad/m", answer: t.thetaMax, tol: 0.03, alt: [t.thetaMaxPi],
        hint: "Chưa đúng. Với " + MZ + " theo kN·cm, G theo kN/cm², " + JR + " theo cm⁴ thì θ ra rad/cm; nhân 100 để ra rad/m.",
        fix: ["Lấy |" + MZ + "|<sub>max</sub>, đổi sang kN·cm (nhân 100).", JR + " ≈ 0,1D⁴ (cm⁴).", THMAX + " = |" + MZ + "|<sub>max</sub> / (G·" + JR + ") ra rad/cm.", "Nhân 100 để ra rad/m."],
        limit: ex.thUnit === "degm" ? null : parseNum(ex.allowTh), limitName: "[θ]" });
      qs.push({ label: "Kết luận kiểm tra cứng", type: "choice", choices: [{ v: "ok", t: "Thỏa" }, { v: "fail", t: "Không thỏa" }],
        answer: cs.ok ? "ok" : "fail", alt: cs.ok !== cs.okPi ? [cs.okPi ? "ok" : "fail"] : [], link: jT, hint: "Chưa đúng. So sánh θmax với [θ] cùng đơn vị rad/m." });
      solution += "<p>" + THMAX + " = " + fmtSig(t.thetaMax) + " rad/m " + cs.sign + " [θ] = " + ex.allowTh + " rad/m → " + (cs.ok ? "thỏa" : "không thỏa") +
        " điều kiện cứng (tham khảo – chính xác có π: " + fmtSig(t.thetaMaxPi) + " rad/m).</p>";
      text += "<p><strong>Yêu cầu:</strong> a. Nhìn hình, chọn dấu từng mômen, rồi tính " + MZ + " từng đoạn. b. Với D = 9,5 cm, tính " + THMAX + " và kiểm tra cứng.</p>";
    } else {
      var both = ex.acceptBoth && c.differs;
      // Kết luận bền chỉ phụ thuộc τmax: hỏi τmax rồi chấm kết luận theo đúng số em nhập (rà soát lần 3).
      var jTau = qs.length;
      qs.push({ label: TMAX + " = |" + MZ + "|<sub>max</sub> / " + WO, unit: "kN/cm²", answer: c.maxTau, alt: [c.piMax], limit: allow, limitName: "[τ]",
        hint: "Chưa đúng. Tính " + TMAX + " = |" + MZ + "|·100 / " + WO + " cho từng đoạn (" + MZ + " đổi sang kN·cm, " + WO + " ≈ 0,2D³), lấy số lớn nhất.",
        wrongCoef: { ratio: 2, msg: "Số của em lớn gấp 2 lần. Nguyên nhân thường gặp: dùng 0,1D³ (của uốn) thay cho " + WO + " ≈ 0,2D³ của xoắn." },
        fix: ["Đổi |" + MZ + "| từng đoạn sang kN·cm (nhân 100).", "Tính " + WO + " ≈ 0,2D³ (vành khăn: 0,2D³(1 − η⁴)) bằng đường kính của đúng đoạn đó.",
          TMAX + " = |" + MZ + "| / " + WO + " cho từng đoạn, rồi lấy số lớn nhất."] });
      qs.push({ label: "Kết luận kiểm tra bền", type: "choice", choices: [{ v: "ok", t: "Thỏa" }, { v: "fail", t: "Không thỏa" }],
        answer: c.ok ? "ok" : "fail", alt: both ? [c.okPi ? "ok" : "fail"] : [], link: jTau,
        mixMsg: "Chưa đúng. Kết luận phải theo cùng cách tính với τmax em đã nhập. Theo giáo trình (0,2D³, 0,1D⁴): τmax = " + c.maxText + " " + c.sign + " " + c.allowText + " → " + (c.ok ? "thỏa" : "không thỏa") + ".",
        altMsg: "Đúng nếu em tính bằng công thức chính xác có π (τmax = " + c.piText + " " + c.piSign + " " + c.piAllowText + "). Theo giáo trình (0,2D³): τmax = " + c.maxText + " " + c.sign + " " + c.allowText + " → " + (c.ok ? "thỏa" : "không thỏa") + ".",
        hint: "Chưa đúng. So sánh τmax = " + c.maxText + " kN/cm² với [τ] = " + c.allowText + " kN/cm²." });
      qs.push({ label: "Góc xoắn φ<sub>" + t.freeName + "</sub> (đầu tự do so với ngàm)", unit: "rad", answer: t.phiTotal, tol: 0.03, alt: [t.phiTotalPi], signCheck: true,
        hint: "Chưa đúng. Tính φ từng đoạn = " + MZ + "·l / (G·" + JR + ") (" + MZ + " theo kN·cm, l theo cm, " + JR + " ≈ 0,1D⁴), giữ dấu rồi cộng lại.",
        signWhy: "Góc xoắn giữ dấu của " + MZ + " từng đoạn khi cộng.",
        fix: ["Mỗi đoạn: φ = " + MZ + "·l / (G·" + JR + "), với " + MZ + " theo kN·cm (giữ dấu), l theo cm, " + JR + " ≈ 0,1D⁴ (cm⁴).",
          "Cộng các φ của từng đoạn, giữ nguyên dấu.", "Kết quả có đơn vị rad."] });
      solution += "<p>τ<sub>max</sub> = " + c.maxText + " kN/cm² " + c.sign + " [τ] = " + c.allowText + " → " + (c.ok ? "thỏa" : "không thỏa") + " điều kiện bền" +
        (c.differs ? " (tham khảo – chính xác có π: " + c.piText + " " + c.piSign + " " + c.piAllowText + " → " + (c.okPi ? "thỏa" : "không thỏa") + "; hai cách khác kết luận vì τmax rất gần [τ])" : "") + ".</p>" +
        "<p>φ<sub>" + t.freeName + "</sub> = " + t.rows.map(function (q) { return "(" + fmtSig(q.phi) + ")"; }).join(" + ") + " ≈ <strong>" + fmtSig(t.phiTotal) + " rad</strong>, " +
        dirWord(t.phiTotal) + " (tham khảo – chính xác có π: " + fmtSig(t.phiTotalPi) + " rad).</p>";
      text += "<p><strong>Yêu cầu:</strong> a. Nhìn hình, chọn dấu từng mômen, rồi tính " + MZ + " từng đoạn. b. Tính " + TMAX + " và kiểm tra bền. c. Tính góc xoắn φ<sub>" + t.freeName + "</sub>.</p>";
    }
    solution += "<p><strong>Đáp số giáo trình:</strong> " + ex.book + "</p>";
    return { title: ex.title, tag: ex.ask === "stiff" ? "Mômen xoắn · Kiểm tra cứng" : "Mômen xoắn · Kiểm tra bền · Góc xoắn",
      text: text, questions: qs, solution: solution, data: ex, result: { r: r, c: c, t: t } };
  }

  // Bài 8, 9, 11: tính tay (không cần công cụ). Đáp án theo công thức của giáo trình (0,2d³, 0,1d⁴); chấp nhận cả giá trị có π.
  function handExercisesXO() {
    var W08 = 0.2 * Math.pow(0.8, 3), J08 = 0.1 * Math.pow(0.8, 4);
    var Mmax = 6 * W08;                         // kN·cm
    var Mpi = 6 * Math.PI * Math.pow(0.8, 3) / 16;
    var phi8 = Mmax * 20 / (8000 * J08);
    var W25 = 0.2 * Math.pow(2.5, 3);
    var tau9 = 12 * 10 / W25;
    var tau9pi = 12 * 10 / (Math.PI * Math.pow(2.5, 3) / 16);
    var d11 = Math.cbrt(1200 / (0.2 * 8));
    var d11pi = Math.cbrt(16 * 1200 / (Math.PI * 8));
    var d11pick = Math.ceil(d11 * 10 - 1e-6) / 10;   // làm tròn lên bước 0,1 cm (9,1 cm)
    return [
      { title: "Bài 8 (Hình 8.27)", tag: "Tải trọng cho phép · Góc xoắn",
        text: "<p>Đoạn trục tròn đặc d = 8 mm, dài L = 200 mm, chịu mômen xoắn m<sub>z</sub> ở đầu tự do (đầu kia ngàm). [τ] = 6 kN/cm², G = 8·10³ kN/cm².</p>" +
          "<p><strong>Yêu cầu:</strong> a. Xác định mômen xoắn lớn nhất để trục thỏa điều kiện bền (M<sub>z</sub> ≤ [τ]·W<sub>o</sub>). b. Tính góc xoắn φ<sub>AB</sub> tương ứng.</p>" +
          "<p class=\"field-note\">Đổi d = 0,8 cm, L = 20 cm. 1 kN·cm = 10 kN·mm.</p>",
        questions: [
          { label: "M<sub>z,max</sub> cho phép", unit: "kN·mm", answer: Mmax * 10, tol: 0.02, alt: [Mpi * 10], upper: true, upperName: "[τ]·W<sub>o</sub>",
            wrongCoef: { ratio: 0.1, msg: "Số của em nhỏ hơn 10 lần. Nguyên nhân thường gặp: em đang ghi theo kN·cm, còn ô này hỏi kN·mm (1 kN·cm = 10 kN·mm)." },
            hint: "Chưa đúng. M<sub>z</sub> ≤ [τ]·W<sub>o</sub> với W<sub>o</sub> ≈ 0,2d³.",
            fix: ["Đổi d = 8 mm = 0,8 cm.", "W<sub>o</sub> ≈ 0,2·0,8³ (cm³).", "M<sub>z,max</sub> = [τ]·W<sub>o</sub> (kN·cm), rồi nhân 10 để ra kN·mm."] },
          { label: "φ<sub>AB</sub>", unit: "rad", answer: phi8, tol: 0.03,
            hint: "Chưa đúng. φ = M<sub>z</sub>·L / (G·" + JR + ") với " + JR + " ≈ 0,1d⁴.",
            fix: ["Dùng M<sub>z,max</sub> theo kN·cm (chưa nhân 10), L = 20 cm, d = 0,8 cm.", JR + " ≈ 0,1·0,8⁴ (cm⁴), G = 8·10³ kN/cm².", "φ = M<sub>z</sub>·L / (G·" + JR + ") ra rad."] }],
        solution: "<p><strong>Website:</strong> W<sub>o</sub> ≈ 0,2·0,8³ ≈ " + fmtSig(W08) + " cm³ → M<sub>z,max</sub> = [τ]·W<sub>o</sub> = 6 · 0,2·0,8³ kN·cm = " +
          fmtSig(Mmax * 10) + " kN·mm (tham khảo – chính xác có π: " + fmtSig(Mpi * 10) + " kN·mm). φ = M<sub>z</sub>·L/(G·" + JR + "), " + JR + " ≈ 0,1d⁴ → φ = " + fmtSig(phi8) + " rad.</p>" +
          "<p class=\"field-note\">M<sub>z,max</sub> là giá trị cho phép lớn nhất: nếu làm tròn thì làm tròn xuống (6,14 kN·mm), không làm tròn lên.</p>" +
          "<p><strong>Đáp số giáo trình:</strong> a. M<sub>zmax</sub><sup>AB</sup> ≤ 6,144 kN·mm. b. φ<sub>AB</sub> = 0,0375 rad.</p>" },
      { title: "Bài 9 (Hình 8.28)", tag: "Ứng suất tiếp",
        text: "<p>Tời quay tay nâng vật nặng W = 12 kN; dây cuốn quanh tang có cánh tay đòn b = 10 cm. Lõi trục tròn đặc d = 2,5 cm chịu xoắn.</p>" +
          "<p><strong>Yêu cầu:</strong> tính mômen xoắn M<sub>z</sub> = W·b và ứng suất tiếp lớn nhất τ<sub>max</sub> = M<sub>z</sub> / W<sub>o</sub> trong lõi trục.</p>",
        questions: [
          { label: "M<sub>z</sub> = W·b", unit: "kN·cm", answer: 120, abs: 0.01, tol: 0,
            wrongCoef: { ratio: 0.01, msg: "Số của em nhỏ hơn 100 lần. Nguyên nhân thường gặp: em đổi b sang mét nên ra kN·m, còn ô này hỏi kN·cm (b = 10 cm)." },
            hint: "Chưa đúng. M<sub>z</sub> = W·b với W theo kN, b theo cm." },
          { label: "τ<sub>max</sub>", unit: "kN/cm²", answer: tau9, tol: 0.02, alt: [tau9pi],
            wrongCoef: { ratio: 2, msg: "Số của em lớn gấp 2 lần. Nguyên nhân thường gặp: dùng 0,1d³ (của uốn) thay cho W<sub>o</sub> ≈ 0,2d³ của xoắn." },
            hint: "Chưa đúng. τ<sub>max</sub> = M<sub>z</sub> / W<sub>o</sub> với W<sub>o</sub> ≈ 0,2d³.",
            fix: ["Dùng M<sub>z</sub> = 120 kN·cm (ô trên).", "W<sub>o</sub> ≈ 0,2·2,5³ (cm³).", "τ<sub>max</sub> = M<sub>z</sub> / W<sub>o</sub> (kN/cm²)."] }],
        solution: "<p><strong>Website:</strong> M<sub>z</sub> = 12 · 10 = 120 kN·cm; W<sub>o</sub> ≈ 0,2·2,5³ = " + fmt3(W25) + " cm³ → τ<sub>max</sub> = " + fmt3(tau9) +
          " kN/cm² (tham khảo – chính xác có π: " + fmt3(tau9pi) + " kN/cm²).</p><p><strong>Đáp số giáo trình:</strong> τ<sub>zmax</sub> = 38,4 kN/cm².</p>" },
      { title: "Bài 11 (Hình 8.30)", tag: "Mômen xoắn · Chọn kích thước",
        text: "<p>Trục truyền động có các bánh răng tại A, B, C, D sinh ra mômen 8 kN·m, 20 kN·m, 5 kN·m, 7 kN·m (A, C, D cùng chiều; B ngược chiều, hệ tự cân bằng). [τ] = 8 kN/cm².</p>" +
          "<p><strong>Yêu cầu:</strong> tìm |M<sub>z</sub>|<sub>max</sub> và đường kính nhỏ nhất d của trục đặc theo điều kiện bền.</p>",
        questions: [
          { label: "|M<sub>z</sub>|<sub>max</sub>", unit: "kN·m", answer: 12, abs: 0.01, tol: 0,
            wrongCoef: { ratio: 100, msg: "Số của em lớn gấp 100 lần. Nguyên nhân thường gặp: em đang ghi theo kN·cm, còn ô này hỏi kN·m." },
            hint: "Chưa đúng. Đi từ đầu A, cộng dồn các mômen theo dấu, lấy trị tuyệt đối lớn nhất.",
            fix: ["Đoạn AB: M<sub>z</sub> = 8 kN·m.", "Qua B (20 kN·m, ngược chiều): 8 − 20 = −12 kN·m.", "Qua C (5 kN·m): −12 + 5 = −7 kN·m.", "Lấy trị tuyệt đối lớn nhất trong ba đoạn."] },
          { label: "d<sub>min</sub> = ∛(|M<sub>z</sub>|<sub>max</sub> / (0,2[τ])) (tính được)", unit: "cm", answer: d11, tol: 0.02, alt: [d11pi], cubeRoot: true,
            hint: "Chưa đúng. Dùng |M<sub>z</sub>|<sub>max</sub> theo kN·cm.",
            fix: ["Đổi |M<sub>z</sub>|<sub>max</sub> = 12 kN·m = 1200 kN·cm.", "d ≥ ∛(1200 / (0,2·8)) (cm)."] },
          // Loại B: đường kính chọn, chấm bằng điều kiện bền của giáo trình τmax = |Mz|max / (0,2d³) ≤ [τ]
          { label: "Chọn d, làm tròn lên", unit: "cm", answer: d11pick,
            pick: { min: d11, ok: function (v) { return v > 0 && leqLimit(1200 / (0.2 * v * v * v), 8); },
              okPi: function (v) { return v > 0 && leqLimit(16 * 1200 / (Math.PI * v * v * v), 8); },
              why: function (v) { var t = 1200 / (0.2 * v * v * v), pr = fmtSigPair(t, 8);
                var vt = String(v).replace(".", ",");
                return "Với d = " + vt + " cm: τ<sub>max</sub> = |M<sub>z</sub>|<sub>max</sub> / W<sub>o</sub> = 1200 / (0,2·" + vt + "³) ≈ " + pr.a + " kN/cm² " + (leqLimit(t, 8) ? "≤" : "&gt;") + " [τ] = " + pr.b + " kN/cm²."; } },
            fix: ["Đổi |M<sub>z</sub>|<sub>max</sub> = 12 kN·m = 1200 kN·cm.", "Làm tròn LÊN d tính được (bước 0,1 cm), không làm tròn xuống.", "Kiểm tra τ<sub>max</sub> = 1200 / (0,2d³) ≤ [τ] = 8 kN/cm²."] }],
        solution: "<p><strong>Website:</strong> M<sub>z</sub>: AB = 8, BC = 8 − 20 = −12, CD = −12 + 5 = −7 kN·m → |M<sub>z</sub>|<sub>max</sub> = 12 kN·m = 1200 kN·cm. " +
          "</p><p class=\"size-book\">Theo giáo trình: <strong>d ≥ 9,09 cm</strong></p><p class=\"size-pick\">Chọn: <strong>d = " + fmt(d11pick) + " cm</strong></p>" +
          "<p>W<sub>o</sub> ≈ 0,2d³ (giáo trình) ⇒ d ≥ ∛(1200/(0,2·8)) ≈ " + fmt3(d11) + " cm. Làm tròn lên theo bước 0,1 cm: d = " + fmt(d11pick) + " cm.</p>" +
          "<p>Kiểm tra: τ<sub>max</sub> = 1200 / (0,2·" + fmt(d11pick) + "³) ≈ " + fmt3(1200 / (0.2 * Math.pow(d11pick, 3))) + " kN/cm² ≤ [τ] = 8 kN/cm² → thỏa.</p>" +
          "<details class=\"size-more\"><summary>Mở rộng (không bắt buộc)</summary><p>Nếu dùng công thức có π (W<sub>o</sub> = πd³/16): d ≥ " + fmt3(d11pi) + " cm. Với d = " + fmt(d11pick) +
          " cm: τ<sub>max</sub> ≈ " + fmt3(16 * 1200 / (Math.PI * Math.pow(d11pick, 3))) + " kN/cm². Bài tập kết luận theo công thức của giáo trình.</p></details>" +
          "<p><strong>Đáp số giáo trình:</strong> b. d ≥ 9,09 cm.</p>" +
          "<p class=\"field-note\">Khi mở bài này trong công cụ: website dựng trục AD dài 1,5 m, mỗi đoạn 0,5 m (giả định để vẽ, đề không cho chiều dài), đầu D là ngàm. " +
          "Vì hệ tự cân bằng, mômen phản lực ở ngàm D bằng đúng 7 kN·m của bánh răng D, nên biểu đồ M<sub>z</sub> giống của đề. Đường kính 9,5 cm trong công cụ chỉ để minh họa; " +
          "góc xoắn φ trong công cụ phụ thuộc chiều dài và đường kính giả định, không phải đáp số của đề.</p>",
        open: null, data: { L: "1,5", moments: [{ x: "0", M: "8", sign: "pos" }, { x: "0,5", M: "20", sign: "neg" }, { x: "1", M: "5", sign: "pos" }],
          s0: { kind: "dac", D: "9,5", d: "" }, changes: [], allow: "8" } }
    ];
  }

  function randomProblem() {
    var L = 4 + Math.floor(Math.random() * 5);              // 4..8 m
    var n = 1 + Math.floor(Math.random() * 3);              // 1..3 mômen
    var xs = [];
    while (xs.length < n) {
      var x = Math.floor(Math.random() * L);                // 0..L−1, cách nhau ≥ 1 m
      if (xs.indexOf(x) < 0) xs.push(x);
    }
    return {
      L: String(L),
      moments: xs.map(function (x) {
        // 3..8 kN·m (rà soát độc lập 24/12, B6): với tiết diện điền sẵn D = 7,5 cm, [τ] = 12 kN/cm², khoảng 85% đề có τ_max trong 3–15 kN/cm²,
        // khoảng 3/4 đề đạt bền, 1/4 không đạt (trước đây 5..30 kN·m: chỉ 16% đề đạt bền)
        return { x: String(x), M: String(3 + Math.floor(Math.random() * 6)), sign: Math.random() < 0.5 ? "pos" : "neg" };
      })
    };
  }

  // Việc 5 (24/12 chiều): báo "Số quá lớn" ở đúng ô
  validate = (function (f) { return function (raw) { var r = f(raw); markBig(raw, r.errors); return r; }; })(validate);
  validateShaftSections = (function (f) { return function (a, b, L) { var r = f(a, b, L); markBig({ s0: a, changes: b }, r.errors); return r; }; })(validateShaftSections);
  validateAllowTau = wrapOne(validateAllowTau);
  validatePositive = wrapOne(validatePositive);
  validatePower = (function (f) { return function (a, b) { var r = f(a, b); markBig({ N: a, n: b }, r.errors); return r; }; })(validatePower);

  function init() {
    var form = document.getElementById("mz-form");
    if (!form) return;

    var svg = document.getElementById("mz-svg");
    var box = document.getElementById("mz-moments");
    var addBtn = document.getElementById("mz-add");
    var inL = document.getElementById("mz-L");
    var errL = document.getElementById("mz-err-L");
    var errMoments = document.getElementById("mz-err-moments");
    var message = document.getElementById("mz-message");
    var title = document.getElementById("mz-title");
    var placeholder = document.getElementById("mz-placeholder");
    var stale = document.getElementById("mz-stale");
    var legend = document.getElementById("mz-legend");
    var panel = document.getElementById("mz-panel");
    var btnFull = document.getElementById("mz-btn-full");
    var btnGuide = document.getElementById("mz-btn-guide");
    var btnSelf = document.getElementById("mz-btn-self");
    var btnTau = document.getElementById("mz-btn-tau");
    var modeButtons = [btnFull, btnGuide, btnSelf, btnTau];

    var rows = [];        // dữ liệu nhập: { id, x, M, sign }
    var nextId = 1;
    var current = null;   // { model, res, pts }
    var mode = null;      // null | "full" | "guide" | "self"
    var guide = null;     // { steps, i }
    var self = null;      // { values, wrong, checked }
    function momUnit() { var u = document.getElementById("mz-unit-m"); return u && UNIT_M[u.value] ? u.value : "kNm"; }
    var tau = null;       // { s0, changes, nextId, result, step, allow, check, cmode, cstep, G, twist, tmode, tstep, allowTh, thUnit, stiff, smode, sstep }

    /* ----- Danh sách mômen ----- */
    function renderRows(errors) {
      box.innerHTML = "";
      rows.forEach(function (r, i) {
        var e = errors && errors[i] ? errors[i] : { x: "", M: "", sign: "" };
        var nmI = mName(i + 1);
        var div = document.createElement("div");
        div.className = "load-row";
        div.innerHTML =
          "<p class=\"load-name\">Mômen ngoài " + nmI + "</p>" +
          "<div class=\"field\"><label for=\"mz-x-" + r.id + "\">Vị trí x (m)</label>" +
          "<input id=\"mz-x-" + r.id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"x\">" +
          "<p class=\"field-error\"></p></div>" +
          "<div class=\"field\"><label for=\"mz-m-" + r.id + "\">Trị số (" + UNIT_M[momUnit()].t + ")</label>" +
          "<input id=\"mz-m-" + r.id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"M\">" +
          "<p class=\"field-error\"></p></div>" +
          "<div class=\"field\"><label for=\"mz-s-" + r.id + "\">Dấu mômen</label>" +
          "<select id=\"mz-s-" + r.id + "\" data-k=\"sign\"><option value=\"\">— Chọn —</option>" +
          "<option value=\"pos\">(+) dương, mũi tên ↑</option><option value=\"neg\">(−) âm, mũi tên ↓</option></select>" +
          "<p class=\"field-error\"></p></div>" +
          "<button type=\"button\" class=\"btn btn-outline btn-small load-del\" aria-label=\"Xóa mômen ngoài " + nmI + "\">Xóa</button>";
        var inputs = div.querySelectorAll("[data-k]");
        var errs = div.querySelectorAll(".field-error");
        ["x", "M", "sign"].forEach(function (k, n) {
          inputs[n].value = r[k];
          errs[n].textContent = e[k] || "";
          errs[n].id = "mz-e-" + k + "-" + r.id;
          inputs[n].setAttribute("aria-describedby", errs[n].id);
          if (e[k]) inputs[n].setAttribute("aria-invalid", "true");
          inputs[n].addEventListener("input", function () { r[k] = inputs[n].value; markStale(); });
          inputs[n].addEventListener("change", function () { r[k] = inputs[n].value; markStale(); });
        });
        div.querySelector(".load-del").addEventListener("click", function () {
          rows = rows.filter(function (q) { return q !== r; });
          renderRows();
          markStale();
        });
        box.appendChild(div);
      });
      addBtn.disabled = rows.length >= MAX_MOMENTS;
      addBtn.textContent = rows.length >= MAX_MOMENTS ? "Đã đủ " + MAX_MOMENTS + " mômen" : "+ Thêm mômen";
    }

    function setRows(list) {
      rows = list.map(function (l) { return { id: nextId++, x: l.x, M: l.M, sign: l.sign }; });
      renderRows();
    }

    addBtn.addEventListener("click", function () {
      if (rows.length >= MAX_MOMENTS) return;
      rows.push({ id: nextId++, x: "", M: "", sign: "" });
      renderRows();
      markStale();
      var inputs = box.querySelectorAll(".load-row:last-child input");
      if (inputs[0]) inputs[0].focus();
    });

    inL.addEventListener("input", markStale);

    /* ----- Trạng thái ----- */
    function setMessage(html, kind) {
      message.innerHTML = html;
      message.className = "form-message" + (kind ? " is-" + kind : "");
    }

    function markStale() {
      setSelfDone(false);
      if (!current) return;
      current = null;
      setMode(null);
      modeButtons.forEach(function (b) { b.disabled = true; });
      svg.classList.add("is-stale");
      stale.hidden = false;
      // D6 (rà soát lần 5, trang 7): bỏ dòng "Đã vẽ…" của lần vẽ trước, để không cùng lúc báo "đã vẽ" và "vẽ lại" trên hình cũ
      setMessage("", "");
    }

    function svgWidth() {
      var w = svg.getBoundingClientRect().width;
      return Math.max(340, Math.min(680, Math.round(w || 640)));
    }

    // Điểm A, B, C… hiện hành: gồm cả điểm đổi tiết diện khi đã tính ứng suất tiếp
    function curPts() {
      return tau && tau.result ? tau.result.points : current.pts;
    }

    // Kết quả Mz để hiển thị: chia đoạn tại điểm chỉ đổi tiết diện (không đổi kết quả buildMz)
    function curRes() {
      return tau && tau.result ? splitMzAtSections(current.res, curPts()) : current.res;
    }

    function segNames() {
      var pts = curPts();
      return curRes().segments.map(function (sg) { return segName(pts, sg.x0, sg.x1); });
    }

    // D6: đánh dấu đã tự làm đúng hết biểu đồ nội lực (khung.js mới mở công cụ tính phụ khi đang Tự làm)
    function setSelfDone(v) {
      var t = document.getElementById("mz-tool");
      if (!t) return;
      if (v) t.setAttribute("data-self-done", "1"); else t.removeAttribute("data-self-done");
    }

    function render() {
      if (!current) return;
      var res = curRes();
      var tr = tau && tau.result;
      var view;
      if (mode === "full") view = { diagram: true, upto: res.pieces.length, labels: true, signs: true, dir: true };
      else if (mode === "tau") {
        view = { diagram: true, upto: res.pieces.length, labels: true, signs: true,
          badgeSegs: tr ? tr.rows.map(function (q) { return { x0: q.x0, x1: q.x1, name: q.name }; }) : [],
          danger: tr ? tr.danger.map(function (i) { return tr.rows[i]; }) : [] };
      }
      else if (mode === "guide") {
        var gs = guide.steps[guide.i];
        // Khung mới: mọi thẻ đều có câu hỏi, nên hình chỉ hiện chi tiết của bước sau khi trả lời đúng
        var asked = gs.ask || !!document.querySelector(".khung");
        view = gs.view;
        if (asked && !guide.seen[guide.i]) {
          view = guide.i > 0 ? guide.steps[guide.i - 1].view : JSON.parse(JSON.stringify(gs.view));
          if (guide.i === 0) { view.hl = {}; view.dir = false; view.noEnds = true; }
        }
      }
      else if (mode === "self") {
        var names = segNames();
        view = { diagram: true, upto: 0, noSign: true, student: self.values, wrong: self.checked ? self.wrong : null,
          badgeSegs: res.segments.map(function (sg, i) { return { x0: sg.x0, x1: sg.x1, name: names[i], wrong: self.checked && self.wrong[i] }; }) };
      } else view = { diagram: false };
      view.points = curPts();
      view.barSec = tr ? tr.rows : null;
      view.W = svgWidth();
      draw(svg, res, view);
      // Lần vẽ đầu, khung hình vừa hiện ra nên bề rộng đo trước đó chưa đúng: vẽ lại theo bề rộng thật
      var w = svgWidth();
      if (Math.abs(w - view.W) > 8) {
        view.W = w;
        draw(svg, res, view);
      }
    }

    function setMode(m) {
      mode = m;
      [[btnFull, "full"], [btnGuide, "guide"], [btnSelf, "self"], [btnTau, "tau"]].forEach(function (p) {
        p[0].setAttribute("aria-pressed", String(m === p[1]));
        p[0].classList.toggle("btn-outline", m !== p[1]);
      });
      title.innerHTML = m === "full" ? "Sơ đồ trục và biểu đồ " + MZ
        : m === "guide" ? "Hướng dẫn vẽ biểu đồ " + MZ
        : m === "self" ? "Tự vẽ biểu đồ " + MZ
        : m === "tau" ? "Sơ đồ trục, biểu đồ " + MZ + " và tiết diện từng đoạn" : "Sơ đồ trục";
      if (!m) { panel.hidden = true; panel.innerHTML = ""; }
      render();
    }

    /* ----- Vẽ sơ đồ trục ----- */
    function submit() {
      setSelfDone(false);
      var fM = UNIT_M[momUnit()].f;
      var v = validate({ L: inL.value, moments: rows.map(function (r) { return { x: r.x, M: toBase(r.M, fM), sign: r.sign }; }) });
      errL.textContent = v.errors.L;
      if (v.errors.L) inL.setAttribute("aria-invalid", "true"); else inL.removeAttribute("aria-invalid");
      errMoments.textContent = v.errors.general;
      renderRows(v.errors.moments);
      if (!v.ok) {
        setMessage("Dữ liệu chưa hợp lệ. Hãy sửa các ô có thông báo màu đỏ.", "error");
        current = null;
        return false;
      }
      var res = buildMz(v.model);
      current = { model: v.model, res: res, pts: specialPoints(res) };
      // Rà soát 23/12 (việc 5): điền sẵn d và [τ] theo Ví dụ 8 (Hình 8.18) của giáo trình: d = 7,5 cm, [τ] = 12 kN/cm²
      tau = { s0: { kind: "dac", D: "7,5", d: "" }, changes: [], nextId: 1, result: null, step: 0, allow: "12", check: null, cmode: null, cstep: 0,
        G: G_DEFAULT, twist: null, tmode: null, tstep: 0, allowTh: "0,15", thUnit: "degm", stiff: null, smode: null, sstep: 0,
        dUnit: "cm", sUnit: "kNcm2", gUnit: "kNcm2", design: null };
      placeholder.hidden = true;
      stale.hidden = true;
      legend.hidden = false;
      svg.classList.remove("is-stale");
      modeButtons.forEach(function (b) { b.disabled = false; });
      setMessage("Đã vẽ sơ đồ trục. Chọn <strong>Học từng bước</strong>, <strong>Tự luyện</strong> hoặc <strong>Xem lời giải đầy đủ</strong>.", "ok");
      setMode(null);
      return true;
    }

    document.getElementById("mz-unit-m").addEventListener("change", function () { renderRows(); markStale(); });

    // A7: phần Mở rộng (đổi đơn vị, chọn kích thước, tải trọng cho phép) chỉ hiện khi mở mục "Mở rộng"
    var extBox = document.getElementById("mz-ext");
    var extScope = extBox ? extBox.parentNode : null;
    function syncExt() { if (extScope) extScope.classList.toggle("ext-on", extBox.open); }
    function openExt() { if (extBox && !extBox.open) { extBox.open = true; syncExt(); } }
    if (extBox) {
      extScope.classList.add("ext-scope");
      extBox.addEventListener("toggle", syncExt);
      syncExt();
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      submit();
    });

    function fill(p) {
      document.getElementById("mz-unit-m").value = p.mUnit || "kNm";
      inL.value = p.L;
      setRows(p.moments);
    }

    document.getElementById("mz-example").addEventListener("click", function () { fill(EXAMPLE); submit(); });
    document.getElementById("mz-random").addEventListener("click", function () { fill(randomProblem()); submit(); });

    /* ----- Chế độ 1: Vẽ biểu đồ Mz ----- */
    function showFull() {
      var res = curRes();
      var names = segNames();
      var rowsHtml = res.segments.map(function (s, i) {
        return "<tr><td>" + names[i] + "</td><td>" + fmt(s.x0) + " → " + fmt(s.x1) + "</td><td>" + fmtS(s.m) +
          "</td><td>" + signWord(s.m) + "</td></tr>";
      }).join("");
      var jumpsHtml = res.jumps.map(function (j) {
        var who = j.moments.map(function (m) { return m.name + " " + (m.sign > 0 ? "(+)" : "(−)"); }).join(", ");
        return "<li>Tại x = " + fmt(j.x) + " m: " + who + " → bước nhảy " + fmtS(j.delta) + " " + UNIT +
          (j.moments.length > 1 ? " (tổng đại số)" : "") + ": " + fmt(j.from) + " → " + fmt(j.to) + " " + UNIT + "</li>";
      }).join("");
      // Hiệu chỉnh 20/12 (mục VI): kết quả chính một dòng ở trên; các bước giải mở lần lượt (js/khung.js dựng nút Bước tiếp)
      var mMax = 0, mAt = [];
      res.segments.forEach(function (sg, i) {
        var a = Math.abs(sg.m);
        if (a > mMax + EPS) { mMax = a; mAt = [names[i]]; } else if (Math.abs(a - mMax) <= EPS && a > EPS) mAt.push(names[i]);
      });
      var mainHtml = "<p class=\"sol-main\">|" + MZ + "|<sub>max</sub> = <strong>" + fmt(mMax) + " " + UNIT + "</strong>" + (mAt.length ? " (đoạn " + mAt.join(", ") + ")" : "") +
        ". Mômen phản lực tại ngàm: <strong>" + fmtS(Math.abs(res.sumExt) < EPS ? 0 : res.reaction) + " " + UNIT + "</strong>.</p>";
      panel.innerHTML =
        "<div class=\"solution-block\"><h3>Kết quả biểu đồ " + MZ + "</h3>" + mainHtml +
        "<h4>Các bước nhảy (vẽ từ trái sang phải)</h4><ul class=\"guide-list\">" + jumpsHtml + "</ul>" +
        "<h4>Tại ngàm</h4>" + reactionText(res) +
        "<h4>Bảng " + MZ + " từng đoạn</h4>" +
        "<div class=\"table-wrap\"><table class=\"summary-table nz-table\"><thead><tr><th scope=\"col\">Đoạn</th><th scope=\"col\">x (m)</th>" +
        "<th scope=\"col\">" + MZ + " (" + UNIT + ")</th><th scope=\"col\">Dấu</th></tr></thead><tbody>" + rowsHtml + "</tbody></table></div>" +
        "<h4>Kiểm tra biểu đồ</h4>" +
        "<p class=\"check-ok\">✔ Khởi đầu tại trục: trước bước nhảy đầu tiên, giá trị bằng 0 (có mômen ngay tại đầu trái thì " + MZ + " nhảy ngay tại đó).<br>✔ Kết thúc tại trục: tại ngàm biểu đồ trở về trục.</p></div>";
      panel.hidden = false;
    }

    /* ----- Chế độ 2: Hướng dẫn tôi vẽ ----- */
    function showGuide() {
      var st = guide.steps[guide.i];
      var counter = "Bước " + st.no + " / " + GUIDE_TOTAL + (st.sub ? " · mômen tiếp theo " + st.sub + "/" + st.subTotal : "");
      // Khung mới: thẻ có một quy tắc và một câu hỏi; làm đúng mới mở thẻ kế (các trang khác giữ cách cũ)
      var card = document.querySelector(".khung") && window.Predict ? stepCard(st.no, st.sub, guide.atFree) : null;
      var ask = st.ask || (card ? card.ask : null);
      panel.innerHTML =
        "<div class=\"solution-block guide-block\">" +
        "<div class=\"progress\" aria-hidden=\"true\"><div class=\"progress-bar\" style=\"width:" + Math.round((guide.i + 1) / guide.steps.length * 100) + "%\"></div></div>" +
        // Khung mới: trước khi trả lời, tiêu đề trung tính và chưa hiện quy tắc (tránh lộ đáp án); trả lời đúng mới hiện quy tắc và lời giải bước
        "<div class=\"guide-step\" aria-live=\"polite\"><h3>Bước " + st.no + ". " + (card && !guide.seen[guide.i] ? card.title : st.title) + "</h3>" +
        (ask ? window.Predict.html(ask, "mz-pd") + "<div class=\"predict-reveal\"" + (guide.seen[guide.i] ? "" : " hidden") + ">" +
          (card ? "<p class=\"step-rule\">" + card.rule + "</p>" : "") + st.html + "</div>" : st.html) + "</div>" +
        "<div class=\"step-controls\"><button type=\"button\" class=\"btn btn-outline\" id=\"mz-g-prev\"" + (guide.i === 0 ? " disabled" : "") + ">← Trước</button>" +
        "<span class=\"step-counter\">" + counter + "</span>" +
        "<button type=\"button\" class=\"btn\" id=\"mz-g-next\">" + (guide.i === guide.steps.length - 1 ? "Làm lại ↺" : "Tiếp →") + "</button></div>" +
        // Bước cuối: chỉ đường sang phần tính tiếp (không để em dừng ở biểu đồ)
        (guide.i === guide.steps.length - 1 ? "<p class=\"guide-next\">Đã vẽ xong biểu đồ. Phần tiếp theo: <button type=\"button\" class=\"btn btn-outline btn-small\" data-go=\"mz-btn-tau\"><span>Tính τ · Bền · Góc xoắn · Cứng →</span></button></p>" : "") +
        "</div>";
      panel.hidden = false;
      var nextB = document.getElementById("mz-g-next");
      if (card && !guide.seen[guide.i]) nextB.disabled = true;
      if (ask) window.Predict.bind(panel.querySelector(".predict"), ask, guide.seen[guide.i], function () {
        if (!guide.seen[guide.i]) { guide.seen[guide.i] = true; render(); }
        nextB.disabled = false;
        var h3 = panel.querySelector(".guide-step h3");
        if (h3) h3.innerHTML = "Bước " + st.no + ". " + st.title;
      }, card ? { noSkip: true } : undefined);
      document.getElementById("mz-g-prev").addEventListener("click", function () {
        guide.i = Math.max(0, guide.i - 1);
        render();
        showGuide();
      });
      document.getElementById("mz-g-next").addEventListener("click", function () {
        guide.i = guide.i === guide.steps.length - 1 ? 0 : guide.i + 1;
        render();
        showGuide();
      });
    }

    /* ----- Chế độ 3: Tôi tự vẽ ----- */
    function showSelf() {
      var res = curRes();
      var names = segNames();
      var rowsHtml = res.segments.map(function (s, i) {
        return "<div class=\"self-row\" data-i=\"" + i + "\">" +
          "<p class=\"self-name\"><span class=\"seg-pill\">" + names[i] + "</span> Đoạn " + names[i] + ": x = " + fmt(s.x0) + " → " + fmt(s.x1) + " m</p>" +
          "<div class=\"field\"><label for=\"mz-ss-" + i + "\">Dấu " + MZ + "</label>" +
          "<select id=\"mz-ss-" + i + "\" data-k=\"sign\"><option value=\"\">— Chọn —</option><option value=\"pos\">Dương (+)</option>" +
          "<option value=\"neg\">Âm (−)</option><option value=\"zero\">Bằng 0</option></select></div>" +
          "<div class=\"field\"><label for=\"mz-sv-" + i + "\">Trị số |" + MZ + "| (" + UNIT + ")</label>" +
          "<input id=\"mz-sv-" + i + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"val\"></div>" +
          "<p class=\"self-result\" aria-live=\"polite\"></p></div>";
      }).join("");
      panel.innerHTML =
        "<div class=\"solution-block\"><h3>Tự luyện: em tự vẽ biểu đồ " + MZ + "</h3>" +
        "<p class=\"hint\">Vẽ từ trái sang phải. Với mỗi đoạn (tên đoạn ghi dưới biểu đồ), chọn dấu và nhập trị số " + MZ + ". " +
        "Hình sẽ vẽ thử theo lựa chọn của bạn (nét đứt).</p>" +
        "<div class=\"self-list\">" + rowsHtml + "</div>" +
        "<div class=\"lt-hint-box\"><button type=\"button\" class=\"btn btn-outline btn-small lt-hint-btn\" id=\"mz-hint\">Gợi ý 1/3</button><ol class=\"lt-hints\" aria-live=\"polite\"></ol></div>" +
        "<p class=\"form-message\" id=\"mz-self-msg\" role=\"alert\"></p>" +
        "<div class=\"builder-actions\"><button type=\"button\" class=\"btn\" id=\"mz-check\">Kiểm tra</button>" +
        "<button type=\"button\" class=\"btn btn-outline\" id=\"mz-self-reset\">Làm lại</button>" +
        "<button type=\"button\" class=\"btn btn-outline\" id=\"mz-self-new\">Đề khác</button>" +
        "<button type=\"button\" class=\"btn btn-outline\" id=\"mz-answer\">Xem đáp án</button></div></div>";
      panel.hidden = false;

      var selfRows = panel.querySelectorAll(".self-row");
      function readStudent(strict) {
        var errs = [];
        var vals = [];
        selfRows.forEach(function (row, i) {
          var sg = row.querySelector("[data-k=sign]").value;
          var input = row.querySelector("[data-k=val]");
          input.disabled = sg === "zero";
          var v = parseNum(input.value);
          var val = null;
          if (sg === "zero") val = 0;
          else if (sg && !isNaN(v) && v > 0) val = sg === "pos" ? v : -v;
          else if (strict) {
            if (!sg) errs.push("Đoạn " + names[i] + ": hãy chọn dấu M<sub>z</sub>.");
            else if (isNaN(v)) errs.push("Đoạn " + names[i] + ": hãy nhập trị số M<sub>z</sub> (một số dương).");
            else errs.push("Đoạn " + names[i] + ": đã chọn dấu " + (sg === "pos" ? "dương" : "âm") + " thì trị số phải lớn hơn 0 (nếu bằng 0 hãy chọn “Bằng 0”).");
          }
          vals.push(val);
        });
        return { vals: vals, errs: errs };
      }
      /* D6 (rà soát lần 5, mục IV): ba mức gợi ý theo ba lần bấm. Mức 1 nhớ quy tắc, mức 2 cách làm và số liệu,
       * mức 3 là phép cộng còn thiếu kết quả của đoạn đầu tiên em chưa làm đúng. Đáp số chỉ hiện khi bấm Xem đáp án. */
      (function () {
        var hb = document.getElementById("mz-hint"), ol = hb.parentNode.querySelector(".lt-hints"), lv = 0;
        var segs = curRes().segments, loads = current.model.moments.slice().sort(function (a, b) { return a.x - b.x; });
        hb.addEventListener("click", function () {
          if (lv >= 3) return;
          var txt;
          if (lv === 0) txt = "" + MZ + " của một đoạn bằng tổng đại số các mômen xoắn nằm giữa đầu tự do và mặt cắt (xét phần bên trái mặt cắt).";
          else if (lv === 1) txt = "Đi từ đầu tự do bên trái sang ngàm. Mỗi mômen gặp trên đường làm " + MZ + " nhảy đúng bằng trị số của nó; mẹo đọc hình: mũi tên ở mặt trước trục hướng lên ↑ là (+), hướng xuống ↓ là (−). Các mômen: " + loads.map(function (l) { return l.name + " = " + fmt(l.M) + " kN·m tại x = " + fmt(l.x) + " m"; }).join("; ") + ".";
          else {
            // Đoạn đầu tiên chưa được chấm đúng mà phía trước đã có tải (đoạn chưa có tải nào thì quá dễ, không cần gợi ý)
            var open = segs.map(function (sg, i) { return i; }).filter(function (i) { return !(self.checked && !self.wrong[i]); });
            var k = open.filter(function (i) { return loads.some(function (l) { return l.x <= segs[i].x0 + 1e-9; }); })[0];
            if (k === undefined) k = open.length ? open[0] : 0;
            var sg = segs[k], before = loads.filter(function (l) { return l.x <= sg.x0 + 1e-9; });
            txt = "Đoạn " + names[k] + ": " + MZ + " = " + (before.length ? before.map(function (l) { return "(" + (l.sign > 0 ? "+" : "−") + fmt(l.M) + ")"; }).join(" + ") + " = ?"
              : "0 (chưa có " + "mômen" + " nào giữa đầu tự do và mặt cắt)") + ". Em tính rồi điền vào ô của đoạn " + names[k] + ".";
          }
          var li = document.createElement("li");
          li.innerHTML = "<span class=\"lt-hint-lv\">Gợi ý " + (lv + 1) + ":</span> " + txt;
          ol.appendChild(li);
          lv++;
          hb.textContent = lv >= 3 ? "Đã xem hết gợi ý" : "Gợi ý " + (lv + 1) + "/3";
          hb.disabled = lv >= 3;
        });
      })();
      var selfMsg = document.getElementById("mz-self-msg");
      function onChange() {
        self.values = readStudent(false).vals;
        self.checked = false;
        setSelfDone(false);
        selfRows.forEach(function (row) { row.classList.remove("is-ok", "is-wrong"); row.querySelector(".self-result").innerHTML = ""; });
        selfMsg.textContent = "";
        selfMsg.className = "form-message";
        render();
      }
      panel.querySelector(".self-list").addEventListener("input", onChange);
      panel.querySelector(".self-list").addEventListener("change", onChange);
      document.getElementById("mz-check").addEventListener("click", function () {
        var st = readStudent(true);
        self.values = st.vals;
        if (st.errs.length) {
          selfMsg.innerHTML = st.errs.join("<br>");
          selfMsg.className = "form-message is-error";
          self.checked = false;
          render();
          return;
        }
        var d = diagnoseWithSections(curRes(), st.vals, curPts());
        self.wrong = d.map(function (r) { return !r.ok; });
        self.checked = true;
        setSelfDone(d.every(function (r) { return r.ok; }));
        var good = 0;
        d.forEach(function (r, i) {
          selfRows[i].classList.toggle("is-ok", r.ok);
          selfRows[i].classList.toggle("is-wrong", !r.ok);
          selfRows[i].querySelector(".self-result").innerHTML = (r.ok ? "✔ " : "✘ ") + r.msg;
          if (r.ok) good++;
        });
        if (good === d.length) {
          selfMsg.innerHTML = "✔ Chính xác tất cả " + d.length + " đoạn! Biểu đồ khởi đầu tại trục và trở về trục tại ngàm.";
          selfMsg.className = "form-message is-ok";
        } else {
          selfMsg.innerHTML = "Đúng " + good + "/" + d.length + " đoạn. Xem giải thích ở từng đoạn bị đánh dấu ✘.";
          selfMsg.className = "form-message is-error";
        }
        render();
      });
      document.getElementById("mz-self-reset").addEventListener("click", function () { startSelf(); });
      document.getElementById("mz-self-new").addEventListener("click", function () {
        fill(randomProblem());
        if (submit()) startSelf();
      });
      document.getElementById("mz-answer").addEventListener("click", function () { setMode("full"); showFull(); });
    }

    function startSelf() {
      setSelfDone(false);
      self = { values: curRes().segments.map(function () { return null; }), wrong: [], checked: false };
      setMode("self");
      showSelf();
    }

    /* ----- Chế độ 4: Tính ứng suất tiếp từng đoạn (Jρ, Wo, τmax) ----- */
    function secFields(prefix, c, errs) {
      var e = errs || {};
      return "<div class=\"field\"><label for=\"" + prefix + "-k\">Tiết diện</label>" +
        "<select id=\"" + prefix + "-k\" data-k=\"kind\"><option value=\"dac\">Tròn đặc</option><option value=\"rong\">Tròn rỗng</option></select>" +
        "<p class=\"field-error\">" + (e.kind || "") + "</p></div>" +
        "<div class=\"field\"><label for=\"" + prefix + "-D\">Đường kính D (" + UNIT_D[tau.dUnit].t + ")</label>" +
        "<input id=\"" + prefix + "-D\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"D\">" +
        "<p class=\"field-error\">" + (e.D || "") + "</p></div>" +
        "<div class=\"field mz-d-field\"><label for=\"" + prefix + "-d\">Đường kính trong d (" + UNIT_D[tau.dUnit].t + ")</label>" +
        "<input id=\"" + prefix + "-d\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"d\">" +
        "<p class=\"field-error\">" + (e.d || "") + "</p></div>";
    }

    function bindSec(box, c, onChange) {
      ["kind", "D", "d"].forEach(function (k) {
        var inp = box.querySelector("[data-k=" + k + "]");
        inp.value = c[k];
        var err = inp.parentNode.querySelector(".field-error");
        if (err && err.textContent) inp.setAttribute("aria-invalid", "true");
        var h = function () { c[k] = inp.value; showD(); onChange(); };
        inp.addEventListener("input", h);
        inp.addEventListener("change", h);
      });
      function showD() { box.querySelector(".mz-d-field").hidden = c.kind !== "rong"; }
      showD();
    }

    // Ví dụ giáo trình: khung mới dùng một ô chọn (ít chỗ bấm trên điện thoại); trang khác giữ hàng nút
    function tbPicker() {
      if (document.querySelector(".khung")) {
        return "<div class=\"tb-pick\"><label for=\"mz-tb-pick\">Chọn ví dụ giáo trình</label><select id=\"mz-tb-pick\"><option value=\"\">— Chọn để điền sẵn đề —</option>" +
          TEXTBOOK.map(function (ex, i) { return "<option value=\"" + i + "\">" + ex.label + " · " + ex.note.replace(/<[^>]+>/g, "") + "</option>"; }).join("") + "</select></div>";
      }
      return "<div class=\"tb-examples\"><p class=\"tb-examples-title\">Thử nhanh với ví dụ của giáo trình</p><div class=\"tb-examples-list\">" +
        TEXTBOOK.map(function (ex, i) {
          return "<button type=\"button\" class=\"tb-chip\" data-ex=\"" + i + "\"><strong>" + ex.label + "</strong><span>" + ex.note + "</span></button>";
        }).join("") +
        "</div><p class=\"field-note\">Bấm một ví dụ: website tự điền mômen, tiết diện và [τ] theo đề rồi tính ngay. Dữ liệu đang nhập sẽ được thay bằng đề của ví dụ.</p></div>";
    }

    function showTau() {
      panel.innerHTML =
        "<div class=\"solution-block\"><h3>Tính ứng suất tiếp từng đoạn</h3>" +
        tbPicker() +
        "<p class=\"unit-line\">Đơn vị: D, d (cm); " + JR + " (cm⁴); " + WO + " (cm³); " + MZ + " (kN·m → kN·cm); " + TMAX + " (kN/cm²). Công thức: " +
        TMAX + " = |" + MZ + "| / " + WO + "</p>" +
        "<div class=\"field mz-unit-d ext-only\"><label for=\"mz-unit-d\">Đơn vị đường kính D, d</label><select id=\"mz-unit-d\">" + unitOptions(UNIT_D, tau.dUnit) + "</select></div>" +
        "<h4>Tiết diện ban đầu (từ đầu trái)</h4>" +
        "<p class=\"field-note\">Ô điền sẵn theo Ví dụ 8 (Hình 8.18) của giáo trình: tròn đặc d = 7,5 cm, [τ] = 12 kN/cm². Đề khác thì sửa ô.</p>" +
        "<div class=\"section-row mz-sec-row\" id=\"mz-s0\"></div>" +
        "<h4>Điểm đổi tiết diện</h4>" +
        "<p class=\"field-note\">Mỗi điểm có vị trí x (0 &lt; x &lt; L) và tiết diện mới của đoạn phía sau điểm đó. Điểm đổi tiết diện <strong>không phải mômen ngoài</strong>: " +
        MZ + " không có bước nhảy tại đó. Mỗi đoạn được chọn tròn đặc hoặc tròn rỗng.</p>" +
        "<div class=\"section-list\" id=\"mz-sections\"></div>" +
        "<button type=\"button\" class=\"btn btn-outline btn-small\" id=\"mz-sec-add\">+ Thêm điểm đổi tiết diện</button>" +
        "<p class=\"field-error\" id=\"mz-sec-err\"></p>" +
        "<p class=\"form-message\" id=\"mz-tau-msg\" role=\"alert\"></p>" +
        "<div class=\"builder-actions\"><button type=\"button\" class=\"btn\" id=\"mz-tau-go\">Tính ứng suất tiếp</button></div>" +
        "<div id=\"mz-tau-out\"></div>" +
        "<div class=\"strength-block tau-strength\" id=\"mz-strength\" hidden><h3>Kiểm tra bền</h3>" +
        "<p class=\"unit-line\">Điều kiện bền: " + TMAX + " = |" + MZ + "| / " + WO + " ≤ " + ALLOW_T + ". Đơn vị: kN/cm²</p>" +
        "<div class=\"stiff-fields\"><div class=\"field\"><label for=\"mz-allow\">Ứng suất tiếp cho phép [τ] (<span id=\"mz-allow-u\">" + UNIT_S[tau.sUnit].t + "</span>)</label>" +
        "<input id=\"mz-allow\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" aria-describedby=\"mz-allow-err\">" +
        "<p class=\"field-error\" id=\"mz-allow-err\"></p></div>" +
        "<div class=\"field ext-only\"><label for=\"mz-allow-unit\">Đơn vị của [τ]</label><select id=\"mz-allow-unit\">" + unitOptions(UNIT_S, tau.sUnit) + "</select></div></div>" +
        "<p class=\"field-note ext-only\">1 kN/cm² = 10 MPa = 10⁷ N/m². Website đổi về kN/cm² trước khi so sánh.</p>" +
        "<p class=\"form-message\" id=\"mz-check-msg\" role=\"alert\"></p>" +
        "<div class=\"builder-actions\"><button type=\"button\" class=\"btn\" id=\"mz-check-go\">Kiểm tra bền</button>" +
        "<button type=\"button\" class=\"btn btn-outline\" id=\"mz-check-guide\">Hướng dẫn tôi kiểm tra bền</button></div>" +
        "<div id=\"mz-check-out\"></div></div>" +
        "<div class=\"strength-block tau-strength twist-block\" id=\"mz-twist\" hidden><h3>Góc xoắn và kiểm tra cứng</h3>" +
        "<p class=\"unit-line\">φ = " + MZ + "·l / (G·" + JR + ") (rad); " + TH + " = " + MZ + " / (G·" + JR + "). Đơn vị: " + MZ + " (kN·cm), l (cm), G (kN/cm²), " + JR + " (cm⁴)</p>" +
        "<div class=\"stiff-fields\"><div class=\"field\"><label for=\"mz-G\">Môđun đàn hồi trượt G (<span id=\"mz-G-u\">" + UNIT_S[tau.gUnit].t + "</span>)</label>" +
        "<input id=\"mz-G\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" aria-describedby=\"mz-G-err mz-G-note\">" +
        "<p class=\"field-error\" id=\"mz-G-err\"></p></div>" +
        "<div class=\"field ext-only\"><label for=\"mz-G-unit\">Đơn vị của G</label><select id=\"mz-G-unit\">" + unitOptions(UNIT_S, tau.gUnit) + "</select></div></div><div class=\"field\">" +
        "<p class=\"field-note\" id=\"mz-G-note\">Các ví dụ của giáo trình thường dùng G = 8·10³ = 8000 kN/cm² (Ví dụ 7 dùng 1,15·10⁴, nhập 11500). Ô này đã điền sẵn 8000.</p></div>" +
        "<p class=\"form-message\" id=\"mz-twist-msg\" role=\"alert\"></p>" +
        "<div class=\"builder-actions\"><button type=\"button\" class=\"btn\" id=\"mz-twist-go\">Tính góc xoắn</button>" +
        "<button type=\"button\" class=\"btn btn-outline\" id=\"mz-twist-guide\">Hướng dẫn tôi tính góc xoắn</button></div>" +
        "<div id=\"mz-twist-out\"></div>" +
        "<div class=\"stiff-sub\" id=\"mz-stiff\" hidden><h4>Kiểm tra cứng</h4>" +
        "<p class=\"unit-line\">Điều kiện cứng: " + THMAX + " = |" + MZ + "| / (G·" + JR + ") ≤ " + ALLOW_TH + "</p>" +
        "<div class=\"stiff-fields\"><div class=\"field\"><label for=\"mz-allowth\">Góc xoắn tỷ đối cho phép [θ]</label>" +
        "<input id=\"mz-allowth\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" aria-describedby=\"mz-allowth-err\">" +
        "<p class=\"field-error\" id=\"mz-allowth-err\"></p></div>" +
        "<div class=\"field\"><label for=\"mz-thunit\">Đơn vị của số em nhập ở ô [θ]</label>" +
        "<select id=\"mz-thunit\"><option value=\"radm\">rad/m</option><option value=\"degm\">độ/m</option></select></div></div>" +
        "<p class=\"field-note\">Giáo trình: thường [θ] = 0,15 độ/m (ô này điền sẵn); Ví dụ 8 cho [θ] = 0,1 rad/m. Chọn đúng đơn vị theo đề. Đổi đơn vị ở đây <strong>không</strong> đổi số đã nhập (ví dụ 0,022 rad/m ≈ 1,3 độ/m).</p>" +
        "<p class=\"form-message\" id=\"mz-stiff-msg\" role=\"alert\"></p>" +
        "<div class=\"builder-actions\"><button type=\"button\" class=\"btn\" id=\"mz-stiff-go\">Kiểm tra cứng</button>" +
        "<button type=\"button\" class=\"btn btn-outline\" id=\"mz-stiff-guide\">Hướng dẫn tôi kiểm tra cứng</button></div>" +
        "<div id=\"mz-stiff-out\"></div></div></div>" +
        "<div class=\"strength-block tau-strength ext-only\" id=\"mz-design\" hidden><h3>Chọn kích thước · Tải trọng cho phép</h3>" +
        "<p class=\"unit-line\">Dùng [τ], G, [θ] đã nhập ở trên. Bền: " + WO + " ≥ |" + MZ + "|/[τ], " + MZ + " ≤ [τ]·" + WO + ". Cứng: " + JR + " ≥ |" + MZ + "|/(G·[θ]), " + MZ + " ≤ [θ]·G·" + JR + "</p>" +
        "<div class=\"stiff-fields\"><div class=\"field\"><label for=\"mz-dz-kind\">Trục cần chọn</label><select id=\"mz-dz-kind\"><option value=\"dac\">Tròn đặc</option><option value=\"rong\">Tròn rỗng, biết η = d/D</option></select></div>" +
        "<div class=\"field\" id=\"mz-dz-eta-f\" hidden><label for=\"mz-dz-eta\">η = d/D (0 &lt; η &lt; 1)</label><input id=\"mz-dz-eta\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\"></div></div>" +
        "<p class=\"form-message\" id=\"mz-dz-msg\" role=\"alert\"></p>" +
        "<div class=\"builder-actions\"><button type=\"button\" class=\"btn\" id=\"mz-dz-ben\">Chọn D theo điều kiện bền</button>" +
        "<button type=\"button\" class=\"btn btn-outline\" id=\"mz-dz-cung\">Chọn D theo điều kiện cứng</button>" +
        "<button type=\"button\" class=\"btn btn-outline\" id=\"mz-dz-load\">Tải trọng cho phép từng đoạn</button></div>" +
        "<div id=\"mz-dz-out\"></div></div></div>";
      panel.hidden = false;

      panel.querySelectorAll(".tb-chip").forEach(function (b) {
        b.addEventListener("click", function () { loadTextbook(TEXTBOOK[Number(b.getAttribute("data-ex"))]); });
      });
      var tbSel = document.getElementById("mz-tb-pick");
      if (tbSel) tbSel.addEventListener("change", function () { if (tbSel.value !== "") loadTextbook(TEXTBOOK[Number(tbSel.value)]); });

      var s0Box = document.getElementById("mz-s0");
      var secBox = document.getElementById("mz-sections");
      var addSec = document.getElementById("mz-sec-add");
      var out = document.getElementById("mz-tau-out");
      var msg = document.getElementById("mz-tau-msg");
      var strengthBox = document.getElementById("mz-strength");
      var allowIn = document.getElementById("mz-allow");
      var allowErr = document.getElementById("mz-allow-err");
      var checkMsg = document.getElementById("mz-check-msg");
      var checkOut = document.getElementById("mz-check-out");
      allowIn.value = tau.allow;
      var twistBox = document.getElementById("mz-twist");
      var gIn = document.getElementById("mz-G");
      var gErr = document.getElementById("mz-G-err");
      var twistMsg = document.getElementById("mz-twist-msg");
      var twistOut = document.getElementById("mz-twist-out");
      var stiffBox = document.getElementById("mz-stiff");
      var thIn = document.getElementById("mz-allowth");
      var thUnit = document.getElementById("mz-thunit");
      var thErr = document.getElementById("mz-allowth-err");
      var stiffMsg = document.getElementById("mz-stiff-msg");
      var stiffOut = document.getElementById("mz-stiff-out");
      gIn.value = tau.G;
      thIn.value = tau.allowTh;
      thUnit.value = tau.thUnit;
      var designBox = document.getElementById("mz-design");
      var dzOut = document.getElementById("mz-dz-out");
      var dzMsg = document.getElementById("mz-dz-msg");
      var dzKind = document.getElementById("mz-dz-kind");
      var dzEta = document.getElementById("mz-dz-eta");
      document.getElementById("mz-unit-d").addEventListener("change", function () {
        tau.dUnit = this.value;
        renderS0();
        renderSections();
        invalidate();
      });
      document.getElementById("mz-allow-unit").addEventListener("change", function () { tau.sUnit = this.value; document.getElementById("mz-allow-u").textContent = UNIT_S[tau.sUnit].t; clearCheck(); dzOut.innerHTML = ""; });
      document.getElementById("mz-G-unit").addEventListener("change", function () { tau.gUnit = this.value; document.getElementById("mz-G-u").textContent = UNIT_S[tau.gUnit].t; clearTwist(); dzOut.innerHTML = ""; });
      dzKind.addEventListener("change", function () { document.getElementById("mz-dz-eta-f").hidden = dzKind.value !== "rong"; dzOut.innerHTML = ""; });
      dzEta.addEventListener("input", function () { dzOut.innerHTML = ""; });
      function dzError(t) { dzMsg.textContent = t; dzMsg.className = "form-message is-error"; dzOut.innerHTML = ""; }
      function dzEtaVal() {
        if (dzKind.value !== "rong") return 0;
        var e = parseNum(dzEta.value);
        return e > 0 && e < 1 ? e : NaN;
      }
      function readTau() { var v = validateAllowTau(tau.allow); return v.ok ? v.value * UNIT_S[tau.sUnit].f : null; }
      function readG() { var v = validateG(tau.G); return v.ok ? v.value * UNIT_S[tau.gUnit].f : null; }
      function readTh() { var v = validateAllowTheta(tau.allowTh); return v.ok ? thetaPerCm(v.value, tau.thUnit) : null; }
      document.getElementById("mz-dz-ben").addEventListener("click", function () {
        var a = readTau(), e = dzEtaVal();
        if (a === null) return dzError("Hãy nhập [τ] hợp lệ ở khu Kiểm tra bền phía trên.");
        if (isNaN(e)) return dzError("Hãy nhập η = d/D trong khoảng 0 < η < 1.");
        dzMsg.textContent = ""; dzMsg.className = "form-message";
        dzOut.innerHTML = "<div class=\"guide-block\"><h4>Chọn D theo điều kiện bền</h4>" + designTextTau(chooseDTau(mzMax(current.res), a, e), a) +
          "<p class=\"field-note\">Chọn kích thước thực tế làm tròn <strong>lên</strong> (ví dụ giáo trình: d ≥ 1,82 cm, chọn d = 2 cm).</p></div>";
      });
      document.getElementById("mz-dz-cung").addEventListener("click", function () {
        var G = readG(), th = readTh(), e = dzEtaVal();
        if (G === null) return dzError("Hãy nhập G hợp lệ ở khu Góc xoắn phía trên.");
        if (th === null) return dzError("Hãy nhập [θ] hợp lệ ở khu Kiểm tra cứng phía trên.");
        if (isNaN(e)) return dzError("Hãy nhập η = d/D trong khoảng 0 < η < 1.");
        dzMsg.textContent = ""; dzMsg.className = "form-message";
        dzOut.innerHTML = "<div class=\"guide-block\"><h4>Chọn D theo điều kiện cứng</h4>" + designTextTheta(chooseDTheta(mzMax(current.res), G, th, e), G, parseNum(tau.allowTh), tau.thUnit) +
          "<p class=\"field-note\">Khi phải thỏa cả bền và cứng, chọn D lớn hơn trong hai kết quả rồi làm tròn lên.</p></div>";
      });
      document.getElementById("mz-dz-load").addEventListener("click", function () {
        var a = readTau(), G = readG(), th = readTh();
        if (!tau.result) { dzError(NO_TAU); focusBadSec(); return; }
        if (a === null && (G === null || th === null)) return dzError("Hãy nhập [τ] (hoặc G và [θ]) ở các khu phía trên.");
        dzMsg.textContent = ""; dzMsg.className = "form-message";
        var rowsL = allowLoads(tau.result, a, G, th);
        dzOut.innerHTML = "<div class=\"guide-block\"><h4>Tải trọng cho phép từng đoạn</h4>" + loadWarn(rowsL) +
          "<div class=\"table-wrap\"><table class=\"summary-table nz-table stress-table tau-table\"><thead><tr><th scope=\"col\">Đoạn</th><th scope=\"col\">|" + MZ + "| (kN·m)</th>" +
          "<th scope=\"col\">[" + MZ + "] bền = [τ]·" + WO + "</th><th scope=\"col\">[" + MZ + "] cứng = [θ]·G·" + JR + "</th><th scope=\"col\">Đạt?</th></tr></thead><tbody>" +
          rowsL.map(function (q) {
            return "<tr><td><strong>" + q.name + "</strong></td><td>" + fmt(Math.abs(q.Mz)) + "</td><td>" + (q.ben === null ? "—" : fmtDown(q.ben)) + "</td><td>" + (q.cung === null ? "—" : fmtDown(q.cung)) +
              "</td><td>" + (q.ok === null ? "—" : q.ok ? "<span class=\"st-keo\">đạt</span>" : "<span class=\"st-nen\">vượt</span>") + "</td></tr>";
          }).join("") + "</tbody></table></div>" +
          "<p class=\"field-note\">Mỗi đoạn: |" + MZ + "| phải ≤ [" + MZ + "] (lấy giá trị nhỏ hơn khi xét cả bền và cứng). Đơn vị kN·m; [" + MZ + "] đã làm tròn <strong>xuống</strong> để không vượt giới hạn.</p></div>";
      });

      function clearStiff() {
        tau.stiff = null;
        tau.smode = null;
        stiffOut.innerHTML = "";
      }

      function clearTwist() {
        tau.twist = null;
        tau.tmode = null;
        twistOut.innerHTML = "";
        stiffBox.hidden = true;
        clearStiff();
      }

      function clearCheck() {
        tau.check = null;
        tau.cmode = null;
        checkOut.innerHTML = "";
      }

      // Sửa 24/12 (việc 1): chưa có kết quả ứng suất thì nhắn đúng một câu và đưa con trỏ tới ô tiết diện sai (hoặc nút Tính ứng suất tiếp)
      var NO_TAU = "Hãy bấm Tính ứng suất trước (xem lại các ô báo đỏ).";
      function focusBadSec() {
        var bad = panel.querySelector("#mz-s0 input[aria-invalid=true], #mz-sections input[aria-invalid=true]") ||
          Array.prototype.filter.call(panel.querySelectorAll("#mz-s0 input, #mz-sections input"), function (x) { return x.offsetParent && !x.value.trim(); })[0] ||
          document.getElementById("mz-tau-go");
        if (bad && bad.focus) { bad.focus({ preventScroll: true }); if (bad.scrollIntoView) bad.scrollIntoView({ behavior: "smooth", block: "center" }); }
      }
      function invalidate() {
        if (!tau.result) return;
        tau.result = null;
        strengthBox.hidden = true;
        twistBox.hidden = true;
        designBox.hidden = true;
        dzOut.innerHTML = "";
        dzMsg.textContent = "";
        dzMsg.className = "form-message";
        clearCheck();
        clearTwist();
        out.innerHTML = "";
        msg.textContent = "";
        msg.className = "form-message";
        render();
      }

      function renderS0(errs) {
        s0Box.innerHTML = secFields("mz-s0", tau.s0, errs);
        bindSec(s0Box, tau.s0, invalidate);
      }

      function renderSections(errs) {
        secBox.innerHTML = "";
        tau.changes.forEach(function (c, i) {
          var e = errs && errs[i] ? errs[i] : {};
          var row = document.createElement("div");
          row.className = "section-row mz-sec-row";
          row.innerHTML =
            "<p class=\"load-name\">Điểm đổi tiết diện " + (i + 1) + "</p>" +
            "<div class=\"field\"><label for=\"mz-sx-" + c.id + "\">Vị trí x (m)</label>" +
            "<input id=\"mz-sx-" + c.id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"x\">" +
            "<p class=\"field-error\">" + (e.x || "") + "</p></div>" +
            secFields("mz-sc-" + c.id, c, e) +
            "<button type=\"button\" class=\"btn btn-outline btn-small load-del\" aria-label=\"Xóa điểm đổi tiết diện " + (i + 1) + "\">Xóa</button>";
          var xin = row.querySelector("[data-k=x]");
          xin.value = c.x;
          if (e.x) xin.setAttribute("aria-invalid", "true");
          xin.addEventListener("input", function () { c.x = xin.value; invalidate(); });
          bindSec(row, c, invalidate);
          row.querySelector(".load-del").addEventListener("click", function () {
            tau.changes = tau.changes.filter(function (q) { return q !== c; });
            renderSections();
            invalidate();
          });
          secBox.appendChild(row);
        });
        addSec.disabled = tau.changes.length >= MAX_SECTIONS;
        addSec.textContent = tau.changes.length >= MAX_SECTIONS ? "Đã đủ " + MAX_SECTIONS + " điểm" : "+ Thêm điểm đổi tiết diện";
      }

      addSec.addEventListener("click", function () {
        if (tau.changes.length >= MAX_SECTIONS) return;
        tau.changes.push({ id: tau.nextId++, x: "", kind: "dac", D: "", d: "" });
        renderSections();
        invalidate();
        var ins = secBox.querySelectorAll(".section-row:last-child input");
        if (ins[0]) ins[0].focus();
      });
      renderS0();
      renderSections();

      document.getElementById("mz-tau-go").addEventListener("click", function () {
        var fD = UNIT_D[tau.dUnit].f;
        var s0b = { kind: tau.s0.kind, D: toBase(tau.s0.D, fD), d: toBase(tau.s0.d, fD) };
        var v = validateShaftSections(s0b, tau.changes.map(function (c) { return { x: c.x, kind: c.kind, D: toBase(c.D, fD), d: toBase(c.d, fD) }; }), current.res.L);
        renderS0(v.errors.s0);
        renderSections(v.errors.changes);
        document.getElementById("mz-sec-err").textContent = v.errors.general;
        if (!v.ok) {
          msg.textContent = "Dữ liệu tiết diện chưa hợp lệ. Hãy sửa các ô có thông báo màu đỏ (D > 0; trục rỗng: 0 < d < D; 0 < x < L).";
          msg.className = "form-message is-error";
          return;
        }
        msg.textContent = "";
        msg.className = "form-message";
        tau.result = computeTau(current.res, v.sec0, v.changes);
        tau.step = 0;
        clearCheck();
        clearTwist();
        // lời báo "Hãy bấm Tính ứng suất tiếp… trước" không còn đúng nữa
        [checkMsg, twistMsg, stiffMsg, dzMsg].forEach(function (m) { if (/trước/.test(m.textContent)) { m.textContent = ""; m.className = "form-message"; } });
        strengthBox.hidden = false;
        twistBox.hidden = false;
        designBox.hidden = false;
        dzOut.innerHTML = "";
        renderOut();
        render();
      });
      if (tau.result) {
        strengthBox.hidden = false;
        twistBox.hidden = false;
        designBox.hidden = false;
        renderOut();
        renderCheck();
        if (tau.twist) { stiffBox.hidden = false; renderTwist(); renderStiff(); }
      }

      /* ----- Góc xoắn φ, θ ----- */
      gIn.addEventListener("input", function () {
        tau.G = gIn.value;
        twistMsg.textContent = "";
        twistMsg.className = "form-message";
        clearTwist();
      });

      function runTwist(tmode) {
        // Hiệu chỉnh 20/12: chưa có kết quả ứng suất (ô trống, dữ liệu sai) thì chưa tính góc xoắn, không báo lỗi JavaScript
        if (!tau.result) {
          twistMsg.textContent = NO_TAU;
          twistMsg.className = "form-message is-error";
          focusBadSec();
          return;
        }
        var v = validateG(tau.G);
        gErr.textContent = v.error;
        if (v.error) gIn.setAttribute("aria-invalid", "true"); else gIn.removeAttribute("aria-invalid");
        if (!v.ok) {
          clearTwist();
          twistMsg.textContent = "Dữ liệu chưa hợp lệ. Hãy nhập G là một số lớn hơn 0.";
          twistMsg.className = "form-message is-error";
          return;
        }
        twistMsg.textContent = "";
        twistMsg.className = "form-message";
        tau.twist = computeTwist(tau.result, v.value * UNIT_S[tau.gUnit].f);
        tau.tmode = tmode;
        tau.tstep = 0;
        clearStiff();
        stiffBox.hidden = false;
        renderTwist();
      }
      document.getElementById("mz-twist-go").addEventListener("click", function () { runTwist("result"); });
      document.getElementById("mz-twist-guide").addEventListener("click", function () { runTwist("guide"); });

      function twistTable(t) {
        var body = t.rows.map(function (q) {
          var isMax = t.danger.indexOf(q.index) >= 0;
          return "<tr><td><strong>" + q.name + "</strong></td><td>" + fmtS(q.MzCm) + "</td><td>" + fmt(q.lcm) + "</td><td>" + fmt3(q.J) +
            "</td><td>" + fmtSig(q.phi) + "</td><td>" + fmtSig(q.theta) + "</td><td>" + fmtSig(q.thetaDeg) +
            (isMax ? " <span class=\"danger-tag\">|θ| lớn nhất</span>" : "") + "</td></tr>";
        }).join("");
        return "<h4>Bảng góc xoắn từng đoạn</h4>" +
          "<p class=\"field-note tau-scroll-hint\" id=\"mz-tw-hint\" hidden>Vuốt ngang để xem đầy đủ φ và " + TH + ".</p>" +
          "<div class=\"table-wrap\" id=\"mz-tw-wrap\"><table class=\"summary-table nz-table stress-table tau-table twist-table\"><thead><tr>" +
          "<th scope=\"col\">Đoạn</th><th scope=\"col\">" + MZ + " (kN·cm)</th><th scope=\"col\">l (cm)</th><th scope=\"col\">" + JR + " (cm⁴)</th>" +
          "<th scope=\"col\">φ (rad)</th><th scope=\"col\">" + TH + " (rad/m)</th><th scope=\"col\">" + TH + " (độ/m)</th></tr></thead><tbody>" + body +
          "</tbody><tfoot><tr class=\"twist-total\"><td colspan=\"4\"><strong>Tổng: φ<sub>" + t.freeName + "</sub></strong></td><td colspan=\"3\"><strong>" + fmtSig(t.phiTotal) +
          " rad</strong> (" + dirWord(t.phiTotal) + ")</td></tr></tfoot></table></div>";
      }

      function renderTwist() {
        var t = tau.twist;
        if (!t) { twistOut.innerHTML = ""; return; }
        if (tau.tmode === "result") {
          twistOut.innerHTML = twistResult(t) + twistTable(t);
        } else {
          var steps = twistSteps(t);
          var st = steps[tau.tstep];
          twistOut.innerHTML =
            "<div class=\"guide-block\"><h4>Hướng dẫn tôi tính góc xoắn</h4>" +
            "<div class=\"progress\" aria-hidden=\"true\"><div class=\"progress-bar\" style=\"width:" + Math.round((tau.tstep + 1) / steps.length * 100) + "%\"></div></div>" +
            "<div class=\"guide-step\" aria-live=\"polite\"><h3>Bước " + (tau.tstep + 1) + ". " + st.title + "</h3>" + st.html + "</div>" +
            "<div class=\"step-controls\"><button type=\"button\" class=\"btn btn-outline\" id=\"mz-w-prev\"" + (tau.tstep === 0 ? " disabled" : "") + ">← Trước</button>" +
            "<span class=\"step-counter\">Bước " + (tau.tstep + 1) + " / " + steps.length + "</span>" +
            "<button type=\"button\" class=\"btn\" id=\"mz-w-next\">" + (tau.tstep === steps.length - 1 ? "Làm lại ↺" : "Tiếp →") + "</button></div></div>" +
            twistTable(t);
          document.getElementById("mz-w-prev").addEventListener("click", function () { tau.tstep = Math.max(0, tau.tstep - 1); renderTwist(); });
          document.getElementById("mz-w-next").addEventListener("click", function () {
            tau.tstep = tau.tstep === steps.length - 1 ? 0 : tau.tstep + 1;
            renderTwist();
          });
        }
        updateScrollHint();
      }

      /* ----- Kiểm tra cứng: θmax ≤ [θ] ----- */
      thIn.addEventListener("input", function () {
        tau.allowTh = thIn.value;
        stiffMsg.textContent = "";
        stiffMsg.className = "form-message";
        clearStiff();
      });
      thUnit.addEventListener("change", function () { tau.thUnit = thUnit.value; clearStiff(); });

      function runStiff(smode) {
        if (!tau.twist) {
          stiffMsg.textContent = "Hãy tính góc xoắn ở trên trước, rồi mới kiểm tra điều kiện cứng.";
          stiffMsg.className = "form-message is-error";
          return;
        }
        var v = validateAllowTheta(tau.allowTh);
        thErr.textContent = v.error;
        if (v.error) thIn.setAttribute("aria-invalid", "true"); else thIn.removeAttribute("aria-invalid");
        if (!v.ok) {
          clearStiff();
          stiffMsg.textContent = "Dữ liệu chưa hợp lệ. Hãy nhập [θ] là một số lớn hơn 0.";
          stiffMsg.className = "form-message is-error";
          return;
        }
        stiffMsg.textContent = "";
        stiffMsg.className = "form-message";
        tau.stiff = checkStiff(tau.twist, v.value, tau.thUnit);
        tau.smode = smode;
        tau.sstep = 0;
        renderStiff();
      }
      document.getElementById("mz-stiff-go").addEventListener("click", function () { runStiff("result"); });
      document.getElementById("mz-stiff-guide").addEventListener("click", function () { runStiff("guide"); });

      function renderStiff() {
        var c = tau.stiff;
        if (!c) { stiffOut.innerHTML = ""; return; }
        if (tau.smode === "result") { stiffOut.innerHTML = stiffResult(c); return; }
        var steps = stiffSteps(tau.twist, c);
        var st = steps[tau.sstep];
        stiffOut.innerHTML =
          "<div class=\"guide-block\"><h4>Hướng dẫn tôi kiểm tra cứng</h4>" +
          "<div class=\"progress\" aria-hidden=\"true\"><div class=\"progress-bar\" style=\"width:" + Math.round((tau.sstep + 1) / steps.length * 100) + "%\"></div></div>" +
          "<div class=\"guide-step\" aria-live=\"polite\"><h3>Bước " + (tau.sstep + 1) + ". " + st.title + "</h3>" + st.html + "</div>" +
          "<div class=\"step-controls\"><button type=\"button\" class=\"btn btn-outline\" id=\"mz-s-prev\"" + (tau.sstep === 0 ? " disabled" : "") + ">← Trước</button>" +
          "<span class=\"step-counter\">Bước " + (tau.sstep + 1) + " / " + steps.length + "</span>" +
          "<button type=\"button\" class=\"btn\" id=\"mz-s-next\">" + (tau.sstep === steps.length - 1 ? "Làm lại ↺" : "Tiếp →") + "</button></div></div>";
        document.getElementById("mz-s-prev").addEventListener("click", function () { tau.sstep = Math.max(0, tau.sstep - 1); renderStiff(); });
        document.getElementById("mz-s-next").addEventListener("click", function () {
          tau.sstep = tau.sstep === steps.length - 1 ? 0 : tau.sstep + 1;
          renderStiff();
        });
      }

      /* ----- Kiểm tra bền: τmax ≤ [τ] ----- */
      allowIn.addEventListener("input", function () {
        tau.allow = allowIn.value;
        checkMsg.textContent = "";
        checkMsg.className = "form-message";
        clearCheck();
      });

      function runCheck(cmode) {
        // Sửa 24/12: chưa có kết quả ứng suất (ô D trống, D = 0, hoặc vừa sửa D) thì báo, không im lặng
        if (!tau.result) {
          clearCheck();
          checkMsg.textContent = NO_TAU;
          checkMsg.className = "form-message is-error";
          focusBadSec();
          return;
        }
        var v = validateAllowTau(tau.allow);
        allowErr.textContent = v.error;
        if (v.error) allowIn.setAttribute("aria-invalid", "true"); else allowIn.removeAttribute("aria-invalid");
        if (!v.ok) {
          clearCheck();
          checkMsg.textContent = "Dữ liệu chưa hợp lệ. Hãy nhập [τ] là một số lớn hơn 0.";
          checkMsg.className = "form-message is-error";
          return;
        }
        checkMsg.textContent = "";
        checkMsg.className = "form-message";
        tau.check = checkTau(tau.result, v.value * UNIT_S[tau.sUnit].f);
        tau.cmode = cmode;
        tau.cstep = 0;
        renderCheck();
      }
      document.getElementById("mz-check-go").addEventListener("click", function () { runCheck("result"); });
      document.getElementById("mz-check-guide").addEventListener("click", function () { runCheck("guide"); });

      function renderCheck() {
        var c = tau.check;
        if (!c) { checkOut.innerHTML = ""; return; }
        if (tau.cmode === "result") { checkOut.innerHTML = tauCheckResult(c); return; }
        var steps = tauCheckSteps(tau.result, c);
        var st = steps[tau.cstep];
        checkOut.innerHTML =
          "<div class=\"guide-block\"><h4>Hướng dẫn tôi kiểm tra bền</h4>" +
          "<div class=\"progress\" aria-hidden=\"true\"><div class=\"progress-bar\" style=\"width:" + Math.round((tau.cstep + 1) / steps.length * 100) + "%\"></div></div>" +
          "<div class=\"guide-step\" aria-live=\"polite\"><h3>Bước " + (tau.cstep + 1) + ". " + st.title + "</h3>" + st.html + "</div>" +
          "<div class=\"step-controls\"><button type=\"button\" class=\"btn btn-outline\" id=\"mz-c-prev\"" + (tau.cstep === 0 ? " disabled" : "") + ">← Trước</button>" +
          "<span class=\"step-counter\">Bước " + (tau.cstep + 1) + " / " + steps.length + "</span>" +
          "<button type=\"button\" class=\"btn\" id=\"mz-c-next\">" + (tau.cstep === steps.length - 1 ? "Làm lại ↺" : "Tiếp →") + "</button></div></div>";
        document.getElementById("mz-c-prev").addEventListener("click", function () { tau.cstep = Math.max(0, tau.cstep - 1); renderCheck(); });
        document.getElementById("mz-c-next").addEventListener("click", function () {
          tau.cstep = tau.cstep === steps.length - 1 ? 0 : tau.cstep + 1;
          renderCheck();
        });
      }

      function renderOut() {
        var r = tau.result;
        var steps = tauSteps(r);
        var st = steps[tau.step];
        var table = r.rows.map(function (q) {
          var isMax = r.danger.indexOf(q.index) >= 0;
          return "<tr" + (isMax ? " class=\"is-danger\"" : "") + "><td><strong>" + q.name + "</strong></td><td>" + fmtS(q.Mz) + "</td><td>" + fmtS(q.MzCm) +
            "</td><td>" + (q.kind === "rong" ? "Tròn rỗng" : "Tròn đặc") + "</td><td>" + fmt(q.D) + "</td><td>" + (q.kind === "rong" ? fmt(q.d) : "—") +
            "</td><td>" + fmt3(q.J) + "</td><td>" + fmt3(q.W) + "</td><td>" + fmt3(q.tau) +
            (isMax ? " <span class=\"danger-tag\">lớn nhất</span>" : "") + "</td></tr>";
        }).join("");
        out.innerHTML =
          "<div class=\"guide-block\"><h4>Hướng dẫn tôi tính ứng suất tiếp</h4>" +
          "<div class=\"progress\" aria-hidden=\"true\"><div class=\"progress-bar\" style=\"width:" + Math.round((tau.step + 1) / steps.length * 100) + "%\"></div></div>" +
          "<div class=\"guide-step\" aria-live=\"polite\"><h3>Bước " + (tau.step + 1) + ". " + st.title + "</h3>" + st.html + "</div>" +
          "<div class=\"step-controls\"><button type=\"button\" class=\"btn btn-outline\" id=\"mz-t-prev\"" + (tau.step === 0 ? " disabled" : "") + ">← Trước</button>" +
          "<span class=\"step-counter\">Bước " + (tau.step + 1) + " / " + steps.length + "</span>" +
          "<button type=\"button\" class=\"btn\" id=\"mz-t-next\">" + (tau.step === steps.length - 1 ? "Làm lại ↺" : "Tiếp →") + "</button></div></div>" +
          "<h4>Bảng kết quả</h4>" +
          "<p class=\"field-note tau-scroll-hint\" id=\"mz-tau-hint\" hidden>Vuốt ngang để xem đầy đủ " + JR + ", " + WO + " và " + TMAX + ".</p>" +
          "<div class=\"table-wrap\" id=\"mz-tau-wrap\"><table class=\"summary-table nz-table stress-table tau-table\"><thead><tr>" +
          "<th scope=\"col\">Đoạn</th><th scope=\"col\">" + MZ + " (kN·m)</th><th scope=\"col\">" + MZ + " (kN·cm)</th><th scope=\"col\">Tiết diện</th>" +
          "<th scope=\"col\">D (cm)</th><th scope=\"col\">d (cm)</th><th scope=\"col\">" + JR + " (cm⁴)</th><th scope=\"col\">" + WO + " (cm³)</th>" +
          "<th scope=\"col\">" + TMAX + " (kN/cm²)</th></tr></thead><tbody>" + table + "</tbody></table></div>" +
          "<p class=\"" + (r.danger.length ? "danger-note" : "field-note") + "\">" + tauConclusion(r) + "</p>";
        updateScrollHint();
        document.getElementById("mz-t-prev").addEventListener("click", function () { tau.step = Math.max(0, tau.step - 1); renderOut(); });
        document.getElementById("mz-t-next").addEventListener("click", function () {
          tau.step = tau.step === steps.length - 1 ? 0 : tau.step + 1;
          renderOut();
        });
      }
    }

    // Nạp đề ví dụ giáo trình: điền mômen, tiết diện, [τ], tính τ rồi kiểm tra bền
    function loadTextbook(ex) {
      if (ex.mUnit || ex.dUnit || ex.sUnit || ex.gUnit || ex.design) openExt();
      fill({ L: ex.L, moments: ex.moments, mUnit: ex.mUnit });
      if (!submit()) return;
      tau.s0 = { kind: ex.s0.kind, D: ex.s0.D, d: ex.s0.d };
      tau.changes = ex.changes.map(function (c) { return { id: tau.nextId++, x: c.x, kind: c.kind, D: c.D, d: c.d }; });
      tau.allow = ex.allow;
      tau.G = ex.G || G_DEFAULT;
      tau.allowTh = ex.allowTh || "0,15";
      tau.thUnit = ex.thUnit || "degm";
      tau.dUnit = ex.dUnit || "cm";
      tau.sUnit = ex.sUnit || "kNcm2";
      tau.gUnit = ex.gUnit || "kNcm2";
      setMode("tau");
      showTau();
      document.getElementById("mz-tau-go").click();
      if (tau.result && ex.allow) document.getElementById("mz-check-go").click();
      if (tau.result && ex.G) document.getElementById("mz-twist-go").click();
      if (tau.twist && ex.allowTh) document.getElementById("mz-stiff-go").click();
      if (tau.result && ex.design === "ben") document.getElementById("mz-dz-ben").click();
      var blk = document.getElementById("mz-strength");
      var tmsg = document.getElementById("mz-tau-msg");
      if (tmsg && ex.map) { tmsg.innerHTML = ex.map; tmsg.className = "form-message is-info"; }
      if (blk && blk.scrollIntoView) blk.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    // Bài tập tự luyện: "Mở đề trong công cụ" nạp đề rồi tính τ, kiểm tra bền, góc xoắn (và kiểm tra cứng)
    var ltBox = document.getElementById("mz-luyen-tap");
    if (ltBox && window.LuyenTap) {
      var list = EXERCISES_XO.map(function (ex) {
        var b = buildExerciseXO(ex);
        // Hình đề: trục, ngàm, mômen xoắn và kích thước (trục bậc vẽ to nhỏ theo D); chưa có biểu đồ
        b.figure = function (fsvg, w) {
          var r = b.result.r;
          draw(fsvg, splitMzAtSections(buildMz(validate({ L: ex.L, moments: ex.moments }).model), r.points),
            { diagram: false, noSign: true, points: r.points, barSec: ex.changes.length ? r.rows : null, W: w });
        };
        b.open = function () { loadTextbook(ex); };
        return b;
      });
      handExercisesXO().forEach(function (h) {
        if (h.data) h.open = function () { loadTextbook(h.data); };
        list.push(h);
      });
      window.LuyenTap.render(ltBox, list, { prefix: "mzlt", fold: true, save: true });
    }

    // Ghi chú "Vuốt ngang…" chỉ hiện khi bảng τ cần cuộn ngang
    function updateScrollHint() {
      [["mz-tau-wrap", "mz-tau-hint"], ["mz-tw-wrap", "mz-tw-hint"]].forEach(function (ids) {
        var wrap = document.getElementById(ids[0]);
        var hint = document.getElementById(ids[1]);
        if (wrap && hint) hint.hidden = wrap.scrollWidth <= wrap.clientWidth + 1;
      });
    }
    window.addEventListener("resize", updateScrollHint);

    btnTau.addEventListener("click", function () { if (current) { setMode("tau"); showTau(); } });

    btnFull.addEventListener("click", function () { if (current) { setMode("full"); showFull(); } });
    btnGuide.addEventListener("click", function () {
      if (!current) return;
      var gRes = curRes();
      // atFree: có mômen đặt ngay tại đầu trái (thẻ bước 4 hỏi đúng tình huống này)
      // Hiệu chỉnh 20/12 (mục X.2): cùng một đề thì quay lại đúng bước đang học, giữ các câu đã trả lời
      if (!guide || guide.src !== current) {
        guide = { steps: buildGuide(gRes, curPts()), i: 0, seen: {}, atFree: !!(gRes.jumps[0] && gRes.jumps[0].x < 1e-9), src: current };
      }
      setMode("guide");
      showGuide();
    });
    btnSelf.addEventListener("click", function () { if (current) startSelf(); });

    // Vẽ lại khi đổi kích thước màn hình (giữ chữ đủ lớn trên điện thoại)
    var lastW = 0;
    var timer = null;
    window.addEventListener("resize", function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var w = svgWidth();
        if (Math.abs(w - lastW) > 8) { lastW = w; render(); }
      }, 120);
    });

    // Công cụ đổi công suất N (kW), tốc độ quay n (vòng/phút) → mômen m (kN·m)
    var pwBtn = document.getElementById("pw-go");
    if (pwBtn) {
      var pwOut = document.getElementById("pw-out");
      var pwLast = null;
      pwBtn.addEventListener("click", function () {
        var v = validatePower(document.getElementById("pw-N").value, document.getElementById("pw-n").value);
        document.getElementById("pw-N-err").textContent = v.errors.N;
        document.getElementById("pw-n-err").textContent = v.errors.n;
        if (!v.ok) { pwOut.innerHTML = ""; pwLast = null; return; }
        var m = powerToMoment(v.N, v.n);
        pwLast = m;
        pwOut.innerHTML = "<div class=\"twist-result\" role=\"status\"><div><p class=\"twist-main\">m = 9,55 · N / n = 9,55 · " + fmt(v.N) + " / " + fmt(v.n) + "</p>" +
          "<p class=\"twist-value\">m = " + fmtSig(m.kNm) + " kN·m = " + fmtSig(m.Nm) + " N·m</p>" +
          "<p class=\"twist-dir\">Dùng làm trị số mômen ngoài tại bánh đai / bánh răng nhận hoặc truyền công suất này.</p></div></div>" +
          "<div class=\"builder-actions\"><button type=\"button\" class=\"btn btn-outline\" id=\"pw-add\">Thêm mômen này vào công cụ Xoắn</button></div>" +
          "<p class=\"form-message\" id=\"pw-add-msg\" role=\"status\"></p>";
        document.getElementById("pw-add").addEventListener("click", function () {
          var msgEl = document.getElementById("pw-add-msg");
          if (rows.length >= MAX_MOMENTS) { msgEl.textContent = "Công cụ đã đủ " + MAX_MOMENTS + " mômen. Xóa bớt một mômen rồi thêm lại."; msgEl.className = "form-message is-error"; return; }
          var val = momUnit() === "Nm" ? pwLast.Nm : pwLast.kNm;
          rows.push({ id: nextId++, x: "", M: String(Number(val.toPrecision(6))).replace(".", ","), sign: "" });
          renderRows();
          markStale();
          msgEl.innerHTML = "Đã thêm vào công cụ (mômen ngoài " + mName(rows.length) + "). Hãy nhập <strong>vị trí x</strong> và chọn <strong>dấu</strong> rồi bấm “Vẽ sơ đồ”.";
          msgEl.className = "form-message is-ok";
          var last = box.querySelector(".load-row:last-child input");
          if (last) { last.scrollIntoView({ behavior: "smooth", block: "center" }); last.focus({ preventScroll: true }); }
        });
      });
    }

    setRows(EXAMPLE.moments);
    lastW = svgWidth();
  }

  /* ===================== Xuất cho kiểm thử / khởi động ===================== */
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { buildMz: buildMz, validate: validate, diagnose: diagnose, buildGuide: buildGuide,
      specialPoints: specialPoints, segName: segName, parseNum: parseNum, fmt: fmt, mName: mName,
      sectionProps: sectionProps, validateShaftSections: validateShaftSections, shaftPoints: shaftPoints,
      splitMzAtSections: splitMzAtSections, computeTau: computeTau, tauSteps: tauSteps, fmt3: fmt3,
      diagnoseWithSections: diagnoseWithSections, validateAllowTau: validateAllowTau, checkTau: checkTau,
      tauCheckSteps: tauCheckSteps, tauCheckResult: tauCheckResult, fmtPair: fmtPair,
      validateG: validateG, validateAllowTheta: validateAllowTheta, computeTwist: computeTwist, checkStiff: checkStiff,
      twistSteps: twistSteps, stiffSteps: stiffSteps, twistResult: twistResult, stiffResult: stiffResult, fmtSig: fmtSig,
      EXERCISES_XO: EXERCISES_XO, buildExerciseXO: buildExerciseXO, handExercisesXO: handExercisesXO,
      chooseDTau: chooseDTau, chooseDTheta: chooseDTheta, allowLoads: allowLoads, designTextTau: designTextTau, designTextTheta: designTextTheta, loadWarn: loadWarn, thetaPerCm: thetaPerCm, mzMax: mzMax, toBase: toBase,
      UNIT_M: UNIT_M, UNIT_D: UNIT_D, UNIT_S: UNIT_S, powerToMoment: powerToMoment, validatePower: validatePower };
    module.exports.fmtAll = { fmt: fmt, fmtS: fmtS, fmtD: fmtD, fmtSig: fmtSig, fmt3: fmt3 };   // kiểm thử làm tròn đối xứng (B2)
  }
  if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", init);
})();
