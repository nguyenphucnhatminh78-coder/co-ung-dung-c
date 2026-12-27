/* Cơ ứng dụng C – Kiểu vẽ chung cho các hình do JavaScript vẽ (giống hình TikZ trong tập bài giảng)
 * - typeset(svg): đổi chữ trên hình sang kiểu chữ toán của LaTeX (KaTeX_Math nghiêng cho tên biến, tên điểm;
 *   KaTeX_Main đứng cho số, đơn vị, dấu; chữ tiếng Việt giữ font của trang). Chỉ đổi cách hiển thị,
 *   nội dung chữ (textContent) giữ nguyên.
 * - measure(str, px): đo bề rộng chữ theo đúng cách typeset hiển thị (dùng cho thuật toán xếp nhãn).
 * - pin / roller / wall / floor / ceiling / momArc / torque: vẽ liên kết, mômen theo các macro \pinsup, \rollsup,
 *   \wallleft, \wallright, \floorhatch, \ceiling, \momcw, \momccw, \torque của tập bài giảng.
 * Các mũi tên (marker), nền gạch chéo và màu tô bóng thanh/trục được định nghĩa trong <svg class="svg-defs"> của từng trang.
 */
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var MATH = "KaTeX_Math, \"Latin Modern Math\", \"Times New Roman\", serif";
  var MAIN = "KaTeX_Main, \"Latin Modern Roman\", \"Times New Roman\", serif";
  var SANS = "\"Be Vietnam Pro\", \"Inter Ky Hieu\", system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif";
  var SANS_K = 0.86;   // chữ tiếng Việt nhỏ hơn chữ toán một chút (như \small cạnh công thức)
  var SUB_K = 0.72;    // cỡ chỉ số dưới
  var SUB_DY = 0.3;    // độ hạ chỉ số dưới (theo cỡ chữ chính)

  // Đơn vị và chữ đứng (không nghiêng)
  var UPRIGHT = { kN: 1, cm: 1, mm: 1, MPa: 1, kPa: 1, GPa: 1, Pa: 1, kW: 1, rad: 1, max: 1, min: 1, const: 1, vg: 1, ph: 1, kNm: 1 };
  var ONE_UNIT = { m: 1, N: 1 };
  var GREEK_UP = { "Δ": 1, "Σ": 1, "Φ": 1 };

  /* ----- Tách chữ thành các đoạn cùng kiểu ----- */
  function isWord(s) { return /^\p{L}+$/u.test(s); }
  function isAscii(s) { return /^[A-Za-z]+$/.test(s); }

  function tokens(str) {
    return String(str).match(/\p{L}+|\d+(?:[.,]\d+)*|[\u2080-\u2089]+|\s+|[\s\S]/gu) || [];
  }

  // Trả về [{ t: chuỗi, k: "m" | "n" | "v", sub: bool }]
  function runs(str) {
    var tk = tokens(str);
    var out = [];
    var kinds = tk.map(function () { return null; });
    var subs = tk.map(function () { return false; });
    var parts = [];   // các mảnh đã tách nhỏ (tên biến có chỉ số: "Nz" → "N" + chỉ số "z")
    function prevSig(i) { for (var j = i - 1; j >= 0; j--) if (!/^\s+$/.test(tk[j])) return j; return -1; }
    function nextSig(i) { for (var j = i + 1; j < tk.length; j++) if (!/^\s+$/.test(tk[j])) return j; return -1; }
    function isNum(s) { return /^\d/.test(s); }
    function isUnitTok(j) {
      if (j < 0) return false;
      var s = tk[j];
      return UPRIGHT[s] || (ONE_UNIT[s] && kinds[j] === "n");
    }
    tk.forEach(function (s, i) {
      if (/^\s+$/.test(s)) { kinds[i] = "sp"; return; }
      // Chữ số chỉ số dưới viết sẵn (₁₂₃): vẽ thành chỉ số dưới thật bằng chữ số thường
      if (/^[\u2080-\u2089]+$/.test(s)) {
        tk[i] = s.replace(/[\u2080-\u2089]/g, function (c) { return String(c.charCodeAt(0) - 0x2080); });
        kinds[i] = "n"; subs[i] = true;
        return;
      }
      if (isNum(s)) {
        // Chữ số dính liền ngay sau một tên biến một chữ cái: chỉ số dưới (P1 → P₁)
        if (i > 0 && kinds[i - 1] === "m" && tk[i - 1].length === 1 && isAscii(tk[i - 1])) { kinds[i] = "n"; subs[i] = true; }
        else kinds[i] = "n";
        return;
      }
      if (isWord(s)) {
        var p = prevSig(i);
        if (isAscii(s)) {
          if (UPRIGHT[s]) { kinds[i] = "n"; return; }
          if (s.length === 1) {
            var unitCtx = p >= 0 && (isNum(tk[p]) && p === i - 2 || (tk[p] === "·" || tk[p] === "/") && isUnitTok(prevSig(p)));
            kinds[i] = ONE_UNIT[s] && unitCtx ? "n" : "m";
            return;
          }
          if (/^[A-Z][xyz]$/.test(s) || /^[XYMNQRSm][A-L]$/.test(s)) { kinds[i] = "msub"; return; }
          if (/^[A-Z]{2,3}$/.test(s)) { kinds[i] = "m"; return; }
          kinds[i] = "v";
          return;
        }
        if (s.length === 1 && /[α-ω]/.test(s)) { kinds[i] = "m"; return; }
        if (GREEK_UP[s]) { kinds[i] = "n"; return; }
        kinds[i] = "v";
        return;
      }
      kinds[i] = s === "·" ? "d" : "o";
    });
    // Dấu câu, kí hiệu: chữ toán đứng, trừ khi nằm giữa hai chữ tiếng Việt
    tk.forEach(function (s, i) {
      if (kinds[i] !== "o") return;
      var p = prevSig(i);
      var n = nextSig(i);
      var pv = p < 0 || kinds[p] === "v";
      var nv = n < 0 || kinds[n] === "v";
      kinds[i] = pv && nv && (p >= 0 || n >= 0) && /[:,.;!?…"“”]/.test(s) ? "v" : "n";
    });
    tk.forEach(function (s, i) {
      var k = kinds[i];
      if (k === "msub") { parts.push({ t: s.charAt(0), k: "m" }); parts.push({ t: s.slice(1), k: "m", sub: true }); return; }
      if (k === "sp") {
        // Khoảng trắng đi theo đoạn đứng trước (nếu có)
        var last = parts[parts.length - 1];
        var nk = null;
        for (var j = i + 1; j < tk.length; j++) if (kinds[j] !== "sp") { nk = kinds[j]; break; }
        parts.push({ t: s, k: last && !last.sub ? last.k : (nk === "v" ? "v" : "n") });
        return;
      }
      parts.push({ t: s, k: k, sub: subs[i] });
    });
    parts.forEach(function (pt) {
      var last = out[out.length - 1];
      if (last && last.k === pt.k && !!last.sub === !!pt.sub) last.t += pt.t;
      else out.push({ t: pt.t, k: pt.k, sub: !!pt.sub });
    });
    return out;
  }

  /* ----- Đo bề rộng ----- */
  var ctx = null;
  function fontOf(k, px, kv) {
    if (k === "m") return "italic 400 " + px + "px " + MATH;
    if (k === "v") return "400 " + (px * (kv || SANS_K)) + "px " + SANS;
    if (k === "d") return "400 " + px + "px " + SANS;
    return "400 " + px + "px " + MAIN;
  }
  // kv: tỉ lệ cỡ chữ tiếng Việt so với chữ toán (mặc định SANS_K); hình hẹp trên điện thoại (.is-narrow) dùng 1 vì CSS đặt tz-v = 1em
  function measure(str, px, kv) {
    if (typeof document === "undefined") return String(str).length * px * 0.5;
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    return runs(str).reduce(function (w, r) {
      ctx.font = fontOf(r.k, r.sub ? px * SUB_K : px, kv);
      return w + ctx.measureText(r.t).width;
    }, 0);
  }
  // Đọc cỡ chữ (px) từ chuỗi font kiểu "600 13px ..." hoặc từ số
  function pxOf(font) {
    if (typeof font === "number") return font;
    var m = /(\d+(?:\.\d+)?)px/.exec(String(font));
    return m ? Number(m[1]) : 14;
  }

  /* ----- Đổi chữ trên hình ----- */
  var CLS = { m: "tz-m", n: "tz-n", v: "tz-v", d: "tz-d" };
  function isSubLeaf(node) {
    var c = node.getAttribute && node.getAttribute("class") || "";
    return /(^|\s)(sub|nz-sub)(\s|$)/.test(c);
  }
  function leaves(textEl) {
    var out = [];
    (function walk(n) {
      var kids = Array.prototype.slice.call(n.childNodes);
      var hasEl = kids.some(function (k) { return k.nodeType === 1; });
      if (!hasEl) { if (n.textContent) out.push(n); return; }
      kids.forEach(function (k) {
        if (k.nodeType === 1) walk(k);
        else if (k.nodeType === 3 && k.nodeValue) {
          // chữ trực tiếp xen giữa các tspan: bọc lại thành tspan
          var w = document.createElementNS(NS, "tspan");
          n.insertBefore(w, k);
          w.appendChild(k);
          out.push(w);
        }
      });
    })(textEl);
    return out;
  }
  function typesetText(t, fsKnown) {
    if (t.getAttribute("data-tz")) return;
    // Sửa 24/12 (việc 4): cỡ chữ đọc trước khi sửa nhãn (typeset đọc hết một lượt), tránh bắt trình duyệt tính lại kiểu chữ sau mỗi nhãn
    var fs = fsKnown || parseFloat(window.getComputedStyle(t).fontSize) || 14;
    t.setAttribute("data-tz", "1");
    var cls = t.getAttribute("class") || "";
    t.setAttribute("class", (cls ? cls + " " : "") + "tz");
    var drop = Math.round(fs * SUB_DY * 10) / 10;
    var pending = 0;   // độ nâng lại sau chỉ số dưới, áp cho kí tự kế tiếp
    leaves(t).forEach(function (leaf) {
      var str = leaf.textContent;
      if (leaf !== t && isSubLeaf(leaf)) {
        // chỉ số dưới có sẵn (đã có dy riêng)
        leaf.setAttribute("class", (leaf.getAttribute("class") || "") + " " + (/^[A-Za-z]+$/.test(str) ? "tz-m" : "tz-n"));
        return;
      }
      var rs = runs(str);
      var ownDy = leaf !== t && leaf.getAttribute("dy") !== null ? parseFloat(leaf.getAttribute("dy")) || 0 : 0;
      while (leaf.firstChild) leaf.removeChild(leaf.firstChild);
      rs.forEach(function (r, i) {
        var sp = document.createElementNS(NS, "tspan");
        sp.setAttribute("class", CLS[r.k] + (r.sub ? " tz-s" : ""));
        var dy = 0;
        if (i === 0) dy += ownDy;
        if (r.sub) dy += drop;
        dy -= pending;
        pending = r.sub ? drop : 0;
        if (Math.abs(dy) > 1e-6 || (i === 0 && ownDy)) sp.setAttribute("dy", String(Math.round(dy * 10) / 10));
        sp.textContent = r.t;
        leaf.appendChild(sp);
      });
      if (leaf !== t && ownDy && rs.length) leaf.removeAttribute("dy");
    });
  }
  function typeset(svg) {
    if (!svg || typeof document === "undefined") return;
    var texts = Array.prototype.filter.call(svg.querySelectorAll("text"), function (t) { return !t.getAttribute("data-tz"); });
    var sizes = texts.map(function (t) { return parseFloat(window.getComputedStyle(t).fontSize) || 14; });
    texts.forEach(function (t, i) { typesetText(t, sizes[i]); });
    declutter(svg);
  }

  /* ----- Liên kết và mômen theo tập bài giảng (đơn vị: s = số px cho 1 cm của hình TikZ) ----- */
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }
  function f(x) { return Math.round(x * 100) / 100; }
  // Mặt nền có gạch chéo phía dưới đường y (x1 → x2)
  function floor(parent, x1, y, x2, s) {
    var g = el("g", { "class": "tz-support" }, parent);
    el("rect", { x: f(x1), y: f(y), width: f(x2 - x1), height: f(0.16 * s), fill: "url(#hatch)", "class": "tz-hatch" }, g);
    el("line", { x1: f(x1), y1: f(y), x2: f(x2), y2: f(y), "class": "tz-ground" }, g);
    return g;
  }
  // Trần (ngàm của thanh treo đứng, \ceiling): gạch chéo phía trên đường y (x1 → x2)
  function ceiling(parent, x1, y, x2, s) {
    var g = el("g", { "class": "tz-support" }, parent);
    el("rect", { x: f(x1), y: f(y - 0.18 * s), width: f(x2 - x1), height: f(0.18 * s), fill: "url(#hatch)", "class": "tz-hatch" }, g);
    el("line", { x1: f(x1), y1: f(y), x2: f(x2), y2: f(y), "class": "tz-ground" }, g);
    return g;
  }
  // Gối cố định, đỉnh tam giác tại (x, y)
  function pin(parent, x, y, s) {
    var g = el("g", { "class": "tz-support" }, parent);
    el("rect", { x: f(x - 0.35 * s), y: f(y + 0.35 * s), width: f(0.7 * s), height: f(0.15 * s), fill: "url(#hatch)", "class": "tz-hatch" }, g);
    el("path", { d: "M" + f(x) + " " + f(y) + "L" + f(x - 0.22 * s) + " " + f(y + 0.35 * s) + "L" + f(x + 0.22 * s) + " " + f(y + 0.35 * s) + "Z", "class": "tz-sup" }, g);
    el("line", { x1: f(x - 0.35 * s), y1: f(y + 0.35 * s), x2: f(x + 0.35 * s), y2: f(y + 0.35 * s), "class": "tz-ground" }, g);
    el("circle", { cx: f(x), cy: f(y), r: f(Math.max(2, 0.05 * s)), "class": "tz-hinge" }, g);
    return g;
  }
  // Gối di động, đỉnh tam giác tại (x, y)
  function roller(parent, x, y, s) {
    var g = el("g", { "class": "tz-support" }, parent);
    el("rect", { x: f(x - 0.35 * s), y: f(y + 0.44 * s), width: f(0.7 * s), height: f(0.16 * s), fill: "url(#hatch)", "class": "tz-hatch" }, g);
    el("path", { d: "M" + f(x) + " " + f(y) + "L" + f(x - 0.22 * s) + " " + f(y + 0.3 * s) + "L" + f(x + 0.22 * s) + " " + f(y + 0.3 * s) + "Z", "class": "tz-sup" }, g);
    el("circle", { cx: f(x - 0.12 * s), cy: f(y + 0.37 * s), r: f(0.07 * s), "class": "tz-roll" }, g);
    el("circle", { cx: f(x + 0.12 * s), cy: f(y + 0.37 * s), r: f(0.07 * s), "class": "tz-roll" }, g);
    el("line", { x1: f(x - 0.35 * s), y1: f(y + 0.44 * s), x2: f(x + 0.35 * s), y2: f(y + 0.44 * s), "class": "tz-ground" }, g);
    el("circle", { cx: f(x), cy: f(y), r: f(Math.max(2, 0.05 * s)), "class": "tz-hinge" }, g);
    return g;
  }
  // Ngàm (tường đứng) tại x, từ y1 đến y2; side = "left": gạch chéo bên trái đường x, "right": bên phải
  function wall(parent, x, y1, y2, side, s) {
    var g = el("g", { "class": "tz-support" }, parent);
    var w = 0.18 * s;
    el("rect", { x: f(side === "left" ? x - w : x), y: f(y1), width: f(w), height: f(y2 - y1), fill: "url(#hatch)", "class": "tz-hatch" }, g);
    el("line", { x1: f(x), y1: f(y1), x2: f(x), y2: f(y2), "class": "tz-wall" }, g);
    return g;
  }
  /* Mômen tập trung trong mặt phẳng tại (cx, cy), bán kính R: cw = cùng chiều kim đồng hồ (\momcw), ngược lại \momccw.
   * Trả về chuỗi d của cung (đầu mũi tên đặt bằng marker-end). */
  function momArcD(cx, cy, R, cw) {
    function P(a) { var r = a * Math.PI / 180; return f(cx + R * Math.cos(r)) + " " + f(cy - R * Math.sin(r)); }
    return cw ? "M" + P(150) + " A" + f(R) + " " + f(R) + " 0 1 1 " + P(-60)
      : "M" + P(30) + " A" + f(R) + " " + f(R) + " 0 1 0 " + P(240);
  }
  /* Mômen tập trung kiểu tập bài giảng: nửa vòng tròn tâm tại điểm đặt, hai đầu chạm dầm
   * (\draw[mom] (x-0.38,0.05) arc[start angle=170,end angle=10,radius=0.38]).
   * side: "up" (trên dầm), "down" (dưới dầm), "right"/"left" (nửa vòng bên phải/trái, dùng ở ngàm).
   * cw = cùng chiều kim đồng hồ. Đầu mũi tên đặt bằng marker-end. */
  function momSemiD(cx, cy, R, cw, side) {
    function P(a) { var r = a * Math.PI / 180; return f(cx + R * Math.cos(r)) + " " + f(cy - R * Math.sin(r)); }
    var ends = { up: [170, 10], down: [-10, -170], right: [80, -80], left: [260, 100] }[side || "up"];
    var a0 = cw ? ends[0] : ends[1], a1 = cw ? ends[1] : ends[0];
    return "M" + P(a0) + " A" + f(R) + " " + f(R) + " 0 0 " + (cw ? 1 : 0) + " " + P(a1);
  }
  /* Vòng mômen xoắn quanh trục nằm ngang (\torque): elip bán trục a (ngang), b (đứng), tâm (x, y).
   * dir = 1: mặt trước đi LÊN (đầu mũi tên phía trên); -1: mặt trước đi XUỐNG (đầu mũi tên phía dưới).
   * Trả về { back: d (nét đứt phía sau), front: d (cung có mũi tên) }. */
  function torqueD(x, y, a, b, dir) {
    function P(t) { var r = t * Math.PI / 180; return f(x + a * Math.cos(r)) + " " + f(y - b * Math.sin(r)); }
    var back = "M" + P(115) + " A" + f(a) + " " + f(b) + " 0 0 0 " + P(245);
    var front = dir > 0 ? "M" + P(-65) + " A" + f(a) + " " + f(b) + " 0 0 0 " + P(50)
      : "M" + P(65) + " A" + f(a) + " " + f(b) + " 0 0 1 " + P(-50);
    return { back: back, front: front };
  }

  // Nạp trước font chữ toán để phép đo bề rộng đúng ngay lần vẽ đầu
  if (typeof document !== "undefined" && document.fonts && document.fonts.load) {
    ["italic 14px KaTeX_Math", "14px KaTeX_Main"].forEach(function (fnt) { document.fonts.load(fnt).catch(function () {}); });
  }

  // Hình vẽ sẵn trong HTML (hình từng bước của Tĩnh học): đổi kiểu chữ khi trang tải xong
  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", function () {
      Array.prototype.forEach.call(document.querySelectorAll("svg.fbd"), typeset);
    });
  }

  /* Xếp chữ của một chuỗi đường kích thước (dùng chung cho Tĩnh học, Uốn).
   * segs: [{ a, b, w }] tọa độ px hai đầu đoạn và bề rộng chữ; exts: [{ x, low }] đường gióng
   * (low = đường gióng kéo xuống qua cả hàng chữ dưới đường kích thước); W: bề rộng hình.
   * Trả về cho từng đoạn { x, anchor, row (0: trên đường, 1: dưới đường), out (đoạn ngắn: mũi tên đặt ngoài) }.
   * Quy tắc như bản vẽ kỹ thuật: chữ nằm giữa đoạn nếu đủ chỗ; đoạn ngắn thì mũi tên ra ngoài, chữ đặt cạnh
   * đầu mũi tên bên ngoài hoặc xuống hàng dưới; chữ không chồng chữ và không bị đường gióng cắt qua. */
  function dimLayout(segs, exts, W) {
    var STUB = 12, GAP = 3;
    var occ = [[], []];
    var res = new Array(segs.length);
    var order = segs.map(function (s, i) { return i; }).sort(function (i, j) {
      return (segs[j].b - segs[j].a) - (segs[i].b - segs[i].a) || i - j;
    });
    function boxOf(x, anchor, w) {
      var x0 = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
      return { x0: x0, x1: x0 + w };
    }
    function cost(bx, row, own) {
      var c = 0;
      if (bx.x0 < 2 || bx.x1 > W - 2) c += 1000;
      occ[row].forEach(function (o) {
        var ov = Math.min(o.x1, bx.x1 + GAP) - Math.max(o.x0, bx.x0 - GAP);
        if (ov > 0) c += 10 + ov;
      });
      exts.forEach(function (e) {
        if (own.indexOf(e.x) >= 0 && row === 0) return;
        if ((row === 0 || e.low) && e.x > bx.x0 - 2 && e.x < bx.x1 + 2) c += 5;
      });
      return c;
    }
    order.forEach(function (i) {
      var sg = segs[i];
      var span = sg.b - sg.a;
      var mid = (sg.a + sg.b) / 2;
      var out = span < 16;
      var fits = span >= sg.w + 6;
      var oa = out ? STUB + 2 : 3;
      var cands = [[mid, "middle", 0]];
      if (!fits) cands.push([sg.b + oa, "start", 0], [sg.a - oa, "end", 0], [mid, "middle", 1],
        [sg.b + oa, "start", 1], [sg.a - oa, "end", 1]);
      else cands.push([mid, "middle", 1]);
      var best = null;
      var bestC = Infinity;
      cands.forEach(function (c) {
        var bx = boxOf(c[0], c[1], sg.w);
        // chữ giữa đoạn mà đoạn quá hẹp: hai đường gióng của đoạn cắt qua chữ
        var own = fits || c[1] !== "middle" ? [sg.a, sg.b] : [];
        var k = cost(bx, c[2], own);
        if (k < bestC - 1e-9) { bestC = k; best = c; }
      });
      var pb = boxOf(best[0], best[1], sg.w);
      occ[best[2]].push(pb);
      res[i] = { x: best[0], anchor: best[1], row: best[2], out: out };
    });
    return res;
  }

  /* Bộ xếp nhãn chung: vật cản là các khung chữ nhật (gối, mũi tên, cung mômen, dải q, chữ đã đặt).
   * put(cands, w): cands = [[x, yChân chữ, canh lề]]; chọn chỗ đầu tiên không chạm vật cản và nằm trong hình;
   * không có thì chọn chỗ chỉ vắt qua nét mảnh (line), rồi chỗ chồng ít nhất. Khung chữ: y − 12 … y + 4. */
  function placer(W, H) {
    var boxes = [];
    function boxOf(c, w) {
      var x0 = c[2] === "start" ? c[0] : c[2] === "end" ? c[0] - w : c[0] - w / 2;
      return { x0: x0, x1: x0 + w, y0: c[1] - 12, y1: c[1] + 4 };
    }
    function hits(b, o) { return o.x0 < b.x1 + 1 && o.x1 > b.x0 - 1 && o.y0 < b.y1 && o.y1 > b.y0; }
    function inside(b) { return b.x0 >= 2 && b.x1 <= W - 2 && b.y0 >= 1 && (!H || b.y1 <= H - 1); }
    function cost(b) {
      var c = inside(b) ? 0 : 1e6;
      boxes.forEach(function (o) {
        var ix = Math.min(o.x1, b.x1) - Math.max(o.x0, b.x0), iy = Math.min(o.y1, b.y1) - Math.max(o.y0, b.y0);
        if (ix > 0 && iy > 0) c += o.line ? 1 : 20 + ix * iy;
      });
      return c;
    }
    return {
      block: function (x0, y0, x1, y1, line) {
        boxes.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: Math.min(y0, y1), y1: Math.max(y0, y1), line: !!line });
      },
      put: function (cands, w) {
        var best = null, bestC = Infinity;
        for (var i = 0; i < cands.length; i++) {
          var c = cost(boxOf(cands[i], w));
          if (c < bestC) { bestC = c; best = cands[i]; }
          if (c === 0) break;
        }
        boxes.push(boxOf(best, w));
        return best;
      }
    };
  }

  /* ----- Rà soát độc lập 24/12 (A3): dàn nhãn sau khi vẽ (Uốn, Tĩnh học) -----
   * Đo hộp bao thật của từng nhãn chữ (sau khi đã đổi sang chữ kiểu toán), nhãn nào chồng lên nhãn đã đặt hoặc lòi khỏi bề ngang hình
   * thì dời nhẹ (xếp so le theo chiều cao trước, rồi sang ngang), chỉ dời bằng transform nên vị trí tính toán không đổi.
   * Thứ tự giữ chỗ: tên biểu đồ, tên điểm → phản lực → tải trọng → kích thước → trị số trên biểu đồ, dấu.
   * Sau cùng nới khung hình (viewBox) theo chiều cao để không nhãn nào bị cắt ở mép trên, mép dưới. */
  var RANK = [
    [/\buon-dtitle\b/, 0],
    [/\buon-pt\b|^lbl( tz)?$/, 0.5],     // tên điểm: giữ chỗ trước, chỉ dời khi hai điểm quá gần nhau
    [/uon-lab-r|lbl-red/, 1],
    [/uon-lab-f|uon-lab-q|uon-lab-m|lbl-blue|lbl-green|uon-lab(?!-dim)/, 2],
    [/uon-lab-dim|dim-text/, 3],
    [/uon-val/, 4]
  ];
  function rankOf(t) {
    var c = t.getAttribute("class") || "";
    for (var i = 0; i < RANK.length; i++) if (RANK[i][0].test(c)) return RANK[i][1];
    return 5;
  }
  function declutter(svg) {
    if (!svg || typeof document === "undefined" || !svg.getScreenCTM) return;
    var cls = svg.getAttribute("class") || "";
    if (!/\b(uon-svg|beam-svg)\b/.test(cls)) return;
    var rect = svg.getBoundingClientRect();
    if (!rect.width) { laterDeclutter(svg); return; }
    var vb = (svg.getAttribute("viewBox") || "").split(/[\s,]+/).map(Number);
    if (vb.length !== 4 || vb.some(isNaN)) return;
    // Tĩnh học: nhãn góc và nhãn tải trọng đưa lên lớp trên cùng (mũi tên vẽ sau không đè lên chữ), có nền trắng mờ sau chữ.
    // Chỉ đưa nhãn không nằm trong nhóm có transform hay nhóm ẩn/hiện theo bước (phản lực, gối).
    if (/\bbeam-svg\b/.test(cls)) {
      Array.prototype.forEach.call(svg.querySelectorAll("text.tt-angle-text, text.lbl-blue, text.lbl-green"), function (t) {
        for (var a = t.parentNode; a && a !== svg; a = a.parentNode) {
          if (a.hasAttribute && (a.hasAttribute("transform") || /part-(reaction|support)/.test(a.getAttribute("class") || ""))) return;
        }
        var mk0 = t.previousElementSibling;   // nền che sau nhãn đi cùng chữ (sửa 25/12)
        if (mk0 && mk0.classList && mk0.classList.contains("lbl-mask")) svg.appendChild(mk0);
        svg.appendChild(t);
        if (t.classList.contains("tt-angle-text")) t.classList.add("tz-halo");
      });
    }
    var inv = svg.getScreenCTM().inverse();
    var toUser = function (x, y) { var pt = svg.createSVGPoint(); pt.x = x; pt.y = y; return pt.matrixTransform(inv); };
    var items = Array.prototype.filter.call(svg.querySelectorAll("text"), function (t) { return t.textContent.trim() && !t.hasAttribute("transform"); }).map(function (t, i) {
      var r = t.getBoundingClientRect();
      if (!r.width) return null;
      var a = toUser(r.left, r.top), b = toUser(r.right, r.bottom);
      // Hệ số đổi từ tọa độ của hình (viewBox) sang tọa độ riêng của chữ (để dời đúng bằng transform).
      // Sửa 24/12 chiều: trước đây lấy getCTM() của chữ (gồm cả hệ số thu phóng của khung hình), dời lệch theo hệ số đó.
      var m = t.getCTM && svg.getCTM ? svg.getCTM().inverse().multiply(t.getCTM()) : null;
      return { t: t, i: i, rank: rankOf(t), x1: a.x, y1: a.y, x2: b.x, y2: b.y, sx: m && m.a ? m.a : 1, sy: m && m.d ? m.d : 1 };
    }).filter(Boolean);
    items.sort(function (p, q) { return p.rank - q.rank || p.i - q.i; });
    // Hộp bao của chữ kiểu toán cao hơn nét chữ (chừa chỗ dấu, chỉ số): hai nhãn chạm mép hộp chưa tính là đè.
    // Chỉ coi là đè khi phần chồng lớn hơn 8% diện tích nhãn nhỏ hơn (kiểm thử chặn ở 18%), để không dời nhãn khi không cần.
    var placed = [];
    var hit = function (b) {
      var worst = 0, ab = (b.x2 - b.x1) * (b.y2 - b.y1);
      placed.forEach(function (o) {
        var w = Math.min(b.x2, o.x2) - Math.max(b.x1, o.x1), h = Math.min(b.y2, o.y2) - Math.max(b.y1, o.y1);
        if (w > 0 && h > 0 && w * h > 0.08 * Math.min(ab, (o.x2 - o.x1) * (o.y2 - o.y1))) worst += w * h;
      });
      return worst;
    };
    /* Sửa 24/12 chiều (việc 2): nét vẽ (mũi tên, đường kích thước, đường gióng, đường biểu đồ, đường dẫn) không được đi qua chữ.
     * Dựng các nét thành đoạn thẳng (tọa độ của hình); nhãn tải trọng, phản lực, kích thước, góc đang bị nét đi qua thì dời như
     * khi chồng nhãn, và chỗ mới phải tránh cả nhãn lẫn nét. Hộp chữ bỏ phần đệm trên dưới của dòng (18% mỗi bên). */
    var segs = [];
    Array.prototype.forEach.call(svg.querySelectorAll("line, polyline, polygon, path, rect, circle"), function (e) {
      if (e.closest("text, defs, marker, clipPath, mask, pattern, symbol")) return;
      var cs = window.getComputedStyle(e);
      // (sửa 25/12) phản lực chỉ hiện khi bấm "Giải phóng liên kết" nhưng nhãn dùng chung vị trí: tính cả nét phản lực đang ẩn
      var phanLuc = e.closest && e.closest("[class*='part-reaction']");
      if ((!phanLuc && (cs.display === "none" || cs.visibility === "hidden")) || !cs.stroke || cs.stroke === "none" || !(parseFloat(cs.strokeWidth) > 0) || parseFloat(cs.strokeOpacity) === 0) return;
      var m = e.getCTM ? e.getCTM() : null, mi = svg.getCTM ? svg.getCTM() : null;
      if (!m || !mi) return;
      var M = mi.inverse().multiply(m);
      var T = function (x, y) { var q = svg.createSVGPoint(); q.x = x; q.y = y; q = q.matrixTransform(M); return [q.x, q.y]; };
      var pts = [], tag = e.tagName.toLowerCase(), closed = false;
      try {
        if (tag === "line") pts = [T(e.x1.baseVal.value, e.y1.baseVal.value), T(e.x2.baseVal.value, e.y2.baseVal.value)];
        else if (tag === "polyline" || tag === "polygon") { for (var i = 0; i < e.points.numberOfItems; i++) { var q = e.points.getItem(i); pts.push(T(q.x, q.y)); } closed = tag === "polygon"; }
        else if (tag === "rect") { var x = e.x.baseVal.value, y = e.y.baseVal.value, ww = e.width.baseVal.value, hh = e.height.baseVal.value; pts = [T(x, y), T(x + ww, y), T(x + ww, y + hh), T(x, y + hh)]; closed = true; }
        else if (tag === "circle") { var ccx = e.cx.baseVal.value, ccy = e.cy.baseVal.value, rr = e.r.baseVal.value; if (!(rr > 0)) return; for (var c2 = 0; c2 < 16; c2++) { var an = c2 * Math.PI / 8; pts.push(T(ccx + rr * Math.cos(an), ccy + rr * Math.sin(an))); } closed = true; }   // (sửa 25/12) gối, khớp: vòng tròn cũng là nét
        else { var len = e.getTotalLength(); if (!(len > 0)) return; var n = Math.min(200, Math.max(2, Math.ceil(len / 3))); for (var k = 0; k <= n; k++) { var p2 = e.getPointAtLength(len * k / n); pts.push(T(p2.x, p2.y)); } }
      } catch (er) { return; }
      if (closed && pts.length) pts.push(pts[0]);
      var leader = /leader/.test(e.getAttribute("class") || "");
      for (var j = 0; j + 1 < pts.length; j++) {
        var A = pts[j], B = pts[j + 1];
        if (leader) {
          var dx = B[0] - A[0], dy = B[1] - A[1], L = Math.sqrt(dx * dx + dy * dy); if (L < 5.5) continue;
          if (j === 0) A = [A[0] + dx * 2.5 / L, A[1] + dy * 2.5 / L];
          if (j + 2 === pts.length) B = [B[0] - dx * 2.5 / L, B[1] - dy * 2.5 / L];
        }
        segs.push([A[0], A[1], B[0], B[1], Math.min(A[0], B[0]), Math.max(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[1], B[1]), e]);
      }
    });
    var cat = function (sg, b) {
      var x0 = sg[0], y0 = sg[1], dx = sg[2] - x0, dy = sg[3] - y0, t0 = 0, t1 = 1;
      var pp = [-dx, dx, -dy, dy], qq = [x0 - b.x1, b.x2 - x0, y0 - b.y1, b.y2 - y0];
      for (var i = 0; i < 4; i++) {
        if (pp[i] === 0) { if (qq[i] <= 0) return false; continue; }
        var r = qq[i] / pp[i];
        if (pp[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
      }
      return t1 - t0 > 1e-6;
    };
    var netHit = function (b, boQua, le) {
      // le (26/12): chừa thêm mép cho trị số và dấu biểu đồ Uốn, để nét sát mép chữ (lệch dưới 1 px) không còn chạm chữ
      var hh = b.y2 - b.y1, m = le || 0, sb = { x1: b.x1 - 0.5 - m, x2: b.x2 + 0.5 + m, y1: b.y1 + 0.18 * hh - m, y2: b.y2 - 0.18 * hh + m };   // (25/12) cả mép trái phải của chữ
      // (25/12) loại nhanh theo hộp bao của đoạn trước khi cắt (bước xếp nhãn chạy nhanh hơn trên điện thoại chậm)
      // boQua: đường dẫn của chính nhãn (26/12: đầu đường dẫn được cắt lại theo hộp chữ thật ở bước cuối)
      var n = 0;
      for (var q = 0; q < segs.length; q++) { var sg = segs[q]; if (sg[8] === boQua) continue; if (sg[5] < sb.x1 || sg[4] > sb.x2 || sg[7] < sb.y1 || sg[6] > sb.y2) continue; if (cat(sg, sb)) n++; }
      return n;
    };
    // (26/12) đường dẫn của trị số biểu đồ Uốn (line.uon-leader đứng ngay trước chữ), tọa độ của hình
    var leaderOf = function (t) {
      var mk = t.previousElementSibling;
      if (!mk || !mk.classList || !mk.classList.contains("uon-leader") || !mk.getCTM || !svg.getCTM) return null;
      var M = svg.getCTM().inverse().multiply(mk.getCTM());
      var T = function (x, y) { var q = svg.createSVGPoint(); q.x = x; q.y = y; q = q.matrixTransform(M); return [q.x, q.y]; };
      return { el: mk, M: M, a: T(mk.x1.baseVal.value, mk.y1.baseVal.value), b: T(mk.x2.baseVal.value, mk.y2.baseVal.value) };
    };
    var allBox = items.map(function (o) { return { x1: o.x1, x2: o.x2, y1: o.y1, y2: o.y2 }; });
    // đường dẫn mới (đầu nối dời theo chữ) có đi qua hộp chữ khác không
    var danCat = function (ld, dx, dy, idx) {
      var sg = [ld.a[0], ld.a[1], ld.b[0] + dx, ld.b[1] + dy], n = 0;
      allBox.forEach(function (o, j) {
        if (j === idx) return;
        var hh = o.y2 - o.y1;
        if (cat(sg, { x1: o.x1 - 0.5, x2: o.x2 + 0.5, y1: o.y1 + 0.18 * hh, y2: o.y2 - 0.18 * hh })) n++;
      });
      return n;
    };
    var left = vb[0] + 1, right = vb[0] + vb[2] - 1;
    items.forEach(function (it, idx) {
      var w = it.x2 - it.x1, h = it.y2 - it.y1;
      var ld = it.rank === 4 ? leaderOf(it.t) : null, boQua = ld ? ld.el : null;
      var le = it.rank === 4 || /\buon-sign\b/.test(it.t.getAttribute("class") || "") ? 0.8 : 0;
      var box = function (dx, dy) { return { x1: it.x1 + dx, x2: it.x2 + dx, y1: it.y1 + dy, y2: it.y2 + dy }; };
      var inX = function (b) { return b.x1 >= left && b.x2 <= right; };
      // dời vào trong bề ngang hình trước (nhãn sát mép)
      var sx0 = it.x1 < left ? left - it.x1 : it.x2 > right ? right - it.x2 : 0;
      var best = [sx0, 0], bestC = Infinity;
      // nhãn tải trọng, phản lực, kích thước, góc (hạng 1–3, và nhãn Tĩnh học hạng 5) bị nét vẽ đi qua cũng dời
      // (26/12) trị số biểu đồ Uốn (hạng 4) bị nét đi qua cũng dời gần, chỉ tới chỗ sạch hẳn (kể cả đường dẫn của nó)
      // và trị số có đường dẫn đi qua chữ khác cũng dời (tìm chỗ mà đường dẫn không cắt chữ nào)
      var netCo = it.rank > 0 && (netHit(box(sx0, 0), boQua, le) > 0 || (ld && danCat(ld, sx0, 0, idx) > 0));
      if (it.rank > 0 && (hit(box(sx0, 0)) > 0 || netCo)) {
        // thử các chỗ quanh vị trí cũ, chọn chỗ không đè mà gần nhất (dời ngang được tính nặng hơn dời dọc một chút)
        var half = h / 2 + 1, side = w / 2 + 3, cands = [];
        for (var k = 1; k <= 12; k++) { cands.push([sx0, -k * half], [sx0, k * half]); }
        for (var j = 1; j <= 3; j++) for (var k2 = -4; k2 <= 4; k2++) { cands.push([sx0 - j * side, k2 * half], [sx0 + j * side, k2 * half]); }
        // Chỉ bị nét đi qua (không chồng nhãn): chỉ dời gần (trong khung hình hiện có), và chỉ khi chỗ mới sạch cả nhãn lẫn nét;
        // không có chỗ như vậy thì giữ nguyên (dời xa làm nhãn rời khỏi vật của nó, có khi ra ngoài khung)
        var chiNet = netCo && hit(box(sx0, 0)) === 0;
        var inY = function (b) { return b.y1 >= vb[1] + 1 && b.y2 <= vb[1] + vb[3] - 1; };
        var thu = function (cd) {
          var b1 = box(cd[0], cd[1]);
          if (!inX(b1)) return;
          var dc = ld ? danCat(ld, cd[0], cd[1], idx) : 0;
          if (chiNet && (!inY(b1) || Math.abs(cd[1]) > 6 * half + 1e-6 || Math.abs(cd[0] - sx0) > 3 * side + 1e-6 || hit(b1) > 0 || netHit(b1, boQua, le) > 0 || dc > 0)) return;
          // (sửa 25/12: nét đi qua chữ phạt 400, gần bằng chồng nhãn, để nhãn không nằm đè lên thân dầm, mũi tên, gối)
          // (25/12) cả trị số biểu đồ (hạng 4) khi phải dời vì chồng nhãn cũng tránh nét
          var cost = hit(b1) * 1000 + (netHit(b1, boQua, le) + dc) * 400 + Math.abs(cd[1]) + Math.abs(cd[0]) * 1.2;
          if (cost < bestC) { bestC = cost; best = cd; }
        };
        cands.forEach(thu);
        // (sửa 25/12) vòng trong không có chỗ sạch (còn đè nhãn hay bị nét đi qua): thử thêm một vòng xa hơn, chỉ nhận chỗ sạch hẳn
        if (chiNet ? bestC === Infinity : bestC >= 400) {
          var bestTrong = best, cTrong = bestC;
          var ngoai = [];
          for (var j3 = 0; j3 <= 5; j3++) for (var k3 = -10; k3 <= 10; k3++) {
            if (j3 <= 3 && Math.abs(k3) <= 4) continue;
            ngoai.push([sx0 - j3 * side, k3 * half], [sx0 + j3 * side, k3 * half]);
          }
          best = null; bestC = Infinity;
          ngoai.forEach(function (cd) {
            var b1 = box(cd[0], cd[1]); if (!inX(b1) || !inY(b1) || hit(b1) > 0 || netHit(b1, boQua, le) > 0 || (ld && danCat(ld, cd[0], cd[1], idx) > 0)) return;
            var cost = Math.abs(cd[1]) + Math.abs(cd[0]) * 1.2; if (cost < bestC) { bestC = cost; best = cd; }
          });
          if (!best) { best = bestTrong; bestC = cTrong; }
        }
      }
      // (26/12) dấu +/− của biểu đồ Uốn không tìm được chỗ sạch (vẫn bị nét đi qua hay chồng chữ): bỏ dấu đó (màu tô và dấu của trị số đã cho biết dấu)
      if (/\buon-sign\b/.test(it.t.getAttribute("class") || "")) {
        var bS = box(best[0], best[1]);
        if (hit(bS) > 0 || netHit(bS, null, le) > 0) { it.t.setAttribute("visibility", "hidden"); return; }
      }
      if (best[0] || best[1]) {
        var trf = "translate(" + (Math.round(best[0] / it.sx * 10) / 10) + " " + (Math.round(best[1] / it.sy * 10) / 10) + ")";
        it.t.setAttribute("transform", trf);
        it.t.classList.add("tz-moved");
        // (sửa 25/12) nền che sau nhãn (Tĩnh học, rect.lbl-mask ngay trước chữ) đi theo chữ, không để lại vệt trắng ở chỗ cũ
        var mk = it.t.previousElementSibling;
        if (mk && mk.classList && mk.classList.contains("lbl-mask")) mk.setAttribute("transform", trf);
        // (25/12) Uốn: đường dẫn của trị số (line.uon-leader ngay trước chữ) đổi đầu nối theo chữ đã dời
        if (mk && mk.classList && mk.classList.contains("uon-leader")) {
          var tx = Math.round(best[0] / it.sx * 10) / 10, ty = Math.round(best[1] / it.sy * 10) / 10;
          mk.setAttribute("x2", mk.x2.baseVal.value + tx); mk.setAttribute("y2", mk.y2.baseVal.value + ty);
          // (26/12) đường dẫn ở vị trí mới thay cho vị trí cũ trong danh sách nét: nhãn đặt sau phải tránh đường dẫn mới
          var ldN = leaderOf(it.t);
          if (ldN) {
            for (var z = segs.length - 1; z >= 0; z--) if (segs[z][8] === mk) segs.splice(z, 1);
            var A2 = ldN.a, B2 = ldN.b, ddx = B2[0] - A2[0], ddy = B2[1] - A2[1], LL = Math.sqrt(ddx * ddx + ddy * ddy);
            if (LL >= 5.5) {
              A2 = [A2[0] + ddx * 2.5 / LL, A2[1] + ddy * 2.5 / LL]; B2 = [B2[0] - ddx * 2.5 / LL, B2[1] - ddy * 2.5 / LL];
              segs.push([A2[0], A2[1], B2[0], B2[1], Math.min(A2[0], B2[0]), Math.max(A2[0], B2[0]), Math.min(A2[1], B2[1]), Math.max(A2[1], B2[1]), mk]);
            }
          }
        }
      }
      placed.push(box(best[0], best[1]));
      allBox[idx] = box(best[0], best[1]);
    });
    /* (26/12) Uốn: đầu đường dẫn dừng ở mép hộp chữ thật (hộp ước lượng khi vẽ nhỏ hơn chữ kiểu toán nên đường dẫn có khi chạm vào chữ);
     * đường dẫn còn quá ngắn thì bỏ. */
    items.forEach(function (it, idx) {
      if (it.rank !== 4) return;
      var ld = leaderOf(it.t); if (!ld) return;
      var b0 = allBox[idx], g = 1.5, bb = { x1: b0.x1 - g, x2: b0.x2 + g, y1: b0.y1 + 0.18 * (b0.y2 - b0.y1) - g, y2: b0.y2 - 0.18 * (b0.y2 - b0.y1) + g };
      var x0 = ld.a[0], y0 = ld.a[1], dx = ld.b[0] - x0, dy = ld.b[1] - y0, t0 = 0, t1 = 1, ok = true;
      var pp = [-dx, dx, -dy, dy], qq = [x0 - bb.x1, bb.x2 - x0, y0 - bb.y1, bb.y2 - y0];
      for (var i = 0; i < 4 && ok; i++) {
        if (pp[i] === 0) { if (qq[i] < 0) ok = false; continue; }
        var r = qq[i] / pp[i];
        if (pp[i] < 0) { if (r > t1) ok = false; else if (r > t0) t0 = r; } else { if (r < t0) ok = false; else if (r < t1) t1 = r; }
      }
      if (!ok || t1 - t0 <= 1e-6) return;            // đường dẫn không chạm hộp chữ
      var ex = x0 + dx * t0, ey = y0 + dy * t0;
      if (Math.hypot(ex - x0, ey - y0) < 6) { ld.el.setAttribute("visibility", "hidden"); return; }
      var inv = ld.M.inverse(), q = svg.createSVGPoint(); q.x = ex; q.y = ey; q = q.matrixTransform(inv);
      ld.el.setAttribute("x2", Math.round(q.x * 10) / 10); ld.el.setAttribute("y2", Math.round(q.y * 10) / 10);
    });

    /* Sửa 24/12 chiều (việc 2): đường gióng (dim-ext, uon-ext, ext-line) đi qua chữ thì ngắt đoạn sau chữ (như bản vẽ kỹ thuật:
     * nét mảnh nhường chỗ cho chữ), cách chữ 2 px. Chỉ ngắt đường gióng; mũi tên, đường biểu đồ không ngắt. */
    var boxesUser = placed.map(function (b) { var hh = b.y2 - b.y1; return { x1: b.x1 - 2, x2: b.x2 + 2, y1: b.y1 + 0.12 * hh - 2, y2: b.y2 - 0.12 * hh + 2 }; });
    Array.prototype.forEach.call(svg.querySelectorAll("line.dim-ext, line.uon-ext, line.ext-line"), function (e) {
      if (e.hasAttribute("data-ngat")) return;
      var m0 = e.getCTM && svg.getCTM ? svg.getCTM().inverse().multiply(e.getCTM()) : null;
      if (!m0 || Math.abs(m0.b) > 1e-9 || Math.abs(m0.c) > 1e-9) return;   // chỉ xử lý khi không xoay
      var x1 = e.x1.baseVal.value, y1 = e.y1.baseVal.value, x2 = e.x2.baseVal.value, y2 = e.y2.baseVal.value;
      var U = function (x, y) { return [m0.a * x + m0.e, m0.d * y + m0.f]; };
      var A = U(x1, y1), B = U(x2, y2), cuts = [];
      boxesUser.forEach(function (b) {
        // đoạn tham số t ∈ [0,1] của đường nằm trong hộp b (Liang–Barsky)
        var dx = B[0] - A[0], dy = B[1] - A[1], t0 = 0, t1 = 1, pp = [-dx, dx, -dy, dy], qq = [A[0] - b.x1, b.x2 - A[0], A[1] - b.y1, b.y2 - A[1]];
        for (var i = 0; i < 4; i++) {
          if (pp[i] === 0) { if (qq[i] < 0) return; continue; }
          var r = qq[i] / pp[i];
          if (pp[i] < 0) { if (r > t1) return; if (r > t0) t0 = r; } else { if (r < t0) return; if (r < t1) t1 = r; }
        }
        if (t1 - t0 > 1e-6) cuts.push([t0, t1]);
      });
      if (!cuts.length) return;
      cuts.sort(function (p, q) { return p[0] - q[0]; });
      var keep = [], t = 0;
      cuts.forEach(function (c) { if (c[0] > t + 1e-6) keep.push([t, c[0]]); t = Math.max(t, c[1]); });
      if (t < 1 - 1e-6) keep.push([t, 1]);
      e.setAttribute("data-ngat", "1");
      keep.forEach(function (k, i) {
        var f = i === 0 ? e : e.cloneNode(false);
        f.setAttribute("x1", x1 + (x2 - x1) * k[0]); f.setAttribute("y1", y1 + (y2 - y1) * k[0]);
        f.setAttribute("x2", x1 + (x2 - x1) * k[1]); f.setAttribute("y2", y1 + (y2 - y1) * k[1]);
        if (i > 0) e.parentNode.insertBefore(f, e.nextSibling);
      });
      if (!keep.length) e.setAttribute("visibility", "hidden");
    });
    // nới khung theo chiều cao để không nhãn nào bị cắt
    var top = vb[1], bot = vb[1] + vb[3];
    placed.forEach(function (b) { top = Math.min(top, b.y1 - 3); bot = Math.max(bot, b.y2 + 3); });
    if (top < vb[1] - 0.5 || bot > vb[1] + vb[3] + 0.5) {
      svg.setAttribute("viewBox", vb[0] + " " + Math.floor(top) + " " + vb[2] + " " + Math.ceil(bot - Math.floor(top)));
    }
  }
  // Hình đang ẩn (bài chưa chọn, tab chưa mở): dàn nhãn khi hình hiện ra
  var dcIo = null;
  function laterDeclutter(svg) {
    if (typeof IntersectionObserver === "undefined") return;
    if (!dcIo) dcIo = new IntersectionObserver(function (es) {
      // Dàn nhãn lúc trình duyệt rảnh (ngay sau khi vẽ khung hình đầu), để bấm tab, chọn bài không phải chờ việc đo nhãn
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        dcIo.unobserve(e.target);
        var t = e.target, run = function () { declutter(t); };
        if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 250 }); else setTimeout(run, 60);
      });
    });
    dcIo.observe(svg);
  }

  var api = { declutter: declutter, typeset: typeset, dimLayout: dimLayout, placer: placer, measure: measure, pxOf: pxOf, runs: runs, pin: pin, roller: roller, wall: wall, floor: floor, ceiling: ceiling,
    momArcD: momArcD, momSemiD: momSemiD, torqueD: torqueD };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.TikzVe = api;
})();
