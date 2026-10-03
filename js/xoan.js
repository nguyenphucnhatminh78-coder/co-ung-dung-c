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

  // M1 → "M₁"
  function mName(i) {
    return "M" + String(i).split("").map(function (d) { return SUBS[Number(d)]; }).join("");
  }

  function signWord(n) {
    return n > EPS ? "dương" : n < -EPS ? "âm" : "bằng 0";
  }

  function dirText(sign) {
    return sign > 0 ? "Ngược chiều kim đồng hồ (+)" : "Cùng chiều kim đồng hồ (−)";
  }

  function dirShort(sign) {
    return sign > 0 ? "↺ (+)" : "↻ (−)";
  }

  var MZ = "M<sub>z</sub>";

  /* ===================== Bộ tính Mz ===================== */

  /* model = { L, moments: [{ name, x, M, sign }] }
   *   sign = +1 (ngược chiều kim đồng hồ) hoặc −1 (cùng chiều kim đồng hồ), do người dùng chọn.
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
    if (raw.moments.length > MAX_MOMENTS) { errors.general = "Giới hạn giao diện: tối đa " + MAX_MOMENTS + " mômen."; bad = true; }

    var moments = raw.moments.map(function (r, i) {
      var e = errors.moments[i];
      var x = parseNum(r.x);
      var M = parseNum(r.M);
      if (isNaN(x)) e.x = notNumber;
      else if (!validL) e.x = "Hãy nhập chiều dài L hợp lệ trước.";
      else if (x < -EPS || x >= L - EPS) e.x = "Phạm vi hỗ trợ của phiên bản hiện tại: 0 ≤ x < L = " + fmt(L) + " m.";
      if (isNaN(M)) e.M = notNumber;
      else if (M <= 0) e.M = "Trị số mômen M phải lớn hơn 0.";
      if (r.sign !== "pos" && r.sign !== "neg") e.sign = "Hãy chọn rõ chiều (+) hoặc (−).";
      if (e.x || e.M || e.sign) bad = true;
      return { name: mName(i + 1), x: Math.max(0, x), M: M, sign: r.sign === "pos" ? 1 : -1 };
    });

    if (bad) return { ok: false, errors: errors };
    return { ok: true, errors: errors, model: { L: L, moments: moments } };
  }

  /* ===================== Đo chữ và xếp nhãn ===================== */

  var FONT_FAMILY = "system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif";
  var F_MAIN = "600 13px " + FONT_FAMILY;
  var F_SMALL = "500 12px " + FONT_FAMILY;
  var measureCtx = null;

  function textWidth(str, font) {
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
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = view.W;
    var X0 = 64;
    var X1 = W - 54;
    var L = res.L;
    var sc = (X1 - X0) / L;
    function X(x) { return X0 + x * sc; }
    var hl = view.hl || {};

    /* ----- Mômen ngoài: vạch vị trí trên trục + cụm nhãn phía trên (chỉ để minh họa) -----
     * Mỗi vị trí đặt mômen có một khối nhãn ("M₁ = 20 kN·m" và "↺ (+)"); các mômen cùng vị trí x
     * nằm chung một khối. Khối nhãn dàn theo thứ tự trái → phải: một tầng nếu đủ chỗ, nếu không thì
     * hai tầng so le (đường dẫn của tầng trên đi qua khe giữa hai khối tầng dưới). Đoạn xiên của
     * đường dẫn chỉ nằm trong dải trống ngay trên trục nên không cắt chữ và không bắt chéo nhau.
     * Không đủ chỗ cho hai tầng: gộp thành một cột, mỗi dòng một mômen theo thứ tự trái → phải.
     */
    var BAR_H = 18;
    var F_SYM = "700 22px " + FONT_FAMILY;
    var NAME_H = 16;
    var SYM_H = 26;
    var CLUSTER_GAP = 4;
    var LINE_H = 26;       // một dòng trong khối dạng cột
    var GAP_SAME = 8;      // khoảng hở giữa hai khối cùng tầng
    var GAP_LEADER = 5;    // khoảng hở giữa đường dẫn tầng trên và khối tầng dưới
    var ROW_GAP = 6;
    var LEAD_ZONE = 18;    // dải dành cho đoạn xiên của đường dẫn
    var TICK = BAR_H / 2 + 7;
    var halfZone = TICK + 2;

    function nameText(m) { return m.name + " = " + fmt(m.M) + " " + UNIT; }
    var blocks = [];
    res.points.forEach(function (m) {
      var bl = blocks[blocks.length - 1];
      if (bl && near(bl.x, m.x)) bl.members.push(m);
      else blocks.push({ x: m.x, px: X(m.x), members: [m] });
    });
    blocks.forEach(function (bl) {
      bl.w = bl.members.reduce(function (mx, m) {
        return Math.max(mx, textWidth(nameText(m), F_MAIN), textWidth(dirShort(m.sign), F_SYM));
      }, 0) + 10;
      bl.h = bl.members.length * (NAME_H + SYM_H) + (bl.members.length - 1) * CLUSTER_GAP;
    });

    function tryLayout(two) {
      var n = blocks.length;
      var pos = [];
      function dPrev(i) {
        return two ? Math.max(blocks[i - 1].w, blocks[i].w) / 2 + GAP_LEADER : (blocks[i - 1].w + blocks[i].w) / 2 + GAP_SAME;
      }
      function dPrev2(i) { return (blocks[i - 2].w + blocks[i].w) / 2 + GAP_SAME; }
      for (var i = 0; i < n; i++) {
        var v = Math.max(blocks[i].px, 2 + blocks[i].w / 2);
        if (i >= 1) v = Math.max(v, pos[i - 1] + dPrev(i));
        if (two && i >= 2) v = Math.max(v, pos[i - 2] + dPrev2(i));
        pos.push(v);
      }
      for (var k = n - 1; k >= 0; k--) {
        var u = Math.min(pos[k], W - 2 - blocks[k].w / 2);
        if (k + 1 < n) u = Math.min(u, pos[k + 1] - dPrev(k + 1));
        if (two && k + 2 < n) u = Math.min(u, pos[k + 2] - dPrev2(k + 2));
        pos[k] = u;
      }
      if (blocks.some(function (bl, j) { return pos[j] - bl.w / 2 < 1.5; })) return false;
      blocks.forEach(function (bl, j) { bl.cx = pos[j]; bl.row = two ? j % 2 : 0; });
      return true;
    }
    if (!tryLayout(false) && !tryLayout(true)) {
      var all = res.points;
      var cw = all.reduce(function (mx, m) {
        return Math.max(mx, textWidth(nameText(m), F_MAIN) + 10 + textWidth(dirShort(m.sign), F_SYM));
      }, 0) + 14;
      var mid = all.reduce(function (sm, m) { return sm + X(m.x); }, 0) / all.length;
      blocks = [{ column: true, members: all, w: cw, h: all.length * LINE_H, row: 0,
        cx: Math.min(Math.max(mid, cw / 2 + 2), W - cw / 2 - 2) }];
    }
    var rowH = [0, 0];
    blocks.forEach(function (bl) { rowH[bl.row] = Math.max(rowH[bl.row], bl.h); });
    var labH = rowH[0] + (rowH[1] ? ROW_GAP + rowH[1] : 0);

    var y = 8;
    var dirY = y + 14;
    y += 26;
    var labBottom = y + labH;
    function rowBottom(r) { return r === 0 ? labBottom : labBottom - rowH[0] - ROW_GAP; }
    var BY = labBottom + LEAD_ZONE + TICK + 2;   // trục thanh
    var wallH = Math.max(20, halfZone + 6);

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

    // Ngàm
    el("rect", { x: X1, y: BY - wallH, width: 14, height: 2 * wallH, fill: "url(#hatch)" }, gBar);
    el("line", { x1: X1, y1: BY - wallH, x2: X1, y2: BY + wallH, "class": "ground-line" }, gBar);
    // Trục
    el("rect", { x: X0, y: BY - BAR_H / 2, width: X1 - X0, height: BAR_H, "class": "body" }, gBar);
    // Tên điểm
    letters.forEach(function (lt) {
      text(gBar, lt.cx, letterBase + lt.row * LETTER_ROW, lt.p.name, "nz-t nz-pt", "middle");
    });

    if (hl.free) el("circle", { cx: X0, cy: BY, r: 17, "class": "nz-ring" }, gBar);
    if (hl.close) el("rect", { x: X1 - 6, y: BY - wallH - 5, width: 26, height: 2 * wallH + 10, rx: 6, "class": "nz-ring" }, gBar);

    var hlMoments = hl.jump !== undefined && hl.jump !== null && res.jumps[hl.jump] ? res.jumps[hl.jump].moments : [];
    function isHl(m) { return hl.moments || hlMoments.indexOf(m) >= 0; }

    // Vạch vị trí mômen trên trục (một vạch cho mỗi vị trí x)
    res.jumps.forEach(function (j) {
      var px = X(j.x);
      var anyHl = j.moments.some(isHl);
      var gg = el("g", { "class": "nz-force" + (anyHl ? " is-hl" : "") }, gBar);
      if (anyHl) el("circle", { cx: px, cy: BY, r: 9, "class": "nz-ring" }, gg);
      el("line", { x1: px, y1: BY - TICK, x2: px, y2: BY + TICK, "class": "mz-tick" }, gg);
      el("circle", { cx: px, cy: BY, r: 3, "class": "pin" }, gg);
    });

    // Cụm nhãn mômen (ký hiệu ↺/↻ chỉ để minh họa) + đường dẫn tới đúng vị trí
    blocks.forEach(function (bl) {
      var anyHl = bl.members.some(isHl);
      var g = el("g", { "class": "nz-flabel mz-label" + (anyHl ? " is-hl" : "") }, gBar);
      var bottom = rowBottom(bl.row);
      var top = bottom - bl.h;
      var tipY = BY - TICK - 3;
      var targets = bl.column
        ? bl.members.map(function (m, i) { return { sx: bl.cx - bl.w / 2 + (i + 0.5) * bl.w / bl.members.length, px: X(m.x) }; })
        : [{ sx: bl.cx, px: bl.px }];
      targets.forEach(function (t) {
        el("path", { d: "M" + t.sx + " " + (bottom + 2) + " V" + (labBottom + 3) + " L" + t.px + " " + tipY, "class": "leader mz-leader" }, g);
      });
      bl.members.forEach(function (m, i) {
        if (bl.column) {
          var ly = top + i * LINE_H + 19;
          text(g, bl.cx - bl.w / 2 + 6, ly, nameText(m), "nz-t lbl-blue", "start");
          text(g, bl.cx + bl.w / 2 - 6, ly + 2, dirShort(m.sign), "mz-dir", "end");
        } else {
          var cy = top + i * (NAME_H + SYM_H + CLUSTER_GAP);
          text(g, bl.cx, cy + 12, nameText(m), "nz-t lbl-blue", "middle");
          text(g, bl.cx, cy + NAME_H + 20, dirShort(m.sign), "mz-dir", "middle");
        }
      });
    });

    // Kích thước
    var gDim = el("g", { "class": "nz-dims" + (hl.moments ? " is-hl" : "") }, gBar);
    bounds.forEach(function (bx) {
      el("line", { x1: X(bx), y1: lettersBottom + 2, x2: X(bx), y2: chainY + 5, "class": "ext-line" }, gDim);
    });
    el("line", { x1: X0, y1: chainY, x2: X1, y2: chainY, "class": "dim-line" }, gDim);
    dims.forEach(function (dm) {
      el("line", { x1: dm.a, y1: chainY - 5, x2: dm.a, y2: chainY + 5, "class": "dim-line" }, gDim);
      el("line", { x1: dm.b, y1: chainY - 5, x2: dm.b, y2: chainY + 5, "class": "dim-line" }, gDim);
      text(gDim, dm.cx, dm.row === 0 ? chainY - 5 : dimRowBase(dm.row), dm.t, "nz-dim", "middle");
    });
    el("line", { x1: X0, y1: totalY, x2: X1, y2: totalY, "class": "dim-line" }, gDim);
    el("line", { x1: X0, y1: totalY - 5, x2: X0, y2: totalY + 5, "class": "dim-line" }, gDim);
    el("line", { x1: X1, y1: totalY - 5, x2: X1, y2: totalY + 5, "class": "dim-line" }, gDim);
    text(gDim, (X0 + X1) / 2, totalY - 5, "L = " + fmt(L) + " m", "nz-dim", "middle");
    text(gBar, X0, endTextY, "Đầu tự do", "nz-cap" + (hl.free ? " is-hl-text" : ""), "start");
    text(gBar, X1 + 14, endTextY, "Ngàm", "nz-cap" + (hl.close ? " is-hl-text" : ""), "end");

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
    }).join(" · ");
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
        "<p class=\"field-note\">Dấu lấy theo lựa chọn (+)/(−) khi nhập. Ký hiệu mũi tên trên hình chỉ để minh họa.</p>",
      view: { diagram: true, upto: 0, hl: { moments: true } }
    });

    steps.push({
      no: 4, title: "Bắt đầu tại " + MZ + " = 0",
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
        return { x: String(x), M: String(5 * (1 + Math.floor(Math.random() * 6))), sign: Math.random() < 0.5 ? "pos" : "neg" };
      })
    };
  }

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
    var modeButtons = [btnFull, btnGuide, btnSelf];

    var rows = [];        // dữ liệu nhập: { id, x, M, sign }
    var nextId = 1;
    var current = null;   // { model, res, pts }
    var mode = null;      // null | "full" | "guide" | "self"
    var guide = null;     // { steps, i }
    var self = null;      // { values, wrong, checked }

    /* ----- Danh sách mômen ----- */
    function renderRows(errors) {
      box.innerHTML = "";
      rows.forEach(function (r, i) {
        var e = errors && errors[i] ? errors[i] : { x: "", M: "", sign: "" };
        var nmI = mName(i + 1);
        var div = document.createElement("div");
        div.className = "load-row";
        div.innerHTML =
          "<p class=\"load-name\">Mômen " + nmI + "</p>" +
          "<div class=\"field\"><label for=\"mz-x-" + r.id + "\">Vị trí x (m)</label>" +
          "<input id=\"mz-x-" + r.id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"x\">" +
          "<p class=\"field-error\"></p></div>" +
          "<div class=\"field\"><label for=\"mz-m-" + r.id + "\">Trị số M (kN·m)</label>" +
          "<input id=\"mz-m-" + r.id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" data-k=\"M\">" +
          "<p class=\"field-error\"></p></div>" +
          "<div class=\"field\"><label for=\"mz-s-" + r.id + "\">Chiều</label>" +
          "<select id=\"mz-s-" + r.id + "\" data-k=\"sign\"><option value=\"\">— Chọn —</option>" +
          "<option value=\"pos\">Ngược chiều kim đồng hồ (+)</option><option value=\"neg\">Cùng chiều kim đồng hồ (−)</option></select>" +
          "<p class=\"field-error\"></p></div>" +
          "<button type=\"button\" class=\"btn btn-outline btn-small load-del\" aria-label=\"Xóa mômen " + nmI + "\">Xóa</button>";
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
      if (!current) return;
      current = null;
      setMode(null);
      modeButtons.forEach(function (b) { b.disabled = true; });
      svg.classList.add("is-stale");
      stale.hidden = false;
    }

    function svgWidth() {
      var w = svg.getBoundingClientRect().width;
      return Math.max(340, Math.min(640, Math.round(w || 640)));
    }

    function segNames() {
      return current.res.segments.map(function (sg) { return segName(current.pts, sg.x0, sg.x1); });
    }

    function render() {
      if (!current) return;
      var res = current.res;
      var view;
      if (mode === "full") view = { diagram: true, upto: res.pieces.length, labels: true, signs: true, dir: true };
      else if (mode === "guide") view = guide.steps[guide.i].view;
      else if (mode === "self") {
        var names = segNames();
        view = { diagram: true, upto: 0, student: self.values, wrong: self.checked ? self.wrong : null,
          badgeSegs: res.segments.map(function (sg, i) { return { x0: sg.x0, x1: sg.x1, name: names[i], wrong: self.checked && self.wrong[i] }; }) };
      } else view = { diagram: false };
      view.points = current.pts;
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
      [[btnFull, "full"], [btnGuide, "guide"], [btnSelf, "self"]].forEach(function (p) {
        p[0].setAttribute("aria-pressed", String(m === p[1]));
        p[0].classList.toggle("btn-outline", m !== p[1]);
      });
      title.innerHTML = m === "full" ? "Sơ đồ trục và biểu đồ " + MZ
        : m === "guide" ? "Hướng dẫn vẽ biểu đồ " + MZ
        : m === "self" ? "Tự vẽ biểu đồ " + MZ : "Sơ đồ trục";
      if (!m) { panel.hidden = true; panel.innerHTML = ""; }
      render();
    }

    /* ----- Vẽ sơ đồ trục ----- */
    function submit() {
      var v = validate({ L: inL.value, moments: rows.map(function (r) { return { x: r.x, M: r.M, sign: r.sign }; }) });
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
      placeholder.hidden = true;
      stale.hidden = true;
      legend.hidden = false;
      svg.classList.remove("is-stale");
      modeButtons.forEach(function (b) { b.disabled = false; });
      setMessage("Đã vẽ sơ đồ trục. Chọn <strong>Vẽ biểu đồ M<sub>z</sub></strong>, <strong>Hướng dẫn tôi vẽ</strong> hoặc <strong>Tôi tự vẽ</strong>.", "ok");
      setMode(null);
      return true;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      submit();
    });

    function fill(p) {
      inL.value = p.L;
      setRows(p.moments);
    }

    document.getElementById("mz-example").addEventListener("click", function () { fill(EXAMPLE); submit(); });
    document.getElementById("mz-random").addEventListener("click", function () { fill(randomProblem()); submit(); });

    /* ----- Chế độ 1: Vẽ biểu đồ Mz ----- */
    function showFull() {
      var res = current.res;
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
      panel.innerHTML =
        "<div class=\"solution-block\"><h3>Kết quả biểu đồ " + MZ + "</h3>" +
        "<div class=\"table-wrap\"><table class=\"summary-table nz-table\"><thead><tr><th scope=\"col\">Đoạn</th><th scope=\"col\">x (m)</th>" +
        "<th scope=\"col\">" + MZ + " (" + UNIT + ")</th><th scope=\"col\">Dấu</th></tr></thead><tbody>" + rowsHtml + "</tbody></table></div>" +
        "<h4>Các bước nhảy (vẽ từ trái sang phải)</h4><ul class=\"guide-list\">" + jumpsHtml + "</ul>" +
        "<h4>Tại ngàm</h4>" + reactionText(res) +
        "<p class=\"check-ok\">✔ Khởi đầu tại trục: ở đầu trái " + MZ + " = 0.<br>✔ Kết thúc tại trục: tại ngàm biểu đồ trở về trục.</p></div>";
      panel.hidden = false;
    }

    /* ----- Chế độ 2: Hướng dẫn tôi vẽ ----- */
    function showGuide() {
      var st = guide.steps[guide.i];
      var counter = "Bước " + st.no + " / " + GUIDE_TOTAL + (st.sub ? " · mômen tiếp theo " + st.sub + "/" + st.subTotal : "");
      panel.innerHTML =
        "<div class=\"solution-block guide-block\">" +
        "<div class=\"progress\" aria-hidden=\"true\"><div class=\"progress-bar\" style=\"width:" + Math.round((guide.i + 1) / guide.steps.length * 100) + "%\"></div></div>" +
        "<div class=\"guide-step\" aria-live=\"polite\"><h3>Bước " + st.no + ". " + st.title + "</h3>" + st.html + "</div>" +
        "<div class=\"step-controls\"><button type=\"button\" class=\"btn btn-outline\" id=\"mz-g-prev\"" + (guide.i === 0 ? " disabled" : "") + ">← Trước</button>" +
        "<span class=\"step-counter\">" + counter + "</span>" +
        "<button type=\"button\" class=\"btn\" id=\"mz-g-next\">" + (guide.i === guide.steps.length - 1 ? "Làm lại ↺" : "Tiếp →") + "</button></div></div>";
      panel.hidden = false;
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
      var res = current.res;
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
        "<div class=\"solution-block\"><h3>Tôi tự vẽ biểu đồ " + MZ + "</h3>" +
        "<p class=\"hint\">Vẽ từ trái sang phải. Với mỗi đoạn (tên đoạn ghi dưới biểu đồ), chọn dấu và nhập trị số " + MZ + ". " +
        "Hình sẽ vẽ thử theo lựa chọn của bạn (nét đứt).</p>" +
        "<div class=\"self-list\">" + rowsHtml + "</div>" +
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
      var selfMsg = document.getElementById("mz-self-msg");
      function onChange() {
        self.values = readStudent(false).vals;
        self.checked = false;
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
        var d = diagnose(current.res, st.vals, current.pts);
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
      self = { values: current.res.segments.map(function () { return null; }), wrong: [], checked: false };
      setMode("self");
      showSelf();
    }

    btnFull.addEventListener("click", function () { if (current) { setMode("full"); showFull(); } });
    btnGuide.addEventListener("click", function () {
      if (!current) return;
      guide = { steps: buildGuide(current.res, current.pts), i: 0 };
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

    setRows(EXAMPLE.moments);
    lastW = svgWidth();
  }

  /* ===================== Xuất cho kiểm thử / khởi động ===================== */
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { buildMz: buildMz, validate: validate, diagnose: diagnose, buildGuide: buildGuide,
      specialPoints: specialPoints, segName: segName, parseNum: parseNum, fmt: fmt, mName: mName };
  }
  if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", init);
})();
