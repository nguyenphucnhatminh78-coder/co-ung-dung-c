/* Cơ ứng dụng C – Tự tạo bài toán phản lực liên kết
 * Trường hợp hỗ trợ: dầm AB nằm ngang, A gối cố định, B gối di động,
 * lực tập trung P thẳng đứng và mômen tập trung m0.
 * Quy ước dấu: lực sang phải (+), lực hướng lên (+), mômen ngược chiều kim đồng hồ (+).
 */
(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var EPS = 1e-9;

  var EXAMPLE = { L: "6", supA: "pin", supB: "roller", P: "12", Pdir: "down", a: "2", m0: "6", m0dir: "ccw", b: "4" };

  /* Số liệu cho nút "Giải tiếp ví dụ này" ở mục Hướng dẫn từng bước.
   * Ví dụ mẫu chỉ có dầm AB (A gối cố định, B gối di động) và lực P hướng xuống tại C, không cho số;
   * chọn L = 7 m, AC = 3 m (đúng tỉ lệ AC/AB trên hình minh họa), P = 14 kN, không có m0
   * (P = 14 cho số tròn: YB = 6 kN, YA = 8 kN). */
  var GUIDED = { L: "7", supA: "pin", supB: "roller", P: "14", Pdir: "down", a: "3", m0: "0", m0dir: "ccw", b: "0" };

  /* Kích thước hình vẽ (đơn vị của viewBox 480 × 244) */
  var X0 = 60;
  var X1 = 420;
  var BEAM_Y = 105;
  var REACT_Y = 164;   // đuôi mũi tên phản lực Y_A, Y_B
  var DIM_Y0 = 186;    // đường kích thước đầu tiên
  var DIM_STEP = 22;   // khoảng cách giữa các đường kích thước
  var SUP_S = 54;      // cỡ gối đỡ (tham số s của TikzVe.pin, TikzVe.roller)

  /* ===== Tiện ích số và ký hiệu ===== */

  // Đọc số, chấp nhận cả dấu phẩy thập phân (2,5) và dấu chấm (2.5)
  function parseNum(text) {
    var s = String(text).trim().replace(",", ".");
    if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(s)) return NaN;
    return Number(s);
  }

  // Định dạng số: tối đa 3 chữ số thập phân, dùng dấu phẩy
  function fmt(x) {
    if (Math.abs(x) < EPS) x = 0;
    var r = Math.round(x * 1000) / 1000;
    if (r === 0) r = 0; // bỏ "-0"
    return String(r).replace(".", ",").replace("-", "−");
  }

  // Làm tròn 3 chữ số như fmt (để kiểm tra bằng đúng số đã in)
  function rnd3(x) { return Math.round(x * 1000) / 1000; }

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
    return main + "<sub>" + sub + "</sub>";
  }

  var XA = sym("X", "A");
  var YA = sym("Y", "A");
  var YB = sym("Y", "B");
  var M0 = sym("m", "0");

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

  /* ===== Kiểm tra dữ liệu nhập ===== */

  function readForm(form) {
    var f = form.elements;
    return {
      L: f.L.value, supA: f.supA.value, supB: f.supB.value,
      P: f.P.value, Pdir: f.Pdir.value, a: f.a.value,
      m0: f.m0.value, m0dir: f.m0dir.value, b: f.b.value
    };
  }

  function validate(raw) {
    var errors = {};
    var L = parseNum(raw.L);
    var P = parseNum(raw.P);
    var a = parseNum(raw.a);
    var m0 = parseNum(raw.m0);
    var b = parseNum(raw.b);
    var notNumber = "Hãy nhập một số (ví dụ: 6 hoặc 2,5).";
    var validL = !isNaN(L) && L > 0;

    if (isNaN(L)) errors.L = notNumber;
    else if (L <= 0) errors.L = "Chiều dài dầm L phải lớn hơn 0.";

    if (raw.supA !== "pin") errors.supA = "Công cụ này chỉ giải được khi A là gối cố định.";
    if (raw.supB !== "roller") errors.supB = "Công cụ này chỉ giải được khi B là gối di động.";

    if (isNaN(P)) errors.P = notNumber;
    else if (P < 0) errors.P = "Nhập độ lớn P ≥ 0. Muốn đổi chiều lực, hãy chọn ở ô “Chiều của P”.";

    // Chỉ cần vị trí đặt P khi có lực P
    if (!(P === 0)) {
      if (isNaN(a)) errors.a = notNumber;
      else if (!validL) errors.a = "Hãy nhập chiều dài L hợp lệ trước.";
      else if (a < -EPS || a > L + EPS) errors.a = "Lực P phải nằm trên dầm: 0 ≤ a ≤ L = " + fmt(L) + " m.";
    }

    if (isNaN(m0)) errors.m0 = notNumber;
    else if (m0 < 0) errors.m0 = "Nhập độ lớn m₀ ≥ 0. Muốn đổi chiều quay, hãy chọn ở ô “Chiều quay của m₀”.";

    // Chỉ cần vị trí đặt m0 khi có mômen m0
    if (!(m0 === 0)) {
      if (isNaN(b)) errors.b = notNumber;
      else if (!validL) errors.b = "Hãy nhập chiều dài L hợp lệ trước.";
      else if (b < -EPS || b > L + EPS) errors.b = "Vị trí vẽ m₀ phải nằm trên dầm: 0 ≤ b ≤ L = " + fmt(L) + " m.";
    }

    if (Object.keys(errors).length) return { errors: errors };

    return {
      errors: null,
      data: {
        L: L,
        P: P,
        Pdown: raw.Pdir === "down",
        a: P === 0 ? 0 : Math.min(Math.max(a, 0), L),
        m0: m0,
        m0ccw: raw.m0dir === "ccw",
        b: m0 === 0 ? 0 : Math.min(Math.max(b, 0), L)
      }
    };
  }

  /* ===== Tính phản lực ===== */

  function solve(d) {
    var FyP = d.Pdown ? -d.P : d.P;      // thành phần thẳng đứng của P (lên là +)
    var mS = d.m0ccw ? d.m0 : -d.m0;     // m0 có dấu (ngược chiều kim đồng hồ là +)
    var MP = FyP * d.a;                  // mômen của P đối với A
    var YBv = -(MP + mS) / d.L;          // từ ΣmA = 0
    var YAv = -FyP - YBv;                // từ ΣY = 0
    var checkMB = -YAv * d.L + FyP * (d.a - d.L) + mS; // ΣmB, phải bằng 0
    return { XA: 0, YA: YAv, YB: YBv, FyP: FyP, mS: mS, MP: MP, checkMB: checkMB };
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

  // Đường kích thước kiểu tập bài giảng: hai đầu mũi tên Latex; đường gióng vẽ riêng (extLine)
  function dimension(parent, xs, xe, y, text) {
    var g = el("g", { "class": "dim" }, parent);
    var main = { x1: xs, y1: y, x2: xe, y2: y, "class": "dim-main" };
    if (xe - xs >= 16) { main["marker-start"] = "url(#tz-dim)"; main["marker-end"] = "url(#tz-dim)"; }
    el("line", main, g);
    var t = el("text", { x: (xs + xe) / 2, y: y - 4, "class": "dim-text", "text-anchor": "middle" }, g);
    t.textContent = text;
  }

  // Đường gióng (kiểu ext của tập bài giảng: nét mảnh, xám) từ điểm đặt trên dầm xuống quá đường kích thước một chút
  function extLine(parent, x, y1, y2) {
    var g = el("g", { "class": "dim" }, parent);
    el("line", { x1: x, y1: y1, x2: x, y2: y2 + 4, "class": "dim-ext" }, g);
  }

  function draw(svg, d) {
    drawFigure(svg, d);
    if (typeof window !== "undefined" && window.TikzVe) window.TikzVe.typeset(svg);
  }

  function drawFigure(svg, d) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var s = (X1 - X0) / d.L;
    var xp = X0 + d.a * s;
    var xm = X0 + d.b * s;
    var top = BEAM_Y - 8;
    var bottom = BEAM_Y + 8;

    // Gối đỡ (ẩn khi giải phóng liên kết): gối cố định A, gối di động B như \pinsup, \rollsup của tập bài giảng
    var sup = el("g", { "class": "beam-supports" }, svg);
    window.TikzVe.pin(sup, X0, bottom, SUP_S);
    window.TikzVe.roller(sup, X1, bottom, SUP_S);

    // Dầm
    el("rect", { x: X0, y: top, width: X1 - X0, height: 16, "class": "body beam-body" }, svg);
    el("circle", { cx: X0, cy: BEAM_Y, r: 4, "class": "pin" }, svg);
    el("circle", { cx: X1, cy: BEAM_Y, r: 4, "class": "pin" }, svg);
    // Tên điểm A, B: nếu m0 đặt ngay tại gối thì dời tên xuống cạnh gối cho khỏi đè lên cung mômen
    var mAtA = d.m0 > 0 && Math.abs(xm - X0) < 4;
    var mAtB = d.m0 > 0 && Math.abs(xm - X1) < 4;
    label(svg, mAtA ? X0 - 34 : X0 - 18, mAtA ? 128 : 90, [["A"]]);
    label(svg, mAtB ? X1 + 24 : X1 + 6, mAtB ? 128 : 90, [["B"]]);

    // Lực P (thẳng đứng)
    if (d.P > 0) {
      var g = el("g", { "class": "load" }, svg);
      if (d.Pdown) el("line", { x1: xp, y1: 30, x2: xp, y2: top - 1, "class": "force-blue" }, g);
      else el("line", { x1: xp, y1: top, x2: xp, y2: 32, "class": "force-blue" }, g);
      var right = xp < X1 - 70;
      label(g, right ? xp + 8 : xp - 8, 42, [["P = " + fmt(d.P) + " kN"]], "lbl-blue", right ? "start" : "end");
    }

    // Mômen tập trung m0 kiểu tập bài giảng: nửa vòng tròn tâm tại điểm đặt (chấm trên trục dầm),
    // hai đầu chạm mặt trên của dầm
    if (d.m0 > 0) {
      var gm = el("g", { "class": "load" }, svg);
      var r = 26;
      var dy = BEAM_Y - top + 0.5;              // hai đầu cung nằm đúng mặt trên dầm
      var dx = Math.sqrt(r * r - dy * dy);
      var y0 = BEAM_Y - dy;
      var path = d.m0ccw
        ? "M " + (xm + dx) + " " + y0 + " A " + r + " " + r + " 0 0 0 " + (xm - dx) + " " + y0
        : "M " + (xm - dx) + " " + y0 + " A " + r + " " + r + " 0 0 1 " + (xm + dx) + " " + y0;
      el("path", { d: path, "class": "force-blue moment-arc" }, gm);
      // Điểm đặt m0 (trùng gối A hoặc B thì đã có chốt tròn ở đó)
      if (!mAtA && !mAtB) el("circle", { cx: xm, cy: BEAM_Y, r: 2.6, fill: "#1a2230", "class": "mom-point" }, gm);
      // Nhãn đặt phía trên cung, giữ trong khung hình
      var mx = Math.min(Math.max(xm, X0 + 20), X1 - 15);
      label(gm, mx, BEAM_Y - r - 8, [["m"], ["0", true], [" = " + fmt(d.m0) + " kN·m"]], "lbl-green", "middle");
    }

    // Phản lực (hiện khi giải phóng liên kết)
    var re = el("g", { "class": "beam-reactions" }, svg);
    el("line", { x1: X0 - 50, y1: BEAM_Y, x2: X0 - 5, y2: BEAM_Y, "class": "force-red" }, re);
    label(re, X0 - 50, BEAM_Y - 8, [["X"], ["A", true]], "lbl-red");
    el("line", { x1: X0, y1: REACT_Y, x2: X0, y2: bottom + 1, "class": "force-red" }, re);
    label(re, X0 + 8, REACT_Y - 4, [["Y"], ["A", true]], "lbl-red");
    el("line", { x1: X1, y1: REACT_Y, x2: X1, y2: bottom + 1, "class": "force-red" }, re);
    label(re, X1 + 8, REACT_Y - 4, [["Y"], ["B", true]], "lbl-red");

    // Kích thước: các đường xếp sát nhau dưới dầm, theo thứ tự a, b, L
    var dims = [];
    if (d.P > 0 && d.a > EPS) dims.push({ x: xp, text: "a = " + fmt(d.a) + " m" });
    if (d.m0 > 0 && d.b > EPS) dims.push({ x: xm, text: "b = " + fmt(d.b) + " m" });
    dims.push({ x: X1, text: "L = " + fmt(d.L) + " m" });
    var yL = DIM_Y0 + (dims.length - 1) * DIM_STEP;
    // Đường gióng: tại A và B bắt đầu dưới gối đỡ (khi giải phóng liên kết thì nằm khuất dưới mũi tên Y_A, Y_B),
    // tại P và m0 bắt đầu ngay dưới dầm. Vẽ trước gối đỡ và phản lực để không nét nào đè lên chúng.
    var gx = el("g", { "class": "dim-exts" }, null);
    svg.insertBefore(gx, svg.firstChild);
    var supBottom = { A: bottom + 0.5 * SUP_S + 4, B: bottom + 0.6 * SUP_S + 4 };
    extLine(gx, X0, supBottom.A, yL);
    dims.forEach(function (dm, i) {
      var y = DIM_Y0 + i * DIM_STEP;
      var start = Math.abs(dm.x - X1) < 1 ? supBottom.B : Math.abs(dm.x - X0) < 1 ? supBottom.A : bottom + 4;
      extLine(gx, dm.x, start, Math.abs(dm.x - X1) < 1 ? yL : y);
    });
    dims.forEach(function (dm, i) {
      dimension(svg, X0, dm.x, DIM_Y0 + i * DIM_STEP, dm.text);
    });
  }

  /* ===== Phương trình và lời giải ===== */

  function buildSolution(d, r) {
    var L = fmt(d.L);
    var hasP = d.P > 0;
    var hasM = d.m0 > 0;
    var Pv = fmt(d.P);
    var mv = fmt(d.m0);
    var pSign = d.Pdown ? -1 : 1;
    var mSign = d.m0ccw ? 1 : -1;

    // ΣY: Y_A + Y_B ± P
    var fySym = [{ sign: 1, text: YA }, { sign: 1, text: YB }];
    var fyNum = fySym.slice();
    if (hasP) {
      fySym.push({ sign: pSign, text: "P" });
      fyNum.push({ sign: pSign, text: Pv });
    }

    // ΣmA: Y_B·L ± P·a ± m0 (các số hạng ngoài Y_B tách riêng để chuyển vế)
    var maOtherSym = [];
    var maOtherNum = [];
    if (hasP) {
      maOtherSym.push({ sign: pSign, text: "P·a" });
      maOtherNum.push({ sign: pSign, text: Pv + "·" + fmt(d.a) });
    }
    if (hasM) {
      maOtherSym.push({ sign: mSign, text: M0 });
      maOtherNum.push({ sign: mSign, text: mv });
    }
    var maSym = [{ sign: 1, text: YB + "·L" }].concat(maOtherSym);
    var maNum = [{ sign: 1, text: YB + "·" + L }].concat(maOtherNum);
    var rhsYB = -(r.MP + r.mS); // = Y_B·L

    var equations = [
      "<span class=\"eq-name\">ΣX = 0:</span> " + XA + " = 0",
      "<span class=\"eq-name\">ΣY = 0:</span> " + joinTerms(fySym) + " = 0" +
        " <span class=\"eq-num\">⇔ " + joinTerms(fyNum) + " = 0</span>",
      "<span class=\"eq-name\">Σm<sub>A</sub> = 0:</span> " + joinTerms(maSym) + " = 0" +
        " <span class=\"eq-num\">⇔ " + joinTerms(maNum) + " = 0</span>"
    ];

    function direction(v, pos, neg) {
      if (Math.abs(v) < EPS) return "bằng 0";
      return v > 0 ? pos : neg;
    }

    var steps = [];

    /* ----- Giai đoạn 1: NHẬN DẠNG BÀI TOÁN (trình tự theo docs/01_TINH_HOC.md, mục 4) ----- */
    steps.push({
      title: "Chọn vật khảo sát",
      body: "<p>Vật khảo sát là <strong>dầm AB</strong> nằm ngang, dài L = " + L + " m.</p>"
    });

    var loads = [];
    loads.push(hasP
      ? "Lực P = " + Pv + " kN, thẳng đứng hướng " + (d.Pdown ? "xuống" : "lên") + ", đặt cách A một đoạn a = " + fmt(d.a) + " m."
      : "Không có lực tập trung P (P = 0).");
    loads.push(hasM
      ? "Mômen " + M0 + " = " + mv + " kN·m, quay " + (d.m0ccw ? "ngược" : "cùng") + " chiều kim đồng hồ (vẽ trên hình tại b = " + fmt(d.b) + " m; b không làm đổi kết quả)."
      : "Không có mômen tập trung (" + M0 + " = 0).");
    steps.push({
      title: "Xác định lực chủ động",
      body: "<p>Các lực chủ động tác dụng lên dầm (mũi tên xanh trên hình):</p>" +
        "<ul><li>" + loads.join("</li><li>") + "</li></ul>"
    });

    steps.push({
      title: "Xác định các liên kết",
      body: "<ul><li>Tại A: <strong>gối cố định</strong>.</li>" +
        "<li>Tại B: <strong>gối di động</strong>.</li></ul>"
    });

    steps.push({
      title: "Giải phóng liên kết và thay bằng phản lực tương ứng",
      body: "<p>Tách riêng dầm AB khỏi các liên kết, rồi thay mỗi liên kết bằng phản lực tương ứng:</p>" +
        "<ul><li>Bỏ gối cố định A → thay bằng hai phản lực <strong>" + XA + "</strong> (nằm ngang) và <strong>" + YA + "</strong> (thẳng đứng).</li>" +
        "<li>Bỏ gối di động B → thay bằng một phản lực <strong>" + YB + "</strong> vuông góc với mặt tựa, tức là thẳng đứng.</li></ul>" +
        "<p>Ta <em>giả định</em> " + XA + " hướng sang phải, " + YA + " và " + YB + " hướng lên (mũi tên đỏ trên hình). " +
        "Nếu tính ra giá trị âm thì chiều thực ngược với chiều giả định.</p>"
    });

    var active = [];
    if (hasP) active.push("lực P");
    if (hasM) active.push("ngẫu lực " + M0);
    steps.push({
      title: "Lập hệ lực tác dụng lên vật khảo sát",
      body: "<ul><li>Lực chủ động: " + (active.length ? active.join(", ") : "không có") + ".</li>" +
        "<li>Phản lực liên kết: " + XA + ", " + YA + ", " + YB + ".</li></ul>" +
        "<p>Đây là <strong>hệ lực phẳng bất kỳ</strong>: các lực và ngẫu lực nằm trong cùng một mặt phẳng. " +
        "Sơ đồ tĩnh sau khi giải phóng liên kết ở hình phía trên.</p>"
    });

    /* ----- Giai đoạn 2: LẬP VÀ GIẢI PHƯƠNG TRÌNH ----- */
    var firstSolveStep = steps.length;

    // Đếm ẩn
    steps.push({
      title: "Đếm số ẩn",
      body: "<p>Có 3 ẩn: " + XA + ", " + YA + ", " + YB + ". Hệ lực phẳng có 3 phương trình cân bằng " +
        "(ΣX = 0, ΣY = 0, Σm<sub>A</sub> = 0) → đủ để tìm cả 3 ẩn.</p>"
    });

    // ΣX
    steps.push({
      title: "Viết ΣX = 0",
      body: "<p>Theo phương ngang chỉ có " + XA + ". Lực P thẳng đứng nên không có thành phần ngang; " +
        "ngẫu lực " + M0 + " không xuất hiện trong phương trình hình chiếu vì tổng hình chiếu của ngẫu lực bằng 0.</p>" +
        "<p class=\"eq-line\">ΣX = 0: " + XA + " = 0 → <strong>" + XA + " = 0</strong></p>"
    });

    // ΣY (chưa giải ngay được)
    steps.push({
      title: "Viết ΣY = 0",
      body: "<p>Theo phương thẳng đứng có " + YA + ", " + YB + " (hướng lên: dấu +)" +
        (hasP ? " và P (hướng " + (d.Pdown ? "xuống: dấu −" : "lên: dấu +") + ")" : "") + ".</p>" +
        "<p class=\"eq-line\">ΣY = 0: " + joinTerms(fySym) + " = 0 ⇔ " + joinTerms(fyNum) + " = 0</p>" +
        "<p>Phương trình này còn <strong>2 ẩn</strong> (" + YA + " và " + YB + ") nên chưa giải ngay được. " +
        "Ta dùng phương trình mômen để tìm " + YB + " trước.</p>"
    });

    // ΣmA
    var maItems = [
      "<li>" + XA + " và " + YA + " đi qua A → cánh tay đòn bằng 0 → mômen bằng 0.</li>",
      "<li>" + YB + ": cánh tay đòn L = " + L + " m; hướng lên và nằm bên phải A → làm dầm quay ngược chiều kim đồng hồ → dấu (+): <strong>+ " + YB + "·" + L + "</strong>.</li>"
    ];
    if (hasP) {
      maItems.push(d.a < EPS
        ? "<li>P: đặt ngay tại A → cánh tay đòn a = 0 → mômen bằng 0.</li>"
        : "<li>P: cánh tay đòn a = " + fmt(d.a) + " m; hướng " + (d.Pdown ? "xuống" : "lên") + " và nằm bên phải A → quay " +
          (d.Pdown ? "cùng chiều kim đồng hồ → dấu (−)" : "ngược chiều kim đồng hồ → dấu (+)") +
          ": <strong>" + (d.Pdown ? "− " : "+ ") + Pv + "·" + fmt(d.a) + "</strong>.</li>");
    }
    if (hasM) {
      maItems.push("<li>" + M0 + ": là mômen tập trung nên cộng trực tiếp, <em>không</em> nhân với cánh tay đòn và không phụ thuộc vị trí b. " +
        "Quay " + (d.m0ccw ? "ngược chiều kim đồng hồ → dấu (+)" : "cùng chiều kim đồng hồ → dấu (−)") +
        ": <strong>" + (d.m0ccw ? "+ " : "− ") + mv + "</strong>.</li>");
    }
    steps.push({
      title: "Viết Σm<sub>A</sub> = 0 để tìm " + YB,
      body: "<p>Lấy mômen tại A vì " + XA + " và " + YA + " đi qua A, nên phương trình chỉ còn một ẩn là " + YB + ".</p>" +
        "<ul>" + maItems.join("") + "</ul>" +
        "<p class=\"eq-line\">Σm<sub>A</sub> = 0: " + joinTerms(maNum) + " = 0</p>" +
        "<p class=\"eq-line\">Chuyển vế: " + YB + "·" + L + " = " + joinTerms(flip(maOtherNum)) +
        (hasP || maOtherNum.length > 1 ? " = " + fmt(rhsYB) : "") + "</p>" +
        "<p class=\"eq-line\">→ " + YB + " = " + paren(rhsYB) + " / " + L + " = <strong>" + fmt(r.YB) + " kN</strong></p>"
    });

    // Thay vào ΣY
    var yaSym;
    var yaExpr;
    if (hasP) {
      yaSym = (d.Pdown ? "P" : "−P") + " − " + YB;
      yaExpr = (d.Pdown ? Pv : "−" + Pv) + " − " + paren(r.YB);
    } else {
      yaSym = "−" + YB;
      yaExpr = "−" + paren(r.YB);
    }
    steps.push({
      title: "Thay " + YB + " vào ΣY = 0 để tìm " + YA,
      body: "<p class=\"eq-line\">Từ " + joinTerms(fySym) + " = 0 → " + YA + " = " + yaSym + "</p>" +
        "<p class=\"eq-line\">" + YA + " = " + yaExpr +
        " = <strong>" + fmt(r.YA) + " kN</strong></p>"
    });

    // Kiểm tra bằng ΣmB = 0
    var mbTerms = [{ sign: -1, text: paren(r.YA) + "·" + L }];
    if (hasP && Math.abs(d.L - d.a) > EPS) {
      mbTerms.push({ sign: d.Pdown ? 1 : -1, text: Pv + "·" + fmt(d.L - d.a) });
    }
    if (hasM) mbTerms.push({ sign: mSign, text: mv });
    var ok = Math.abs(r.checkMB) < 1e-6 * Math.max(1, d.P * d.L, d.m0);
    // Tổng tính bằng đúng các số đang in (YA đã làm tròn 3 chữ số): sinh viên bấm máy sẽ ra số này
    var shown = -rnd3(r.YA) * d.L + (hasP ? r.FyP * (d.a - d.L) : 0) + (hasM ? r.mS : 0);
    var exact = Math.abs(shown) < 1e-9;
    var frac = exact ? null : toFrac(r.YA);
    var checkLine = "<p class=\"eq-line\">Σm<sub>B</sub> = " + joinTerms(mbTerms) + " = " +
      (!ok ? fmt(r.checkMB) + " ✘" : exact ? "0 ✔" : fmt(shown) + " ≈ 0 ✔") + "</p>";
    var checkNote = !ok ? "Kết quả khác 0 → cần xem lại các bước."
      : exact ? "Kết quả bằng 0 → lời giải đúng."
      : "Kết quả gần bằng 0, chỉ lệch một chút vì " + YA + " đã làm tròn → lời giải đúng." +
        (frac ? " Nếu giữ phân số " + YA + " = " + frac + " kN thì tổng đúng bằng 0." : "");
    steps.push({
      title: "Kiểm tra lại bằng Σm<sub>B</sub> = 0",
      body: "<p>Lấy mômen tại B (" + YB + " đi qua B nên mômen bằng 0). " + YA + " nằm bên trái B, cánh tay đòn L = " + L + " m" +
        (hasP ? "; P có cánh tay đòn L − a = " + fmt(d.L - d.a) + " m" : "") + ".</p>" +
        checkLine + "<p>" + checkNote + "</p>"
    });

    // Kết luận
    steps.push({
      title: "Kết luận",
      body: "<ul class=\"result-list\">" +
        "<li><strong>" + XA + " = 0</strong></li>" +
        "<li><strong>" + YA + " = " + fmt(r.YA) + " kN</strong> – " +
          direction(r.YA, "dương → hướng lên, đúng chiều giả định.", "âm → chiều thực hướng xuống, ngược chiều giả định.") + "</li>" +
        "<li><strong>" + YB + " = " + fmt(r.YB) + " kN</strong> – " +
          direction(r.YB, "dương → hướng lên, đúng chiều giả định.", "âm → chiều thực hướng xuống, ngược chiều giả định.") + "</li>" +
        "</ul>"
    });

    return { equations: equations, steps: steps, firstSolveStep: firstSolveStep };
  }

  /* ===== Điều khiển giao diện ===== */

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
    var fieldNames = ["L", "supA", "supB", "P", "a", "m0", "b"];

    var current = null; // { data, result }
    var shownSteps = 0;

    function setMessage(text, kind) {
      message.textContent = text;
      message.className = "form-message" + (kind ? " is-" + kind : "");
    }

    function showErrors(errors) {
      fieldNames.forEach(function (name) {
        var input = form.elements[name];
        var box = document.getElementById("err-" + name);
        var msg = errors && errors[name];
        box.textContent = msg || "";
        if (msg) input.setAttribute("aria-invalid", "true");
        else input.removeAttribute("aria-invalid");
      });
    }

    function setReleased(on) {
      svg.classList.toggle("released", on);
      releaseBtn.setAttribute("aria-pressed", String(on));
      releaseBtn.textContent = on ? "Lắp lại liên kết" : "Giải phóng liên kết";
      title.textContent = on ? "Sơ đồ tĩnh của dầm AB sau khi giải phóng liên kết" : "Sơ đồ tĩnh";
      svg.setAttribute("aria-label", on
        ? "Sơ đồ tĩnh sau khi giải phóng liên kết: dầm AB chịu tải trọng và các phản lực X_A, Y_A, Y_B"
        : "Sơ đồ tĩnh của dầm AB với gối cố định tại A và gối di động tại B");
      solution.hidden = !on;
      if (on) renderSolution();
    }

    function updateStepButtons() {
      var items = stepList.children;
      for (var i = 0; i < items.length; i++) items[i].hidden = i >= shownSteps;
      var done = shownSteps >= items.length;
      nextBtn.disabled = done;
      allBtn.disabled = done;
      nextBtn.textContent = done ? "Đã xem hết các bước" : "Xem bước tiếp theo (" + (shownSteps + 1) + "/" + items.length + ")";
    }

    function renderSolution() {
      var sol = buildSolution(current.data, current.result);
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
      updateStepButtons();
    }

    function markStale() {
      if (!current) return;
      current = null;
      setReleased(false);
      releaseBtn.disabled = true;
      svg.classList.add("is-stale");
      stale.hidden = false;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = validate(readForm(form));
      showErrors(v.errors);

      if (v.errors) {
        setMessage("Dữ liệu chưa hợp lệ. Hãy sửa các ô có thông báo màu đỏ.", "error");
        var first = fieldNames.filter(function (n) { return v.errors[n]; })[0];
        if (first) form.elements[first].focus();
        return;
      }

      current = { data: v.data, result: solve(v.data) };
      draw(svg, v.data);
      svg.classList.remove("is-stale");
      placeholder.hidden = true;
      stale.hidden = true;
      releaseBtn.disabled = false;
      setReleased(false);

      // Trên điện thoại hình nằm dưới form: cuộn tới hình nếu đang khuất
      var box = svg.getBoundingClientRect();
      if (box.top < 0 || box.bottom > window.innerHeight) {
        svg.parentNode.scrollIntoView({ behavior: "smooth", block: "start" });
      }

      if (v.data.P === 0 && v.data.m0 === 0) {
        setMessage("Dầm không chịu tải trọng nào, nên mọi phản lực đều bằng 0.", "info");
      } else {
        setMessage("Đã vẽ sơ đồ. Bấm “Giải phóng liên kết” để tiếp tục.", "ok");
      }
    });

    form.addEventListener("input", markStale);
    form.addEventListener("change", markStale);

    releaseBtn.addEventListener("click", function () {
      if (!current) return;
      setReleased(!svg.classList.contains("released"));
    });

    nextBtn.addEventListener("click", function () {
      shownSteps += 1;
      updateStepButtons();
    });

    allBtn.addEventListener("click", function () {
      shownSteps = stepList.children.length;
      updateStepButtons();
    });

    // Điền số liệu vào form rồi vẽ sơ đồ (như bấm "Vẽ sơ đồ")
    function loadData(values) {
      Object.keys(values).forEach(function (k) {
        form.elements[k].value = values[k];
      });
      if (form.requestSubmit) form.requestSubmit();
      else form.querySelector("[type=submit]").click();
    }

    exampleBtn.addEventListener("click", function () {
      loadData(EXAMPLE);
    });

    // Nút "Giải tiếp ví dụ này →": nhập ví dụ mẫu vào công cụ, vẽ sơ đồ, giải phóng liên kết.
    // Việc cuộn tới hình của công cụ do lệnh "Vẽ sơ đồ" đảm nhận (như khi bấm nút Vẽ sơ đồ).
    var continueBtn = document.getElementById("btn-continue-example");
    if (continueBtn) {
      continueBtn.addEventListener("click", function () {
        loadData(GUIDED);
        if (current) setReleased(true);
      });
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
