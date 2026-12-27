/* Cơ ứng dụng C – Kéo – nén đúng tâm: nội lực Nz và vẽ nhanh biểu đồ Nz
 * Nguồn chuyên môn: docs/02_KEO_NEN.md (mục 3, 4, 8) và docs/05_QUY_UOC_WEBSITE.md (mục B).
 * Phạm vi hỗ trợ của phiên bản hiện tại: thanh thẳng đặt đứng, đầu dưới tự do, đầu trên là ngàm,
 * chỉ có lực tập trung dọc trục, 0 ≤ x < L; tối đa 6 lực (giới hạn giao diện).
 * Dấu tính toán chỉ lấy từ lựa chọn Kéo (+) / Nén (−) của người dùng.
 * Hướng mũi tên trên hình chỉ để minh họa, không dùng để suy ra dấu Nz.
 */
(function () {
  "use strict";

  var EPS = 1e-9;
  var MAX_LOADS = 6;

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

  // Diện tích thanh tròn đặc từ đường kính: F = π·d²/4 (giữ 4 chữ số thập phân như giáo trình: d = 2 cm → 3,1416)
  function fromD(d) { return Math.PI * d * d / 4; }
  function fmtF(F) { return String(rAbs(F, 1e3)).replace(".", ","); }

  // Có dấu: "+15", "−10", "0"
  function fmtS(x) {
    var c = clean(x);
    return c > 0 ? "+" + fmt(c) : fmt(c);
  }

  function near(a, b) {
    return Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
  }

  function state(n) {
    if (n > EPS) return "keo";
    if (n < -EPS) return "nen";
    return "zero";
  }

  function stateText(n) {
    var s = state(n);
    return s === "keo" ? "Kéo" : s === "nen" ? "Nén" : "N<sub>z</sub> = 0";
  }

  var NZ = "N<sub>z</sub>";

  /* ===================== Bộ tính Nz ===================== */

  /* model = { L, loads: [{ name, kind: "point", x, P, sign }] }
   *   sign = +1 (Kéo) hoặc −1 (Nén), do người dùng chọn.
   * Trả về các "mảnh" theo thứ tự vẽ từ đầu tự do (x = 0) đến ngàm (x = L):
   *   seg   – đoạn giữa hai điểm đặt lực; n0, n1 là Nz đầu và cuối đoạn
   *   jump  – bước nhảy tại vị trí có lực tập trung (trị số = P, dấu theo lựa chọn Kéo/Nén);
   *           nhiều lực cùng vị trí x → bước nhảy bằng tổng đại số các bước nhảy
   *   close – tại cuối thanh, biểu đồ trở về trục theo quy tắc của phương pháp vẽ nhanh
   * Mở rộng sau này cho tải phân bố q: trong một đoạn có q, n1 = n0 ± (diện tích q),
   * Nz biến thiên bậc nhất (docs/02 mục 4.2, quy tắc 7). Phần đó chưa được xây dựng.
   */
  function buildNz(model) {
    var points = model.loads
      .map(function (l, i) {
        return { name: l.name, kind: l.kind || "point", x: l.x, P: l.P, sign: l.sign, order: i };
      })
      .filter(function (l) { return l.kind === "point"; })
      .sort(function (a, b) { return a.x - b.x || a.order - b.order; });

    var pieces = [];
    var segments = [];
    var jumps = [];
    var N = 0;          // khởi đầu tại trục
    var cur = 0;        // vị trí đang xét, bắt đầu ở đầu tự do
    var lastJump = null;

    function addSegment(x0, x1) {
      var seg = {
        type: "seg", x0: x0, x1: x1, n0: N, n1: N,
        index: segments.length,
        jumpBefore: lastJump && near(lastJump.x, x0) ? lastJump : null
      };
      pieces.push(seg);
      segments.push(seg);
    }

    // Gom các lực đặt đúng cùng một vị trí x
    var groups = [];
    points.forEach(function (f) {
      var g = groups[groups.length - 1];
      if (g && near(g.x, f.x)) g.loads.push(f);
      else groups.push({ x: f.x, loads: [f] });
    });

    groups.forEach(function (g) {
      if (g.x > cur + EPS) addSegment(cur, g.x);
      var delta = clean(g.loads.reduce(function (sum, f) { return sum + f.sign * f.P; }, 0));
      var jump = { type: "jump", x: g.x, from: N, to: clean(N + delta), delta: delta, loads: g.loads, index: jumps.length };
      pieces.push(jump);
      jumps.push(jump);
      N = jump.to;
      cur = g.x;
      lastJump = jump;
    });
    if (model.L > cur + EPS) addSegment(cur, model.L);

    var close = { type: "close", x: model.L, from: N, to: 0 };
    pieces.push(close);

    return { L: model.L, points: points, pieces: pieces, segments: segments, jumps: jumps, close: close };
  }

  /* ===================== Tên điểm A, B, C… ===================== */

  /* Các vị trí đặc biệt theo x tăng dần: đầu tự do, vị trí đặt lực, điểm đổi tiết diện, ngàm.
   * Đặt tên A, B, C… từ đầu tự do đến ngàm; đoạn giữa hai điểm liên tiếp gọi là AB, BC, …
   * Một vị trí vừa có lực vừa đổi tiết diện là một điểm (force = true, change = true).
   */
  var MAX_SECTIONS = 6;

  function specialPoints(res, changes) {
    var raw = [{ x: 0 }, { x: res.L }];
    res.jumps.forEach(function (j) { raw.push({ x: j.x, force: true }); });
    (changes || []).forEach(function (c) { raw.push({ x: c.x, change: true }); });
    raw.sort(function (a, b) { return a.x - b.x; });
    var pts = [];
    raw.forEach(function (p) {
      var last = pts[pts.length - 1];
      if (last && near(last.x, p.x)) {
        last.force = last.force || !!p.force;
        last.change = last.change || !!p.change;
      } else {
        pts.push({ x: p.x, force: !!p.force, change: !!p.change });
      }
    });
    pts.forEach(function (p, i) { p.name = String.fromCharCode(65 + i); });
    return pts;
  }

  function nameAt(pts, x) {
    for (var i = 0; i < pts.length; i++) if (near(pts[i].x, x)) return pts[i].name;
    return "?";
  }

  function segName(pts, x0, x1) {
    return nameAt(pts, x0) + nameAt(pts, x1);
  }

  /* Chia các đoạn Nz tại điểm chỉ đổi tiết diện (không có lực) để mọi nơi đều gọi AB, BC, …
   * Không đổi kết quả Nz: hai đoạn con có cùng Nz, không có bước nhảy ở giữa.
   * Đoạn con nằm sau điểm đổi tiết diện có viaSection = tên điểm đó.
   */
  function splitAtSections(res, pts) {
    var cuts = pts.filter(function (p) { return p.change && !p.force; });
    if (!cuts.length) return res;
    var pieces = [];
    var segments = [];
    res.pieces.forEach(function (pc) {
      if (pc.type !== "seg") { pieces.push(pc); return; }
      var inner = cuts.filter(function (c) { return c.x > pc.x0 + EPS && c.x < pc.x1 - EPS; });
      var xs = [pc.x0].concat(inner.map(function (c) { return c.x; })).concat([pc.x1]);
      for (var i = 0; i + 1 < xs.length; i++) {
        var sg = { type: "seg", x0: xs[i], x1: xs[i + 1], n0: pc.n0, n1: pc.n1, index: segments.length,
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

  /* ===================== Ứng suất pháp σz = Nz / F ===================== */

  /* docs/02_KEO_NEN.md mục 5: σz = Nz / F.
   * Đơn vị: Nz (kN), F (cm²) → σz (kN/cm²).
   * Chia đoạn theo tất cả các vị trí đặc biệt (đầu thanh, lực, đổi tiết diện, ngàm):
   *   - Nz của đoạn lấy từ bộ tính Nz (điểm đổi tiết diện không tạo bước nhảy);
   *   - F của đoạn = F ban đầu, hoặc F mới của điểm đổi tiết diện gần nhất phía trước (x ≤ đầu đoạn).
   * "Đoạn có |σz| lớn nhất": mọi đoạn có |σz| bằng giá trị lớn nhất (có thể nhiều đoạn);
   * nếu mọi σz = 0 thì không có đoạn nào được đánh dấu.
   */
  var UNIT_F = "cm²";
  var UNIT_SIGMA = "kN/cm²";

  function computeStress(res, F0, changes) {
    var ch = (changes || []).slice().sort(function (a, b) { return a.x - b.x; });
    var pts = specialPoints(res, ch);
    var rows = [];
    for (var i = 0; i + 1 < pts.length; i++) {
      var x0 = pts[i].x;
      var x1 = pts[i + 1].x;
      var mid = (x0 + x1) / 2;
      var seg = res.segments.filter(function (sg) { return sg.x0 - EPS <= mid && mid <= sg.x1 + EPS; })[0];
      var N = seg ? seg.n0 : 0;
      var F = F0;
      var Ffrom = null;   // tên điểm đổi tiết diện quyết định F (null = F ban đầu)
      ch.forEach(function (c) { if (c.x <= x0 + EPS) { F = c.F; Ffrom = nameAt(pts, c.x); } });
      var sigma = clean(N / F);
      rows.push({ index: i, name: pts[i].name + pts[i + 1].name, x0: x0, x1: x1, N: N, F: F, Ffrom: Ffrom,
        sigma: sigma, abs: Math.abs(sigma), state: state(sigma) });
    }
    var maxAbs = rows.reduce(function (m, r) { return Math.max(m, r.abs); }, 0);
    var danger = maxAbs > EPS ? rows.filter(function (r) { return near(r.abs, maxAbs); }).map(function (r) { return r.index; }) : [];
    return { points: pts, changes: ch, F0: F0, rows: rows, maxAbs: maxAbs, danger: danger };
  }

  // Kiểm tra F ban đầu và các điểm đổi tiết diện (0 < x < L, F > 0)
  function validateSections(rawF0, rawChanges, L) {
    var notNumber = "Hãy nhập một số (ví dụ: 4 hoặc 2,5).";
    function checkF(raw) {
      if (String(raw).trim() === "") return "Hãy nhập diện tích F.";
      var F = parseNum(raw);
      if (isNaN(F)) return notNumber;
      if (F <= 0) return "Diện tích F phải lớn hơn 0.";
      return "";
    }
    var errors = { F0: checkF(rawF0), changes: rawChanges.map(function () { return { x: "", F: "" }; }), general: "" };
    if (rawChanges.length > MAX_SECTIONS) errors.general = "Công cụ này nhận tối đa " + MAX_SECTIONS + " điểm đổi tiết diện.";
    var changes = rawChanges.map(function (r, i) {
      var e = errors.changes[i];
      var x = parseNum(r.x);
      if (String(r.x).trim() === "") e.x = "Hãy nhập vị trí x.";
      else if (isNaN(x)) e.x = notNumber;
      else if (x <= EPS || x >= L - EPS) e.x = "Vị trí điểm đổi tiết diện phải thỏa 0 < x < L = " + fmt(L) + " m.";
      e.F = checkF(r.F);
      return { x: x, F: parseNum(r.F) };
    });
    // Mỗi vị trí chỉ có một điểm đổi tiết diện
    changes.forEach(function (c, i) {
      if (errors.changes[i].x) return;
      for (var k = 0; k < i; k++) {
        if (!errors.changes[k].x && near(changes[k].x, c.x)) {
          errors.changes[i].x = "Đã có điểm đổi tiết diện tại x = " + fmt(c.x) + " m.";
          break;
        }
      }
    });
    var ok = !errors.F0 && !errors.general && errors.changes.every(function (e) { return !e.x && !e.F; });
    return { ok: ok, errors: errors, F0: ok ? parseNum(rawF0) : null, changes: ok ? changes : null };
  }

  /* ===================== Điều kiện bền (docs/02 mục 7, docs/05 mục B.3) ===================== */

  // Ứng suất cho phép [σ] (kN/cm²): bắt buộc [σ] > 0
  function validateAllow(raw) {
    var error = "";
    var v = parseNum(raw);
    if (String(raw).trim() === "") error = "Hãy nhập ứng suất cho phép [σ].";
    else if (isNaN(v)) error = "Hãy nhập một số (ví dụ: 8 hoặc 6,5).";
    else if (v <= 0) error = "Ứng suất cho phép [σ] phải lớn hơn 0.";
    return { ok: !error, error: error, value: error ? null : v };
  }

  // Hiển thị hai số để so sánh: mặc định 3 chữ số thập phân; nếu hai số khác nhau
  // nhưng làm tròn ra giống nhau thì tăng số chữ số cho tới khi thấy khác biệt.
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

  /* Kiểm tra bền: |σz|max ≤ [σ].
   * |σz|max lấy từ computeStress (giá trị tính đầy đủ, không dùng số đã làm tròn để hiển thị).
   * Bằng nhau vẫn thỏa điều kiện bền. Không dùng dung sai tự đặt.
   */
  function checkStrength(stressResult, allow) {
    var maxAbs = stressResult.maxAbs;
    var ok = leqLimit(maxAbs, allow);
    var shown = fmtPair(maxAbs, allow);
    return { maxAbs: maxAbs, allow: allow, ok: ok, sign: ok ? "≤" : ">",
      maxText: shown.a, allowText: shown.b, digits: shown.digits, extraDigits: shown.extra,
      danger: stressResult.danger.map(function (i) { return stressResult.rows[i]; }) };
  }

  /* ===================== Biến dạng dọc, định luật Hooke (docs/05 mục B.4) =====================
   * Giáo trình mục 7.1.3.2–7.1.3.3: ΔL = Σ S_Nzi/(E·Fi); đoạn có Nz không đổi (biểu đồ hình chữ nhật): ΔLi = Nzi·Li/(E·Fi);
   * ε = ΔL/L; định luật Hooke σz = E·εz.
   * Đơn vị website: Nz (kN), Li (m → cm), E (kN/cm²), F (cm²) → ΔL (cm). Giữ dấu Nz: kéo làm giãn, nén làm co.
   */
  var E_DEFAULT = "20000";
  var F_DEFAULT = "2";      // cm², số điền sẵn để thử ngay
  var ALLOW_DEFAULT = "16"; // kN/cm², [σ] trong phần lớn bài tập giáo trình mục 7.3

  function validateE(raw) {
    var error = "";
    var v = parseNum(raw);
    if (String(raw).trim() === "") error = "Hãy nhập môđun đàn hồi E.";
    else if (isNaN(v)) error = "Hãy nhập một số (ví dụ: 20000).";
    else if (v <= 0) error = "Môđun đàn hồi E phải lớn hơn 0.";
    return { ok: !error, error: error, value: error ? null : v };
  }

  // 4 chữ số có nghĩa; |x| < 0,001 viết dạng a·10⁻ⁿ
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
      var ms = Number((a / Math.pow(10, e)).toPrecision(n));
      if (ms >= 10) { ms = ms / 10; e += 1; }
      return sign + String(Number(ms.toPrecision(n))).replace(".", ",") + "·10" + String(e).split("").map(function (ch) { return SUP[ch]; }).join("");
    }
    var s = String(Number(a.toPrecision(n)));
    if (/e/.test(s)) s = a.toFixed(0);
    return sign + s.replace(".", ",");
  }

  // Dấu "=" khi số in ra đúng bằng giá trị tính, "≈" khi đã làm tròn (rà soát độc lập 24/12, C1)
  function sigVal(t) {
    var m = String(t).replace("−", "-").replace(",", ".").split("·10");
    var v = Number(m[0]);
    if (m[1]) v *= Math.pow(10, Number(m[1].split("").map(function (ch) { for (var k in SUP) if (SUP[k] === ch) return k; return ch; }).join("")));
    return v;
  }
  // Nửa đơn vị chữ số cuối của một số đã in (ví dụ "1,89·10⁻⁵" → 0,005·10⁻⁵)
  function nuaDonVi(txt) {
    var m = String(txt).replace("−", "").split("·10");
    var k = (m[0].split(",")[1] || "").length;
    var e = m[1] ? Number(m[1].split("").map(function (ch) { for (var q in SUP) if (SUP[q] === ch) return q; return ch; }).join("")) : 0;
    return 0.5 * Math.pow(10, e - k);
  }
  // Giá trị đúng nằm ngay ranh giới làm tròn (ví dụ 0,01137 / 600 = 1,895·10⁻⁵ in "1,89·10⁻⁵" do sai số dấu phẩy động): chấp nhận lệch đúng nửa đơn vị
  function sat(v, dich) { return Math.abs(v - sigVal(dich)) <= nuaDonVi(dich) * (1 + 1e-9) + 1e-300; }
  // ε = ΔL / L ≈ ε: ΔL in thêm chữ số (3 → 10 chữ số có nghĩa, thường 3–4) tới khi phép chia các số đã in ra đúng ε đã in (yêu cầu 24/12, việc 4)
  function chiaKhop(a, b, q) {
    var dich = fmtSig(q);
    for (var n = 3; n <= 10; n++) { var t = fmtSig(a, n); if (fmtSig(sigVal(t) / b) === dich) return t; }   // ε nằm sát ranh giới làm tròn (khoảng 0,02 % đề) cần thêm chữ số
    for (n = 3; n <= 10; n++) { t = fmtSig(a, n); if (sat(sigVal(t) / b, dich)) return t; }
    return fmtSig(a);
  }
  // E · ε ≈ σ: ε in thêm chữ số tới khi tích các số đã in ra đúng σ đã in
  function nhanKhop(a, k, q) {
    var dich = fmtSig(q);
    for (var n = 3; n <= 10; n++) { var t = fmtSig(a, n); if (fmtSig(sigVal(t) * k) === dich) return t; }
    for (n = 3; n <= 10; n++) { t = fmtSig(a, n); if (sat(sigVal(t) * k, dich)) return t; }
    return fmtSig(a);
  }
  function relSig(x, n) { var v = sigVal(fmtSig(x, n)); return Math.abs(v - x) > 1e-12 * Math.max(1e-300, Math.abs(x)) ? " ≈ " : " = "; }

  function fmtSigS(x) {
    return x > 1e-15 ? "+" + fmtSig(x) : fmtSig(x);
  }

  // r: kết quả computeStress; E (kN/cm²)
  function computeElong(r, E) {
    var rows = r.rows.map(function (q) {
      var Lcm = (q.x1 - q.x0) * 100;
      var dL = q.N * Lcm / (E * q.F);
      return { index: q.index, name: q.name, N: q.N, F: q.F, Lcm: Lcm, sigma: q.sigma, dL: dL, eps: dL / Lcm };
    });
    var total = rows.reduce(function (s, q) { return s + q.dL; }, 0);
    var Ltot = rows.reduce(function (s, q) { return s + q.Lcm; }, 0);
    var pts = r.points;
    return { E: E, rows: rows, dL: total, Lcm: Ltot, eps: total / Ltot,
      name: pts[0].name + pts[pts.length - 1].name };
  }

  function elongWord(dL) {
    return dL > 1e-15 ? "giãn ra" : dL < -1e-15 ? "co ngắn lại" : "không đổi chiều dài";
  }

  // Hình minh họa (phóng đại): ngàm là trần ở trên, đầu tự do ở dưới dịch chuyển theo ΔL
  function elongFigure(dL) {
    var s = dL > 1e-15 ? 1 : dL < -1e-15 ? -1 : 0;
    var y0 = 110;                 // đầu tự do lúc chưa biến dạng
    var yd = y0 + s * 22;         // đầu tự do sau biến dạng (kéo: dài ra, nén: ngắn lại)
    var tone = s > 0 ? "el-keo" : s < 0 ? "el-nen" : "el-zero";
    return "<svg class=\"elong-fig kn-elong-v\" viewBox=\"0 0 160 152\" aria-hidden=\"true\">" +
      "<rect x=\"26\" y=\"20\" width=\"108\" height=\"10\" class=\"el-wall\"/>" +
      (s ? "<line x1=\"60\" y1=\"" + y0 + "\" x2=\"126\" y2=\"" + y0 + "\" class=\"el-guide\"/>" : "") +
      "<rect x=\"46\" y=\"30\" width=\"14\" height=\"" + (y0 - 30) + "\" class=\"el-before\"/>" +
      "<text x=\"53\" y=\"" + (y0 + 15) + "\" class=\"el-cap\" text-anchor=\"middle\">trước</text>" +
      "<rect x=\"92\" y=\"30\" width=\"14\" height=\"" + (yd - 30) + "\" class=\"el-after " + tone + "\"/>" +
      "<text x=\"99\" y=\"" + (Math.max(y0, yd) + 15) + "\" class=\"el-cap\" text-anchor=\"middle\">sau</text>" +
      (s ? "<line x1=\"122\" y1=\"" + y0 + "\" x2=\"122\" y2=\"" + yd + "\" class=\"el-dim\"/>" +
        "<text x=\"127\" y=\"" + ((y0 + yd) / 2 + 4) + "\" class=\"el-cap el-dl\" text-anchor=\"start\">ΔL</text>" : "") +
      "<text x=\"80\" y=\"11\" class=\"el-cap\" text-anchor=\"middle\">(phóng đại để dễ nhìn)</text></svg>";
  }

  function elongResult(t) {
    var a = Math.abs(t.dL);
    return "<div class=\"twist-result elong-result\" role=\"status\">" + elongFigure(t.dL) +
      "<div><p class=\"twist-main\">Biến dạng dọc tuyệt đối của thanh " + t.name + ":</p>" +
      "<p class=\"twist-value\">ΔL<sub>" + t.name + "</sub> = " + fmtSig(t.dL) + " cm</p>" +
      "<p class=\"twist-dir\">" + (a < 1e-15 ? "Chiều dài thanh không đổi."
        : "Thanh " + t.name + " bị <strong class=\"" + (t.dL > 0 ? "dir-keo" : "dir-nen") + "\">" + elongWord(t.dL) + "</strong> một đoạn " + fmtSig(a) + " cm.") + "</p>" +
      "<p class=\"twist-dir\">Biến dạng dọc tương đối trung bình của cả thanh: ε = ΔL / L = " + chiaKhop(t.dL, t.Lcm, t.eps) + " / " + fmt(t.Lcm) + relSig(t.eps) + fmtSig(t.eps) + "</p>" +
      (Math.abs(t.eps) > 0.01 ? "<p class=\"field-note\">Biến dạng lớn bất thường (hơn 1 % chiều dài). Định luật Hooke chỉ đúng khi vật liệu còn đàn hồi; hãy kiểm tra lại số liệu và đơn vị (F theo cm², E theo kN/cm²).</p>" : "") +
      "</div></div>";
  }

  // "Hướng dẫn tôi tính biến dạng" (4 bước)
  function elongSteps(t) {
    var list = function (fn) { return "<ul class=\"guide-list\">" + t.rows.map(function (q) { return "<li>" + fn(q) + "</li>"; }).join("") + "</ul>"; };
    var nm = function (q) { return "Đoạn <strong>" + q.name + "</strong>"; };
    var sum = t.rows.map(function (q) { return "(" + fmtSig(q.dL) + ")"; }).join(" + ");
    return [
      { title: "Đổi đơn vị cho thống nhất",
        html: "<p>Chiều dài đoạn đổi sang <strong>cm</strong> (1 m = 100 cm) vì F tính bằng cm² và E bằng kN/cm²; " + NZ + " giữ đơn vị kN.</p>" +
          list(function (q) { return nm(q) + ": " + NZ + " = " + fmtS(q.N) + " kN; L = " + fmt(q.Lcm) + " cm; F = " + fmtF(q.F) + " cm²"; }) +
          "<p>E = " + fmt(t.E) + " kN/cm².</p>" },
      { title: "Tính ΔL<sub>i</sub> từng đoạn = " + NZ + "·L<sub>i</sub> / (E·F<sub>i</sub>)",
        html: "<p>Trên mỗi đoạn " + NZ + ", E và F đều không đổi (biểu đồ " + NZ + " là hình chữ nhật), nên dùng được công thức này. <strong>Giữ nguyên dấu " + NZ + "</strong>: kéo (+) làm đoạn giãn, nén (−) làm đoạn co.</p>" +
          list(function (q) {
            return nm(q) + ": ΔL = " + fmtS(q.N) + " · " + fmt(q.Lcm) + " / (" + fmt(t.E) + " · " + fmtF(q.F) + ") = <strong>" + fmtSig(q.dL) + " cm</strong>";
          }) },
      { title: "Cộng biến dạng các đoạn",
        html: "<p class=\"formula\">ΔL<sub>" + t.name + "</sub> = " + sum + " ≈ " + fmtSig(t.dL) + " cm</p>" +
          "<p>ΔL &gt; 0: thanh <strong>giãn ra</strong>; ΔL &lt; 0: thanh <strong>co ngắn lại</strong>.</p>" },
      { title: "Biến dạng tương đối và định luật Hooke",
        html: elongResult(t) +
          "<p>Định luật Hooke: σ<sub>z</sub> = E·ε<sub>z</sub>. Kiểm tra trên từng đoạn (ε = ΔL/L):</p>" +
          list(function (q) {
            return nm(q) + ": ε = " + chiaKhop(q.dL, q.Lcm, q.eps) + " / " + fmt(q.Lcm) + relSig(q.eps) + fmtSig(q.eps) + " → E·ε = " + fmt(t.E) + " · " + nhanKhop(q.eps, t.E, t.E * q.eps) + relSig(t.E * q.eps) + "<strong>" + fmtSig(t.E * q.eps) + " kN/cm²</strong> = σ<sub>z</sub>";
          }) }
    ];
  }

  /* ===================== Kiểm tra dữ liệu ===================== */

  function validate(raw) {
    var errors = { L: "", loads: raw.loads.map(function () { return { x: "", P: "", sign: "" }; }), general: "" };
    var notNumber = "Hãy nhập một số (ví dụ: 6 hoặc 2,5).";
    var bad = false;
    var L = parseNum(raw.L);
    var validL = !isNaN(L) && L > 0;

    if (isNaN(L)) { errors.L = notNumber; bad = true; }
    else if (L <= 0) { errors.L = "Chiều dài thanh L phải lớn hơn 0."; bad = true; }

    if (!raw.loads.length) { errors.general = "Cần ít nhất một lực tập trung."; bad = true; }
    if (raw.loads.length > MAX_LOADS) { errors.general = "Công cụ này nhận tối đa " + MAX_LOADS + " lực."; bad = true; }

    var loads = raw.loads.map(function (r, i) {
      var e = errors.loads[i];
      var x = parseNum(r.x);
      var P = parseNum(r.P);
      if (isNaN(x)) e.x = notNumber;
      else if (!validL) e.x = "Hãy nhập chiều dài L hợp lệ trước.";
      else if (x < -EPS || x >= L - EPS) e.x = "Vị trí phải nằm trong thanh: 0 ≤ x < L = " + fmt(L) + " m.";
      if (isNaN(P)) e.P = notNumber;
      else if (P <= 0) e.P = "Độ lớn P phải lớn hơn 0.";
      if (r.sign !== "keo" && r.sign !== "nen") e.sign = "Hãy chọn rõ Kéo (+) hoặc Nén (−).";
      if (e.x || e.P || e.sign) bad = true;
      return { name: "P" + (i + 1), kind: "point", x: Math.max(0, x), P: P, sign: r.sign === "keo" ? 1 : -1 };
    });

    if (bad) return { ok: false, errors: errors };
    return { ok: true, errors: errors, model: { L: L, loads: loads } };
  }

  /* ===================== Đo chữ và xếp nhãn ===================== */

  // Chữ trên hình hiển thị theo kiểu TikZ (js/tikz-ve.js): chữ toán KaTeX, tiếng Việt font trang.
  // Cỡ chữ ở đây phải trùng cỡ chữ trong css/theme.css (.nz-t: 14px; .nz-t2, .nz-dim, .nz-cap: 13px).
  // Hình hẹp (điện thoại, lớp .is-narrow): chữ nhỏ tăng lên 14px để khi thu vào màn hình vẫn ≥ 12px.
  var FONT_FAMILY = "KaTeX_Main, \"Be Vietnam Pro\", serif";
  var F_MAIN = "400 14px " + FONT_FAMILY;
  var F_SMALL_WIDE = "400 13px " + FONT_FAMILY;
  var F_SMALL_NARROW = "400 14px " + FONT_FAMILY;
  var F_SMALL = F_SMALL_WIDE;
  var measureCtx = null;

  // Đo đúng như khi hiển thị (mỗi đoạn chữ một font) để thuật toán xếp nhãn không bị lệch
  var V_FULL = false;   // hình hẹp: chữ tiếng Việt (tz-v) hiện bằng cỡ chữ toán (CSS #nz-svg.is-narrow tspan.tz-v), đo cũng theo cỡ đó
  function textWidth(text, font) {
    if (typeof window !== "undefined" && window.TikzVe) return window.TikzVe.measure(text, window.TikzVe.pxOf(font), V_FULL ? 1 : undefined);
    if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d");
    measureCtx.font = font;
    return measureCtx.measureText(text).width;
  }

  /* Xếp nhãn vào các hàng sao cho không chồng nhau.
   * item: { left, right, px (vị trí đường dẫn, có thể không có), minRow }
   * Hàng 0 gần đối tượng nhất. Đường dẫn của nhãn ở hàng cao đi xuyên qua các hàng thấp hơn,
   * nên nhãn ở hàng thấp không được che đường dẫn đó và ngược lại.
   */
  function assignRows(items, gap) {
    var placed = [];
    var rows = 0;
    items.slice().sort(function (a, b) { return a.left - b.left; }).forEach(function (it) {
      var r0 = it.minRow || 0;
      var r = r0;
      var strict = true;      // có xét đường dẫn hay không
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
        // Không xếp được mà không cắt đường dẫn: chỉ còn tránh chồng chữ (luôn dừng)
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

  // Chữ "Nz" có chỉ số dưới
  function textNz(parent, x, y, before, after, cls, anchor) {
    var t = el("text", { x: x, y: y, "class": cls }, parent);
    if (anchor) t.setAttribute("text-anchor", anchor);
    var a = el("tspan", {}, t);
    a.textContent = before + "N";
    var b = el("tspan", { dy: 4, "class": "nz-sub" }, t);
    b.textContent = "z";
    var c = el("tspan", { dy: -4 }, t);
    c.textContent = after;
    return t;
  }

  // Đường kích thước đứng tại x, từ ya đến yb (đoạn quá ngắn thì bỏ đầu mũi tên cho khỏi chồng nhau)
  function dimLineV(parent, x, ya, yb) {
    var attrs = { x1: x, y1: ya, x2: x, y2: yb, "class": "dim-line" };
    if (Math.abs(yb - ya) >= 16) { attrs["marker-start"] = "url(#tz-dim)"; attrs["marker-end"] = "url(#tz-dim)"; }
    return el("line", attrs, parent);
  }

  /* Dàn nhãn theo chiều đứng cho khỏi chồng nhau.
   * item: { c (tâm mong muốn), h (chiều cao) } → gán item.y (tâm sau khi dàn).
   * Nhãn chạm nhau được gom thành cụm, cụm đặt sao cho tâm các nhãn gần vị trí mong muốn nhất, nằm trong [lo, hi].
   */
  function spreadV(items, lo, hi, gap) {
    var clusters = [];
    function place(cl) {
      var off = 0;
      var s = 0;
      cl.items.forEach(function (it) { s += it.c - (off + it.h / 2); off += it.h + gap; });
      cl.h = off - gap;
      var t = s / cl.items.length;
      cl.top = Math.max(lo, Math.min(t, hi - cl.h));
    }
    items.slice().sort(function (a, b) { return a.c - b.c; }).forEach(function (it) {
      var cl = { items: [it] };
      place(cl);
      clusters.push(cl);
      while (clusters.length > 1) {
        var p = clusters[clusters.length - 2];
        var q = clusters[clusters.length - 1];
        if (p.top + p.h + gap <= q.top + 1e-6) break;
        p.items = p.items.concat(q.items);
        clusters.pop();
        place(p);
      }
    });
    clusters.forEach(function (cl) {
      var yy = cl.top;
      cl.items.forEach(function (it) { it.y = yy + it.h / 2; yy += it.h + gap; });
    });
  }

  /* view = {
   *   W            – bề rộng viewBox
   *   diagram      – có vẽ khu vực biểu đồ hay không
   *   compact      – hình đề bài tập (chỉ thanh, lực, kích thước; gọn hơn)
   *   upto         – số mảnh (pieces) đã vẽ
   *   labels       – ghi giá trị Nz cho các đoạn đã vẽ
   *   keoNen       – ghi "Kéo"/"Nén" và kí hiệu ⊕/⊖
   *   dir          – hiện mũi tên "chiều vẽ"
   *   hl           – { free, forces, start, jump, seg, close, keoNen }
   *   student      – mảng Nz sinh viên nhập (chế độ tự vẽ), có thể chứa null
   *   wrong        – mảng boolean đoạn sai sau khi kiểm tra
   *   points       – các điểm A, B, C… (specialPoints)
   *   badgeSegs    – [{ x0, x1, name, wrong, danger }] ghi tên đoạn bên phải biểu đồ
   *   barF         – [{ x0, x1, F }] vẽ bề dày thanh theo F (chế độ ứng suất)
   *   danger       – [{ x0, x1, N }] các đoạn có |σz| lớn nhất (tô đậm trên thanh và biểu đồ)
   * }
   * Hình dựng ĐỨNG như tập bài giảng: ngàm là trần gạch chéo ở TRÊN, đầu tự do A ở DƯỚI, x đo từ đầu tự do hướng lên.
   * Biểu đồ Nz đặt bên phải thanh, trục đứng; Nz dương vẽ bên phải trục, âm bên trái trục; đường gióng chấm nối ngang.
   */
  function draw(svg, res, view) {
    var out = drawFigure(svg, res, view);
    if (typeof window !== "undefined" && window.TikzVe) window.TikzVe.typeset(svg);
    return out;
  }

  function drawFigure(svg, res, view) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = view.W;
    var L = res.L;
    var hl = view.hl || {};
    var compact = !!view.compact;
    var narrow = !compact && W < 480;
    F_SMALL = narrow ? F_SMALL_NARROW : F_SMALL_WIDE;
    svg.classList.toggle("is-narrow", narrow);
    V_FULL = narrow;
    var M = 6;
    var pts = view.points || specialPoints(res, []);
    var TZ = typeof window !== "undefined" && window.TikzVe;

    /* ----- Chiều đứng: ngàm (trần) ở y = YL, đầu tự do ở y = Y0 ----- */
    var BH = compact ? 210 : W >= 480 ? 340 : 300;
    var top = M + (compact ? 0 : 20);          // hàng trên cùng dành cho chữ "Chiều vẽ"
    var YL = top + 26;
    var Y0 = YL + BH;
    var sc = BH / L;
    function Y(x) { return Y0 - x * sc; }

    // Bề rộng thanh thay đổi theo F khi đã có dữ liệu tiết diện (chỉ để minh họa)
    var barSegs = view.barF && view.barF.length ? view.barF : null;
    var Fmax = barSegs ? barSegs.reduce(function (m, r) { return Math.max(m, r.F); }, 0) : 0;
    function barW(F) { return barSegs ? 8 + 16 * F / Fmax : 18; }
    var maxBarW = barSegs ? 24 : 18;
    function barWAt(x0) {
      if (!barSegs) return 18;
      var r = barSegs.filter(function (q) { return near(q.x0, x0); })[0];
      return r ? barW(r.F) : 18;
    }

    /* ----- Mũi tên lực: lực ở đầu tự do vẽ trên trục thanh, lực giữa thanh vẽ hai mũi tên song song hai bên (có tấm đỡ).
     * Mũi tên nằm phía đầu tự do (phía dưới) của điểm đặt: Kéo chỉ xuống (ra xa ngàm), Nén chỉ lên (về phía ngàm).
     * Các lực quá gần nhau (kể cả cùng vị trí) được xếp lệch theo chiều ngang. ----- */
    var STACK_GAP = 26;
    var STACK_STEP = 8;
    var LEN_END = compact ? 34 : 40;
    var groups = [];
    res.points.forEach(function (f) {
      var py = Y(f.x);
      var g = groups[groups.length - 1];
      if (g && g.lastPy - py < STACK_GAP) { g.members.push(f); g.lastPy = py; }
      else groups.push({ members: [f], firstPy: py, lastPy: py });
    });
    var arrows = [];
    groups.forEach(function (g, gi) {
      var prev = gi === 0 ? Y0 + 50 : groups[gi - 1].lastPy;
      var len = Math.max(14, Math.min(40, prev - g.firstPy - 8));
      var ends = g.members.filter(function (f) { return f.x < EPS; });
      var cols = g.members.filter(function (f) { return f.x >= EPS; });
      ends.forEach(function (f, i) { arrows.push({ f: f, end: true, i: i, n: ends.length, len: LEN_END, py: Y0 }); });
      cols.forEach(function (f, i) { arrows.push({ f: f, end: false, i: i, n: cols.length, len: len, py: Y(f.x) }); });
    });
    var maxCol = arrows.reduce(function (m, a) { return a.end ? m : Math.max(m, a.n); }, 0);
    var maxEnd = arrows.reduce(function (m, a) { return a.end ? Math.max(m, a.n) : m; }, 0);
    function arrowDx(a) { return a.end ? (a.i - (a.n - 1) / 2) * 10 : maxBarW / 2 + 8 + a.i * STACK_STEP; }
    var halfZone = Math.max(maxBarW / 2 + 6, maxCol ? maxBarW / 2 + 10 + (maxCol - 1) * STACK_STEP : 0, (maxEnd - 1) * 5 + 6);
    var hatchHalf = Math.max(halfZone + 2, 22);
    var bottomExt = arrows.reduce(function (m, a) { return Math.max(m, a.py + a.len - Y0); }, 0);

    /* ----- Nhãn lực (bên phải thanh), tên điểm (bên trái), kích thước (ngoài cùng bên trái) ----- */
    var loadLabs = arrows.map(function (a) {
      var t1 = a.f.name + " = " + fmt(a.f.P) + " kN";
      // Hình đề bài tập (view.noSign) không ghi dấu: sinh viên tự đọc dấu theo chiều mũi tên.
      // D6 (rà soát lần 5): cạnh ngoại lực ghi bước nhảy của Nz, không ghi "Kéo"/"Nén" (hai chữ này dành cho nội lực của đoạn)
      var t2 = view.noSign ? "" : "Bước nhảy " + (a.f.sign > 0 ? "+" : "−") + fmt(a.f.P) + " kN";
      return { a: a, t1: t1, t2: t2, w: Math.max(textWidth(t1, F_MAIN), t2 ? textWidth(t2, F_SMALL) : 0), h: t2 ? 35 : 18, c: a.py + a.len / 2 };
    });
    spreadV(loadLabs, top + 2, Y0 + Math.max(bottomExt, 0) + 6, 4);
    var letters = pts.map(function (pt) { return { p: pt, w: textWidth(pt.name, F_MAIN), h: 14, c: Y(pt.x) }; });
    spreadV(letters, YL - 12, Y0 + 12, 2);
    var bounds = pts.map(function (pt) { return pt.x; });
    var dims = [];
    for (var i = 1; i < bounds.length; i++) {
      var t = fmt(bounds[i] - bounds[i - 1]) + " m";
      dims.push({ ya: Y(bounds[i - 1]), yb: Y(bounds[i]), t: t, w: textWidth(t, F_SMALL), h: 14, c: (Y(bounds[i - 1]) + Y(bounds[i])) / 2 });
    }
    spreadV(dims, YL - 10, Y0 + 10, 3);

    /* ----- Dữ liệu biểu đồ ----- */
    var drawnSegs = [];
    var drawnJumps = [];
    var closeDrawn = false;
    if (view.diagram) {
      for (var p = 0; p < Math.min(view.upto || 0, res.pieces.length); p++) {
        var piece = res.pieces[p];
        if (piece.type === "seg") drawnSegs.push(piece);
        else if (piece.type === "jump") drawnJumps.push(piece);
        else closeDrawn = true;
      }
    }
    var values = [];
    res.segments.forEach(function (s) { values.push(s.n0); });
    res.jumps.forEach(function (j) { values.push(j.from, j.to); });
    (view.student || []).forEach(function (v) { if (v !== null && v !== undefined) values.push(v); });
    var maxPosV = 0;
    var maxNegV = 0;
    values.forEach(function (v) { maxPosV = Math.max(maxPosV, v); maxNegV = Math.max(maxNegV, -v); });
    // Chỗ dành cho nhãn giá trị: luôn giữ (kể cả khi chưa ghi nhãn) để hình không nhảy giữa các bước
    function segLabelTexts(s) {
      return { t1: fmtS(s.n0) + " kN", t2: s.n0 > EPS ? "Kéo" : s.n0 < -EPS ? "Nén" : "" };
    }
    var wP = 0;
    var wN = 0;
    // Tự vẽ không ghi nhãn giá trị: trên điện thoại bỏ chỗ dành cho nhãn để hình không bị thu nhỏ
    if (!compact && !(narrow && view.student)) {
      res.segments.forEach(function (s) {
        var tt = segLabelTexts(s);
        var w = Math.max(textWidth(tt.t1, F_MAIN), tt.t2 ? textWidth(tt.t2, F_SMALL) : 0) + 8;
        if (s.n0 >= -EPS) wP = Math.max(wP, w + 2); else wN = Math.max(wN, w + 2);
      });
    }
    wP = Math.max(wP, 12);                       // chỗ cho chữ "x" cạnh đầu mũi tên trục
    var badgeItems = (view.badgeSegs || []).map(function (bs) {
      return { b: bs, w: textWidth(bs.name, F_MAIN) + 14, h: 20, c: (Y(bs.x0) + Y(bs.x1)) / 2 };
    });
    var badgeW = badgeItems.reduce(function (m, b) { return Math.max(m, b.w); }, 0);
    spreadV(badgeItems, YL, Y0, 4);

    /* ----- Bố trí theo chiều ngang (tọa độ tương đối, dời cả hình vào giữa ở cuối) ----- */
    var dimW = dims.reduce(function (m, d) { return Math.max(m, d.w); }, 0);
    var letW = letters.reduce(function (m, l) { return Math.max(m, l.w); }, 0);
    var labW = loadLabs.reduce(function (m, l) { return Math.max(m, l.w); }, 0);
    var capFree = "Đầu tự do";
    var capFreeW = textWidth(capFree, F_SMALL);
    var capFix = "Ngàm";
    var capFixW = textWidth(capFix, F_SMALL);
    var totX = 15;                              // đường kích thước tổng L
    var chainX = totX + 6 + dimW + 5;           // chuỗi kích thước từng đoạn (chữ bên trái đường)
    var letR = chainX + 7 + letW;               // tên điểm (căn phải)
    var xb = letR + 4 + halfZone;               // trục thanh
    var xLab = xb + halfZone + 6;               // nhãn lực (căn trái)
    var partR = Math.max(loadLabs.length ? xLab + labW : xb + halfZone, xb + hatchHalf, xb + capFixW / 2);
    var minX = Math.min(0, xb - halfZone - 2 - capFreeW);
    var dirX = partR + 11;
    var diagL = partR + 22;
    var AX = 0;
    var k = 0;
    var contentR = partR;
    var titleLines = [];
    if (!compact) {
      var sumV = maxPosV + maxNegV;
      var amp = Math.min(180, W - 2 * M - (diagL - minX) - wN - wP - (badgeW ? badgeW + 6 : 0) - 10);
      if (amp < 70) { W += 70 - amp; amp = 70; }       // quá hẹp: nới viewBox (cả hình thu nhỏ đều)
      k = sumV > EPS ? amp / sumV : 0;
      AX = diagL + wN + 5 + maxNegV * k;
      var diagR = AX + maxPosV * k + 5 + wP;
      contentR = diagR + (badgeW ? badgeW + 6 : 0);
    }
    if (contentR - minX > W - 2 * M) W = Math.ceil(contentR - minX + 2 * M);
    var ox = M - minX + (W - 2 * M - (contentR - minX)) / 2;
    totX += ox; chainX += ox; letR += ox; xb += ox; xLab += ox; partR += ox; dirX += ox; diagL += ox; AX += ox; contentR += ox;
    if (!compact) {
      var capOne = "dương bên phải trục · âm bên trái trục";
      titleLines = textWidth(capOne, F_SMALL) <= W - M - diagL ? [capOne] : ["dương bên phải trục", "âm bên trái trục"];
    }
    function XN(n) { return AX + n * k; }
    var posColX = AX + maxPosV * k + 8;
    var negColX = AX - maxNegV * k - 8;
    var badgeCX = AX + maxPosV * k + 5 + wP + 6 + badgeW / 2;

    /* ----- Chiều cao ----- */
    // Chữ "Đầu tự do" dưới tên điểm A (tên điểm có thể bị dời xuống khi các điểm quá gần nhau)
    var capFreeY = Math.max(Y0 + 20, letters.reduce(function (m, l) { return Math.max(m, l.y); }, 0) + 22);
    var bottom = Math.max(Y0 + bottomExt + 4, capFreeY + 4, loadLabs.reduce(function (m, l) { return Math.max(m, l.y + l.h / 2); }, 0));
    var titleY = Y0 + 30;
    if (view.diagram) bottom = Math.max(bottom, titleY + 4 + titleLines.length * 17);
    var H = Math.ceil(bottom + M);
    svg.setAttribute("viewBox", "0 0 " + Math.ceil(W) + " " + H);
    // B7 (rà soát độc lập 24/12): hình hẹp không thu nhỏ quá mức chữ 14 đơn vị còn 11 px trên màn hình; khung hẹp hơn thì cuộn ngang
    svg.style.minWidth = narrow ? Math.ceil(Math.ceil(W) * 11 / 14 + 1) + "px" : "";

    /* ======== Vẽ thanh ======== */
    var gBar = el("g", { "class": "nz-bar" }, svg);

    // Chiều vẽ: mũi tên đứt nét chỉ lên, từ đầu tự do (dưới) lên ngàm (trên)
    if (view.dir) {
      var gDir = el("g", { "class": "nz-dir" + (hl.free ? " is-hl" : "") }, gBar);
      el("line", { x1: dirX, y1: Y0 - 2, x2: dirX, y2: YL + 8, "class": "dir-line" }, gDir);
      var dirT = "Chiều vẽ: từ đầu tự do (dưới) lên ngàm (trên)";
      var dw = textWidth(dirT, F_SMALL);
      var dcx = Math.max(M + dw / 2, Math.min(dirX, W - M - dw / 2));
      text(gDir, dcx, M + 12, dirT, "nz-cap", "middle");
    }

    // Ngàm: trần gạch chéo ở trên (\ceiling của tập bài giảng)
    if (TZ && TZ.ceiling) TZ.ceiling(gBar, xb - hatchHalf, YL, xb + hatchHalf, 44);
    else el("line", { x1: xb - hatchHalf, y1: YL, x2: xb + hatchHalf, y2: YL, "class": "ground-line" }, gBar);

    // Thanh đứng (bậc thang theo F nếu có dữ liệu tiết diện)
    if (barSegs) {
      barSegs.forEach(function (r) {
        var w = barW(r.F);
        el("rect", { x: xb - w / 2, y: Y(r.x1), width: w, height: Y(r.x0) - Y(r.x1), "class": "body is-vert" }, gBar);
      });
    } else {
      el("rect", { x: xb - 9, y: YL, width: 18, height: BH, "class": "body is-vert" }, gBar);
    }
    // Đoạn có |σz| lớn nhất
    (view.danger || []).forEach(function (r) {
      var w = barWAt(r.x0);
      el("rect", { x: xb - w / 2, y: Y(r.x1), width: w, height: Y(r.x0) - Y(r.x1), "class": "nz-danger-bar" }, gBar);
    });
    // Vạch ngắn ngang thanh tại mỗi điểm; điểm đổi tiết diện: vạch tím đứt nét (không phải ngoại lực)
    pts.forEach(function (pt) {
      var py = Y(pt.x);
      if (pt.change && !pt.force) {
        el("line", { x1: xb - maxBarW / 2 - 7, y1: py, x2: xb + maxBarW / 2 + 7, y2: py, "class": "section-mark" }, gBar);
      } else if (!near(pt.x, L)) {
        el("line", { x1: xb - maxBarW / 2 - 4, y1: py, x2: xb + maxBarW / 2 + 4, y2: py, "class": "nz-tick" }, gBar);
      }
    });
    // Tên điểm (bên trái thanh)
    letters.forEach(function (lt) {
      text(gBar, letR, lt.y + 5, lt.p.name, "nz-t nz-pt" + (lt.p.change && !lt.p.force ? " is-section" : ""), "end");
    });

    if (hl.free) el("circle", { cx: xb, cy: Y0, r: 15, "class": "nz-ring" }, gBar);
    if (hl.close) el("rect", { x: xb - hatchHalf - 5, y: YL - 13, width: 2 * hatchHalf + 10, height: 19, rx: 6, "class": "nz-ring" }, gBar);

    var hlLoads = hl.jump !== undefined && hl.jump !== null && res.jumps[hl.jump] ? res.jumps[hl.jump].loads : [];
    function isHlLoad(f) { return hl.forces || hlLoads.indexOf(f) >= 0; }

    // Tấm đỡ tại điểm đặt lực giữa thanh
    var plates = {};
    arrows.forEach(function (a) {
      if (a.end) return;
      var key = String(Math.round(a.py * 100));
      plates[key] = { py: a.py, i: Math.max(plates[key] ? plates[key].i : 0, a.i) };
    });
    Object.keys(plates).forEach(function (key) {
      var pl = plates[key];
      var hw = maxBarW / 2 + 5 + pl.i * STACK_STEP;
      el("rect", { x: xb - hw, y: pl.py - 2, width: 2 * hw, height: 4, "class": "nz-collar" }, gBar);
    });

    // Mũi tên lực (chỉ để minh họa). Đầu mũi tên: marker "tz-load" trong <svg class="svg-defs"> của trang
    arrows.forEach(function (a) {
      var f = a.f;
      var gg = el("g", { "class": "nz-force" + (isHlLoad(f) ? " is-hl" : "") }, gBar);
      var dx = arrowDx(a);
      var xs = a.end ? [xb + dx] : [xb - dx, xb + dx];
      if (isHlLoad(f)) {
        var rw = a.end ? 8 : dx + 6;
        var rc = a.end ? xb + dx : xb;
        el("rect", { x: rc - rw, y: a.py - 6, width: 2 * rw, height: a.len + 10, rx: 6, "class": "nz-ring" }, gg);
      }
      xs.forEach(function (ax) {
        if (f.sign > 0) el("line", { x1: ax, y1: a.py, x2: ax, y2: a.py + a.len, "class": "nz-arrow", "marker-end": "url(#tz-load)" }, gg);
        else el("line", { x1: ax, y1: a.py + a.len, x2: ax, y2: a.py + (a.end ? 1 : 3), "class": "nz-arrow", "marker-end": "url(#tz-load)" }, gg);
      });
    });

    // Nhãn lực (bên phải thanh) + đường dẫn khi nhãn bị dời khỏi mũi tên
    loadLabs.forEach(function (lb) {
      var g = el("g", { "class": "nz-flabel" + (isHlLoad(lb.a.f) ? " is-hl" : "") }, gBar);
      if (Math.abs(lb.y - lb.c) > 6) {
        var ex = lb.a.end ? xb + arrowDx(lb.a) + 3 : xb + arrowDx(lb.a) + 3;
        el("line", { x1: ex, y1: lb.c, x2: xLab - 3, y2: lb.y, "class": "leader" }, g);
      }
      var ty = lb.y - lb.h / 2;
      text(g, xLab, ty + 13, lb.t1, "nz-t lbl-blue kn-halo", "start");
      if (lb.t2) text(g, xLab, ty + 31, lb.t2, "nz-t2 kn-halo", "start");
    });

    // Kích thước (kiểu dim của tập bài giảng): chuỗi từng đoạn và tổng L, đặt đứng ở bên trái
    var gDim = el("g", { "class": "nz-dims" + (hl.forces ? " is-hl" : "") }, gBar);
    bounds.forEach(function (bx, bi) {
      var end = bi === 0 || bi === bounds.length - 1;
      el("line", { x1: (end ? totX : chainX) - 4, y1: Y(bx), x2: chainX + 6, y2: Y(bx), "class": "ext-line" }, gDim);
    });
    dims.forEach(function (d) {
      dimLineV(gDim, chainX, d.ya, d.yb);
      text(gDim, chainX - 4, d.y + 4.5, d.t, "nz-dim kn-halo", "end");
    });
    dimLineV(gDim, totX, Y0, YL);
    var tcy = (Y0 + YL) / 2;
    var tt = text(gDim, totX - 4, tcy, "L = " + fmt(L) + " m", "nz-dim", "middle");
    tt.setAttribute("transform", "rotate(-90 " + (totX - 4) + " " + tcy + ")");
    // Câu hỏi "vẽ từ đầu nào" chưa trả lời: chưa ghi chữ "Ngàm", "Đầu tự do" (view.noEnds)
    if (!view.noEnds) {
      text(gBar, xb, top + 12, capFix, "nz-cap" + (hl.close ? " is-hl-text" : ""), "middle");
      text(gBar, xb - halfZone - 2, capFreeY, capFree, "nz-cap" + (hl.free ? " is-hl-text" : ""), "end");
    }

    if (!view.diagram) return { H: H };

    /* ======== Vẽ biểu đồ Nz (bên phải thanh, trục đứng) ======== */
    var gD = el("g", { "class": "nz-diagram" }, svg);

    // Tên biểu đồ dưới trục
    var tW = Math.max(textWidth("Biểu đồ Nz (kN)", F_MAIN), titleLines.reduce(function (m, s) { return Math.max(m, textWidth(s, F_SMALL)); }, 0));
    var tcx = Math.max(diagL + tW / 2, Math.min(AX, W - M - tW / 2));
    textNz(gD, tcx, titleY, "Biểu đồ ", " (kN)", "nz-t", "middle");
    titleLines.forEach(function (s, li) { text(gD, tcx, titleY + 18 + li * 16, s, "nz-cap", "middle"); });

    // Đường gióng chấm từ thanh sang biểu đồ tại các điểm chia đoạn (vạch đổi tiết diện vẽ riêng)
    var gridR = AX + maxPosV * k + 4;
    pts.forEach(function (pt) {
      if (pt.change && !pt.force) return;
      el("line", { x1: xb + maxBarW / 2 + 6, y1: Y(pt.x), x2: gridR, y2: Y(pt.x), "class": "grid-line" }, gD);
    });

    // Biểu đồ của sinh viên (chế độ tự vẽ)
    if (view.student) {
      res.segments.forEach(function (s, si) {
        var v = view.student[si];
        if (v === null || v === undefined) return;
        var cls = "nz-student" + (view.wrong && view.wrong[si] ? " is-wrong" : "");
        if (Math.abs(v) < EPS) el("line", { x1: AX, y1: Y(s.x0), x2: AX, y2: Y(s.x1), "class": cls + " is-zero" }, gD);
        else el("rect", { x: Math.min(XN(v), AX), y: Y(s.x1), width: Math.abs(XN(v) - AX), height: Y(s.x0) - Y(s.x1), "class": cls }, gD);
      });
    }

    // Các đoạn đã vẽ
    drawnSegs.forEach(function (s) {
      var y0 = Y(s.x0);
      var y1 = Y(s.x1);
      if (Math.abs(s.n0) < EPS) {
        el("line", { x1: AX, y1: y0, x2: AX, y2: y1, "class": "nz-zero" }, gD);
      } else {
        // Tô nền; viền vẽ riêng để tại điểm chỉ đổi tiết diện không có cạnh ngang (không có bước nhảy)
        var cls = s.n0 > 0 ? "nz-pos" : "nz-neg";
        var xv = XN(s.n0);
        el("rect", { x: Math.min(xv, AX), y: y1, width: Math.abs(xv - AX), height: y0 - y1, "class": cls + " nz-fill" }, gD);
        var edge = "nz-edge " + (s.n0 > 0 ? "is-pos" : "is-neg");
        var nextSeg = res.segments[s.index + 1];
        el("line", { x1: xv, y1: y0, x2: xv, y2: y1, "class": edge }, gD);
        if (!s.viaSection) el("line", { x1: xv, y1: y0, x2: AX, y2: y0, "class": edge }, gD);
        if (!(nextSeg && nextSeg.viaSection && near(nextSeg.x0, s.x1))) el("line", { x1: xv, y1: y1, x2: AX, y2: y1, "class": edge }, gD);
        if (view.keoNen && Math.abs(xv - AX) >= 20 && y0 - y1 >= 22) {
          text(gD, (xv + AX) / 2, (y0 + y1) / 2 + 5, s.n0 > 0 ? "⊕" : "⊖", "nz-sym", "middle");
        }
      }
    });

    // Bước nhảy đã vẽ (thể hiện rõ cả khi đoạn kế tiếp chưa vẽ)
    drawnJumps.forEach(function (j) {
      if (Math.abs(j.delta) > EPS) el("line", { x1: XN(j.from), y1: Y(j.x), x2: XN(j.to), y2: Y(j.x), "class": "nz-step" }, gD);
    });
    if (closeDrawn && Math.abs(res.close.from) > EPS) {
      el("line", { x1: XN(res.close.from), y1: YL, x2: AX, y2: YL, "class": "nz-step" }, gD);
    }

    // Trục x (đứng, hướng lên từ đầu tự do)
    el("line", { x1: AX, y1: Y0 + 10, x2: AX, y2: YL - 16, "class": "nz-axis", "marker-end": "url(#tz-ink)" }, gD);
    text(gD, AX + 7, YL - 9, "x", "nz-t", "start");
    // Điểm chỉ đổi tiết diện: vạch tím đứt nét (không phải bước nhảy)
    pts.forEach(function (pt) {
      if (!(pt.change && !pt.force)) return;
      el("line", { x1: AX - Math.max(maxNegV * k, 14) - 4, y1: Y(pt.x), x2: AX + Math.max(maxPosV * k, 14) + 4, y2: Y(pt.x), "class": "section-mark" }, gD);
    });

    // Làm nổi bật
    if (hl.start) el("circle", { cx: AX, cy: Y0, r: 8, "class": "nz-ring" }, gD);
    function segBox(s, n, pad) {
      var xa = Math.min(XN(n), AX);
      return { x: xa - pad, y: Y(s.x1) - pad, width: Math.abs(XN(n) - AX) + 2 * pad, height: Y(s.x0) - Y(s.x1) + 2 * pad };
    }
    var hlSegs = (hl.segs || []).concat(hl.seg !== undefined && hl.seg !== null ? [hl.seg] : []);
    hlSegs.forEach(function (si) {
      var hs = res.segments[si];
      if (!hs) return;
      var bx = segBox(hs, hs.n0, 4);
      bx.rx = 4;
      bx["class"] = "nz-ring";
      el("rect", bx, gD);
    });
    if (hl.jump !== undefined && hl.jump !== null && res.jumps[hl.jump]) {
      var hj = res.jumps[hl.jump];
      el("line", { x1: XN(hj.from), y1: Y(hj.x), x2: XN(hj.to), y2: Y(hj.x), "class": "nz-hl" }, gD);
      el("circle", { cx: XN(hj.from), cy: Y(hj.x), r: 4, "class": "nz-hl-dot" }, gD);
      el("circle", { cx: XN(hj.to), cy: Y(hj.x), r: 4, "class": "nz-hl-dot" }, gD);
    }
    if (hl.close) {
      if (Math.abs(res.close.from) > EPS) el("line", { x1: XN(res.close.from), y1: YL, x2: AX, y2: YL, "class": "nz-hl" }, gD);
      el("circle", { cx: AX, cy: YL, r: 8, "class": "nz-ring" }, gD);
    }
    (view.danger || []).forEach(function (r) {
      var db = segBox(r, r.N, 4);
      db.rx = 4;
      db["class"] = "nz-danger";
      el("rect", db, gD);
    });
    if (hl.keoNen) {
      res.segments.forEach(function (s) {
        if (Math.abs(s.n0) < EPS) return;
        var kb = segBox(s, s.n0, 0);
        kb["class"] = "nz-ring-soft";
        el("rect", kb, gD);
      });
    }

    // Nhãn giá trị: Nz ≥ 0 ở cột bên phải biểu đồ, Nz < 0 ở cột bên trái; đường dẫn khi nhãn xa đoạn của nó
    if (view.labels) {
      var segLabels = drawnSegs.map(function (s) {
        var tx = segLabelTexts(s);
        var t2 = view.keoNen ? tx.t2 : "";
        return { s: s, t1: tx.t1, t2: t2, h: t2 ? 34 : 17, c: (Y(s.x0) + Y(s.x1)) / 2, up: s.n0 >= -EPS };
      });
      var upL = segLabels.filter(function (l) { return l.up; });
      var dnL = segLabels.filter(function (l) { return !l.up; });
      spreadV(upL, YL - 2, Y0 + 8, 3);
      spreadV(dnL, YL - 2, Y0 + 8, 3);
      segLabels.forEach(function (lb) {
        var g = el("g", { "class": "nz-vlabel" }, gD);
        var edgeX = XN(lb.s.n0) + (lb.up ? 2 : -2);
        var colX = lb.up ? posColX : negColX;
        var sTop = Y(lb.s.x1);
        var sBot = Y(lb.s.x0);
        var inside = lb.y > sTop + 3 && lb.y < sBot - 3;
        var fromY = inside ? lb.y : lb.c;
        var toX = colX + (lb.up ? -3 : 3);
        if (Math.abs(toX - edgeX) > 6 || !inside) el("line", { x1: edgeX, y1: fromY, x2: toX, y2: lb.y, "class": "leader" }, g);
        var cls = lb.s.n0 > EPS ? "nz-t lbl-pos" : lb.s.n0 < -EPS ? "nz-t lbl-neg" : "nz-t";
        var anchor = lb.up ? "start" : "end";
        var ty = lb.y - lb.h / 2;
        text(g, colX, ty + 13, lb.t1, cls + " kn-halo", anchor);
        if (lb.t2) text(g, colX, ty + 30, lb.t2, "nz-t2 kn-halo", anchor);
      });
    }

    // Tên đoạn (AB, BC, …) bên phải biểu đồ
    badgeItems.forEach(function (bi) {
      var g = el("g", { "class": "nz-badge" + (bi.b.wrong ? " is-wrong" : "") + (bi.b.danger ? " is-danger" : "") }, gD);
      el("rect", { x: badgeCX - bi.w / 2, y: bi.y - 10, width: bi.w, height: 20, rx: 10 }, g);
      text(g, badgeCX, bi.y + 4.5, bi.b.name, "nz-badge-t", "middle");
    });
    return { H: H };
  }

  /* ===================== Hướng dẫn từng bước ===================== */

  function loadText(f) {
    return "<strong>" + f.name + "</strong> = " + fmt(f.P) + " kN tại x = " + fmt(f.x) + " m, " +
      (f.sign > 0 ? "<strong>Kéo (+)</strong>" : "<strong>Nén (−)</strong>");
  }

  // Mô tả bước nhảy tại một vị trí (một lực, hoặc nhiều lực cùng vị trí x)
  function jumpInfo(j) {
    var multi = j.loads.length > 1;
    var names = j.loads.map(function (f) { return f.name; }).join(", ");
    var terms = j.loads.map(function (f, i) {
      return (i === 0 ? (f.sign > 0 ? "+" : "−") : (f.sign > 0 ? " + " : " − ")) + fmt(f.P);
    }).join("");
    var f = j.loads[0];
    return {
      multi: multi,
      where: multi ? "x = " + fmt(j.x) + " m (" + names + ")" : f.name + " (x = " + fmt(j.x) + " m)",
      need: multi
        ? "tổng đại số các bước nhảy = " + terms + " = " + fmtS(j.delta) + " kN"
        : (f.sign > 0 ? "Kéo (+) → nhảy sang phải " : "Nén (−) → nhảy sang trái ") + fmt(f.P) + " kN",
      size: multi ? "tổng đại số các bước nhảy " + fmtS(j.delta) + " kN" : "trị số lực P = " + fmt(f.P) + " kN",
      calc: function (prev) {
        return NZ + " = " + fmt(prev) + (j.delta >= 0 ? " + " : " − ") + fmt(Math.abs(j.delta)) + " = " + fmt(prev + j.delta) + " kN";
      }
    };
  }

  function jumpText(j) {
    var info = jumpInfo(j);
    if (!info.multi) {
      var f = j.loads[0];
      return "Gặp " + loadText(f) + " → bước nhảy " + (f.sign > 0 ? "<strong>sang phải</strong> (dấu +)" : "<strong>sang trái</strong> (dấu −)") +
        ", trị số bằng P = " + fmt(f.P) + " kN: " + NZ + " = " + fmt(j.from) + (f.sign > 0 ? " + " : " − ") + fmt(f.P) +
        " = <strong>" + fmt(j.to) + " kN</strong>.";
    }
    return "Tại x = " + fmt(j.x) + " m có " + j.loads.length + " lực cùng vị trí: " +
      j.loads.map(function (f) { return "<strong>" + f.name + "</strong> = " + fmt(f.P) + " kN " + (f.sign > 0 ? "Kéo (+)" : "Nén (−)"); }).join(", ") +
      ". Bước nhảy bằng " + info.need + (Math.abs(j.delta) < EPS ? " (không có bước nhảy)" : "") +
      ": " + NZ + " = " + fmt(j.from) + (j.delta >= 0 ? " + " : " − ") + fmt(Math.abs(j.delta)) + " = <strong>" + fmt(j.to) + " kN</strong>.";
  }

  function segText(s, pts) {
    var nm = "<strong>" + segName(pts, s.x0, s.x1) + "</strong> (x = " + fmt(s.x0) + " → " + fmt(s.x1) + " m)";
    if (s.viaSection) {
      return "Qua " + s.viaSection + " (điểm đổi tiết diện, không phải ngoại lực): " + NZ + " <strong>không có bước nhảy</strong>, đường biểu đồ đi thẳng qua " +
        s.viaSection + ". Đoạn " + nm + ": " + NZ + " vẫn = " + fmt(s.n0) + " kN. " + s.viaSection + " vẫn là ranh giới đoạn vì F có thể khác.";
    }
    return "Đoạn " + nm + " không có tải → " + NZ + " <strong>giữ không đổi</strong> = " + fmt(s.n0) + " kN (đoạn thẳng song song với trục).";
  }

  // Các đoạn liên tiếp ngay sau mảnh thứ idx (đến trước bước nhảy kế tiếp)
  function runAfter(res, idx) {
    var run = [];
    for (var i = idx + 1; i < res.pieces.length && res.pieces[i].type === "seg"; i++) run.push(res.pieces[i]);
    return run;
  }

  function runText(run, pts) {
    return run.map(function (sg) { return "<p>" + segText(sg, pts) + "</p>"; }).join("");
  }

  function pieceIndex(res, obj) {
    return res.pieces.indexOf(obj);
  }

  /* Câu hỏi dự đoán trong "Học từng bước" (yêu cầu 19/12 mục V; rà soát lần 4, trang 8).
   * Không bắt buộc trả lời: có nút "Bỏ qua, xem giải thích". Ba mức gợi ý: nguyên lý → làm bước nào → phép tính.
   * Nhận xét khi chọn sai chỉ nêu nguyên nhân khi dữ liệu xác định được; còn lại gợi ý cách tự kiểm tra. */
  function predictSeg(res, pts, sg) {
    var nm = segName(pts, sg.x0, sg.x1);
    var free = pts[0] ? pts[0].name : "đầu tự do";
    var inside = res.points.filter(function (f) { return f.x < sg.x1 - EPS; });
    var outside = res.points.filter(function (f) { return f.x > sg.x1 - EPS; });
    var terms = inside.map(function (f, k) {
      return (f.sign > 0 ? (k ? " + " : "") : (k ? " − " : "−")) + fmt(f.P);
    }).join("");
    var calc = NZ + " = " + (inside.length > 1 ? terms + " = " : "") + fmtS(sg.n0) + " kN → " + stateText(sg.n0).toLowerCase();
    var at = function (x) { var q = pts.filter(function (pp) { return near(pp.x, x); })[0]; return q ? q.name : "x = " + fmt(x) + " m"; };
    var outText = outside.length ? " " + outside.map(function (f) { return f.name + " = " + fmt(f.P) + " kN ở " + at(f.x); }).join(", ") +
      " nằm ngoài phần đang xét." : "";
    var st = state(sg.n0);
    var opts = [{ v: "keo", t: "Kéo" }, { v: "nen", t: "Nén" }, { v: "zero", t: "Nội lực bằng 0" }];
    return {
      q: "Đoạn " + nm + " chịu kéo hay nén?",
      opts: opts.map(function (o) {
        var fb;
        if (o.v === st) fb = "Đúng. " + calc + "." + outText;
        else if (o.v === "zero") fb = "Chưa đúng. Phần từ " + free + " tới mặt cắt có lực, hãy cộng các lực này rồi xem tổng có khác 0 không.";
        else if (st === "zero") fb = "Chưa đúng. Hãy cộng các lực trên phần đang xét, lực kéo (+), lực nén (−): tổng bằng 0.";
        else fb = "Chưa đúng. Kiểm tra lại dấu của từng lực trên phần đang xét: lực kéo (+), lực nén (−).";
        return { t: o.t, ok: o.v === st, fb: fb };
      }),
      hints: [
        "Nhớ quy ước: " + NZ + " &gt; 0 là kéo, " + NZ + " &lt; 0 là nén. Chỉ cộng các lực nằm trên phần thanh đang xét.",
        "Cắt ngang đoạn " + nm + ", giữ phần từ đầu tự do " + free + " tới mặt cắt. Phần này có " +
          (inside.length ? inside.map(function (f) { return f.name + " = " + fmt(f.P) + " kN (" + (f.sign > 0 ? "kéo, +" : "nén, −") + ")"; }).join(", ") : "không có lực nào") + ".",
        calc + "." + outText
      ]
    };
  }

  /* Khung mới (khung-moi): mỗi bước "Học từng bước" là một thẻ: một quy tắc ngắn, một câu hỏi bấm chọn.
   * Bước nào đã có câu hỏi dự đoán theo số liệu (predictSeg) thì dùng câu đó; bước còn lại dùng câu hỏi khái niệm dưới đây.
   * Chỉ là chữ hướng dẫn; không đổi lời giải hay số liệu của bước. */
  function stepCard(no, sub, atFree) {
    // Mỗi phương án sai có nhận xét riêng, nêu đúng chỗ hiểu nhầm thường gặp. title: tiêu đề trước khi trả lời (không lộ đáp án).
    var C = {
      1: { title: "Chọn chỗ bắt đầu vẽ", rule: "Vẽ " + NZ + " từ đầu tự do đến ngàm, vì ở ngàm có phản lực chưa biết." },
      2: { title: "Chia thanh thành các đoạn", rule: "Điểm đặt lực và chỗ đổi tiết diện chia thanh thành các đoạn.",
        q: "Khi tính " + NZ + " và ứng suất, điểm nào là ranh giới giữa hai đoạn?",
        opts: [["Điểm đặt lực và chỗ đổi tiết diện", true, "Tại đó " + NZ + " hoặc F thay đổi, nên trên mỗi đoạn " + NZ + " và F không đổi."],
          ["Chỉ các điểm đặt lực", false, "Điểm đặt lực đúng là ranh giới, nhưng chưa đủ. Chỗ đổi tiết diện làm F đổi, nên ứng suất σ cũng đổi."],
          ["Các điểm chia đều mỗi 1 m", false, "Đoạn không chia theo mét. Ranh giới là chỗ trên thanh có một đại lượng thay đổi."]],
        hints: ["Một đoạn là phần thanh mà " + NZ + " và F đều không đổi.", NZ + " đổi tại điểm đặt lực; F đổi tại chỗ đổi tiết diện.", "Đáp án: điểm đặt lực và chỗ đổi tiết diện."] },
      3: atFree ? { title: "Giá trị ban đầu của " + NZ, rule: "Biểu đồ xuất phát tại trục; có lực ngay ở đầu tự do thì " + NZ + " nhảy ngay tại đó.",
        q: "Có lực đặt ngay tại đầu tự do. Đoạn thanh sát đầu tự do có " + NZ + " bằng 0 không?",
        opts: [["Không: " + NZ + " bằng lực đó, kèm dấu", true, "Giá trị 0 chỉ là điểm xuất phát trước bước nhảy. Ngay bên trong thanh, " + NZ + " đã bằng lực đặt tại đầu tự do."],
          ["Có, đầu tự do luôn có " + NZ + " = 0", false, "Đầu tự do chỉ cho biết biểu đồ xuất phát từ 0. Lực đặt ngay tại đó tạo bước nhảy, nên bên trong thanh " + NZ + " khác 0."],
          ["Bằng một nửa lực đó", false, "Bước nhảy bằng đúng trị số lực, không chia đôi."]],
        hints: ["Phân biệt giá trị trước bước nhảy và giá trị bên trong thanh.", "Lực đặt tại đầu tự do vẫn tạo bước nhảy ngay tại đó.", "Đáp án: không, " + NZ + " bằng lực đặt tại đầu tự do."] }
      : { title: "Giá trị ban đầu của " + NZ, rule: "Biểu đồ khởi đầu tại trục: trước lực thứ nhất, " + NZ + " = 0.",
        q: "Từ đầu tự do đến lực thứ nhất, " + NZ + " bằng bao nhiêu?",
        opts: [["0", true, "Phần thanh này chưa chịu lực nào, nên " + NZ + " = 0."],
          ["Bằng lực lớn nhất trên thanh", false, "Lực lớn nhất nằm xa hơn, chưa thuộc phần thanh đang xét. Chỉ tính các lực từ đầu tự do đến mặt cắt."],
          ["Bằng phản lực ở ngàm", false, "Phản lực ở ngàm nằm ở đầu kia, không thuộc phần thanh từ đầu tự do đến mặt cắt."]],
        hints: ["Chỉ cộng các lực nằm giữa đầu tự do và mặt cắt.", "Đoạn này chưa có lực nào.", "Đáp án: 0."] },
      4: { title: "Gặp lực thứ nhất", rule: "Gặp lực tập trung: " + NZ + " nhảy đúng bằng trị số lực; lực kéo nhảy (+), lực nén nhảy (−).",
        q: "Gặp một lực tập trung, biểu đồ " + NZ + " nhảy một lượng bằng gì?",
        opts: [["Trị số của lực đó", true, "Lực kéo nhảy (+), lực nén nhảy (−)."],
          ["Trị số lực nhân với chiều dài đoạn", false, "Nhân với chiều dài là cách tính biến dạng, không dùng cho bước nhảy " + NZ + "."],
          ["Tổng tất cả các lực trên thanh", false, "Chỉ lực đặt tại điểm đó tạo bước nhảy ở điểm đó."]],
        hints: ["Bước nhảy xảy ra ngay tại điểm đặt lực.", "Mỗi lực tạo một bước nhảy của riêng nó.", "Đáp án: trị số của lực đó."] },
      5: { title: "Đoạn tiếp theo", rule: "Đoạn không có lực: " + NZ + " không đổi. " + NZ + " &gt; 0 là kéo, " + NZ + " &lt; 0 là nén.",
        q: "Trên đoạn không có lực nào, " + NZ + " thay đổi thế nào?",
        opts: [["Không đổi", true, "Biểu đồ là đoạn song song với trục."],
          ["Giảm dần về 0", false, NZ + " chỉ đổi khi gặp lực. Đoạn này không có lực nên không giảm."],
          ["Tăng dần theo chiều dài", false, "Thanh không có lực phân bố, nên " + NZ + " không tăng theo chiều dài."]],
        hints: [NZ + " chỉ đổi khi gặp lực.", "Đoạn này không có lực nào.", "Đáp án: không đổi."] },
      6: { title: sub ? "Lực tiếp theo" : "Từ lực cuối đến ngàm", rule: "Mỗi lực mới: nhảy thêm, rồi giữ không đổi tới lực sau.",
        q: "Sau lực cuối cùng, " + NZ + " thế nào cho tới ngàm?",
        opts: [["Giữ không đổi", true, "Không còn lực nào nên không còn bước nhảy."],
          ["Về 0 ngay sau lực", false, NZ + " chỉ về 0 ở ngàm, nơi phản lực cân bằng cả thanh."],
          ["Đổi dấu", false, "Không còn lực nào nên không có bước nhảy, dấu giữ nguyên."]],
        hints: [NZ + " chỉ đổi khi gặp lực.", "Phía sau lực cuối không còn lực nào.", "Đáp án: giữ không đổi."] },
      7: { title: "Cuối thanh", rule: "Khởi đầu tại trục thì kết thúc tại trục: phản lực ở ngàm đưa biểu đồ về 0.",
        q: "Tại ngàm, biểu đồ " + NZ + " kết thúc ở đâu?",
        opts: [["Trở về trục", true, "Phản lực ở ngàm bằng |" + NZ + "| đoạn cuối và kéo biểu đồ về trục."],
          ["Dừng ở giá trị lớn nhất", false, "Giá trị lớn nhất có thể nằm ở đoạn giữa; biểu đồ luôn khép về trục ở ngàm."],
          ["Dừng ở giá trị đoạn cuối", false, "Giá trị đoạn cuối đúng, nhưng phản lực ở ngàm tạo bước nhảy cuối cùng đưa biểu đồ về trục."]],
        hints: ["Ở ngàm có phản lực.", "Phản lực bằng |" + NZ + "| đoạn cuối.", "Đáp án: trở về trục."] },
      8: { title: "Đoạn kéo, đoạn nén", rule: NZ + " &gt; 0: đoạn chịu kéo (dãn ra). " + NZ + " &lt; 0: đoạn chịu nén (co lại).",
        q: "Đoạn có " + NZ + " âm thì chịu gì?",
        opts: [["Nén", true, NZ + " &lt; 0: đoạn bị nén, co lại."],
          ["Kéo", false, "Kéo ứng với " + NZ + " dương. Dấu âm là nén."],
          ["Không chịu lực", false, NZ + " = 0 mới là không chịu lực; " + NZ + " âm là có lực nén."]],
        hints: ["Nhìn dấu của " + NZ + ".", "Dương là kéo.", "Đáp án: nén."] }
    };
    var c = C[no];
    if (!c) return null;
    return { title: c.title, rule: c.rule, ask: c.q ? { q: c.q, hints: c.hints, fixed: !!c.fixed, opts: c.opts.map(function (o) {
      return { t: o[0], ok: o[1] === true, fb: o[1] === true ? "Chính xác. " + o[2] : o[2] };
    }) } : null };
  }

function buildGuide(res, pts) {
    pts = pts || specialPoints(res, []);
    var steps = [];
    var segs = res.segments;
    var jumps = res.jumps;
    var firstJ = pieceIndex(res, jumps[0]);
    var zeroRun = runAfter(res, -1);   // các đoạn trước lực đầu tiên (Nz = 0)

    steps.push({
      no: 1, title: "Xác định đầu tự do và chiều vẽ",
      html: "<p>Trên hình này, đầu <strong>ở dưới</strong> là đầu tự do, đầu <strong>ở trên</strong> là ngàm. (Trong đề, đầu tự do có thể ở trên: tìm đầu không gắn ngàm.)</p>" +
        "<p>Theo quy tắc: vẽ biểu đồ " + NZ + " <strong>từ đầu tự do đến ngàm</strong>, tức là từ dưới lên trên.</p>",
      view: { diagram: false, dir: true, hl: { free: true } },
      ask: {
        q: "Biểu đồ " + NZ + " bắt đầu vẽ từ đầu nào của thanh?",
        opts: [
          { t: "Đầu trên", ok: false, fb: "Chưa đúng. Đầu trên có gạch chéo: đó là ngàm, nơi có phản lực chưa biết. Ta bắt đầu từ đầu tự do (đầu dưới), nơi " + NZ + " = 0." },
          { t: "Đầu dưới", ok: true, fb: "Đúng. Đầu dưới là đầu tự do, tại đó " + NZ + " = 0. Ta vẽ từ đây lên ngàm." }
        ],
        hints: ["Quy tắc: vẽ " + NZ + " từ đầu tự do đến ngàm, vì ở ngàm có phản lực chưa biết.", "Ngàm vẽ bằng một vạch có gạch chéo; đầu kia là đầu tự do.", "Gạch chéo ở trên, nên đầu dưới là đầu tự do: bắt đầu vẽ từ đầu dưới."]
      }
    });

    var sorted = res.points.map(function (f) { return "<li>" + loadText(f) + "</li>"; }).join("");
    var segList = segs.map(function (s) {
      return "<strong>" + segName(pts, s.x0, s.x1) + "</strong> (x = " + fmt(s.x0) + " → " + fmt(s.x1) + " m)";
    }).join("; ");
    var ptList = pts.map(function (p) {
      var what = p.x < EPS ? "đầu tự do" : near(p.x, res.L) ? "ngàm" : "";
      if (p.force) what += (what ? ", " : "") + "có lực";
      if (p.change) what += (what ? ", " : "") + "đổi tiết diện";
      return p.name + " (x = " + fmt(p.x) + " m" + (what ? ", " + what : "") + ")";
    }).join("; ");
    var hasSection = pts.some(function (p) { return p.change && !p.force; });
    steps.push({
      no: 2, title: "Xác định vị trí các ngoại lực",
      html: "<p>Sắp xếp các lực theo vị trí, đi từ đầu tự do:</p><ol class=\"guide-list\">" + sorted + "</ol>" +
        "<p>Tên các điểm từ đầu tự do đến ngàm: " + ptList + ".</p>" +
        "<p>Các vị trí đặc biệt chia thanh thành <strong>" + segs.length + " đoạn</strong>: " + segList + ".</p>" +
        (hasSection ? "<p class=\"section-note\">Điểm đổi tiết diện không phải ngoại lực: không tạo bước nhảy " + NZ +
          ", nhưng vẫn là ranh giới đoạn (F có thể khác).</p>" : ""),
      view: { diagram: true, upto: 0, hl: { forces: true } }
    });

    steps.push({
      no: 3, title: zeroRun.length ? "Bắt đầu từ " + NZ + " = 0" : "Bắt đầu tại trục, nhảy ngay tại đầu tự do",
      html: "<p>Biểu đồ <strong>khởi đầu tại trục</strong> (giá trị 0) ngay tại mút tự do.</p>" +
        (zeroRun.length
          ? "<p>Chưa gặp lực nào → " + NZ + " = 0.</p>" + runText(zeroRun, pts)
          : "<p>Lực đầu tiên đặt ngay tại đầu tự do (x = 0), nên bước nhảy xảy ra ngay tại đây.</p>"),
      view: { diagram: true, upto: firstJ, labels: true, hl: { start: true, segs: zeroRun.map(function (q) { return q.index; }) } }
    });

    steps.push({
      no: 4, title: "Gặp lực thứ nhất → tạo bước nhảy",
      html: "<p>" + jumpText(jumps[0]) + "</p>",
      view: { diagram: true, upto: firstJ + 1, labels: true, hl: { jump: 0 } }
    });

    var run0 = runAfter(res, firstJ);
    var idxs = function (run) { return run.map(function (q) { return q.index; }); };
    steps.push({
      no: 5, title: "Trên đoạn không có tải → " + NZ + " giữ không đổi",
      html: runText(run0, pts),
      ask: run0.length ? predictSeg(res, pts, run0[0]) : null,
      view: { diagram: true, upto: firstJ + 1 + run0.length, labels: true, hl: { segs: idxs(run0) } }
    });

    if (jumps.length === 1) {
      steps.push({
        no: 6, title: "Tiếp tục tới lực kế tiếp",
        html: "<p>Không còn lực nào khác trước ngàm. " + NZ + " giữ = " + fmt(run0[run0.length - 1].n0) + " kN đến ngàm.</p>",
        view: { diagram: true, upto: firstJ + 1 + run0.length, labels: true, hl: { segs: idxs(run0) } }
      });
    } else {
      for (var j = 1; j < jumps.length; j++) {
        var ji = pieceIndex(res, jumps[j]);
        var run = runAfter(res, ji);
        steps.push({
          no: 6, sub: j, subTotal: jumps.length - 1, title: "Tiếp tục tới lực kế tiếp",
          html: "<p>" + jumpText(jumps[j]) + "</p>" + runText(run, pts),
          ask: run.length ? predictSeg(res, pts, run[0]) : null,
          view: { diagram: true, upto: ji + 1 + run.length, labels: true, hl: { jump: j, segs: idxs(run) } }
        });
      }
    }

    var last = res.close.from;
    steps.push({
      no: 7, title: "Kiểm tra cuối biểu đồ trở về trục",
      html: "<p>Đến cuối thanh (x = L = " + fmt(res.L) + " m), " + NZ + " của đoạn cuối = <strong>" + fmt(last) + " kN</strong>.</p>" +
        "<p>Tại ngàm có phản lực, trị số bằng " + fmt(Math.abs(last)) + " kN (bằng |" + NZ + "| đoạn cuối), kéo biểu đồ trở về trục theo quy tắc của phương pháp vẽ nhanh.</p>" +
        "<p class=\"check-ok\">✔ Khởi đầu tại trục (đầu tự do) · ✔ Kết thúc tại trục (cuối thanh)</p>",
      view: { diagram: true, upto: res.pieces.length, labels: true, hl: { close: true } }
    });

    steps.push({
      no: 8, title: "Xác định đoạn kéo và đoạn nén",
      html: "<ul class=\"guide-list\">" + segs.map(function (s) {
        return "<li>Đoạn " + segName(pts, s.x0, s.x1) + " (x = " + fmt(s.x0) + " → " + fmt(s.x1) + " m): " + NZ + " = " + fmtS(s.n0) +
          " kN → <strong class=\"st-" + state(s.n0) + "\">" + stateText(s.n0) + "</strong></li>";
      }).join("") + "</ul><p>" + NZ + " &gt; 0: đoạn chịu kéo · " + NZ + " &lt; 0: đoạn chịu nén.</p>",
      view: { diagram: true, upto: res.pieces.length, labels: true, keoNen: true, hl: { keoNen: true } }
    });
    return steps;
  }

  /* ===================== Chẩn đoán bài sinh viên tự vẽ ===================== */

  /* student[i] = giá trị Nz có dấu sinh viên nhập cho đoạn i.
   * Mỗi đoạn được so với đáp án; nếu sai, chỉ ra sai ở bước nhảy nào hoặc sai dấu nào.
   */
  function diagnose(res, student, pts) {
    pts = pts || specialPoints(res, []);
    function nm(k) { var sg = res.segments[k]; return segName(pts, sg.x0, sg.x1); }
    return res.segments.map(function (s, i) {
      var c = s.n0;
      var v = student[i];
      if (near(v, c)) return { ok: true, msg: "Đúng: " + NZ + " = " + fmtS(c) + " kN." };
      var prevStudent = i === 0 ? 0 : student[i - 1];
      var prevCorrect = i === 0 ? 0 : res.segments[i - 1].n0;
      var j = s.jumpBefore;

      if (s.viaSection) {
        var prevNm = nm(i - 1);
        if (!near(prevStudent, prevCorrect) && near(v, prevStudent)) {
          return { ok: false, msg: "Qua " + s.viaSection + " (điểm đổi tiết diện) bạn giữ " + NZ + " không đổi là đúng, nhưng đoạn " + prevNm +
            " phía trước đã sai nên giá trị đoạn này sai theo. Sửa đoạn " + prevNm + " trước." };
        }
        return { ok: false, msg: s.viaSection + " là điểm đổi tiết diện, không phải ngoại lực: " + NZ + " không có bước nhảy tại " + s.viaSection +
          ". " + NZ + " của đoạn " + nm(i) + " bằng " + NZ + " của đoạn " + prevNm + " = " + fmtS(prevCorrect) + " kN." };
      }
      if (!j) {
        return { ok: false, msg: "Đoạn " + nm(i) + " nằm giữa đầu tự do và lực đầu tiên: chưa gặp lực nào, biểu đồ khởi đầu tại trục nên " + NZ + " = 0." };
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
          ", bạn lại cho nhảy " + (j.delta > 0 ? "sang trái" : "sang phải") + ". Đúng: " + calc + "." };
      }
      if (Math.abs(c) > EPS && near(Math.abs(v), Math.abs(c))) {
        return { ok: false, msg: "Sai dấu: trị số " + fmt(Math.abs(c)) + " kN đúng nhưng dấu phải là " +
          (c > 0 ? "dương (Kéo)" : "âm (Nén)") + ". Tại " + info.where + ": " + info.need + " → " + calc + "." };
      }
      return { ok: false, msg: "Sai trị số bước nhảy tại " + info.where + ": bước nhảy phải bằng " + info.size +
        (info.multi ? "" : " (" + info.need + ")") + ", bạn đã nhảy " + fmtS(studentJump) + " kN. Đúng: " + calc + "." };
    });
  }

  /* ===================== Giao diện ===================== */

  var EXAMPLE = { L: "6", loads: [{ x: "1", P: "20", sign: "keo" }, { x: "3", P: "30", sign: "nen" }, { x: "5", P: "15", sign: "keo" }] };

  /* Đề lấy từ giáo trình (mục 7.1.3.2), đổi về mô hình của website: đầu dưới tự do (điểm A của giáo trình), đầu trên ngàm;
   * lực tại ngàm là phản lực, website tự suy ra. F nhập bằng diện tích: tròn đặc F = πd²/4.
   * Ví dụ 3 và 5 (Hình 7.6): d = 5 cm → F = 19,635 cm²; AB = 50, BC = 60, CD = 40 cm; P₁ = 30 kéo, P₂ = 50 nén, P₃ = 60 kéo.
   * Ví dụ 4 (Hình 7.8): d = 20 mm → F = 3,1416 cm²; dài 600 mm; P = 50 kN kéo.
   */
  var TEXTBOOK = [
    { label: "Ví dụ 5", note: "Hình 7.6: d = 5 cm (F = 19,635 cm²); E = 2·10⁴", L: "1,5",
      loads: [{ x: "0", P: "30", sign: "keo" }, { x: "0,5", P: "50", sign: "nen" }, { x: "1,1", P: "60", sign: "keo" }],
      F0: "19,635", changes: [], E: "20000" },
    { label: "Ví dụ 4", note: "Hình 7.8: d = 20 mm (F ≈ 3,142 cm²); E = 2·10⁴", L: "0,6",
      loads: [{ x: "0", P: "50", sign: "keo" }], F0: "3,1416", changes: [], E: "20000" }
  ];

  /* ===================== Bài tập tự luyện (giáo trình mục 7.3, Bài 1–6) =====================
   * Chiều lực đọc từ Hình 7.15–7.21 và đã đối chiếu với đáp số của giáo trình. Hình gốc vẽ thanh thẳng đứng;
   * website cũng dựng đứng: đầu tự do A ở dưới, ngàm D ở trên. Đáp án do bộ tính của website tính ra.
   * Bài 2, 4 (tìm d): giáo trình chọn d = 2 cm để tính ΔL.
   */
  var EXERCISES_KN = [
    { title: "Bài 1 (Hình 7.15)", L: "1,5", lens: [30, 70, 50],
      loads: [{ x: "0", P: "30", sign: "nen" }, { x: "0,3", P: "60", sign: "keo" }, { x: "1", P: "20", sign: "keo" }],
      F0: "6", changes: [], sec: "chữ nhật h = 3 cm, b = 2 cm (F = 6 cm²)", allow: "14", ask: "check",
      book: "b. Trục thép AD thỏa điều kiện bền. c. ΔL<sub>AD</sub> = 0,03 cm." },
    { title: "Bài 2 (Hình 7.16)", L: "1,6", lens: [50, 40, 70],
      loads: [{ x: "0", P: "12", sign: "nen" }, { x: "0,5", P: "16", sign: "nen" }, { x: "0,9", P: "60", sign: "keo" }],
      F0: "3,1416", changes: [], sec: "tròn đặc đường kính d", allow: "16", ask: "dmin", dChosen: 2, bookSize: "d ≥ 1,6 cm",
      book: "b. d ≥ 1,6 cm. c. Chọn d = 2 cm: ΔL<sub>AD</sub> = 0,0083 cm." },
    { title: "Bài 3 (Hình 7.17)", L: "2,3", lens: [100, 80, 50],
      loads: [{ x: "0", P: "20", sign: "keo" }, { x: "1", P: "32", sign: "nen" }, { x: "1,8", P: "40", sign: "keo" }],
      F0: "7,0686", changes: [], sec: "tròn đặc d = 3 cm (F ≈ 7,069 cm²)", allow: "16", ask: "check",
      book: "b. Trục thép AD thỏa điều kiện bền. c. ΔL<sub>AD</sub> = 0,0173 cm." },
    { title: "Bài 4 (Hình 7.18)", L: "1,5", lens: [50, 60, 40],
      loads: [{ x: "0", P: "8", sign: "keo" }, { x: "0,5", P: "15", sign: "keo" }, { x: "1,1", P: "71", sign: "nen" }],
      F0: "3,1416", changes: [], sec: "tròn đặc đường kính d", allow: "16", ask: "dmin", dChosen: 2, bookSize: "d ≥ 1,95 cm",
      book: "b. d ≥ 1,95 cm. c. Chọn d = 2 cm: ΔL<sub>AD</sub> = −0,00223 cm." },
    { title: "Bài 5 (Hình 7.19)", L: "1,6", lens: [50, 50, 60],
      loads: [{ x: "0", P: "30", sign: "keo" }, { x: "0,5", P: "76", sign: "nen" }, { x: "1", P: "98", sign: "keo" }],
      F0: "7,0686", changes: [{ x: "1", F: "19,635" }], sec: "trục bậc: d₁ = 3 cm đoạn AC (F₁ ≈ 7,069 cm²), d₂ = 5 cm đoạn CD (F₂ = 19,635 cm²)",
      allow: "16", ask: "check", book: "b. Trục thép AD thỏa điều kiện bền. c. ΔL<sub>AD</sub> = 0,0023 cm." },
    { title: "Bài 6 (Hình 7.20)", L: "1,6", lens: [50, 50, 60],
      loads: [{ x: "0", P: "28", sign: "keo" }, { x: "0,5", P: "60", sign: "nen" }, { x: "1", P: "72", sign: "keo" }],
      F0: "4", changes: [{ x: "1", F: "6" }], sec: "trục bậc: F₁ = 4 cm² đoạn AC, F₂ = 6 cm² đoạn CD",
      allow: "16", ask: "check", book: "b. Trục thép AD thỏa điều kiện bền. c. ΔL<sub>AD</sub> = 0,0175 cm." },
    { title: "Bài 6' (Hình 7.21)", L: "1,3", lens: [40, 40, 50],
      loads: [{ x: "0", P: "16", sign: "keo" }, { x: "0,4", P: "68", sign: "nen" }, { x: "0,8", P: "72", sign: "keo" }],
      F0: "3,1416", changes: [{ x: "0,8", F: "7,0686" }], sec: "trục bậc: d₁ = 2 cm đoạn AC (F₁ ≈ 3,142 cm²), d₂ = 3 cm đoạn CD (F₂ ≈ 7,069 cm²)",
      allow: "16", ask: "check", book: "b. Trục thép AD không thỏa điều kiện bền. c. ΔL<sub>AD</sub> = −0,016 cm." }
  ];

  function signName(sign) { return sign === "keo" ? "kéo" : "nén"; }

  // Dựng câu hỏi, đáp án và lời giải cho một bài (hàm thuần, kiểm thử được bằng Node)

  // d chọn phải ≥ d_min: số làm tròn xuống (ví dụ 1,95 khi d_min = 1,9544) làm σ vượt [σ].
  function fmtD3(v) { return rAbs(v, 1000).toFixed(3).replace(".", ",").replace("-", "−"); }
  function sigD(Nmax, d) { return 4 * Nmax / (Math.PI * d * d); }
  /* Rà soát 23/12 (việc 2): "Theo giáo trình" (số in trong sách) rồi "Chọn" = d tính được làm tròn LÊN theo bước 0,1 cm, kèm kiểm tra */
  function pickD(Nmax, allow, dmin) {
    var up = Math.ceil(dmin * 10 - 1e-6) / 10;
    while (sigD(Nmax, up) > allow * (1 + 1e-12)) up = Math.round((up + 0.1) * 10) / 10;
    return up;
  }
  function dminNote(Nmax, allow, dmin, book) {
    var up = pickD(Nmax, allow, dmin);
    return (book ? "<p class=\"size-book\">Theo giáo trình: <strong>" + book + "</strong></p>" : "") +
      "<p class=\"size-pick\">Chọn: <strong>d = " + fmt(up) + " cm</strong></p>" +
      "<p>d<sub>min</sub> ≈ " + fmtD3(dmin) + " cm. Làm tròn lên theo bước 0,1 cm: d = " + fmt(up) + " cm. Kiểm tra: σ = 4·" + fmt(Nmax) + " / (π·" + fmt(up) + "²) ≈ " + fmtSig(sigD(Nmax, up)) +
      " kN/cm² ≤ [σ] = " + fmt(allow) + " kN/cm² → thỏa.</p>";
  }
  function buildExerciseKN(ex) {
    var v = validate({ L: ex.L, loads: ex.loads });
    var res = buildNz(v.model);
    var vs = validateSections(ex.F0, ex.changes, res.L);
    var r = computeStress(res, vs.F0, vs.changes);
    var E = 20000;
    var allow = parseNum(ex.allow);
    var c = checkStrength(r, allow);
    var t = computeElong(r, E);
    var pts = r.points.map(function (pt) { return pt.name; });
    var loadAt = ex.loads.map(function (ld) {
      return pts[r.points.findIndex(function (pt) { return near(pt.x, parseNum(ld.x)); })];
    });
    var loadsText = ex.loads.map(function (ld, i) {
      return "tại " + loadAt[i] + ": P" + "₁₂₃₄₅₆"[i] + " = " + ld.P + " kN";
    }).join("; ");
    var segText = r.rows.map(function (q, i) { return q.name + " = " + ex.lens[i] + " cm"; }).join(", ");
    var text = "<p>Thanh thép " + pts[0] + pts[pts.length - 1] + " đặt đứng: đầu tự do <strong>" + pts[0] + "</strong> (ở dưới), ngàm <strong>" + pts[pts.length - 1] +
      "</strong> (ở trên). " + segText + ". Lực: " + loadsText + ". Mặt cắt: " + ex.sec + ". [σ] = " + ex.allow + " kN/cm², E = 2·10⁴ kN/cm².</p>" +
      "<p class=\"field-note\">Đề không ghi lực nào kéo, lực nào nén: em nhìn hình để chọn dấu. Mũi tên hướng ra xa ngàm là kéo (+), hướng về phía ngàm là nén (−). Chiều lực lấy từ " +
      ex.title.replace(/^.*\(/, "").replace(")", "") + " của giáo trình.</p>";
    // Bước đầu: nhìn hình, chọn dấu từng lực (trước khi tính N_z)
    var qs = ex.loads.map(function (ld, i) {
      var name = "P" + "₁₂₃₄₅₆"[i];
      var keo = ld.sign === "keo";
      return { label: "Nhìn hình: lực " + name + " tại " + loadAt[i] + " là", type: "choice",
        choices: [{ v: "keo", t: "Kéo (+)" }, { v: "nen", t: "Nén (−)" }], answer: ld.sign,
        hint: "Chưa đúng. Trên hình, mũi tên " + name + " hướng " + (keo ? "ra xa ngàm" : "về phía ngàm") + " (ngàm " + pts[pts.length - 1] +
          " ở trên), nên " + name + " là lực " + (keo ? "kéo (+)" : "nén (−)") + "." };
    }).concat(r.rows.map(function (q) {
      return { label: NZ + " đoạn " + q.name, unit: "kN", answer: q.N, abs: 0.01, tol: 0, signCheck: true,
        hint: "Chưa đúng. Đi từ đầu tự do " + pts[0] + ", cộng dồn: kéo (+), nén (−).",
        signWhy: "Đoạn chịu kéo thì " + NZ + " dương, chịu nén thì âm.",
        fix: ["Kiểm tra lại dấu từng lực ở các ô chọn phía trên (kéo +, nén −).", "Cắt trong đoạn " + q.name + ", giữ phần chứa đầu tự do " + pts[0] + ".",
          NZ + " đoạn " + q.name + " = tổng các lực trên phần giữ lại, mỗi lực mang dấu đã chọn."] };
    }));
    var Nmax = r.rows.reduce(function (m, q) { return Math.max(m, Math.abs(q.N)); }, 0);
    var dmin = Math.sqrt(4 * Nmax / (Math.PI * allow));
    if (ex.ask === "dmin") {
      qs.push({ label: "Đường kính nhỏ nhất d<sub>min</sub> = √(4·|" + NZ + "|<sub>max</sub> / (π·[σ]))", unit: "cm", answer: dmin, dec: 3, tol: 0.02,
        hint: "Chưa đúng. Câu này hỏi d<sub>min</sub> tính ra (chưa làm tròn lên). Dùng |" + NZ + "|<sub>max</sub> theo trị tuyệt đối, ghi 3 chữ số thập phân.",
        fix: ["Lấy |" + NZ + "|<sub>max</sub> (trị tuyệt đối, kN).", "F<sub>min</sub> = |" + NZ + "|<sub>max</sub> / [σ] (cm²).", "d<sub>min</sub> = √(4·F<sub>min</sub> / π), ghi 3 chữ số thập phân."] });
      // Loại B (hiệu chỉnh D7 23/12): đường kính chọn, chấm bằng σ = 4|Nz|max/(πd²) ≤ [σ], phải nhỏ nhất theo bước em ghi
      qs.push({ label: "Chọn d, làm tròn lên", unit: "cm", answer: pickD(Nmax, allow, dmin),
        pick: { min: dmin, ok: function (v) { return v > 0 && sigD(Nmax, v) <= allow * (1 + 1e-12); },
          why: function (v) { var sv = sigD(Nmax, v);
            var vt = String(v).replace(".", ","), pr = fmtPair(sv, allow);
            return "Với d = " + vt + " cm: σ = 4·|" + NZ + "|<sub>max</sub> / (π·d²) = 4·" + fmt(Nmax) + " / (π·" + vt + "²) ≈ " + pr.a + " kN/cm² " + (sv <= allow * (1 + 1e-12) ? "≤" : "&gt;") + " [σ] = " + pr.b + " kN/cm²."; } },
        fix: ["Làm tròn LÊN d<sub>min</sub> tính được (bước 0,1 cm), không làm tròn xuống.", "Kiểm tra σ = 4·|" + NZ + "|<sub>max</sub> / (π·d²) ≤ [σ]."] });
      qs.push({ label: "ΔL<sub>" + t.name + "</sub> khi chọn d = " + ex.dChosen + " cm", unit: "cm", answer: t.dL, tol: 0.04, signCheck: true,
        hint: "Chưa đúng. Tính ΔL từng đoạn rồi cộng lại, giữ dấu " + NZ + ".", signWhy: "Thanh dãn ra thì ΔL dương, co lại thì âm.",
        fix: ["Mỗi đoạn: ΔL<sub>i</sub> = " + NZ + "·L<sub>i</sub> / (E·F<sub>i</sub>), " + NZ + " theo kN (giữ dấu), L<sub>i</sub> theo cm, E theo kN/cm², F<sub>i</sub> theo cm².",
          "Cộng ΔL của các đoạn, giữ nguyên dấu."] });
      text += "<p><strong>Yêu cầu:</strong> a. Nhìn hình, chọn dấu từng lực, rồi tính " + NZ + " từng đoạn. b. Tìm d nhỏ nhất theo điều kiện bền (ghi 3 chữ số thập phân) rồi chọn d (làm tròn lên). c. Chọn d = " + ex.dChosen + " cm, tính ΔL<sub>" + t.name + "</sub>.</p>";
    } else {
      var jSig = qs.length;
      qs.push({ label: "|σ<sub>z</sub>|<sub>max</sub> = |" + NZ + "/F| lớn nhất", unit: "kN/cm²", answer: c.maxAbs, limit: allow, limitName: "[σ]",
        hint: "Chưa đúng. Tính σ<sub>z</sub> = " + NZ + " / F cho từng đoạn (F của đúng đoạn đó), lấy trị tuyệt đối lớn nhất.",
        fix: ["Tính F của từng đoạn theo cm² (tròn đặc: πd²/4).", "σ<sub>z</sub> = " + NZ + " / F cho từng đoạn (kN/cm²).", "Bỏ dấu, lấy số lớn nhất."] });
      qs.push({ label: "Kết luận kiểm tra bền", type: "choice", choices: [{ v: "ok", t: "Thỏa" }, { v: "fail", t: "Không thỏa" }],
        answer: c.ok ? "ok" : "fail", link: jSig, hint: "Chưa đúng. So sánh |σz|max = " + c.maxText + " kN/cm² với [σ] = " + c.allowText + " kN/cm²." });
      qs.push({ label: "ΔL<sub>" + t.name + "</sub>", unit: "cm", answer: t.dL, tol: 0.04, signCheck: true,
        hint: "Chưa đúng. Tính ΔL từng đoạn rồi cộng lại, giữ dấu " + NZ + ".", signWhy: "Thanh dãn ra thì ΔL dương, co lại thì âm.",
        fix: ["Mỗi đoạn: ΔL<sub>i</sub> = " + NZ + "·L<sub>i</sub> / (E·F<sub>i</sub>), " + NZ + " theo kN (giữ dấu), L<sub>i</sub> theo cm, E theo kN/cm², F<sub>i</sub> theo cm².",
          "Cộng ΔL của các đoạn, giữ nguyên dấu."] });
      text += "<p><strong>Yêu cầu:</strong> a. Nhìn hình, chọn dấu từng lực, rồi tính " + NZ + " từng đoạn. b. Tính |σ<sub>z</sub>|<sub>max</sub> và kiểm tra bền. c. Tính biến dạng dọc tuyệt đối ΔL<sub>" + t.name + "</sub>.</p>";
    }
    var solution = "<p><strong>Dấu các lực (đọc trên hình):</strong> " + ex.loads.map(function (ld, i) {
        return "P" + "₁₂₃₄₅₆"[i] + " " + (ld.sign === "keo" ? "kéo (+)" : "nén (−)");
      }).join("; ") + ".</p>" +
      "<p><strong>Website:</strong> " + r.rows.map(function (q) { return NZ + "(" + q.name + ") = " + fmtS(q.N) + " kN"; }).join("; ") + ".</p>" +
      "<p>|σ<sub>z</sub>|<sub>max</sub> = " + c.maxText + " kN/cm² " + c.sign + " [σ] = " + c.allowText + " → " + (c.ok ? "thỏa" : "không thỏa") + " điều kiện bền.</p>" +
      (ex.ask === "dmin" ? "<p>d<sub>min</sub> = √(4 · " + fmt(Nmax) + " / (π · " + fmt(allow) + ")) ≈ " + fmtSig(dmin) + " cm.</p>" + dminNote(Nmax, allow, dmin, ex.bookSize) : "") +
      "<p>ΔL<sub>" + t.name + "</sub> = " + t.rows.map(function (q) { return "(" + fmtSig(q.dL) + ")"; }).join(" + ") + " ≈ <strong>" + fmtSig(t.dL) + " cm</strong> (" + elongWord(t.dL) + ").</p>" +
      "<p><strong>Đáp số giáo trình:</strong> " + ex.book + "</p>";
    return { title: ex.title, tag: ex.ask === "dmin" ? "Nội lực · Chọn kích thước · Biến dạng" : "Nội lực · Kiểm tra bền · Biến dạng",
      text: text, questions: qs, solution: solution, data: ex, result: { r: r, c: c, t: t, dmin: dmin } };
  }

  function randomProblem() {
    var L = 4 + Math.floor(Math.random() * 5);              // 4..8 m
    var n = 1 + Math.floor(Math.random() * 3);              // 1..3 lực
    var xs = [];
    while (xs.length < n) {
      var x = Math.floor(Math.random() * L);                // 0..L−1, cách nhau ≥ 1 m
      if (xs.indexOf(x) < 0) xs.push(x);
    }
    return {
      L: String(L),
      loads: xs.map(function (x) {
        return { x: String(x), P: String(5 * (1 + Math.floor(Math.random() * 6))), sign: Math.random() < 0.5 ? "keo" : "nen" };
      })
    };
  }

  // Việc 5 (24/12 chiều): báo "Số quá lớn" ở đúng ô
  validate = (function (f) { return function (raw) { var r = f(raw); markBig(raw, r.errors); return r; }; })(validate);
  validateSections = (function (f) { return function (a, b, L) { var r = f(a, b, L); markBig({ F0: a, changes: b }, r.errors); return r; }; })(validateSections);
  validateAllow = wrapOne(validateAllow);
  validateE = wrapOne(validateE);

  function init() {
    var form = document.getElementById("nz-form");
    if (!form) return;

    var svg = document.getElementById("nz-svg");
    var loadBox = document.getElementById("nz-loads");
    var addBtn = document.getElementById("nz-add");
    var inL = document.getElementById("nz-L");
    var errL = document.getElementById("nz-err-L");
    var errLoads = document.getElementById("nz-err-loads");
    var message = document.getElementById("nz-message");
    var title = document.getElementById("nz-title");
    var placeholder = document.getElementById("nz-placeholder");
    var stale = document.getElementById("nz-stale");
    var legend = document.getElementById("nz-legend");
    var panel = document.getElementById("nz-panel");
    var btnFull = document.getElementById("nz-btn-full");
    var btnGuide = document.getElementById("nz-btn-guide");
    var btnSelf = document.getElementById("nz-btn-self");
    var btnStress = document.getElementById("nz-btn-stress");
    var modeButtons = [btnFull, btnGuide, btnSelf, btnStress];

    var rows = [];        // dữ liệu nhập: { id, x, P, sign }
    var nextId = 1;
    var current = null;   // { model, res }
    var mode = null;      // null | "full" | "guide" | "self"
    var guide = null;     // { steps, i }
    var self = null;      // { values, wrong, checked }
    var stress = null;    // { F0, changes, result, step, allow ([σ] chuỗi nhập), check, cmode, cstep, E, elong, emode, estep }

    /* ----- Danh sách lực ----- */
    function renderRows(errors) {
      loadBox.innerHTML = "";
      rows.forEach(function (r, i) {
        var e = errors && errors[i] ? errors[i] : { x: "", P: "", sign: "" };
        var div = document.createElement("div");
        div.className = "load-row";
        div.innerHTML =
          "<p class=\"load-name\">Lực P" + (i + 1) + "</p>" +
          "<div class=\"field\"><label for=\"nz-x-" + r.id + "\">Vị trí x (m)</label>" +
          "<input id=\"nz-x-" + r.id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"x\">" +
          "<p class=\"field-error\"></p></div>" +
          "<div class=\"field\"><label for=\"nz-p-" + r.id + "\">Độ lớn P (kN)</label>" +
          "<input id=\"nz-p-" + r.id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"P\">" +
          "<p class=\"field-error\"></p></div>" +
          "<div class=\"field\"><label for=\"nz-s-" + r.id + "\">Loại lực</label>" +
          "<select id=\"nz-s-" + r.id + "\" data-k=\"sign\"><option value=\"\">— Chọn —</option>" +
          "<option value=\"keo\">Kéo (+)</option><option value=\"nen\">Nén (−)</option></select>" +
          "<p class=\"field-error\"></p></div>" +
          "<button type=\"button\" class=\"btn btn-outline btn-small load-del\" aria-label=\"Xóa lực P" + (i + 1) + "\">Xóa</button>";
        var inputs = div.querySelectorAll("[data-k]");
        var errs = div.querySelectorAll(".field-error");
        ["x", "P", "sign"].forEach(function (k, n) {
          inputs[n].value = r[k];
          errs[n].textContent = e[k] || "";
          errs[n].id = "nz-e-" + k + "-" + r.id;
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
        loadBox.appendChild(div);
      });
      addBtn.disabled = rows.length >= MAX_LOADS;
      addBtn.textContent = rows.length >= MAX_LOADS ? "Đã đủ " + MAX_LOADS + " lực" : "+ Thêm lực";
    }

    function setRows(list) {
      rows = list.map(function (l) { return { id: nextId++, x: l.x, P: l.P, sign: l.sign }; });
      renderRows();
    }

    addBtn.addEventListener("click", function () {
      if (rows.length >= MAX_LOADS) return;
      rows.push({ id: nextId++, x: "", P: "", sign: "" });
      renderRows();
      markStale();
      var inputs = loadBox.querySelectorAll(".load-row:last-child input");
      if (inputs[0]) inputs[0].focus();
    });

    inL.addEventListener("input", markStale);

    /* ----- Trạng thái ----- */
    function setMessage(textHtml, kind) {
      message.innerHTML = textHtml;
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

    // Bề rộng viewBox ≈ bề rộng hiển thị, để chữ trên hình luôn đủ lớn
    function svgWidth() {
      var w = svg.getBoundingClientRect().width;
      return Math.max(340, Math.min(640, Math.round(w || 640)));
    }

    // Tên điểm A, B, C… hiện hành (gồm cả điểm đổi tiết diện khi đã tính ứng suất)
    function currentPoints() {
      return stress && stress.result ? stress.result.points : specialPoints(current.res, []);
    }

    // Kết quả Nz dùng để hiển thị: đã chia đoạn tại điểm đổi tiết diện (AB, BC, …)
    function nzRes() {
      return splitAtSections(current.res, currentPoints());
    }

    function nzSegNames(pts) {
      return nzRes().segments.map(function (sg) { return segName(pts, sg.x0, sg.x1); });
    }

    // D6: đánh dấu đã tự làm đúng hết biểu đồ nội lực (khung.js mới mở công cụ tính phụ khi đang Tự làm)
    function setSelfDone(v) {
      var t = document.getElementById("nz-tool");
      if (!t) return;
      if (v) t.setAttribute("data-self-done", "1"); else t.removeAttribute("data-self-done");
    }

    function render() {
      if (!current) return;
      var res = nzRes();
      var pts = currentPoints();
      var view;
      if (mode === "full") view = { diagram: true, upto: res.pieces.length, labels: true, keoNen: true, dir: true };
      else if (mode === "guide") {
        // Câu hỏi dự đoán chưa trả lời: hình chưa lộ đáp án (giữ hình của bước trước, không tô đầu tự do)
        var gs = guide.steps[guide.i];
        view = gs.view;
        // Khung mới: mọi thẻ đều có câu hỏi, nên hình chỉ hiện chi tiết của bước sau khi trả lời đúng
        var asked = gs.ask || !!document.querySelector(".khung");
        if (asked && !guide.seen[guide.i]) {
          view = guide.i > 0 ? guide.steps[guide.i - 1].view : JSON.parse(JSON.stringify(gs.view));
          if (guide.i === 0) { view.hl = {}; view.dir = false; view.noEnds = true; }
        }
      }
      else if (mode === "self") {
        var names = nzSegNames(pts);
        view = { diagram: true, upto: 0, noSign: true, student: self.values, wrong: self.checked ? self.wrong : null,
          badgeSegs: res.segments.map(function (sg, i) {
            return { x0: sg.x0, x1: sg.x1, name: names[i], wrong: self.checked && self.wrong[i] };
          }) };
      } else if (mode === "stress") {
        var r = stress.result;
        view = { diagram: true, upto: res.pieces.length, labels: true, keoNen: true,
          badgeSegs: r ? r.rows.map(function (row) { return { x0: row.x0, x1: row.x1, name: row.name, danger: r.danger.indexOf(row.index) >= 0 }; }) : [],
          barF: r ? r.rows : null,
          danger: r ? r.danger.map(function (i) { return r.rows[i]; }) : [],
          hl: r ? stressSteps()[stress.step].hl : {} };
      } else view = { diagram: false };
      view.points = pts;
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
      [[btnFull, "full"], [btnGuide, "guide"], [btnSelf, "self"], [btnStress, "stress"]].forEach(function (p) {
        p[0].setAttribute("aria-pressed", String(m === p[1]));
        p[0].classList.toggle("btn-outline", m !== p[1]);
      });
      title.innerHTML = m === "full" ? "Sơ đồ thanh và biểu đồ " + NZ
        : m === "guide" ? "Hướng dẫn vẽ biểu đồ " + NZ
        : m === "self" ? "Tự vẽ biểu đồ " + NZ
        : m === "stress" ? "Biểu đồ " + NZ + " và đoạn có |σ<sub>z</sub>| lớn nhất" : "Sơ đồ thanh";
      if (!m) { panel.hidden = true; panel.innerHTML = ""; }
      render();
    }

    /* ----- Vẽ sơ đồ thanh ----- */
    function submit() {
      setSelfDone(false);
      var v = validate({ L: inL.value, loads: rows.map(function (r) { return { x: r.x, P: r.P, sign: r.sign }; }) });
      errL.textContent = v.errors.L;
      if (v.errors.L) inL.setAttribute("aria-invalid", "true"); else inL.removeAttribute("aria-invalid");
      errLoads.textContent = v.errors.general;
      renderRows(v.errors.loads);
      if (!v.ok) {
        setMessage("Dữ liệu chưa hợp lệ. Hãy sửa các ô có thông báo màu đỏ.", "error");
        current = null;
        return false;
      }
      current = { model: v.model, res: buildNz(v.model) };
      placeholder.hidden = true;
      stale.hidden = true;
      legend.hidden = false;
      svg.classList.remove("is-stale");
      modeButtons.forEach(function (b) { b.disabled = false; });
      // Điền sẵn F, [σ] (E đã có E_DEFAULT) để sinh viên bấm tính được ngay; đề khác thì sửa ô
      stress = { F0: F_DEFAULT, changes: [], nextId: 1, result: null, step: 0, allow: ALLOW_DEFAULT, check: null, cmode: null, cstep: 0,
        E: E_DEFAULT, elong: null, emode: null, estep: 0 };
      setMessage("Đã vẽ sơ đồ thanh. Chọn <strong>Học từng bước</strong>, <strong>Tự luyện</strong> hoặc <strong>Xem lời giải đầy đủ</strong>.", "ok");
      setMode(null);
      return true;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      submit();
    });

    function fill(p) {
      inL.value = p.L;
      setRows(p.loads);
    }

    document.getElementById("nz-example").addEventListener("click", function () { fill(EXAMPLE); submit(); });
    document.getElementById("nz-random").addEventListener("click", function () { fill(randomProblem()); submit(); });

    /* ----- Chế độ 1: Vẽ biểu đồ Nz ----- */
    function showFull() {
      var res = nzRes();
      var rowsHtml = res.segments.map(function (s) {
        return "<tr><td>" + segName(currentPoints(), s.x0, s.x1) + "</td><td>" + fmt(s.x0) + " → " + fmt(s.x1) + "</td><td>" + fmtS(s.n0) +
          "</td><td><span class=\"st-" + state(s.n0) + "\">" + stateText(s.n0) + "</span></td></tr>";
      }).join("");
      var jumpsHtml = res.jumps.map(function (j) {
        var who = j.loads.map(function (f) { return f.name + " " + (f.sign > 0 ? "Kéo (+)" : "Nén (−)"); }).join(", ");
        return "<li>Tại x = " + fmt(j.x) + " m: " + who + " → bước nhảy " + fmtS(j.delta) + " kN" +
          (j.loads.length > 1 ? " (tổng đại số)" : "") + ": " + fmt(j.from) + " → " + fmt(j.to) + " kN</li>";
      }).join("");
      // Hiệu chỉnh 20/12 (mục VI): kết quả chính một dòng ở trên; các bước giải mở lần lượt (js/khung.js dựng nút Bước tiếp)
      var pts0 = currentPoints(), groups = { keo: [], nen: [] }, nMax = 0, nAt = [];
      res.segments.forEach(function (sg) {
        var nm = segName(pts0, sg.x0, sg.x1), a = Math.abs(sg.n0);
        if (sg.n0 > EPS) groups.keo.push(nm); else if (sg.n0 < -EPS) groups.nen.push(nm);
        if (a > nMax + EPS) { nMax = a; nAt = [nm]; } else if (Math.abs(a - nMax) <= EPS && a > EPS) nAt.push(nm);
      });
      var mainHtml = "<p class=\"sol-main\">" + (groups.keo.length ? "Đoạn chịu kéo: <strong>" + groups.keo.join(", ") + "</strong>. " : "") +
        (groups.nen.length ? "Đoạn chịu nén: <strong>" + groups.nen.join(", ") + "</strong>. " : "") +
        "|" + NZ + "|<sub>max</sub> = <strong>" + fmt(nMax) + " kN</strong>" + (nAt.length ? " (đoạn " + nAt.join(", ") + ")" : "") + ".</p>";
      panel.innerHTML =
        "<div class=\"solution-block\"><h3>Kết quả biểu đồ " + NZ + "</h3>" + mainHtml +
        "<h4>Các bước nhảy (vẽ từ đầu tự do đến ngàm)</h4><ul class=\"guide-list\">" + jumpsHtml + "</ul>" +
        "<h4>Bảng " + NZ + " từng đoạn</h4>" +
        "<div class=\"table-wrap\"><table class=\"summary-table nz-table\"><thead><tr><th scope=\"col\">Đoạn</th><th scope=\"col\">x (m)</th>" +
        "<th scope=\"col\">" + NZ + " (kN)</th><th scope=\"col\">Trạng thái</th></tr></thead><tbody>" + rowsHtml + "</tbody></table></div>" +
        "<h4>Kiểm tra biểu đồ</h4>" +
        "<p class=\"check-ok\">✔ Khởi đầu tại trục: trước bước nhảy đầu tiên, giá trị bằng 0 (có lực ngay tại đầu tự do thì " + NZ + " nhảy ngay tại đó).<br>✔ Kết thúc tại trục. " +
        "Tại cuối thanh, biểu đồ trở về trục theo quy tắc của phương pháp vẽ nhanh.</p></div>";
      panel.hidden = false;
    }

    /* ----- Chế độ 2: Hướng dẫn tôi vẽ ----- */
    function showGuide() {
      var st = guide.steps[guide.i];
      var counter = "Bước " + st.no + " / 8" + (st.sub ? " · lực tiếp theo " + st.sub + "/" + st.subTotal : "");
      // Khung mới: thẻ có một quy tắc và một câu hỏi; làm đúng mới mở thẻ kế (các trang khác giữ cách cũ)
      var card = document.querySelector(".khung") && window.Predict ? stepCard(st.no, st.sub, guide.atFree) : null;
      var ask = st.ask || (card ? card.ask : null);
      panel.innerHTML =
        "<div class=\"solution-block guide-block\">" +
        "<div class=\"progress\" aria-hidden=\"true\"><div class=\"progress-bar\" style=\"width:" + Math.round((guide.i + 1) / guide.steps.length * 100) + "%\"></div></div>" +
        // Khung mới: trước khi trả lời, tiêu đề trung tính và chưa hiện quy tắc (tránh lộ đáp án); trả lời đúng mới hiện quy tắc và lời giải bước
        "<div class=\"guide-step\" aria-live=\"polite\"><h3>Bước " + st.no + ". " + (card && !guide.seen[guide.i] ? card.title : st.title) + "</h3>" +
        (ask ? window.Predict.html(ask, "nz-pd") + "<div class=\"predict-reveal\"" + (guide.seen[guide.i] ? "" : " hidden") + ">" +
          (card ? "<p class=\"step-rule\">" + card.rule + "</p>" : "") + st.html + "</div>" : st.html) + "</div>" +
        "<div class=\"step-controls\"><button type=\"button\" class=\"btn btn-outline\" id=\"nz-g-prev\"" + (guide.i === 0 ? " disabled" : "") + ">← Trước</button>" +
        "<span class=\"step-counter\">" + counter + "</span>" +
        "<button type=\"button\" class=\"btn\" id=\"nz-g-next\">" + (guide.i === guide.steps.length - 1 ? "Làm lại ↺" : "Tiếp →") + "</button></div>" +
        // Bước cuối: chỉ đường sang phần tính tiếp (không để em dừng ở biểu đồ)
        (guide.i === guide.steps.length - 1 ? "<p class=\"guide-next\">Đã vẽ xong biểu đồ. Phần tiếp theo: <button type=\"button\" class=\"btn btn-outline btn-small\" data-go=\"nz-btn-stress\"><span>Ứng suất · Bền · Biến dạng →</span></button></p>" : "") +
        "</div>";
      panel.hidden = false;
      var nextB = document.getElementById("nz-g-next");
      if (card && !guide.seen[guide.i]) nextB.disabled = true;
      if (ask) window.Predict.bind(panel.querySelector(".predict"), ask, guide.seen[guide.i], function () {
        if (!guide.seen[guide.i]) { guide.seen[guide.i] = true; render(); }
        nextB.disabled = false;
        var h3 = panel.querySelector(".guide-step h3");
        if (h3) h3.innerHTML = "Bước " + st.no + ". " + st.title;
      }, card ? { noSkip: true } : undefined);
      document.getElementById("nz-g-prev").addEventListener("click", function () {
        guide.i = Math.max(0, guide.i - 1);
        render();
        showGuide();
      });
      document.getElementById("nz-g-next").addEventListener("click", function () {
        guide.i = guide.i === guide.steps.length - 1 ? 0 : guide.i + 1;
        render();
        showGuide();
      });
    }

    /* ----- Chế độ 3: Tôi tự vẽ ----- */
    function showSelf() {
      var res = nzRes();
      var names = nzSegNames(currentPoints());
      var rowsHtml = res.segments.map(function (s, i) {
        return "<div class=\"self-row\" data-i=\"" + i + "\">" +
          "<p class=\"self-name\"><span class=\"seg-pill\">" + names[i] + "</span> Đoạn " + names[i] + ": x = " + fmt(s.x0) + " → " + fmt(s.x1) + " m</p>" +
          "<div class=\"field\"><label for=\"nz-ss-" + i + "\">Dấu " + NZ + "</label>" +
          "<select id=\"nz-ss-" + i + "\" data-k=\"sign\"><option value=\"\">— Chọn —</option><option value=\"pos\">Dương (+)</option>" +
          "<option value=\"neg\">Âm (−)</option><option value=\"zero\">Bằng 0</option></select></div>" +
          "<div class=\"field\"><label for=\"nz-sv-" + i + "\">Trị số |" + NZ + "| (kN)</label>" +
          "<input id=\"nz-sv-" + i + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"val\"></div>" +
          "<p class=\"self-result\" aria-live=\"polite\"></p></div>";
      }).join("");
      panel.innerHTML =
        "<div class=\"solution-block\"><h3>Tự luyện: em tự vẽ biểu đồ " + NZ + "</h3>" +
        "<p class=\"hint\">Vẽ từ đầu tự do đến ngàm. Với mỗi đoạn (tên đoạn ghi dưới biểu đồ), chọn dấu và nhập trị số " + NZ + ". " +
        "Hình sẽ vẽ thử theo lựa chọn của bạn (nét đứt).</p>" +
        "<div class=\"self-list\">" + rowsHtml + "</div>" +
        "<div class=\"lt-hint-box\"><button type=\"button\" class=\"btn btn-outline btn-small lt-hint-btn\" id=\"nz-hint\">Gợi ý 1/3</button><ol class=\"lt-hints\" aria-live=\"polite\"></ol></div>" +
        "<p class=\"form-message\" id=\"nz-self-msg\" role=\"alert\"></p>" +
        "<div class=\"builder-actions\"><button type=\"button\" class=\"btn\" id=\"nz-check\">Kiểm tra</button>" +
        "<button type=\"button\" class=\"btn btn-outline\" id=\"nz-self-reset\">Làm lại</button>" +
        "<button type=\"button\" class=\"btn btn-outline\" id=\"nz-self-new\">Đề khác</button>" +
        "<button type=\"button\" class=\"btn btn-outline\" id=\"nz-answer\">Xem đáp án</button></div></div>";
      panel.hidden = false;

      var selfRows = panel.querySelectorAll(".self-row");
      function readStudent(strict) {
        var errs = [];
        var vals = [];
        selfRows.forEach(function (row, i) {
          var sg = row.querySelector("[data-k=sign]").value;
          var input = row.querySelector("[data-k=val]");
          input.disabled = sg === "zero";
          var raw = input.value;
          var v = parseNum(raw);
          var val = null;
          if (sg === "zero") val = 0;
          else if (sg && !isNaN(v) && v > 0) val = sg === "pos" ? v : -v;
          else if (strict) {
            if (!sg) errs.push("Đoạn " + names[i] + ": hãy chọn dấu " + NZ + ".");
            else if (isNaN(v)) errs.push("Đoạn " + names[i] + ": hãy nhập trị số " + NZ + " (một số dương).");
            else errs.push("Đoạn " + names[i] + ": đã chọn dấu " + (sg === "pos" ? "dương" : "âm") + " thì trị số phải lớn hơn 0 (nếu bằng 0 hãy chọn “Bằng 0”).");
          }
          vals.push(val);
        });
        return { vals: vals, errs: errs };
      }
      /* D6 (rà soát lần 5, mục IV): ba mức gợi ý theo ba lần bấm. Mức 1 nhớ quy tắc, mức 2 cách làm và số liệu,
       * mức 3 là phép cộng còn thiếu kết quả của đoạn đầu tiên em chưa làm đúng. Đáp số chỉ hiện khi bấm Xem đáp án. */
      (function () {
        var hb = document.getElementById("nz-hint"), ol = hb.parentNode.querySelector(".lt-hints"), lv = 0;
        var segs = res.segments, loads = current.model.loads.slice().sort(function (a, b) { return a.x - b.x; });
        hb.addEventListener("click", function () {
          if (lv >= 3) return;
          var txt;
          if (lv === 0) txt = "" + NZ + " của một đoạn bằng tổng đại số các lực nằm giữa đầu tự do và mặt cắt. Lực hướng ra xa mặt cắt mang dấu (+), hướng vào mặt cắt mang dấu (−).";
          else if (lv === 1) txt = "Đi từ đầu tự do lên ngàm. Mỗi lực gặp trên đường làm " + NZ + " nhảy đúng bằng trị số của lực: mũi tên ra xa ngàm là (+), về phía ngàm là (−). Các lực: " + loads.map(function (l) { return l.name + " = " + fmt(l.P) + " kN tại x = " + fmt(l.x) + " m"; }).join("; ") + ".";
          else {
            // Đoạn đầu tiên chưa được chấm đúng mà phía trước đã có tải (đoạn chưa có tải nào thì quá dễ, không cần gợi ý)
            var open = segs.map(function (sg, i) { return i; }).filter(function (i) { return !(self.checked && !self.wrong[i]); });
            var k = open.filter(function (i) { return loads.some(function (l) { return l.x <= segs[i].x0 + 1e-9; }); })[0];
            if (k === undefined) k = open.length ? open[0] : 0;
            var sg = segs[k], before = loads.filter(function (l) { return l.x <= sg.x0 + 1e-9; });
            txt = "Đoạn " + names[k] + ": " + NZ + " = " + (before.length ? before.map(function (l) { return "(" + (l.sign > 0 ? "+" : "−") + fmt(l.P) + ")"; }).join(" + ") + " = ?"
              : "0 (chưa có " + "lực" + " nào giữa đầu tự do và mặt cắt)") + ". Em tính rồi điền vào ô của đoạn " + names[k] + ".";
          }
          var li = document.createElement("li");
          li.innerHTML = "<span class=\"lt-hint-lv\">Gợi ý " + (lv + 1) + ":</span> " + txt;
          ol.appendChild(li);
          lv++;
          hb.textContent = lv >= 3 ? "Đã xem hết gợi ý" : "Gợi ý " + (lv + 1) + "/3";
          hb.disabled = lv >= 3;
        });
      })();
      var selfMsg = document.getElementById("nz-self-msg");
      panel.querySelector(".self-list").addEventListener("input", onChange);
      panel.querySelector(".self-list").addEventListener("change", onChange);
      function onChange() {
        self.values = readStudent(false).vals;
        self.checked = false;
        setSelfDone(false);
        selfRows.forEach(function (row) { row.classList.remove("is-ok", "is-wrong"); row.querySelector(".self-result").innerHTML = ""; });
        selfMsg.textContent = "";
        selfMsg.className = "form-message";
        render();
      }
      document.getElementById("nz-check").addEventListener("click", function () {
        var st = readStudent(true);
        self.values = st.vals;
        if (st.errs.length) {
          selfMsg.innerHTML = st.errs.join("<br>");
          selfMsg.className = "form-message is-error";
          self.checked = false;
          render();
          return;
        }
        var d = diagnose(nzRes(), st.vals, currentPoints());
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
          selfMsg.innerHTML = "✔ Chính xác tất cả " + d.length + " đoạn! Biểu đồ khởi đầu tại trục và kết thúc tại trục.";
          selfMsg.className = "form-message is-ok";
        } else {
          selfMsg.innerHTML = "Đúng " + good + "/" + d.length + " đoạn. Xem giải thích ở từng đoạn bị đánh dấu ✘.";
          selfMsg.className = "form-message is-error";
        }
        render();
      });
      document.getElementById("nz-self-reset").addEventListener("click", function () { startSelf(); });
      document.getElementById("nz-self-new").addEventListener("click", function () {
        fill(randomProblem());
        if (submit()) startSelf();
      });
      document.getElementById("nz-answer").addEventListener("click", function () { setMode("full"); showFull(); });
    }

    function startSelf() {
      setSelfDone(false);
      self = { values: nzRes().segments.map(function () { return null; }), wrong: [], checked: false };
      setMode("self");
      showSelf();
    }

    /* ----- Chế độ 4: Tính ứng suất từng đoạn ----- */
    var SIG = "σ<sub>z</sub>";

    function stressSteps() {
      var r = stress.result;
      var list = function (fn) { return "<ul class=\"guide-list\">" + r.rows.map(function (row) { return "<li>" + fn(row) + "</li>"; }).join("") + "</ul>"; };
      var pureCh = r.points.filter(function (p) { return p.change && !p.force; });
      // Hai đoạn kề nhau quanh một điểm chỉ đổi tiết diện: cùng Nz nhưng có thể khác σz
      var pairs = pureCh.map(function (p) {
        var left = r.rows.filter(function (row) { return near(row.x1, p.x); })[0];
        var right = r.rows.filter(function (row) { return near(row.x0, p.x); })[0];
        return { p: p, left: left, right: right };
      }).filter(function (q) { return q.left && q.right; });
      var dangerNames = r.danger.map(function (i) { return r.rows[i].name; });
      return [
        { title: "Đọc " + NZ + " trên biểu đồ",
          html: "<p>Đọc giá trị " + NZ + " (giữ nguyên dấu) của từng đoạn trên biểu đồ:</p>" +
            list(function (row) { return "Đoạn <strong>" + row.name + "</strong>: " + NZ + " = " + fmtS(row.N) + " kN"; }) +
            (pureCh.length ? "<p class=\"section-note\">" + pureCh.map(function (p) { return p.name; }).join(", ") +
              " là điểm đổi tiết diện, không phải ngoại lực: " + NZ + " đi thẳng qua, <strong>không có bước nhảy</strong>.</p>" : ""),
          hl: { keoNen: true } },
        { title: "Xác định F của đoạn",
          html: "<p>Diện tích mặt cắt ngang của từng đoạn (cm²):</p>" +
            list(function (row) {
              return "Đoạn <strong>" + row.name + "</strong>: F = " + fmtF(row.F) + " cm² " +
                (row.Ffrom ? "(theo điểm đổi tiết diện tại " + row.Ffrom + ")" : "(F ban đầu)");
            }),
          hl: {} },
        { title: "Thay vào " + SIG + " = " + NZ + " / F",
          html: list(function (row) {
            return "Đoạn <strong>" + row.name + "</strong>: " + SIG + " = " + NZ + " / F = " + fmtS(row.N) + " / " + fmtF(row.F) +
              " = <strong>" + fmtS(row.sigma) + " kN/cm²</strong>";
          }) + pairs.map(function (q) {
            var same = near(q.left.N, q.right.N);
            return "<p class=\"section-note\">Tại " + q.p.name + " chỉ đổi tiết diện: đoạn " + q.left.name + " và " + q.right.name +
              (same ? " có cùng " + NZ + " = " + fmtS(q.left.N) + " kN" : "") + " nhưng F khác nhau (" + fmtF(q.left.F) + " → " + fmtF(q.right.F) +
              " cm²) nên " + SIG + " khác nhau (" + fmtS(q.left.sigma) + " → " + fmtS(q.right.sigma) + " kN/cm²).</p>";
          }).join(""),
          hl: {} },
        { title: "Xác định dấu kéo/nén",
          html: list(function (row) {
            return "Đoạn <strong>" + row.name + "</strong>: " + SIG + " = " + fmtS(row.sigma) + " → " +
              (row.state === "keo" ? "<strong class=\"st-keo\">ứng suất kéo</strong> (" + SIG + " &gt; 0)"
                : row.state === "nen" ? "<strong class=\"st-nen\">ứng suất nén</strong> (" + SIG + " &lt; 0)"
                : "<strong class=\"st-zero\">" + SIG + " = 0</strong>");
          }),
          hl: { keoNen: true } },
        { title: "So sánh |" + SIG + "| giữa các đoạn",
          html: "<p>So sánh trị số tuyệt đối (bỏ dấu):</p>" +
            list(function (row) { return "Đoạn <strong>" + row.name + "</strong>: |" + SIG + "| = " + fmt(row.abs) + " kN/cm²"; }),
          hl: {} },
        { title: "Xác định đoạn có |" + SIG + "| lớn nhất",
          html: r.danger.length
            ? "<p><strong>" + (dangerNames.length === 1 ? "Đoạn " + dangerNames[0] + " có |" + SIG + "| lớn nhất."
                : "Các đoạn " + dangerNames.join(", ") + " có |" + SIG + "| lớn nhất (bằng nhau).") + "</strong> |" + SIG + "| = " +
              fmt(r.maxAbs) + " kN/cm² (tô cam trên thanh, biểu đồ và bảng).</p>" +
              "<p class=\"field-note\">Để kết luận bền, nhập [σ] ở phần <strong>Kiểm tra bền</strong> bên dưới bảng kết quả.</p>"
            : "<p>Mọi đoạn đều có " + SIG + " = 0 nên không có đoạn nào được đánh dấu.</p>",
          hl: {} }
      ];
    }

    // Có dấu, cùng số chữ số với phép so sánh: "+6", "−9"
    function fmtSD(x, d) {
      return x > 0 ? "+" + fmtD(x, d) : fmtD(x, d);
    }

    function dangerText(c) {
      if (!c.danger.length) return "không có (mọi đoạn đều có " + SIG + " = 0)";
      return c.danger.map(function (row) {
        return "<strong>" + row.name + "</strong> (" + (row.state === "keo" ? "kéo" : "nén") + ", " + SIG + " = " + fmtSD(row.sigma, c.digits) + " kN/cm²)";
      }).join(", ");
    }

    function compareText(c) {
      return "<p class=\"strength-compare\">" + c.maxText + " " + c.sign + " " + c.allowText + "</p>" +
        (c.extraDigits ? "<p class=\"field-note\">Hai số rất gần nhau nên hiển thị thêm chữ số để thấy rõ sự khác biệt. " +
          "Kết luận dựa trên giá trị tính đầy đủ, không dựa trên số đã làm tròn.</p>" : "");
    }

    function verdictText(c) {
      return c.ok ? "Thanh thỏa điều kiện bền." : "Thanh không thỏa điều kiện bền.";
    }

    function strengthResult(c) {
      return "<div class=\"strength-result " + (c.ok ? "is-ok" : "is-fail") + "\" role=\"status\">" +
        "<p class=\"strength-line\">" + (c.danger.length > 1 ? "Các đoạn nguy hiểm" : "Đoạn nguy hiểm") + ": " + dangerText(c) + "</p>" +
        "<p class=\"strength-line\">|" + SIG + "|<sub>max</sub> = <strong>" + c.maxText + "</strong> kN/cm²</p>" +
        "<p class=\"strength-line\">[σ] = <strong>" + c.allowText + "</strong> kN/cm²</p>" +
        compareText(c) +
        "<p class=\"strength-verdict\">" + verdictText(c) + "</p></div>";
    }

    function strengthSteps(r, c) {
      var list = function (fn) { return "<ul class=\"guide-list\">" + r.rows.map(function (row) { return "<li>" + fn(row) + "</li>"; }).join("") + "</ul>"; };
      var isMax = function (row) { return r.danger.indexOf(row.index) >= 0; };
      var where = c.danger.length ? " (đoạn " + c.danger.map(function (row) { return row.name; }).join(", ") + ")" : "";
      return [
        { title: "Tính " + SIG + " = " + NZ + " / F cho từng đoạn",
          html: "<p>Lấy " + NZ + " của đoạn chia cho F của đoạn đó. Giữ nguyên dấu.</p>" +
            list(function (row) {
              return "Đoạn <strong>" + row.name + "</strong>: " + SIG + " = " + fmtS(row.N) + " / " + fmtF(row.F) + " = <strong>" + fmtSD(row.sigma, c.digits) + " kN/cm²</strong> → " +
                (row.state === "keo" ? "<span class=\"st-keo\">kéo</span>" : row.state === "nen" ? "<span class=\"st-nen\">nén</span>" : "<span class=\"st-zero\">" + SIG + " = 0</span>");
            }) +
            "<p class=\"field-note\">" + SIG + " &gt; 0: kéo · " + SIG + " &lt; 0: nén.</p>" },
        { title: "Lấy trị tuyệt đối |" + SIG + "| và tìm giá trị lớn nhất",
          html: "<p>Khi kiểm tra bền, <strong>bỏ dấu</strong>: dùng |" + SIG + "|. Đoạn kéo và đoạn nén đều được xét như nhau.</p>" +
            list(function (row) {
              return "Đoạn <strong>" + row.name + "</strong>: |" + fmtSD(row.sigma, c.digits) + "| = " + fmtD(row.abs, c.digits) + " kN/cm²" +
                (isMax(row) ? " <span class=\"danger-tag\">lớn nhất</span>" : "");
            }) +
            "<p><strong>|" + SIG + "|<sub>max</sub> = " + c.maxText + " kN/cm²</strong>" + where + ".</p>" },
        { title: "So sánh |" + SIG + "|<sub>max</sub> với [σ]",
          html: "<p>|" + SIG + "|<sub>max</sub> = " + c.maxText + " kN/cm²</p><p>[σ] = " + c.allowText + " kN/cm²</p>" +
            compareText(c) +
            "<p>" + (c.ok ? (c.maxAbs === c.allow ? "|" + SIG + "|<sub>max</sub> bằng [σ]." : "|" + SIG + "|<sub>max</sub> nhỏ hơn [σ].")
              : "|" + SIG + "|<sub>max</sub> lớn hơn [σ].") + "</p>" },
        { title: "Kết luận",
          html: strengthResult(c) +
            "<p class=\"field-note\">Điều kiện bền: |" + SIG + "|<sub>max</sub> ≤ [σ]. Nếu |" + SIG + "|<sub>max</sub> = [σ] thì thanh vẫn thỏa điều kiện bền.</p>" }
      ];
    }

    // Ví dụ giáo trình: khung mới dùng một ô chọn (ít chỗ bấm trên điện thoại); trang khác giữ hàng nút
    function tbPicker() {
      if (document.querySelector(".khung")) {
        return "<div class=\"tb-pick\"><label for=\"nz-tb-pick\">Chọn ví dụ giáo trình</label><select id=\"nz-tb-pick\"><option value=\"\">— Chọn để điền sẵn đề —</option>" +
          TEXTBOOK.map(function (ex, i) { return "<option value=\"" + i + "\">" + ex.label + " · " + ex.note.replace(/<[^>]+>/g, "") + "</option>"; }).join("") + "</select></div>";
      }
      return "<div class=\"tb-examples\"><p class=\"tb-examples-title\">Thử nhanh với ví dụ của giáo trình</p><div class=\"tb-examples-list\">" +
        TEXTBOOK.map(function (ex, i) {
          return "<button type=\"button\" class=\"tb-chip\" data-ex=\"" + i + "\"><strong>" + ex.label + "</strong><span>" + ex.note + "</span></button>";
        }).join("") +
        "</div><p class=\"field-note\">Bấm một ví dụ: website tự điền lực, diện tích F và E theo đề rồi tính ngay. Dữ liệu đang nhập sẽ được thay bằng đề của ví dụ.</p></div>";
    }

    function showStress() {
      panel.innerHTML =
        "<div class=\"solution-block\"><h3>Tính ứng suất từng đoạn</h3>" +
        tbPicker() +
        "<p class=\"unit-line\">Đơn vị: " + NZ + " (kN), F (cm²) → " + SIG + " (kN/cm²). Công thức: " + SIG + " = " + NZ + " / F</p>" +
        "<div class=\"field f0-field\"><label for=\"nz-F0\">F ban đầu của thanh (cm²)</label>" +
        "<input id=\"nz-F0\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" aria-describedby=\"nz-F0-err\">" +
        "<p class=\"field-error\" id=\"nz-F0-err\"></p>" +
        "<p class=\"field-note\">Lúc đầu ô này có sẵn F = 2 cm² để em bấm thử ngay. Đề cho số khác thì sửa lại. " +
        "F ban đầu dùng cho đoạn đầu tiên (từ đầu tự do A). Nếu toàn thanh cùng tiết diện, chỉ cần nhập ô này.</p>" +
        "<div class=\"f-from-d\"><p class=\"f-from-d-title\">Đề cho đường kính d? Tính F tại đây</p>" +
        "<div class=\"f-from-d-row\"><label for=\"nz-d\">d (cm)</label>" +
        "<input id=\"nz-d\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" aria-describedby=\"nz-d-out\">" +
        "<button type=\"button\" class=\"btn btn-outline btn-small\" id=\"nz-d-go\">Tính F và điền vào ô trên</button></div>" +
        "<p class=\"field-note\" id=\"nz-d-out\" aria-live=\"polite\">Thanh tròn đặc: F = π·d²/4. Ví dụ d = 2 cm → F ≈ 3,142 cm².</p></div></div>" +
        "<h4>Điểm đổi tiết diện</h4>" +
        "<p class=\"field-note\">Mỗi điểm có vị trí x (0 &lt; x &lt; L) và F mới của đoạn phía sau điểm đó. Trên hình: thanh đổi bề dày và có " +
        "<span class=\"section-key\">vạch tím đứt nét</span>. Đây <strong>không phải ngoại lực</strong>: " + NZ + " không có bước nhảy tại đó.</p>" +
        "<div class=\"section-list\" id=\"nz-sections\"></div>" +
        "<button type=\"button\" class=\"btn btn-outline btn-small\" id=\"nz-sec-add\">+ Thêm điểm đổi tiết diện</button>" +
        "<p class=\"field-error\" id=\"nz-sec-err\"></p>" +
        "<p class=\"form-message\" id=\"nz-stress-msg\" role=\"alert\"></p>" +
        "<div class=\"builder-actions\"><button type=\"button\" class=\"btn\" id=\"nz-stress-go\">Tính ứng suất</button></div>" +
        "<div id=\"nz-stress-out\"></div>" +
        "<div class=\"strength-block\" id=\"nz-strength\" hidden><h3>Kiểm tra bền</h3>" +
        "<p class=\"unit-line\">Điều kiện bền: |" + SIG + "|<sub>max</sub> ≤ [σ]. Đơn vị: kN/cm². Áp dụng cho vật liệu dẻo ([σ]<sub>k</sub> = [σ]<sub>n</sub> = [σ])</p>" +
        "<div class=\"field f0-field\"><label for=\"nz-allow\">Ứng suất cho phép [σ] (kN/cm²)</label>" +
        "<input id=\"nz-allow\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" aria-describedby=\"nz-allow-err\">" +
        "<p class=\"field-error\" id=\"nz-allow-err\"></p>" +
        "<p class=\"field-note\">Ô này điền sẵn [σ] = 16 kN/cm² (số dùng trong phần lớn bài tập của giáo trình). Đề cho số khác thì sửa lại.</p></div>" +
        "<p class=\"form-message\" id=\"nz-check-msg\" role=\"alert\"></p>" +
        "<div class=\"builder-actions\"><button type=\"button\" class=\"btn\" id=\"nz-check-go\">Kiểm tra bền</button>" +
        "<button type=\"button\" class=\"btn btn-outline\" id=\"nz-check-guide\">Hướng dẫn tôi kiểm tra bền</button></div>" +
        "<div id=\"nz-check-out\"></div></div>" +
        "<div class=\"strength-block tau-strength twist-block\" id=\"nz-elong\" hidden><h3>Biến dạng dọc</h3>" +
        "<p class=\"unit-line\">ΔL = Σ " + NZ + "·L<sub>i</sub> / (E·F<sub>i</sub>); ε = ΔL / L (trung bình cả thanh). Đơn vị: " + NZ + " (kN), L<sub>i</sub> (cm), E (kN/cm²), F (cm²) → ΔL (cm)</p>" +
        "<div class=\"field f0-field\"><label for=\"nz-E\">Môđun đàn hồi E (kN/cm²)</label>" +
        "<input id=\"nz-E\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" aria-describedby=\"nz-E-err nz-E-note\">" +
        "<p class=\"field-error\" id=\"nz-E-err\"></p>" +
        "<p class=\"field-note\" id=\"nz-E-note\">Các ví dụ thép của giáo trình dùng E = 2·10⁴ = 20000 kN/cm². Ô này đã điền sẵn 20000.</p></div>" +
        "<p class=\"form-message\" id=\"nz-elong-msg\" role=\"alert\"></p>" +
        "<div class=\"builder-actions\"><button type=\"button\" class=\"btn\" id=\"nz-elong-go\">Tính biến dạng</button>" +
        "<button type=\"button\" class=\"btn btn-outline\" id=\"nz-elong-guide\">Hướng dẫn tôi tính biến dạng</button></div>" +
        "<div id=\"nz-elong-out\"></div></div></div>";
      panel.hidden = false;

      panel.querySelectorAll(".tb-chip").forEach(function (b) {
        b.addEventListener("click", function () { loadTextbook(TEXTBOOK[Number(b.getAttribute("data-ex"))]); });
      });
      var tbSel = document.getElementById("nz-tb-pick");
      if (tbSel) tbSel.addEventListener("change", function () { if (tbSel.value !== "") loadTextbook(TEXTBOOK[Number(tbSel.value)]); });

      var F0in = document.getElementById("nz-F0");
      var secBox = document.getElementById("nz-sections");
      var addBtnS = document.getElementById("nz-sec-add");
      var out = document.getElementById("nz-stress-out");
      var msg = document.getElementById("nz-stress-msg");
      var strengthBox = document.getElementById("nz-strength");
      var allowIn = document.getElementById("nz-allow");
      var allowErr = document.getElementById("nz-allow-err");
      var checkMsg = document.getElementById("nz-check-msg");
      var checkOut = document.getElementById("nz-check-out");
      F0in.value = stress.F0;
      allowIn.value = stress.allow;
      var elongBox = document.getElementById("nz-elong");
      var eIn = document.getElementById("nz-E");
      var eErr = document.getElementById("nz-E-err");
      var elongMsg = document.getElementById("nz-elong-msg");
      var elongOut = document.getElementById("nz-elong-out");
      eIn.value = stress.E;

      function clearElong() {
        stress.elong = null;
        stress.emode = null;
        elongOut.innerHTML = "";
      }

      function clearCheck() {
        stress.check = null;
        stress.cmode = null;
        checkOut.innerHTML = "";
      }

      // Sửa 24/12 (việc 1): chưa có kết quả ứng suất thì nhắn đúng một câu và đưa con trỏ tới ô F sai (hoặc nút Tính ứng suất)
      var NO_SIG = "Hãy bấm Tính ứng suất trước (xem lại các ô báo đỏ).";
      function focusBadSec() {
        var pnl = document.getElementById("nz-panel");
        var bad = pnl.querySelector("#nz-F0[aria-invalid=true], #nz-sections input[aria-invalid=true]") ||
          Array.prototype.filter.call(pnl.querySelectorAll("#nz-F0, #nz-sections input"), function (x) { return x.offsetParent && !x.value.trim(); })[0] ||
          document.getElementById("nz-stress-go");
        if (bad && bad.focus) { bad.focus({ preventScroll: true }); if (bad.scrollIntoView) bad.scrollIntoView({ behavior: "smooth", block: "center" }); }
      }
      function invalidate() {
        if (!stress.result) return;
        stress.result = null;
        strengthBox.hidden = true;
        elongBox.hidden = true;
        clearCheck();
        clearElong();
        out.innerHTML = "";
        msg.textContent = "";
        msg.className = "form-message";
        render();
      }

      function renderSections(errors) {
        secBox.innerHTML = "";
        stress.changes.forEach(function (c, i) {
          var e = errors && errors[i] ? errors[i] : { x: "", F: "" };
          var row = document.createElement("div");
          row.className = "section-row";
          row.innerHTML =
            "<p class=\"load-name\">Điểm đổi tiết diện " + (i + 1) + "</p>" +
            "<div class=\"field\"><label for=\"nz-sx-" + c.id + "\">Vị trí x (m)</label>" +
            "<input id=\"nz-sx-" + c.id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"x\" aria-describedby=\"nz-sx-err-" + c.id + "\">" +
            "<p class=\"field-error\" id=\"nz-sx-err-" + c.id + "\"></p></div>" +
            "<div class=\"field\"><label for=\"nz-sF-" + c.id + "\">F mới (cm²)</label>" +
            "<input id=\"nz-sF-" + c.id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"F\" aria-describedby=\"nz-sF-err-" + c.id + "\">" +
            "<p class=\"field-error\" id=\"nz-sF-err-" + c.id + "\"></p></div>" +
            "<button type=\"button\" class=\"btn btn-outline btn-small load-del\" aria-label=\"Xóa điểm đổi tiết diện " + (i + 1) + "\">Xóa</button>";
          ["x", "F"].forEach(function (k) {
            var inp = row.querySelector("[data-k=" + k + "]");
            inp.value = c[k];
            row.querySelector("#nz-s" + k + "-err-" + c.id).textContent = e[k] || "";
            if (e[k]) inp.setAttribute("aria-invalid", "true");
            inp.addEventListener("input", function () { c[k] = inp.value; invalidate(); });
          });
          row.querySelector(".load-del").addEventListener("click", function () {
            stress.changes = stress.changes.filter(function (q) { return q !== c; });
            renderSections();
            invalidate();
          });
          secBox.appendChild(row);
        });
        addBtnS.disabled = stress.changes.length >= MAX_SECTIONS;
        addBtnS.textContent = stress.changes.length >= MAX_SECTIONS ? "Đã đủ " + MAX_SECTIONS + " điểm" : "+ Thêm điểm đổi tiết diện";
      }

      F0in.addEventListener("input", function () { stress.F0 = F0in.value; invalidate(); });
      // Ô phụ: tính F = π·d²/4 từ đường kính d rồi điền vào ô F ban đầu
      var dIn = document.getElementById("nz-d");
      var dOut = document.getElementById("nz-d-out");
      document.getElementById("nz-d-go").addEventListener("click", function () {
        var d = parseNum(dIn.value);
        if (!(d > 0) || d > 1000) {
          dOut.textContent = "Hãy nhập đường kính d là một số dương, đơn vị cm (ví dụ 2 hoặc 1,5).";
          dOut.classList.add("is-error");
          return;
        }
        var F = fromD(d);
        dOut.classList.remove("is-error");
        dOut.innerHTML = "F = π·d²/4 = π·" + fmt(d) + "²/4 ≈ <strong>" + fmtF(F) + " cm²</strong>. Đã điền vào ô F ban đầu (" + String(Math.round(F * 1e4) / 1e4).replace(".", ",") + " cm², giữ 4 chữ số để tính).";
        F0in.value = String(Math.round(F * 1e4) / 1e4).replace(".", ",");
        stress.F0 = F0in.value;
        invalidate();
      });
      addBtnS.addEventListener("click", function () {
        if (stress.changes.length >= MAX_SECTIONS) return;
        stress.changes.push({ id: stress.nextId++, x: "", F: "" });
        renderSections();
        invalidate();
        var ins = secBox.querySelectorAll(".section-row:last-child input");
        if (ins[0]) ins[0].focus();
      });
      renderSections();

      document.getElementById("nz-stress-go").addEventListener("click", function () {
        var v = validateSections(stress.F0, stress.changes.map(function (c) { return { x: c.x, F: c.F }; }), current.res.L);
        document.getElementById("nz-F0-err").textContent = v.errors.F0;
        if (v.errors.F0) F0in.setAttribute("aria-invalid", "true"); else F0in.removeAttribute("aria-invalid");
        document.getElementById("nz-sec-err").textContent = v.errors.general;
        renderSections(v.errors.changes);
        if (!v.ok) {
          msg.textContent = "Dữ liệu tiết diện chưa hợp lệ. Hãy sửa các ô có thông báo màu đỏ (F > 0; 0 < x < L).";
          msg.className = "form-message is-error";
          return;
        }
        msg.textContent = "";
        msg.className = "form-message";
        stress.result = computeStress(current.res, v.F0, v.changes);
        stress.step = 0;
        clearCheck();
        clearElong();
        // lời báo "Hãy bấm Tính ứng suất… trước" không còn đúng nữa
        [checkMsg, elongMsg].forEach(function (m) { if (/trước/.test(m.textContent)) { m.textContent = ""; m.className = "form-message"; } });
        strengthBox.hidden = false;
        elongBox.hidden = false;
        renderStressOut();
        render();
      });
      if (stress.result) { strengthBox.hidden = false; elongBox.hidden = false; renderStressOut(); renderCheck(); renderElong(); }

      /* ----- Biến dạng dọc ΔL, ε ----- */
      eIn.addEventListener("input", function () {
        stress.E = eIn.value;
        elongMsg.textContent = "";
        elongMsg.className = "form-message";
        clearElong();
      });

      function runElong(emode) {
        if (!stress.result) {
          clearElong();
          elongMsg.textContent = NO_SIG;
          elongMsg.className = "form-message is-error";
          focusBadSec();
          return;
        }
        var v = validateE(stress.E);
        eErr.textContent = v.error;
        if (v.error) eIn.setAttribute("aria-invalid", "true"); else eIn.removeAttribute("aria-invalid");
        if (!v.ok) {
          clearElong();
          elongMsg.textContent = "Dữ liệu chưa hợp lệ. Hãy nhập E là một số lớn hơn 0.";
          elongMsg.className = "form-message is-error";
          return;
        }
        elongMsg.textContent = "";
        elongMsg.className = "form-message";
        stress.elong = computeElong(stress.result, v.value);
        stress.emode = emode;
        stress.estep = 0;
        renderElong();
      }
      document.getElementById("nz-elong-go").addEventListener("click", function () { runElong("result"); });
      document.getElementById("nz-elong-guide").addEventListener("click", function () { runElong("guide"); });

      function elongTable(t) {
        var body = t.rows.map(function (q) {
          return "<tr><td><strong>" + q.name + "</strong></td><td>" + fmtS(q.N) + "</td><td>" + fmt(q.Lcm) + "</td><td>" + fmtF(q.F) +
            "</td><td>" + fmtSigS(q.dL) + "</td><td>" + (q.dL > 1e-15 ? "<span class=\"st-keo\">giãn</span>" : q.dL < -1e-15 ? "<span class=\"st-nen\">co</span>" : "—") + "</td></tr>";
        }).join("");
        return "<h4>Bảng biến dạng từng đoạn</h4><div class=\"table-wrap\"><table class=\"summary-table nz-table stress-table elong-table\"><thead><tr>" +
          "<th scope=\"col\">Đoạn</th><th scope=\"col\">" + NZ + " (kN)</th><th scope=\"col\">L (cm)</th><th scope=\"col\">F (cm²)</th>" +
          "<th scope=\"col\">ΔL (cm)</th><th scope=\"col\">Biến dạng</th></tr></thead><tbody>" + body +
          "</tbody><tfoot><tr class=\"twist-total\"><td colspan=\"4\"><strong>Tổng: ΔL<sub>" + t.name + "</sub></strong></td><td colspan=\"2\"><strong>" +
          fmtSigS(t.dL) + " cm</strong> (" + elongWord(t.dL) + ")</td></tr></tfoot></table></div>";
      }

      function renderElong() {
        var t = stress.elong;
        if (!t) { elongOut.innerHTML = ""; return; }
        if (stress.emode === "result") { elongOut.innerHTML = elongResult(t) + elongTable(t); return; }
        var steps = elongSteps(t);
        var st = steps[stress.estep];
        elongOut.innerHTML =
          "<div class=\"guide-block\"><h4>Hướng dẫn tôi tính biến dạng</h4>" +
          "<div class=\"progress\" aria-hidden=\"true\"><div class=\"progress-bar\" style=\"width:" + Math.round((stress.estep + 1) / steps.length * 100) + "%\"></div></div>" +
          "<div class=\"guide-step\" aria-live=\"polite\"><h3>Bước " + (stress.estep + 1) + ". " + st.title + "</h3>" + st.html + "</div>" +
          "<div class=\"step-controls\"><button type=\"button\" class=\"btn btn-outline\" id=\"nz-e-prev\"" + (stress.estep === 0 ? " disabled" : "") + ">← Trước</button>" +
          "<span class=\"step-counter\">Bước " + (stress.estep + 1) + " / " + steps.length + "</span>" +
          "<button type=\"button\" class=\"btn\" id=\"nz-e-next\">" + (stress.estep === steps.length - 1 ? "Làm lại ↺" : "Tiếp →") + "</button></div></div>" + elongTable(t);
        document.getElementById("nz-e-prev").addEventListener("click", function () { stress.estep = Math.max(0, stress.estep - 1); renderElong(); });
        document.getElementById("nz-e-next").addEventListener("click", function () {
          stress.estep = stress.estep === steps.length - 1 ? 0 : stress.estep + 1;
          renderElong();
        });
      }

      /* ----- Kiểm tra bền: |σz|max ≤ [σ] ----- */
      allowIn.addEventListener("input", function () {
        stress.allow = allowIn.value;
        checkMsg.textContent = "";
        checkMsg.className = "form-message";
        clearCheck();
      });

      function runCheck(cmode) {
        // Sửa 24/12: chưa có kết quả ứng suất (F = 0, ô trống, hoặc vừa sửa F) thì báo, không im lặng
        if (!stress.result) {
          clearCheck();
          checkMsg.textContent = NO_SIG;
          checkMsg.className = "form-message is-error";
          focusBadSec();
          return;
        }
        var v = validateAllow(stress.allow);
        allowErr.textContent = v.error;
        if (v.error) allowIn.setAttribute("aria-invalid", "true"); else allowIn.removeAttribute("aria-invalid");
        if (!v.ok) {
          clearCheck();
          checkMsg.textContent = "Dữ liệu chưa hợp lệ. Hãy nhập [σ] là một số lớn hơn 0.";
          checkMsg.className = "form-message is-error";
          return;
        }
        checkMsg.textContent = "";
        checkMsg.className = "form-message";
        stress.check = checkStrength(stress.result, v.value);
        stress.cmode = cmode;
        stress.cstep = 0;
        renderCheck();
      }
      document.getElementById("nz-check-go").addEventListener("click", function () { runCheck("result"); });
      document.getElementById("nz-check-guide").addEventListener("click", function () { runCheck("guide"); });

      function renderCheck() {
        var c = stress.check;
        if (!c) { checkOut.innerHTML = ""; return; }
        if (stress.cmode === "result") { checkOut.innerHTML = strengthResult(c); return; }
        var steps = strengthSteps(stress.result, c);
        var st = steps[stress.cstep];
        checkOut.innerHTML =
          "<div class=\"guide-block\"><h4>Hướng dẫn tôi kiểm tra bền</h4>" +
          "<div class=\"progress\" aria-hidden=\"true\"><div class=\"progress-bar\" style=\"width:" + Math.round((stress.cstep + 1) / steps.length * 100) + "%\"></div></div>" +
          "<div class=\"guide-step\" aria-live=\"polite\"><h3>Bước " + (stress.cstep + 1) + ". " + st.title + "</h3>" + st.html + "</div>" +
          "<div class=\"step-controls\"><button type=\"button\" class=\"btn btn-outline\" id=\"nz-c-prev\"" + (stress.cstep === 0 ? " disabled" : "") + ">← Trước</button>" +
          "<span class=\"step-counter\">Bước " + (stress.cstep + 1) + " / " + steps.length + "</span>" +
          "<button type=\"button\" class=\"btn\" id=\"nz-c-next\">" + (stress.cstep === steps.length - 1 ? "Làm lại ↺" : "Tiếp →") + "</button></div></div>";
        document.getElementById("nz-c-prev").addEventListener("click", function () { stress.cstep = Math.max(0, stress.cstep - 1); renderCheck(); });
        document.getElementById("nz-c-next").addEventListener("click", function () {
          stress.cstep = stress.cstep === steps.length - 1 ? 0 : stress.cstep + 1;
          renderCheck();
        });
      }

      function renderStressOut() {
        var r = stress.result;
        var steps = stressSteps();
        var st = steps[stress.step];
        var table = r.rows.map(function (row) {
          var isD = r.danger.indexOf(row.index) >= 0;
          return "<tr" + (isD ? " class=\"is-danger\"" : "") + "><td><strong>" + row.name + "</strong></td><td>" + fmtS(row.N) + "</td><td>" + fmtF(row.F) +
            "</td><td>" + fmtS(row.sigma) + "</td><td><span class=\"st-" + row.state + "\">" +
            (row.state === "keo" ? "Kéo" : row.state === "nen" ? "Nén" : SIG + " = 0") + "</span>" +
            (isD ? " <span class=\"danger-tag\">|" + SIG + "| lớn nhất</span>" : "") + "</td></tr>";
        }).join("");
        var dn = r.danger.map(function (i) { return r.rows[i].name; });
        out.innerHTML =
          "<div class=\"guide-block\"><div class=\"progress\" aria-hidden=\"true\"><div class=\"progress-bar\" style=\"width:" + Math.round((stress.step + 1) / steps.length * 100) + "%\"></div></div>" +
          "<div class=\"guide-step\" aria-live=\"polite\"><h3>Bước " + (stress.step + 1) + ". " + st.title + "</h3>" + st.html + "</div>" +
          "<div class=\"step-controls\"><button type=\"button\" class=\"btn btn-outline\" id=\"nz-s-prev\"" + (stress.step === 0 ? " disabled" : "") + ">← Trước</button>" +
          "<span class=\"step-counter\">Bước " + (stress.step + 1) + " / " + steps.length + "</span>" +
          "<button type=\"button\" class=\"btn\" id=\"nz-s-next\">" + (stress.step === steps.length - 1 ? "Làm lại ↺" : "Tiếp →") + "</button></div></div>" +
          "<h4>Bảng kết quả</h4><div class=\"table-wrap\"><table class=\"summary-table nz-table stress-table\"><thead><tr>" +
          "<th scope=\"col\">Đoạn</th><th scope=\"col\">" + NZ + " (kN)</th><th scope=\"col\">F (cm²)</th>" +
          "<th scope=\"col\">" + SIG + " (kN/cm²)</th><th scope=\"col\">Trạng thái</th></tr></thead><tbody>" + table + "</tbody></table></div>" +
          (dn.length
            ? "<p class=\"danger-note\">" + (dn.length === 1 ? "Đoạn " + dn[0] + " có |" + SIG + "| lớn nhất." : "Các đoạn " + dn.join(", ") + " có |" + SIG + "| lớn nhất (bằng nhau).") +
              " |" + SIG + "| = " + fmt(r.maxAbs) + " kN/cm².</p>"
            : "<p class=\"field-note\">Mọi đoạn đều có " + SIG + " = 0 nên không có đoạn nào được đánh dấu.</p>");
        document.getElementById("nz-s-prev").addEventListener("click", function () { stress.step = Math.max(0, stress.step - 1); renderStressOut(); render(); });
        document.getElementById("nz-s-next").addEventListener("click", function () {
          stress.step = stress.step === steps.length - 1 ? 0 : stress.step + 1;
          renderStressOut();
          render();
        });
      }
    }

    btnStress.addEventListener("click", function () { if (current) { setMode("stress"); showStress(); } });

    // Nạp đề ví dụ giáo trình: điền lực, F, E rồi tính ứng suất và biến dạng
    function loadTextbook(ex) {
      fill({ L: ex.L, loads: ex.loads });
      if (!submit()) return;
      stress.F0 = ex.F0;
      stress.changes = ex.changes.map(function (c) { return { id: stress.nextId++, x: c.x, F: c.F }; });
      stress.E = ex.E;
      setMode("stress");
      showStress();
      document.getElementById("nz-stress-go").click();
      if (stress.result) document.getElementById("nz-elong-go").click();
      var blk = document.getElementById("nz-elong");
      if (blk && blk.scrollIntoView) blk.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    // Bài tập tự luyện: "Mở đề trong công cụ" nạp đề rồi tính ứng suất, kiểm tra bền, biến dạng
    var ltBox = document.getElementById("nz-luyen-tap");
    if (ltBox && window.LuyenTap) {
      window.LuyenTap.render(ltBox, EXERCISES_KN.map(function (ex) {
        var b = buildExerciseKN(ex);
        // Hình đề: thanh, ngàm, lực và kích thước (trục bậc vẽ dày mỏng theo F); chưa có biểu đồ
        b.figure = function (fsvg, w) {
          var r = b.result.r;
          draw(fsvg, splitAtSections(buildNz(validate({ L: ex.L, loads: ex.loads }).model), r.points),
            { diagram: false, compact: true, noSign: true, points: r.points, barF: ex.changes.length ? r.rows : null, W: w });
        };
        b.open = function () {
          loadTextbook({ L: ex.L, loads: ex.loads, F0: ex.F0, changes: ex.changes, E: "20000" });
          stress.allow = ex.allow;
          var ai = document.getElementById("nz-allow");
          if (ai) { ai.value = ex.allow; document.getElementById("nz-check-go").click(); }
        };
        return b;
      }), { prefix: "nzlt", figureClass: "kn-fig-vert", fold: true, save: true });
    }

    btnFull.addEventListener("click", function () { if (current) { setMode("full"); showFull(); } });
    btnGuide.addEventListener("click", function () {
      if (!current) return;
      var gRes = nzRes();
      // atFree: có lực đặt ngay tại đầu tự do (thẻ bước 3 hỏi đúng tình huống này)
      // Hiệu chỉnh 20/12 (mục X.2): cùng một đề thì quay lại đúng bước đang học, giữ các câu đã trả lời
      if (!guide || guide.src !== current) {
        guide = { steps: buildGuide(gRes, currentPoints()), i: 0, seen: {}, atFree: !!(gRes.jumps[0] && gRes.jumps[0].x < 1e-9), src: current };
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

    setRows(EXAMPLE.loads);
    lastW = svgWidth();
  }

  /* ===================== Xuất cho kiểm thử / khởi động ===================== */
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { buildNz: buildNz, validate: validate, diagnose: diagnose, buildGuide: buildGuide, parseNum: parseNum, fmt: fmt,
      computeStress: computeStress, validateSections: validateSections, specialPoints: specialPoints, splitAtSections: splitAtSections,
      validateAllow: validateAllow, checkStrength: checkStrength, fmtPair: fmtPair,
      validateE: validateE, computeElong: computeElong, elongSteps: elongSteps, elongResult: elongResult, fmtSig: fmtSig,
      EXERCISES_KN: EXERCISES_KN, buildExerciseKN: buildExerciseKN };
    module.exports.fmtAll = { fmt: fmt, fmtS: fmtS, fmtD: fmtD, fmtSig: fmtSig, fmtSigS: fmtSigS, fmtF: fmtF, fmtD3: fmtD3 };   // kiểm thử làm tròn đối xứng (B2)
  }
  if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", init);
})();
