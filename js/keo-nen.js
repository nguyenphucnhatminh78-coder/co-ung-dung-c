/* Cơ ứng dụng C – Kéo – nén đúng tâm: nội lực Nz và vẽ nhanh biểu đồ Nz
 * Nguồn chuyên môn: docs/02_KEO_NEN.md (mục 3, 4, 8) và docs/05_QUY_UOC_WEBSITE.md (mục B).
 * Phạm vi hỗ trợ của phiên bản hiện tại: thanh thẳng nằm ngang, đầu trái tự do, đầu phải là ngàm,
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
    var s = String(text).trim().replace(",", ".");
    if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(s)) return NaN;
    return Number(s);
  }

  // Làm tròn để tránh sai số dấu phẩy động khi cộng dồn
  function clean(x) {
    var r = Math.round(x * 1e9) / 1e9;
    return Math.abs(r) < EPS ? 0 : r;
  }

  function fmt(x) {
    var r = Math.round(clean(x) * 1000) / 1000;
    if (r === 0) r = 0;
    return String(r).replace(".", ",").replace("-", "−");
  }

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

  /* ===================== Ứng suất pháp σz = Nz / F ===================== */

  /* docs/02_KEO_NEN.md mục 5: σz = Nz / F.
   * Fs[i] = diện tích mặt cắt ngang của đoạn i (cùng thứ tự với res.segments).
   * Đơn vị: Nz (kN); F (cm²) → σz (kN/cm²); F (mm²) → σz (N/mm²), đổi kN sang N bằng × 1000.
   * "Đoạn có |σz| lớn nhất": mọi đoạn có |σz| bằng giá trị lớn nhất (có thể nhiều đoạn);
   * nếu mọi σz = 0 thì không có đoạn nào được đánh dấu.
   */
  var STRESS_UNITS = {
    cm2: { F: "cm²", sigma: "kN/cm²", factor: 1 },
    mm2: { F: "mm²", sigma: "N/mm²", factor: 1000 }
  };

  function computeStress(res, Fs, unitKey) {
    var unit = STRESS_UNITS[unitKey] || STRESS_UNITS.cm2;
    var rows = res.segments.map(function (seg, i) {
      var N = seg.n0;
      var F = Fs[i];
      var sigma = clean(N * unit.factor / F);
      return { seg: seg, index: i, N: N, F: F, sigma: sigma, abs: Math.abs(sigma), state: state(sigma) };
    });
    var maxAbs = rows.reduce(function (m, r) { return Math.max(m, r.abs); }, 0);
    var danger = maxAbs > EPS ? rows.filter(function (r) { return near(r.abs, maxAbs); }).map(function (r) { return r.index; }) : [];
    return { unit: unit, rows: rows, maxAbs: maxAbs, danger: danger };
  }

  function validateAreas(rawFs) {
    var errors = rawFs.map(function (raw) {
      var F = parseNum(raw);
      if (String(raw).trim() === "") return "Hãy nhập diện tích F.";
      if (isNaN(F)) return "Hãy nhập một số (ví dụ: 4 hoặc 2,5).";
      if (F <= 0) return "Diện tích F phải lớn hơn 0.";
      return "";
    });
    var ok = errors.every(function (e) { return !e; });
    return { ok: ok, errors: errors, values: ok ? rawFs.map(parseNum) : null };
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
    if (raw.loads.length > MAX_LOADS) { errors.general = "Giới hạn giao diện: tối đa " + MAX_LOADS + " lực."; bad = true; }

    var loads = raw.loads.map(function (r, i) {
      var e = errors.loads[i];
      var x = parseNum(r.x);
      var P = parseNum(r.P);
      if (isNaN(x)) e.x = notNumber;
      else if (!validL) e.x = "Hãy nhập chiều dài L hợp lệ trước.";
      else if (x < -EPS || x >= L - EPS) e.x = "Phạm vi hỗ trợ của phiên bản hiện tại: 0 ≤ x < L = " + fmt(L) + " m.";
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

  var FONT_FAMILY = "system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif";
  var F_MAIN = "600 13px " + FONT_FAMILY;
  var F_SMALL = "500 12px " + FONT_FAMILY;
  var measureCtx = null;

  function textWidth(text, font) {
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

  /* view = {
   *   W            – bề rộng viewBox
   *   diagram      – có vẽ khu vực biểu đồ hay không
   *   upto         – số mảnh (pieces) đã vẽ
   *   labels       – ghi giá trị Nz cho các đoạn đã vẽ
   *   keoNen       – ghi "Kéo"/"Nén" và kí hiệu ⊕/⊖
   *   dir          – hiện mũi tên "chiều vẽ"
   *   hl           – { free, forces, start, jump, seg, close, keoNen }
   *   student      – mảng Nz sinh viên nhập (chế độ tự vẽ), có thể chứa null
   *   wrong        – mảng boolean đoạn sai sau khi kiểm tra
   *   badges       – đánh số các đoạn
   *   danger       – chỉ số các đoạn có |σz| lớn nhất (tô đậm trên thanh và biểu đồ)
   * }
   */
  function draw(svg, res, view) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = view.W;
    var X0 = 64;
    var X1 = W - 54;
    var L = res.L;
    var sc = (X1 - X0) / L;
    function X(x) { return X0 + x * sc; }
    var hl = view.hl || {};

    /* ----- Mũi tên lực: các lực quá gần nhau (kể cả cùng vị trí) được xếp lệch theo chiều đứng ----- */
    var STACK_GAP = 26;     // px: hai lực gần hơn khoảng này thì xếp lệch
    var STACK_STEP = 12;    // px: khoảng cách giữa các mũi tên xếp lệch
    var arrowGroups = [];
    res.points.forEach(function (f) {
      var px = X(f.x);
      var g = arrowGroups[arrowGroups.length - 1];
      if (g && px - g.lastPx < STACK_GAP) { g.members.push(f); g.lastPx = px; }
      else arrowGroups.push({ members: [f], firstPx: px, lastPx: px });
    });
    var maxStack = arrowGroups.reduce(function (m, g) { return Math.max(m, g.members.length); }, 1);
    var halfZone = Math.max(9, (maxStack - 1) / 2 * STACK_STEP + 7);

    /* ----- Nhãn lực: nhãn chạm nhau được gộp thành một khối nhiều dòng ----- */
    function measureBlock(b) {
      if (b.members.length === 1) {
        var f = b.members[0];
        b.lines = [
          { t: f.name + " = " + fmt(f.P) + " kN", font: F_MAIN, cls: "nz-t lbl-blue" },
          { t: f.sign > 0 ? "Kéo (+)" : "Nén (−)", font: F_SMALL, cls: "nz-t2" }
        ];
      } else {
        b.lines = b.members.map(function (m) {
          return { t: m.name + " = " + fmt(m.P) + " kN · " + (m.sign > 0 ? "Kéo (+)" : "Nén (−)"), font: F_MAIN, cls: "nz-t lbl-blue" };
        });
      }
      b.w = b.lines.reduce(function (m, l) { return Math.max(m, textWidth(l.t, l.font)); }, 0) + 8;
      var pxs = b.members.map(function (m) { return X(m.x); });
      var mid = (Math.min.apply(null, pxs) + Math.max.apply(null, pxs)) / 2;
      b.cx = Math.min(Math.max(mid, b.w / 2 + 2), W - b.w / 2 - 2);
      b.left = b.cx - b.w / 2;
      b.right = b.cx + b.w / 2;
      b.h = b.lines.length * 15;
    }
    var blocks = res.points.map(function (f) { return { members: [f] }; });
    blocks.forEach(measureBlock);
    for (var merged = true; merged;) {
      merged = false;
      for (var bi = 1; bi < blocks.length; bi++) {
        if (blocks[bi].left < blocks[bi - 1].right + 10) {
          blocks[bi - 1].members = blocks[bi - 1].members.concat(blocks[bi].members);
          blocks.splice(bi, 1);
          measureBlock(blocks[bi - 1]);
          merged = true;
          break;
        }
      }
    }
    var labH = blocks.reduce(function (m, b) { return Math.max(m, b.h); }, 30);

    var y = 8;
    var dirY = y + 14;
    y += 26;
    var labBottom = y + labH;      // đáy các khối nhãn lực
    var BY = labBottom + 14 + halfZone;   // trục thanh
    var barTop = BY - 9;
    var barBot = BY + 9;
    var zoneTop = BY - halfZone;
    var zoneBot = BY + halfZone;

    /* ----- Kích thước dưới thanh ----- */
    var bounds = [0];
    res.jumps.forEach(function (j) { if (j.x > EPS) bounds.push(j.x); });
    bounds.push(L);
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
    var chainY = zoneBot + 21;
    var extraRows = Math.max(0, dimRows - 1);
    // Nhãn không vừa đoạn: xếp các hàng phía dưới đường kích thước, tránh vạch
    function dimRowBase(r) { return chainY + 19 + (r - 1) * 16; }
    var lastBottom = extraRows ? dimRowBase(extraRows) + 4 : chainY + 6;
    var totalY = lastBottom + 24;
    var endTextY = totalY + 20;
    y = endTextY + 6;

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
      res.segments.forEach(function (s) { values.push(s.n0); });
      res.jumps.forEach(function (j) { values.push(j.from, j.to); });
      (view.student || []).forEach(function (v) { if (v !== null && v !== undefined) values.push(v); });
      var maxAbs = values.reduce(function (m, v) { return Math.max(m, Math.abs(v)); }, 0);
      var AMP = 64;
      var k = maxAbs > EPS ? AMP / maxAbs : 0;

      // Nhãn giá trị: N ≥ 0 ở dải phía trên, N < 0 ở dải phía dưới
      var segLabels = [];
      if (view.labels) {
        drawnSegs.forEach(function (s) {
          var t1 = fmtS(s.n0) + " kN";
          var t2 = view.keoNen ? (s.n0 > EPS ? "Kéo" : s.n0 < -EPS ? "Nén" : "") : "";
          var w = Math.max(textWidth(t1, F_MAIN), t2 ? textWidth(t2, F_SMALL) : 0) + 6;
          var px = (X(s.x0) + X(s.x1)) / 2;
          var cx = Math.min(Math.max(px, w / 2 + 2), W - w / 2 - 2);
          segLabels.push({ s: s, t1: t1, t2: t2, w: w, px: px, cx: cx, left: cx - w / 2, right: cx + w / 2, up: s.n0 >= -EPS });
        });
      }
      var upL = segLabels.filter(function (l) { return l.up; });
      var dnL = segLabels.filter(function (l) { return !l.up; });
      var upRows = assignRows(upL, 8);
      var dnRows = assignRows(dnL, 8);
      var ROW_D = view.keoNen ? 32 : 18;

      var maxPos = 0;
      var maxNeg = 0;
      values.forEach(function (v) { maxPos = Math.max(maxPos, v * k); maxNeg = Math.max(maxNeg, -v * k); });

      var titleY = y + 18;
      y = titleY + 32;
      var AY = y + upRows * ROW_D + (upRows ? 8 : 0) + maxPos + 6;
      var badgeItems = [];
      if (view.badges) {
        res.segments.forEach(function (s) {
          var cxb = (X(s.x0) + X(s.x1)) / 2;
          badgeItems.push({ s: s, cx: cxb, left: cxb - 11, right: cxb + 11 });
        });
      }
      var badgeRows = assignRows(badgeItems, 3);
      var bottom = AY + maxNeg + (dnRows ? 8 + dnRows * ROW_D : 0) + (badgeRows ? 10 + badgeRows * 24 : 0) + 10;
      dg = {
        AY: AY, k: k, maxPos: maxPos, maxNeg: maxNeg, titleY: titleY, drawnSegs: drawnSegs, drawnJumps: drawnJumps,
        closeDrawn: closeDrawn, upL: upL, dnL: dnL, ROW_D: ROW_D, badgeItems: badgeItems, upRows: upRows, dnRows: dnRows
      };
      y = bottom;
    }

    var H = Math.ceil(y + 4);
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);

    /* ======== Vẽ thanh ======== */
    var gBar = el("g", { "class": "nz-bar" }, svg);

    // Chiều vẽ
    if (view.dir) {
      var gDir = el("g", { "class": "nz-dir" + (hl.free ? " is-hl" : "") }, gBar);
      el("line", { x1: X0, y1: dirY, x2: X1 - 6, y2: dirY, "class": "dir-line" }, gDir);
      text(gDir, (X0 + X1) / 2, dirY - 5, "Chiều vẽ: từ đầu tự do → ngàm", "nz-cap", "middle");
    }

    // Ngàm
    var wallH = Math.max(20, halfZone + 6);
    el("rect", { x: X1, y: BY - wallH, width: 14, height: 2 * wallH, fill: "url(#hatch)" }, gBar);
    el("line", { x1: X1, y1: BY - wallH, x2: X1, y2: BY + wallH, "class": "ground-line" }, gBar);
    // Thanh
    el("rect", { x: X0, y: barTop, width: X1 - X0, height: barBot - barTop, "class": "body" }, gBar);
    (view.danger || []).forEach(function (i) {
      var ds = res.segments[i];
      el("rect", { x: X(ds.x0), y: barTop, width: X(ds.x1) - X(ds.x0), height: barBot - barTop, "class": "nz-danger-bar" }, gBar);
    });

    if (hl.free) el("circle", { cx: X0, cy: BY, r: 17, "class": "nz-ring" }, gBar);
    if (hl.close) el("rect", { x: X1 - 6, y: BY - wallH - 5, width: 26, height: 2 * wallH + 10, rx: 6, "class": "nz-ring" }, gBar);

    var hlLoads = hl.jump !== undefined && hl.jump !== null && res.jumps[hl.jump] ? res.jumps[hl.jump].loads : [];
    function isHlLoad(f) { return hl.forces || hlLoads.indexOf(f) >= 0; }

    // Marker mũi tên riêng (kích thước cố định) để các mũi tên xếp lệch không chạm nhau
    var defs = el("defs", {}, svg);
    var mk = el("marker", { id: "nz-arrow", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 9, markerHeight: 9,
      markerUnits: "userSpaceOnUse", orient: "auto-start-reverse" }, defs);
    el("path", { d: "M0 0 L10 5 L0 10 Z", fill: "#2563eb" }, mk);

    // Mũi tên lực (chỉ để minh họa): chiếm khoảng [x − len, x] bên trái điểm đặt
    arrowGroups.forEach(function (g, gi) {
      var prev = gi === 0 ? X0 - 50 : arrowGroups[gi - 1].lastPx;
      var len = Math.max(14, Math.min(40, g.firstPx - prev - 8));
      var k = g.members.length;
      g.members.forEach(function (f, i) {
        var px = X(f.x);
        var fy = BY + (i - (k - 1) / 2) * STACK_STEP;
        var gg = el("g", { "class": "nz-force" + (isHlLoad(f) ? " is-hl" : "") }, gBar);
        if (isHlLoad(f)) el("circle", { cx: px, cy: fy, r: 8, "class": "nz-ring" }, gg);
        if (f.sign > 0) el("line", { x1: px, y1: fy, x2: px - len, y2: fy, "class": "nz-arrow" }, gg);
        else el("line", { x1: px - len, y1: fy, x2: px - 3, y2: fy, "class": "nz-arrow" }, gg);
        el("circle", { cx: px, cy: fy, r: 3, "class": "pin" }, gg);
      });
    });

    // Khối nhãn lực + đường dẫn tới từng điểm đặt
    blocks.forEach(function (b) {
      var anyHl = b.members.some(isHlLoad);
      var g = el("g", { "class": "nz-flabel" + (anyHl ? " is-hl" : "") }, gBar);
      b.members.forEach(function (f) {
        var px = X(f.x);
        var sx = Math.min(Math.max(px, b.left + 3), b.right - 3);
        el("line", { x1: sx, y1: labBottom + 3, x2: px, y2: zoneTop - 3, "class": "leader" }, g);
      });
      var top = labBottom - b.h;
      b.lines.forEach(function (l, i) {
        text(g, b.cx, top + 12 + i * 15, l.t, l.cls, "middle");
      });
    });

    // Kích thước
    var gDim = el("g", { "class": "nz-dims" + (hl.forces ? " is-hl" : "") }, gBar);
    bounds.forEach(function (bx) {
      el("line", { x1: X(bx), y1: zoneBot + 3, x2: X(bx), y2: chainY + 5, "class": "ext-line" }, gDim);
    });
    el("line", { x1: X0, y1: chainY, x2: X1, y2: chainY, "class": "dim-line" }, gDim);
    dims.forEach(function (d) {
      el("line", { x1: d.a, y1: chainY - 5, x2: d.a, y2: chainY + 5, "class": "dim-line" }, gDim);
      el("line", { x1: d.b, y1: chainY - 5, x2: d.b, y2: chainY + 5, "class": "dim-line" }, gDim);
      var ty = d.row === 0 ? chainY - 5 : dimRowBase(d.row);
      text(gDim, d.cx, ty, d.t, "nz-dim", "middle");
    });
    el("line", { x1: X0, y1: totalY, x2: X1, y2: totalY, "class": "dim-line" }, gDim);
    el("line", { x1: X0, y1: totalY - 5, x2: X0, y2: totalY + 5, "class": "dim-line" }, gDim);
    el("line", { x1: X1, y1: totalY - 5, x2: X1, y2: totalY + 5, "class": "dim-line" }, gDim);
    text(gDim, (X0 + X1) / 2, totalY - 5, "L = " + fmt(L) + " m", "nz-dim", "middle");
    text(gBar, X0, endTextY, "Đầu tự do", "nz-cap" + (hl.free ? " is-hl-text" : ""), "start");
    text(gBar, X1 + 14, endTextY, "Ngàm", "nz-cap" + (hl.close ? " is-hl-text" : ""), "end");

    if (!dg) return { H: H };

    /* ======== Vẽ biểu đồ Nz ======== */
    var gD = el("g", { "class": "nz-diagram" }, svg);
    var AY = dg.AY;
    function Y(n) { return AY - n * dg.k; }

    textNz(gD, X0 - 52, dg.titleY, "Biểu đồ ", " (kN)", "nz-t", "start");
    text(gD, X0 - 52, dg.titleY + 21, "dương ở trên trục · âm ở dưới trục", "nz-cap", "start");

    // Đường gióng tại các điểm chia đoạn
    if (dg.maxPos + dg.maxNeg > 0) {
      bounds.forEach(function (bx) {
        el("line", { x1: X(bx), y1: AY - dg.maxPos - 4, x2: X(bx), y2: AY + dg.maxNeg + 4, "class": "grid-line" }, gD);
      });
    }

    // Biểu đồ của sinh viên (chế độ tự vẽ)
    if (view.student) {
      res.segments.forEach(function (s, i) {
        var v = view.student[i];
        if (v === null || v === undefined) return;
        var cls = "nz-student" + (view.wrong && view.wrong[i] ? " is-wrong" : "");
        if (Math.abs(v) < EPS) el("line", { x1: X(s.x0), y1: AY, x2: X(s.x1), y2: AY, "class": cls + " is-zero" }, gD);
        else el("rect", { x: X(s.x0), y: Math.min(Y(v), AY), width: X(s.x1) - X(s.x0), height: Math.abs(Y(v) - AY), "class": cls }, gD);
      });
    }

    // Các đoạn đã vẽ
    dg.drawnSegs.forEach(function (s) {
      var x0 = X(s.x0);
      var x1 = X(s.x1);
      if (Math.abs(s.n0) < EPS) {
        el("line", { x1: x0, y1: AY, x2: x1, y2: AY, "class": "nz-zero" }, gD);
      } else {
        el("rect", { x: x0, y: Math.min(Y(s.n0), AY), width: x1 - x0, height: Math.abs(Y(s.n0) - AY), "class": s.n0 > 0 ? "nz-pos" : "nz-neg" }, gD);
        var hgt = Math.abs(Y(s.n0) - AY);
        if (view.keoNen && x1 - x0 >= 22 && hgt >= 20) {
          text(gD, (x0 + x1) / 2, (Y(s.n0) + AY) / 2 + 5, s.n0 > 0 ? "⊕" : "⊖", "nz-sym", "middle");
        }
      }
    });

    // Bước nhảy đã vẽ (thể hiện rõ cả khi đoạn kế tiếp chưa vẽ)
    dg.drawnJumps.forEach(function (j) {
      if (Math.abs(j.delta) > EPS) el("line", { x1: X(j.x), y1: Y(j.from), x2: X(j.x), y2: Y(j.to), "class": "nz-step" }, gD);
    });
    if (dg.closeDrawn && Math.abs(res.close.from) > EPS) {
      el("line", { x1: X(L), y1: Y(res.close.from), x2: X(L), y2: AY, "class": "nz-step" }, gD);
    }

    // Trục
    el("line", { x1: X0 - 10, y1: AY, x2: X1 + 10, y2: AY, "class": "nz-axis" }, gD);

    // Làm nổi bật
    if (hl.start) el("circle", { cx: X0, cy: AY, r: 8, "class": "nz-ring" }, gD);
    if (hl.seg !== undefined && hl.seg !== null && res.segments[hl.seg]) {
      var hs = res.segments[hl.seg];
      var top = Math.min(Y(hs.n0), AY);
      el("rect", { x: X(hs.x0) - 3, y: top - 4, width: X(hs.x1) - X(hs.x0) + 6, height: Math.abs(Y(hs.n0) - AY) + 8, rx: 4, "class": "nz-ring" }, gD);
    }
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
    (view.danger || []).forEach(function (i) {
      var ds = res.segments[i];
      var dtop = Math.min(Y(ds.n0), AY);
      el("rect", { x: X(ds.x0) - 3, y: dtop - 4, width: X(ds.x1) - X(ds.x0) + 6, height: Math.abs(Y(ds.n0) - AY) + 8, rx: 4, "class": "nz-danger" }, gD);
    });
    if (hl.keoNen) {
      res.segments.forEach(function (s) {
        if (Math.abs(s.n0) < EPS) return;
        el("rect", { x: X(s.x0), y: Math.min(Y(s.n0), AY), width: X(s.x1) - X(s.x0), height: Math.abs(Y(s.n0) - AY), "class": "nz-ring-soft" }, gD);
      });
    }

    // Nhãn giá trị
    function drawSegLabel(lb, up) {
      var g = el("g", { "class": "nz-vlabel" }, gD);
      var segEdge = up ? Math.min(Y(lb.s.n0), AY) : Math.max(Y(lb.s.n0), AY);
      var base1;
      var base2;
      var leaderEnd;
      if (up) {
        var bottomRow = AY - dg.maxPos - 8 - lb.row * dg.ROW_D;
        base2 = bottomRow - 2;
        base1 = lb.t2 ? base2 - 15 : base2;
        leaderEnd = bottomRow + 1;
        if (leaderEnd < segEdge - 2) el("line", { x1: lb.px, y1: leaderEnd, x2: lb.px, y2: segEdge - 2, "class": "leader" }, g);
      } else {
        var topRow = AY + dg.maxNeg + 8 + lb.row * dg.ROW_D;
        base1 = topRow + 12;
        base2 = base1 + 15;
        leaderEnd = topRow - 1;
        if (leaderEnd > segEdge + 2) el("line", { x1: lb.px, y1: segEdge + 2, x2: lb.px, y2: leaderEnd, "class": "leader" }, g);
      }
      var cls = lb.s.n0 > EPS ? "nz-t lbl-pos" : lb.s.n0 < -EPS ? "nz-t lbl-neg" : "nz-t";
      text(g, lb.cx, base1, lb.t1, cls, "middle");
      if (lb.t2) text(g, lb.cx, base2, lb.t2, "nz-t2", "middle");
    }
    dg.upL.forEach(function (lb) { drawSegLabel(lb, true); });
    dg.dnL.forEach(function (lb) { drawSegLabel(lb, false); });

    // Số thứ tự đoạn
    if (dg.badgeItems.length) {
      // Đặt dưới dải nhãn giá trị âm (nếu có) để không đè lên nhãn
      var by0 = AY + dg.maxNeg + (dg.dnRows ? 8 + dg.dnRows * dg.ROW_D : 0) + 22;
      dg.badgeItems.forEach(function (bi) {
        var cy = by0 + bi.row * 24;
        var g = el("g", { "class": "nz-badge" + (view.wrong && view.wrong[bi.s.index] ? " is-wrong" : "") }, gD);
        el("circle", { cx: bi.cx, cy: cy, r: 10 }, g);
        text(g, bi.cx, cy + 4, String(bi.s.index + 1), "nz-badge-t", "middle");
      });
    }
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
        : (f.sign > 0 ? "Kéo (+) → nhảy lên " : "Nén (−) → nhảy xuống ") + fmt(f.P) + " kN",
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
      return "Gặp " + loadText(f) + " → bước nhảy " + (f.sign > 0 ? "<strong>lên</strong> (dấu +)" : "<strong>xuống</strong> (dấu −)") +
        ", trị số bằng P = " + fmt(f.P) + " kN: " + NZ + " = " + fmt(j.from) + (f.sign > 0 ? " + " : " − ") + fmt(f.P) +
        " = <strong>" + fmt(j.to) + " kN</strong>.";
    }
    return "Tại x = " + fmt(j.x) + " m có " + j.loads.length + " lực cùng vị trí: " +
      j.loads.map(function (f) { return "<strong>" + f.name + "</strong> = " + fmt(f.P) + " kN " + (f.sign > 0 ? "Kéo (+)" : "Nén (−)"); }).join(", ") +
      ". Bước nhảy bằng " + info.need + (Math.abs(j.delta) < EPS ? " (không có bước nhảy)" : "") +
      ": " + NZ + " = " + fmt(j.from) + (j.delta >= 0 ? " + " : " − ") + fmt(Math.abs(j.delta)) + " = <strong>" + fmt(j.to) + " kN</strong>.";
  }

  function segText(s) {
    return "Từ x = " + fmt(s.x0) + " m đến x = " + fmt(s.x1) + " m không có tải → " + NZ +
      " <strong>giữ không đổi</strong> = " + fmt(s.n0) + " kN (đoạn thẳng song song với trục).";
  }

  function pieceIndex(res, obj) {
    return res.pieces.indexOf(obj);
  }

  function buildGuide(res) {
    var steps = [];
    var segs = res.segments;
    var jumps = res.jumps;
    var firstJ = pieceIndex(res, jumps[0]);
    var zeroSeg = segs[0] && !segs[0].jumpBefore ? segs[0] : null;

    steps.push({
      no: 1, title: "Xác định đầu tự do và chiều vẽ",
      html: "<p>Đầu <strong>bên trái</strong> là đầu tự do, đầu <strong>bên phải</strong> là ngàm.</p>" +
        "<p>Theo quy tắc: vẽ biểu đồ " + NZ + " <strong>từ đầu tự do đến ngàm</strong>, tức là từ trái sang phải.</p>",
      view: { diagram: false, dir: true, hl: { free: true } }
    });

    var sorted = res.points.map(function (f) { return "<li>" + loadText(f) + "</li>"; }).join("");
    var segList = segs.map(function (s) {
      return "đoạn " + (s.index + 1) + ": x = " + fmt(s.x0) + " → " + fmt(s.x1) + " m";
    }).join("; ");
    steps.push({
      no: 2, title: "Xác định vị trí các ngoại lực",
      html: "<p>Sắp xếp các lực theo vị trí, đi từ đầu tự do:</p><ol class=\"guide-list\">" + sorted + "</ol>" +
        "<p>Các lực chia thanh thành <strong>" + segs.length + " đoạn</strong>: " + segList + ".</p>",
      view: { diagram: true, upto: 0, hl: { forces: true } }
    });

    steps.push({
      no: 3, title: "Bắt đầu từ " + NZ + " = 0",
      html: "<p>Biểu đồ <strong>khởi đầu tại trục</strong>: tại đầu tự do, " + NZ + " = 0.</p>" +
        (zeroSeg
          ? "<p>Từ x = 0 đến x = " + fmt(zeroSeg.x1) + " m chưa gặp lực nào → " + NZ + " = 0 trên đoạn này.</p>"
          : "<p>Lực đầu tiên đặt ngay tại đầu tự do (x = 0), nên bước nhảy xảy ra ngay tại đây.</p>"),
      view: { diagram: true, upto: firstJ, labels: true, hl: { start: true, seg: zeroSeg ? zeroSeg.index : null } }
    });

    steps.push({
      no: 4, title: "Gặp lực thứ nhất → tạo bước nhảy",
      html: "<p>" + jumpText(jumps[0]) + "</p>",
      view: { diagram: true, upto: firstJ + 1, labels: true, hl: { jump: 0 } }
    });

    var after0 = res.pieces[firstJ + 1];
    steps.push({
      no: 5, title: "Trên đoạn không có tải → " + NZ + " giữ không đổi",
      html: "<p>" + segText(after0) + "</p>",
      view: { diagram: true, upto: firstJ + 2, labels: true, hl: { seg: after0.index } }
    });

    if (jumps.length === 1) {
      steps.push({
        no: 6, title: "Tiếp tục tới lực kế tiếp",
        html: "<p>Không còn lực nào khác trước ngàm. Đoạn cuối giữ " + NZ + " = " + fmt(after0.n0) + " kN đến ngàm.</p>",
        view: { diagram: true, upto: firstJ + 2, labels: true, hl: { seg: after0.index } }
      });
    } else {
      for (var j = 1; j < jumps.length; j++) {
        var ji = pieceIndex(res, jumps[j]);
        var nextSeg = res.pieces[ji + 1];
        steps.push({
          no: 6, sub: j, subTotal: jumps.length - 1, title: "Tiếp tục tới lực kế tiếp",
          html: "<p>" + jumpText(jumps[j]) + "</p><p>" + segText(nextSeg) + "</p>",
          view: { diagram: true, upto: ji + 2, labels: true, hl: { jump: j, seg: nextSeg.index } }
        });
      }
    }

    var last = res.close.from;
    steps.push({
      no: 7, title: "Kiểm tra cuối biểu đồ trở về trục",
      html: "<p>Đến cuối thanh (x = L = " + fmt(res.L) + " m), " + NZ + " của đoạn cuối = <strong>" + fmt(last) + " kN</strong>.</p>" +
        "<p>Tại cuối thanh, biểu đồ trở về trục theo quy tắc của phương pháp vẽ nhanh.</p>" +
        "<p class=\"check-ok\">✔ Khởi đầu tại trục (đầu tự do) · ✔ Kết thúc tại trục (cuối thanh)</p>",
      view: { diagram: true, upto: res.pieces.length, labels: true, hl: { close: true } }
    });

    steps.push({
      no: 8, title: "Xác định đoạn kéo và đoạn nén",
      html: "<ul class=\"guide-list\">" + segs.map(function (s) {
        return "<li>Đoạn " + (s.index + 1) + " (x = " + fmt(s.x0) + " → " + fmt(s.x1) + " m): " + NZ + " = " + fmtS(s.n0) +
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
  function diagnose(res, student) {
    return res.segments.map(function (s, i) {
      var c = s.n0;
      var v = student[i];
      if (near(v, c)) return { ok: true, msg: "Đúng: " + NZ + " = " + fmtS(c) + " kN." };
      var prevStudent = i === 0 ? 0 : student[i - 1];
      var prevCorrect = i === 0 ? 0 : res.segments[i - 1].n0;
      var j = s.jumpBefore;

      if (!j) {
        return { ok: false, msg: "Đoạn " + (i + 1) + " nằm giữa đầu tự do và lực đầu tiên: chưa gặp lực nào, biểu đồ khởi đầu tại trục nên " + NZ + " = 0." };
      }
      var info = jumpInfo(j);
      var calc = info.calc(prevCorrect);
      var studentJump = clean(v - prevStudent);

      if (!near(prevStudent, prevCorrect) && near(studentJump, j.delta)) {
        return { ok: false, msg: "Bước nhảy tại " + info.where + " đúng, nhưng đoạn " + i + " phía trước đã sai nên giá trị đoạn này sai theo. Sửa đoạn " + i + " trước." };
      }
      if (!near(prevStudent, prevCorrect)) {
        return { ok: false, msg: "Sai tại " + info.where + ": " + info.need + ". Từ giá trị đúng của đoạn trước: " + calc + "." };
      }
      if (Math.abs(j.delta) > EPS && near(studentJump, -j.delta)) {
        return { ok: false, msg: "Sai chiều bước nhảy tại " + info.where + ": " + info.need +
          ", bạn lại cho nhảy " + (j.delta > 0 ? "xuống" : "lên") + ". Đúng: " + calc + "." };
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
    var stress = null;    // { unit, F (chuỗi nhập), result, step }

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
      if (!current) return;
      current = null;
      setMode(null);
      modeButtons.forEach(function (b) { b.disabled = true; });
      svg.classList.add("is-stale");
      stale.hidden = false;
    }

    // Bề rộng viewBox ≈ bề rộng hiển thị, để chữ trên hình luôn đủ lớn
    function svgWidth() {
      var w = svg.getBoundingClientRect().width;
      return Math.max(340, Math.min(640, Math.round(w || 640)));
    }

    function render() {
      if (!current) return;
      var res = current.res;
      var view;
      if (mode === "full") view = { diagram: true, upto: res.pieces.length, labels: true, keoNen: true, dir: true };
      else if (mode === "guide") view = guide.steps[guide.i].view;
      else if (mode === "self") view = { diagram: true, upto: 0, student: self.values, wrong: self.checked ? self.wrong : null, badges: true };
      else if (mode === "stress") {
        view = { diagram: true, upto: res.pieces.length, labels: true, keoNen: true, badges: true,
          danger: stress.result ? stress.result.danger : [], hl: stress.result ? stressSteps()[stress.step].hl : {} };
      }
      else view = { diagram: false };
      view.W = svgWidth();
      draw(svg, res, view);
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
      stress = { unit: "cm2", F: current.res.segments.map(function () { return ""; }), result: null, step: 0 };
      setMessage("Đã vẽ sơ đồ thanh. Chọn <strong>Vẽ biểu đồ N<sub>z</sub></strong>, <strong>Hướng dẫn tôi vẽ</strong> hoặc <strong>Tôi tự vẽ</strong>.", "ok");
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
      var res = current.res;
      var rowsHtml = res.segments.map(function (s) {
        return "<tr><td>" + (s.index + 1) + "</td><td>" + fmt(s.x0) + " → " + fmt(s.x1) + "</td><td>" + fmtS(s.n0) +
          "</td><td><span class=\"st-" + state(s.n0) + "\">" + stateText(s.n0) + "</span></td></tr>";
      }).join("");
      var jumpsHtml = res.jumps.map(function (j) {
        var who = j.loads.map(function (f) { return f.name + " " + (f.sign > 0 ? "Kéo (+)" : "Nén (−)"); }).join(", ");
        return "<li>Tại x = " + fmt(j.x) + " m: " + who + " → bước nhảy " + fmtS(j.delta) + " kN" +
          (j.loads.length > 1 ? " (tổng đại số)" : "") + ": " + fmt(j.from) + " → " + fmt(j.to) + " kN</li>";
      }).join("");
      panel.innerHTML =
        "<div class=\"solution-block\"><h3>Kết quả biểu đồ " + NZ + "</h3>" +
        "<div class=\"table-wrap\"><table class=\"summary-table nz-table\"><thead><tr><th scope=\"col\">Đoạn</th><th scope=\"col\">x (m)</th>" +
        "<th scope=\"col\">" + NZ + " (kN)</th><th scope=\"col\">Trạng thái</th></tr></thead><tbody>" + rowsHtml + "</tbody></table></div>" +
        "<h4>Các bước nhảy (vẽ từ đầu tự do đến ngàm)</h4><ul class=\"guide-list\">" + jumpsHtml + "</ul>" +
        "<p class=\"check-ok\">✔ Khởi đầu tại trục: tại đầu tự do " + NZ + " = 0.<br>✔ Kết thúc tại trục. " +
        "Tại cuối thanh, biểu đồ trở về trục theo quy tắc của phương pháp vẽ nhanh.</p></div>";
      panel.hidden = false;
    }

    /* ----- Chế độ 2: Hướng dẫn tôi vẽ ----- */
    function showGuide() {
      var st = guide.steps[guide.i];
      var counter = "Bước " + st.no + " / 8" + (st.sub ? " · lực tiếp theo " + st.sub + "/" + st.subTotal : "");
      panel.innerHTML =
        "<div class=\"solution-block guide-block\">" +
        "<div class=\"progress\" aria-hidden=\"true\"><div class=\"progress-bar\" style=\"width:" + Math.round((guide.i + 1) / guide.steps.length * 100) + "%\"></div></div>" +
        "<div class=\"guide-step\" aria-live=\"polite\"><h3>Bước " + st.no + ". " + st.title + "</h3>" + st.html + "</div>" +
        "<div class=\"step-controls\"><button type=\"button\" class=\"btn btn-outline\" id=\"nz-g-prev\"" + (guide.i === 0 ? " disabled" : "") + ">← Trước</button>" +
        "<span class=\"step-counter\">" + counter + "</span>" +
        "<button type=\"button\" class=\"btn\" id=\"nz-g-next\">" + (guide.i === guide.steps.length - 1 ? "Làm lại ↺" : "Tiếp →") + "</button></div></div>";
      panel.hidden = false;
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
      var res = current.res;
      var rowsHtml = res.segments.map(function (s, i) {
        return "<div class=\"self-row\" data-i=\"" + i + "\">" +
          "<p class=\"self-name\"><span class=\"self-badge\">" + (i + 1) + "</span> Đoạn " + (i + 1) + ": x = " + fmt(s.x0) + " → " + fmt(s.x1) + " m</p>" +
          "<div class=\"field\"><label for=\"nz-ss-" + i + "\">Dấu " + NZ + "</label>" +
          "<select id=\"nz-ss-" + i + "\" data-k=\"sign\"><option value=\"\">— Chọn —</option><option value=\"pos\">Dương (+)</option>" +
          "<option value=\"neg\">Âm (−)</option><option value=\"zero\">Bằng 0</option></select></div>" +
          "<div class=\"field\"><label for=\"nz-sv-" + i + "\">Trị số |" + NZ + "| (kN)</label>" +
          "<input id=\"nz-sv-" + i + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"val\"></div>" +
          "<p class=\"self-result\" aria-live=\"polite\"></p></div>";
      }).join("");
      panel.innerHTML =
        "<div class=\"solution-block\"><h3>Tôi tự vẽ biểu đồ " + NZ + "</h3>" +
        "<p class=\"hint\">Vẽ từ đầu tự do đến ngàm. Với mỗi đoạn (số trong vòng tròn trên hình), chọn dấu và nhập trị số " + NZ + ". " +
        "Hình sẽ vẽ thử theo lựa chọn của bạn (nét đứt).</p>" +
        "<div class=\"self-list\">" + rowsHtml + "</div>" +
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
            if (!sg) errs.push("Đoạn " + (i + 1) + ": hãy chọn dấu " + NZ + ".");
            else if (isNaN(v)) errs.push("Đoạn " + (i + 1) + ": hãy nhập trị số " + NZ + " (một số dương).");
            else errs.push("Đoạn " + (i + 1) + ": đã chọn dấu " + (sg === "pos" ? "dương" : "âm") + " thì trị số phải lớn hơn 0 (nếu bằng 0 hãy chọn “Bằng 0”).");
          }
          vals.push(val);
        });
        return { vals: vals, errs: errs };
      }
      var selfMsg = document.getElementById("nz-self-msg");
      panel.querySelector(".self-list").addEventListener("input", onChange);
      panel.querySelector(".self-list").addEventListener("change", onChange);
      function onChange() {
        self.values = readStudent(false).vals;
        self.checked = false;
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
        var d = diagnose(current.res, st.vals);
        self.wrong = d.map(function (r) { return !r.ok; });
        self.checked = true;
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
      self = { values: current.res.segments.map(function () { return null; }), wrong: [], checked: false };
      setMode("self");
      showSelf();
    }

    /* ----- Chế độ 4: Tính ứng suất từng đoạn ----- */
    var SIG = "σ<sub>z</sub>";

    function stressSteps() {
      var r = stress.result;
      var u = r.unit;
      var segName = function (row) { return "Đoạn " + (row.index + 1); };
      var calc = function (row) {
        if (u.factor === 1) {
          return SIG + " = " + NZ + " / F = " + fmtS(row.N) + " / " + fmt(row.F) + " = <strong>" + fmtS(row.sigma) + " " + u.sigma + "</strong>";
        }
        return SIG + " = " + NZ + " / F = (" + fmtS(row.N) + " × 1000 N) / " + fmt(row.F) + " mm² = <strong>" + fmtS(row.sigma) + " " + u.sigma + "</strong>";
      };
      var list = function (fn) { return "<ul class=\"guide-list\">" + r.rows.map(function (row) { return "<li>" + fn(row) + "</li>"; }).join("") + "</ul>"; };
      var dangerNames = r.danger.map(function (i) { return "Đoạn " + (i + 1); }).join(", ");
      return [
        { title: "Đọc " + NZ + " trên biểu đồ",
          html: "<p>Đọc giá trị " + NZ + " (giữ nguyên dấu) của từng đoạn trên biểu đồ:</p>" +
            list(function (row) { return segName(row) + " (x = " + fmt(row.seg.x0) + " → " + fmt(row.seg.x1) + " m): " + NZ + " = " + fmtS(row.N) + " kN"; }),
          hl: { keoNen: true } },
        { title: "Xác định F của đoạn",
          html: "<p>Diện tích mặt cắt ngang của từng đoạn (đơn vị " + u.F + "):</p>" +
            list(function (row) { return segName(row) + ": F = " + fmt(row.F) + " " + u.F; }),
          hl: {} },
        { title: "Thay vào " + SIG + " = " + NZ + " / F",
          html: (u.factor === 1 ? "" : "<p>Đổi đơn vị: " + NZ + " (kN) × 1000 = " + NZ + " (N); F (mm²) → " + SIG + " (N/mm²).</p>") +
            list(function (row) { return segName(row) + ": " + calc(row); }),
          hl: {} },
        { title: "Xác định dấu kéo/nén",
          html: list(function (row) {
            return segName(row) + ": " + SIG + " = " + fmtS(row.sigma) + " → " +
              (row.state === "keo" ? "<strong class=\"st-keo\">ứng suất kéo</strong> (" + SIG + " &gt; 0)"
                : row.state === "nen" ? "<strong class=\"st-nen\">ứng suất nén</strong> (" + SIG + " &lt; 0)"
                : "<strong class=\"st-zero\">" + SIG + " = 0</strong>");
          }),
          hl: { keoNen: true } },
        { title: "So sánh |" + SIG + "| giữa các đoạn",
          html: "<p>So sánh trị số tuyệt đối (bỏ dấu):</p>" +
            list(function (row) { return segName(row) + ": |" + SIG + "| = " + fmt(row.abs) + " " + u.sigma; }),
          hl: {} },
        { title: "Xác định đoạn có |" + SIG + "| lớn nhất",
          html: r.danger.length
            ? "<p><strong>" + dangerNames + "</strong> có |" + SIG + "| = <strong>" + fmt(r.maxAbs) + " " + u.sigma + "</strong> lớn nhất (tô đỏ trên thanh, biểu đồ và bảng).</p>" +
              "<p class=\"danger-note\">Đoạn có trị số |" + SIG + "| lớn nhất trong bài toán hiện tại.</p>" +
              "<p class=\"field-note\">Chưa kết luận đạt/không đạt bền vì chưa nhập [σ].</p>"
            : "<p>Mọi đoạn đều có " + SIG + " = 0 nên không có đoạn nào được đánh dấu.</p>",
          hl: {} }
      ];
    }

    function showStress() {
      var res = current.res;
      var u = STRESS_UNITS[stress.unit];
      var rowsHtml = res.segments.map(function (seg, i) {
        return "<div class=\"area-row\"><p class=\"area-name\"><span class=\"self-badge\">" + (i + 1) + "</span>Đoạn " + (i + 1) +
          " (x = " + fmt(seg.x0) + " → " + fmt(seg.x1) + " m) · " + NZ + " = " + fmtS(seg.n0) + " kN</p>" +
          "<div class=\"field\"><label for=\"nz-F-" + i + "\">F<sub>" + (i + 1) + "</sub> (<span class=\"u-F\">" + u.F + "</span>)</label>" +
          "<input id=\"nz-F-" + i + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-i=\"" + i + "\" aria-describedby=\"nz-F-err-" + i + "\">" +
          "<p class=\"field-error\" id=\"nz-F-err-" + i + "\"></p></div></div>";
      }).join("");
      panel.innerHTML =
        "<div class=\"solution-block\"><h3>Tính ứng suất từng đoạn</h3>" +
        "<p class=\"hint\">Biểu đồ " + NZ + " đã có ở hình trên. Nhập diện tích mặt cắt ngang F cho từng đoạn rồi bấm <strong>“Tính ứng suất”</strong>.</p>" +
        "<div class=\"unit-box\"><div class=\"field\"><label for=\"nz-unit\">Đơn vị diện tích F</label>" +
        "<select id=\"nz-unit\"><option value=\"cm2\">cm²</option><option value=\"mm2\">mm²</option></select></div>" +
        "<p class=\"unit-line\" id=\"nz-unit-line\"></p></div>" +
        "<div class=\"same-F\"><div class=\"field\"><label for=\"nz-F-all\">F chung (<span class=\"u-F\">" + u.F + "</span>)</label>" +
        "<input id=\"nz-F-all\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" aria-describedby=\"nz-F-all-err\">" +
        "<p class=\"field-error\" id=\"nz-F-all-err\"></p></div>" +
        "<button type=\"button\" class=\"btn btn-outline\" id=\"nz-F-apply\">Áp dụng cùng F cho toàn thanh</button></div>" +
        "<p class=\"field-note\">Thanh thay đổi tiết diện: sửa F riêng cho từng đoạn bên dưới.</p>" +
        "<div class=\"area-list\">" + rowsHtml + "</div>" +
        "<p class=\"form-message\" id=\"nz-stress-msg\" role=\"alert\"></p>" +
        "<div class=\"builder-actions\"><button type=\"button\" class=\"btn\" id=\"nz-stress-go\">Tính ứng suất</button></div>" +
        "<div id=\"nz-stress-out\"></div></div>";
      panel.hidden = false;

      var unitSel = document.getElementById("nz-unit");
      var unitLine = document.getElementById("nz-unit-line");
      var inputs = panel.querySelectorAll(".area-row input");
      var out = document.getElementById("nz-stress-out");
      var msg = document.getElementById("nz-stress-msg");
      unitSel.value = stress.unit;
      inputs.forEach(function (inp, i) { inp.value = stress.F[i]; });

      function showUnits() {
        var uu = STRESS_UNITS[stress.unit];
        panel.querySelectorAll(".u-F").forEach(function (sp) { sp.textContent = uu.F; });
        unitLine.innerHTML = "Đơn vị dùng để tính: " + NZ + " (kN) · F (" + uu.F + ") → " + SIG + " (" + uu.sigma + ")" +
          (uu.factor === 1 ? "" : " · đổi kN sang N: × 1000");
      }
      function invalidate() {
        if (!stress.result) return;
        stress.result = null;
        out.innerHTML = "";
        msg.textContent = "";
        msg.className = "form-message";
        render();
      }
      showUnits();
      unitSel.addEventListener("change", function () { stress.unit = unitSel.value; showUnits(); invalidate(); });
      inputs.forEach(function (inp, i) {
        inp.addEventListener("input", function () { stress.F[i] = inp.value; invalidate(); });
      });
      document.getElementById("nz-F-apply").addEventListener("click", function () {
        var all = document.getElementById("nz-F-all");
        var err = document.getElementById("nz-F-all-err");
        var v = validateAreas([all.value]);
        err.textContent = v.errors[0];
        if (v.errors[0]) { all.setAttribute("aria-invalid", "true"); return; }
        all.removeAttribute("aria-invalid");
        inputs.forEach(function (inp, i) { inp.value = all.value; stress.F[i] = all.value; });
        invalidate();
      });
      document.getElementById("nz-stress-go").addEventListener("click", function () {
        var v = validateAreas(stress.F);
        inputs.forEach(function (inp, i) {
          document.getElementById("nz-F-err-" + i).textContent = v.errors[i];
          if (v.errors[i]) inp.setAttribute("aria-invalid", "true"); else inp.removeAttribute("aria-invalid");
        });
        if (!v.ok) {
          msg.textContent = "Diện tích F chưa hợp lệ. Hãy sửa các ô có thông báo màu đỏ (F > 0).";
          msg.className = "form-message is-error";
          return;
        }
        msg.textContent = "";
        msg.className = "form-message";
        stress.result = computeStress(current.res, v.values, stress.unit);
        stress.step = 0;
        renderStressOut();
        render();
      });
      if (stress.result) renderStressOut();

      function renderStressOut() {
        var r = stress.result;
        var uu = r.unit;
        var steps = stressSteps();
        var st = steps[stress.step];
        var table = r.rows.map(function (row) {
          var isD = r.danger.indexOf(row.index) >= 0;
          return "<tr" + (isD ? " class=\"is-danger\"" : "") + "><td>" + (row.index + 1) + "</td><td>" + fmt(row.seg.x0) + " → " + fmt(row.seg.x1) +
            "</td><td>" + fmtS(row.N) + "</td><td>" + fmt(row.F) + "</td><td>" + fmtS(row.sigma) + "</td><td><span class=\"st-" + row.state + "\">" +
            (row.state === "keo" ? "Kéo" : row.state === "nen" ? "Nén" : SIG + " = 0") + "</span>" +
            (isD ? " <span class=\"danger-tag\">|" + SIG + "| lớn nhất</span>" : "") + "</td></tr>";
        }).join("");
        out.innerHTML =
          "<div class=\"guide-block\"><div class=\"progress\" aria-hidden=\"true\"><div class=\"progress-bar\" style=\"width:" + Math.round((stress.step + 1) / steps.length * 100) + "%\"></div></div>" +
          "<div class=\"guide-step\" aria-live=\"polite\"><h3>Bước " + (stress.step + 1) + ". " + st.title + "</h3>" + st.html + "</div>" +
          "<div class=\"step-controls\"><button type=\"button\" class=\"btn btn-outline\" id=\"nz-s-prev\"" + (stress.step === 0 ? " disabled" : "") + ">← Trước</button>" +
          "<span class=\"step-counter\">Bước " + (stress.step + 1) + " / " + steps.length + "</span>" +
          "<button type=\"button\" class=\"btn\" id=\"nz-s-next\">" + (stress.step === steps.length - 1 ? "Làm lại ↺" : "Tiếp →") + "</button></div></div>" +
          "<h4>Bảng kết quả</h4><div class=\"table-wrap\"><table class=\"summary-table nz-table stress-table\"><thead><tr>" +
          "<th scope=\"col\">Đoạn</th><th scope=\"col\">x (m)</th><th scope=\"col\">" + NZ + " (kN)</th><th scope=\"col\">F (" + uu.F + ")</th>" +
          "<th scope=\"col\">" + SIG + " (" + uu.sigma + ")</th><th scope=\"col\">Trạng thái</th></tr></thead><tbody>" + table + "</tbody></table></div>" +
          (r.danger.length
            ? "<p class=\"danger-note\">" + r.danger.map(function (i) { return "Đoạn " + (i + 1); }).join(", ") + ": |" + SIG + "| = " + fmt(r.maxAbs) + " " + uu.sigma +
              " — Đoạn có trị số |" + SIG + "| lớn nhất trong bài toán hiện tại.</p>"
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

    btnFull.addEventListener("click", function () { if (current) { setMode("full"); showFull(); } });
    btnGuide.addEventListener("click", function () {
      if (!current) return;
      guide = { steps: buildGuide(current.res), i: 0 };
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
      computeStress: computeStress, validateAreas: validateAreas };
  }
  if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", init);
})();
