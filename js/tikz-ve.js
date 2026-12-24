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
  function fontOf(k, px) {
    if (k === "m") return "italic 400 " + px + "px " + MATH;
    if (k === "v") return "400 " + (px * SANS_K) + "px " + SANS;
    if (k === "d") return "400 " + px + "px " + SANS;
    return "400 " + px + "px " + MAIN;
  }
  function measure(str, px) {
    if (typeof document === "undefined") return String(str).length * px * 0.5;
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    return runs(str).reduce(function (w, r) {
      ctx.font = fontOf(r.k, r.sub ? px * SUB_K : px);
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

  var api = { typeset: typeset, dimLayout: dimLayout, placer: placer, measure: measure, pxOf: pxOf, runs: runs, pin: pin, roller: roller, wall: wall, floor: floor, ceiling: ceiling,
    momArcD: momArcD, momSemiD: momSemiD, torqueD: torqueD };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.TikzVe = api;
})();
