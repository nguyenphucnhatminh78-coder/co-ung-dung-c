/* Cơ ứng dụng C – Ký hiệu đại lượng viết bằng KaTeX (B1)
 * Trong chữ của trang, các ký hiệu đại lượng như X<sub>A</sub>, N<sub>z</sub>, M<sub>x</sub>, τ<sub>max</sub>, σ, φ, ΣX, ΔL
 * được đổi sang KaTeX (chữ nghiêng kiểu LaTeX, giống tập bài giảng), không in đậm.
 * - Chỉ đổi chữ đọc được; không đụng hình vẽ (svg), ô nhập, danh sách chọn, công thức đã có data-tex.
 * - Phần do JS vẽ lại sau (kết quả công cụ, bài tập) cũng được đổi nhờ MutationObserver.
 * - Mỗi ký hiệu đã đổi là <span class="sym" data-sym="chữ gốc">; KaTeX không tải được thì giữ nguyên chữ gốc.
 */
(function () {
  "use strict";
  if (typeof window === "undefined" || !window.katex || typeof window.katex.render !== "function") return;
  if (!document.body || !document.createTreeWalker) return;

  var GREEK = {
    "α": "\\alpha", "β": "\\beta", "γ": "\\gamma", "δ": "\\delta", "ε": "\\varepsilon", "η": "\\eta", "θ": "\\theta",
    "λ": "\\lambda", "μ": "\\mu", "ν": "\\nu", "π": "\\pi", "ρ": "\\rho", "σ": "\\sigma", "τ": "\\tau", "φ": "\\varphi",
    "ψ": "\\psi", "ω": "\\omega", "Σ": "\\Sigma", "Δ": "\\Delta", "Φ": "\\Phi", "Ω": "\\Omega"
  };
  var GREEK_CHARS = Object.keys(GREEK).join("");
  var SKIP = ".katex, [data-tex], [data-sym], svg, script, style, code, pre, option, select, textarea, input, .no-tex, title";

  function skipped(node) {
    var el = node.nodeType === 1 ? node : node.parentElement;
    return !el || !!el.closest(SKIP);
  }

  function texChar(c) {
    return GREEK[c] ? GREEK[c] + " " : c;
  }

  // Chữ trong chỉ số dưới: một chữ cái, số, chữ in hoa (AB, A1) → dạng toán; chữ thường nhiều ký tự (max, min, tđ) → \text
  function texSub(s) {
    if (/^[A-Za-z0-9]$/.test(s) || /^[A-Z]+[0-9]*$/.test(s) || /^[0-9]+$/.test(s)) return s;
    if (s.length === 1 && GREEK[s]) return GREEK[s];
    if (/^[A-Za-z][0-9]+$/.test(s)) return s;
    return "\\text{" + s.replace(/[\\{}$&#%^_~]/g, "") + "}";
  }

  /* D6 (rà soát lần 5, trang 6): trong nút, nhãn hoặc ô chọn, trình đọc màn hình đọc KaTeX thành chuỗi rỗng ("P, , ,").
   * Ẩn phần KaTeX khỏi cây trợ năng và thêm chữ đọc được (chỉ số dưới tách bằng dấu cách: "X A", "tau max"). */
  /* Sửa 24/12 (việc 4): vẽ công thức khi nó hiện ra.
   * Cách chọn cụm công thức giữ nguyên như trước (chạy ngay lúc tải trang hay khi nội dung đổi). Chỉ phần vẽ KaTeX (nhiều phần tử
   * nhất trang) để chờ: công thức nằm trong phần đang ẩn (tab chưa mở, bài chưa chọn, bước chưa tới, lời giải chưa bấm xem,
   * <details> đang đóng) giữ chữ thường trong một ô chờ, tới khi phần đó hiện ra mới vẽ. Kết quả cuối cùng y như vẽ ngay. */
  var KOPT = { throwOnError: true, strict: "ignore", output: "htmlAndMathml" };
  var waiting = [];
  // ?ve-ngay: vẽ hết ngay như bản cũ (dùng cho kiểm thử so sánh tests/trinh-duyet/ve-khi-hien.mjs)
  var EAGER = typeof location !== "undefined" && /[?&]ve-ngay\b/.test(location.search);
  function holdTex(span, tex, plain) {
    try {
      if (window.katex.__parse && !EAGER) window.katex.__parse(tex, KOPT);
      else { window.katex.render(tex, span, KOPT); return true; }
    } catch (e) {
      return false;
    }
    var w = document.createElement("span");
    w.className = "kh-wait";
    w.setAttribute("data-kh-tex", tex);
    w.setAttribute("aria-hidden", "true");
    w.textContent = plain;
    span.appendChild(w);
    waiting.push(w);
    return true;
  }
  function paintOne(w) {
    if (!w.parentNode) return;
    var tmp = document.createElement("span");
    try { window.katex.render(w.getAttribute("data-kh-tex"), tmp, KOPT); } catch (e) { return; }
    var k = tmp.firstChild;
    if (k && k.setAttribute) k.setAttribute("aria-hidden", "true");
    w.parentNode.replaceChild(k || tmp, w);
  }
  // Phần đang ẩn: thuộc tính hidden (tab chưa mở, bài chưa chọn, bước chưa tới, lời giải chưa xem) hoặc <details> đang đóng.
  // Kiểm bằng bộ chọn, không đo bố cục, nên không bắt trình duyệt tính lại trang.
  var HIDE = "[hidden], details:not([open]) > :not(summary)";
  // Vẽ các ô chờ không nằm trong phần ẩn: trong root, hoặc các ô vừa tạo (không có root)
  function paintVisible(root) {
    var list = root ? Array.prototype.slice.call(root.querySelectorAll ? root.querySelectorAll(".kh-wait") : []) : waiting;
    if (!root) waiting = [];
    list.forEach(function (w) {
      if (!w.isConnected || !w.parentNode) return;
      if (!w.closest(HIDE)) paintOne(w);
      else if (io && !w.__khIo) { w.__khIo = 1; io.observe(w); }
    });
  }
  // Dự phòng: ô chờ hiện ra bằng đường khác (đổi lớp CSS, cuộn tới) thì vẽ ngay khi thấy
  var io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); e.target.__khIo = 0; paintOne(e.target); } });
  }, { rootMargin: "800px 0px" }) : null;

  // TeX của một ký hiệu đã dựng: lấy ở ô chờ (chưa vẽ) hoặc ở phần chú thích MathML của KaTeX (đã vẽ)
  function texIn(el) {
    var w = el.querySelector(".kh-wait");
    if (w) return w.getAttribute("data-kh-tex");
    var ann = el.querySelector("annotation");
    return ann ? ann.textContent : null;
  }

  function makeSym(tex, plain, read) {
    var span = document.createElement("span");
    span.className = "sym";
    span.setAttribute("data-sym", plain);
    if (!holdTex(span, tex, plain)) return null;
    var k = span.firstChild;
    if (k && k.setAttribute) k.setAttribute("aria-hidden", "true");
    var sr = document.createElement("span");
    sr.className = "visually-hidden";
    sr.textContent = read || plain;
    span.appendChild(sr);
    return span;
  }

  // 1) Ký hiệu có chỉ số dưới: chữ cái (có thể có Σ, Δ đứng trước) ngay trước <sub>
  // nhóm: 2 = chữ trước dấu nhân (G·J), 3 = chữ Hy Lạp trong [ ] ([σ]), 4 = Σ/Δ, 5 = chữ cái
  var BASE_RE = new RegExp("(^|[^\\p{L}\\p{N}])(?:([A-Za-z])·)?(?:\\[([" + GREEK_CHARS + "])\\]|([ΣΔ]?)([A-Za-z" + GREEK_CHARS + "]))$", "u");
  function convertSubs(root) {
    var subs = root.nodeType === 1 && root.tagName === "SUB" ? [root] : Array.prototype.slice.call(root.querySelectorAll ? root.querySelectorAll("sub") : []);
    subs.forEach(function (sub) {
      if (!sub.parentNode || skipped(sub) || sub.children.length) return;
      var prev = sub.previousSibling;
      if (!prev || prev.nodeType !== 3) return;
      var subText = sub.textContent.replace(/^\s+|\s+$/g, "");
      if (wrapped(sub, prev, subText)) return;
      var m = BASE_RE.exec(prev.data);
      if (!m) return;
      if (!subText || subText.length > 8) return;
      var core = m[3] ? "\\lbrack " + GREEK[m[3]] + "\\rbrack" : (m[4] ? GREEK[m[4]] + " " : "") + texChar(m[5]);
      var tex = (m[2] ? m[2] + "\\cdot " : "") + core + "_{" + texSub(subText) + "}";
      var used = m[0].length - m[1].length;
      var span = makeSym(tex, m[0].slice(m[1].length) + subText, m[0].slice(m[1].length) + " " + subText);
      if (!span) return;
      prev.data = prev.data.slice(0, prev.data.length - used);
      sub.parentNode.replaceChild(span, sub);
      if (prev.data === "") prev.parentNode.removeChild(prev);
    });
  }

  // |N_z|_max, [σ]_k: ký hiệu đã đổi nằm giữa hai dấu | | hoặc [ ] rồi mới tới chỉ số dưới → gộp thành một ký hiệu
  var PAIRS = { "|": ["|", "\\lvert ", "\\rvert"], "]": ["[", "\\lbrack ", "\\rbrack"], ")": ["(", "\\left(", "\\right)"] };
  function wrapped(sub, prev, subText) {
    var close = prev.data.slice(-1);
    var pair = PAIRS[close];
    if (!pair || prev.data.length !== 1 || !subText || subText.length > 8) return false;
    var inner = prev.previousSibling;
    if (!inner || inner.nodeType !== 1 || !inner.classList.contains("sym")) return false;
    var before = inner.previousSibling;
    if (!before || before.nodeType !== 3 || before.data.slice(-1) !== pair[0]) return false;
    var innerTex = texIn(inner);
    if (innerTex === null) return false;
    var tex = pair[1] + innerTex + pair[2] + "_{" + texSub(subText) + "}";
    var plain = pair[0] + inner.getAttribute("data-sym") + close + subText;
    var span = makeSym(tex, plain, pair[0] + (inner.querySelector(".visually-hidden") || {}).textContent + close + " " + subText);
    if (!span) return false;
    before.data = before.data.slice(0, -1);
    inner.parentNode.removeChild(prev);
    inner.parentNode.replaceChild(span, inner);
    sub.parentNode.removeChild(sub);
    if (before.data === "") before.parentNode.removeChild(before);
    return true;
  }

  // 2) Chữ Hy Lạp đứng riêng (σ, τ, φ, θ, η…) và ΣX, ΔL không có chỉ số
  // nhóm: 3 = [σ], 4-5 = ΣX, ΔL, 6 = chữ Hy Lạp, 7 = chữ cái Latinh đứng riêng (chỉ trong ô "Ký hiệu cần nhớ")
  var LONE_SRC = "(^|[^\\p{L}\\p{N}])(\\[([" + GREEK_CHARS + "])\\]|([ΣΔ])([A-Za-z])|([" + GREEK_CHARS + "])LATIN)(?![\\p{L}\\p{N}])";
  var LONE_RE = new RegExp(LONE_SRC.replace("LATIN", "|([A-Za-z])"), "gu");
  var LETTER_CTX = ".glossary dt";
  var OPS = "+−-=(·≥≤<>×/";
  // Chữ cái Latinh đứng riêng ngoài ô "Ký hiệu cần nhớ": chỉ đổi khi nằm trong biểu thức
  // (sát dấu +, −, =, ·, ngoặc…), vì chữ đứng riêng trong câu có thể là đơn vị (m, N) hoặc tên điểm.
  function latinInFormula(text, i, ch) {
    var a = text.slice(0, i).replace(/\s+$/, "");
    var b = text.slice(i + 1).replace(/^\s+/, "");
    var prev = a.slice(-1), next = b.charAt(0);
    if (/[0-9⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(prev)) return false;             // "20 N·m", "10⁷ N/m²": đơn vị
    if (next === "·" && /^·\s*m(?![\p{L}])/u.test(b)) return false; // "N·m"
    if (ch === "N" && /^\/\s*(m|mm|cm)[²³]?(?![\p{L}\p{N}])/u.test(b)) return false; // "N/m²", "N/mm²": đơn vị (B5)
    if (ch === ch.toLowerCase()) return "=≥≤<>".indexOf(next) >= 0 && next !== "" && prev !== "·" && prev !== "/"; // q = 0; không phải "kN·m"
    if (prev === "-" && !/(^|\s)-$/.test(a)) prev = "";         // "A-B": tên đoạn
    if (prev === "-" && !/^\s/.test(text.slice(a.length))) prev = "";
    return (prev !== "" && OPS.indexOf(prev) >= 0) || (next !== "" && next !== "(" && OPS.indexOf(next) >= 0);
  }
  function convertText(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var texts = [];
    var n;
    if (root.nodeType === 3) texts.push(root);
    else while ((n = walker.nextNode())) texts.push(n);
    texts.forEach(function (t) {
      if (!t.parentNode || skipped(t) || t.parentNode.nodeName === "SUB" || t.parentNode.nodeName === "SUP") return;
      var node = t;
      var guard = 0;
      var inDt = !!t.parentElement.closest(LETTER_CTX);
      var pos = 0;
      while (node && guard++ < 80) {
        LONE_RE.lastIndex = pos;
        var m = LONE_RE.exec(node.data);
        if (!m) break;
        if (m[7] && !inDt && !latinInFormula(node.data, m.index + m[1].length, m[7])) { pos = m.index + m[0].length; continue; }
        // Chữ ngay trước <sub> để bước chỉ số dưới xử lý (τ<sub>max</sub>)
        if (m.index + m[0].length === node.data.length && node.nextSibling && node.nextSibling.nodeName === "SUB") break;
        var start = m.index + m[1].length;
        var word = m[2];
        var tex = m[3] ? "\\lbrack " + GREEK[m[3]] + "\\rbrack" : m[4] ? GREEK[m[4]] + " " + m[5] : m[6] ? GREEK[m[6]] : m[7];
        var span = makeSym(tex, word);
        if (!span) break;
        var rest = node.splitText(start);
        var after = rest.splitText(word.length);
        rest.parentNode.replaceChild(span, rest);
        node = after;
        pos = 0;
      }
    });
  }

  /* 3) D7 (20/12, thầy yêu cầu "latex hết"): cụm công thức trong câu chữ → một khối KaTeX liền.
   * Ví dụ "ΣY = 0: − P₁ − P₂ + Y_A = 0 ⇒ Y_A = 33 kN", "q = 56·9,81 = 549,36 N/m", "b × h", "P₁", "AB", "(kN)".
   * Chỉ đổi cách trình bày: chữ số, dấu, đơn vị giữ nguyên từng ký tự (chữ gốc lưu ở data-sym và chữ đọc được).
   * Ký hiệu đã đổi ở bước 1–2 (.sym) được gộp vào cụm. Phần in đậm toàn công thức được gộp, giữ đậm. */
  var ATOM = "\uE000";
  var SUB_MAP = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "ₓ": "x", "ᵧ": "y" };
  var SUP_MAP = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-" };
  var UBASE = "(?:kN|MN|MPa|kPa|Pa|kW|kg|cm|mm|m|N|rad|độ|vg|ph|s)[²³⁴]?";
  var UNIT_SRC = UBASE + "(?:[·/]" + UBASE + ")*";
  var T = {
    ws: /[ \u00a0\t]+/y,
    num: /\d+(?:[.,]\d+)*/y,
    sup: /[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/y,
    unit: new RegExp(UNIT_SRC + "(?![\\p{L}\\p{N}])", "yu"),
    punit: new RegExp("\\((" + UNIT_SRC + ")\\)", "yu"),
    deg: /°/y,
    known: /[WJMQN][xyzop](?![\p{L}0-9₀-₉])/yu,
    idsub: /[A-Za-z][₀-₉ₓᵧ]+(?![\p{L}0-9])/yu,
    caps: /[A-H]{2}(?![\p{L}0-9₀-₉])/yu,
    letter: /[A-Za-z](?![\p{L}0-9₀-₉])/yu,
    greek: new RegExp("[" + GREEK_CHARS + "]", "yu"),
    atom: /\uE000/y,
    rel: /[=≈≠≤≥<>⇒→⇔]/y,
    op: /[+−×·\/±]/y,
    hyph: /-(?=[ \u00a0\d])/y,
    open: /[(\[]/y,
    close: /[)\]]/y,
    colon: /:/y,
    root: /[√∛](?=\()/y,
    fn: /(?:sin|cos|tan|cotg|cot|tg)(?![\p{L}0-9])/yu,
    unitw: new RegExp("(?:(?:kN|MN|MPa|kPa|kW|cm|mm|rad)[²³⁴]?(?:[·/]" + UBASE + ")*|N(?:[·/]" + UBASE + ")+)(?![\\p{L}\\p{N}])", "yu")   // "N·m", "N/m²" đứng riêng cũng là đơn vị (B5)
  };
  var FN_TEX = { sin: "\\sin ", cos: "\\cos ", tan: "\\tan ", tg: "\\operatorname{tg} ", cot: "\\cot ", cotg: "\\operatorname{cotg} " };
  var REL_TEX = { "=": "=", "≈": "\\approx ", "≠": "\\neq ", "≤": "\\le ", "≥": "\\ge ", "<": "<", ">": ">", "⇒": "\\Rightarrow ", "→": "\\rightarrow ", "⇔": "\\Leftrightarrow " };
  var OP_TEX = { "+": "+", "−": "-", "-": "-", "×": "\\times ", "·": "\\cdot ", "/": "/", "±": "\\pm " };
  var NUM_ADJ = /^[DdbhPqmLF]$/;

  function supTex(s) {
    return "^{" + s.split("").map(function (c) { return SUP_MAP[c]; }).join("") + "}";
  }
  function unitTex(u, bold) {
    var out = "";
    var re = /(kN|MN|MPa|kPa|Pa|kW|kg|cm|mm|m|N|rad|độ|vg|ph|s)([²³⁴]?)|([·/])/g;
    var m;
    var f = bold ? "\\mathbf" : "\\mathrm";
    while ((m = re.exec(u))) {
      if (m[3]) out += m[3] === "·" ? "{\\cdot}" : "/";
      else out += (m[1] === "độ" ? "\\text{độ}" : f + "{" + m[1] + "}") + (m[2] ? supTex(m[2]) : "");
    }
    return out;
  }
  function numTex(s) { return s.replace(/,/g, "{,}"); }

  // Đọc nội dung một khối thành chuỗi: chữ giữ nguyên, ký hiệu KaTeX = ATOM, phần tử khác = ngắt
  function isAtomEl(el) {
    return el.classList && (el.classList.contains("sym") || el.classList.contains("math-run") || (el.hasAttribute("data-tex") && el.querySelector(".katex")));
  }
  function atomTex(el) {
    if (el.hasAttribute("data-tex") && !el.classList.contains("sym")) return el.getAttribute("data-tex");
    return texIn(el);
  }
  // Chữ đọc được của một ký hiệu đã vẽ: chữ gốc (data-sym, data-doc do cong-thuc.js giữ), không dùng mã LaTeX (C4)
  function atomPlain(el) { return el.getAttribute("data-sym") || el.getAttribute("data-doc") || texRead(el.getAttribute("data-tex") || ""); }
  // Phòng khi không có chữ gốc: đọc mã LaTeX thành chữ thường (bỏ lệnh, giữ ký hiệu)
  function texRead(t) {
    var G = { alpha: "α", beta: "β", gamma: "γ", delta: "δ", Delta: "Δ", varepsilon: "ε", epsilon: "ε", eta: "η", theta: "θ", varphi: "φ", phi: "φ", tau: "τ", sigma: "σ", Sigma: "Σ", rho: "ρ", pi: "π", mu: "μ" };
    return t.replace(/\\(?:d|t)?frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)").replace(/\\([A-Za-z]+)/g, function (m, w) {
      return G[w] || { cdot: "·", times: "×", approx: "≈", le: "≤", leq: "≤", ge: "≥", geq: "≥", pm: "±", max: "max", min: "min", sum: "Σ" }[w] || "";
    }).replace(/[{}]/g, "").replace(/_/g, "").replace(/\^/g, "^").replace(/\s+/g, " ").trim();
  }
  var BOLD = { STRONG: 1, B: 1 };
  function plainAttrs(el) {
    for (var i = 0; i < el.attributes.length; i++) if (el.attributes[i].name !== "class") return false;
    return true;
  }
  function flatten(box) {
    var str = "";
    var map = [];
    function addText(node, group) {
      for (var i = 0; i < node.data.length; i++) { str += node.data.charAt(i); map.push({ node: node, off: i, group: group }); }
    }
    function addChild(c, group) {
      if (c.nodeType === 3) { addText(c, group); return true; }
      if (c.nodeType !== 1) return true;
      if (isAtomEl(c)) {
        var tex = atomTex(c);
        if (tex == null) return false;
        str += ATOM; map.push({ node: c, atom: true, tex: tex, plain: atomPlain(c), group: group });
        return true;
      }
      if ((c.tagName === "SUP" || c.tagName === "SUB") && plainAttrs(c) && /^\d{1,2}$/.test(c.textContent)) {
        var t = c.textContent;
        var ch = c.tagName === "SUP" ? "⁰¹²³⁴⁵⁶⁷⁸⁹" : "₀₁₂₃₄₅₆₇₈₉";
        for (var k = 0; k < t.length; k++) { str += ch.charAt(+t.charAt(k)); map.push({ node: c, whole: true, plain: t.charAt(k), group: group }); }
        return true;
      }
      return false;
    }
    Array.prototype.forEach.call(box.childNodes, function (c) {
      if (addChild(c, null)) return;
      if (BOLD[c.tagName] && plainAttrs(c) && !skipped(c)) {
        var s0 = str.length;
        var okAll = Array.prototype.every.call(c.childNodes, function (g) { return g.nodeType === 3 || (g.nodeType === 1 && (isAtomEl(g) || g.tagName === "SUP" || g.tagName === "SUB")); });
        if (okAll) {
          var ok = true;
          Array.prototype.forEach.call(c.childNodes, function (g) { if (ok && !addChild(g, c)) ok = false; });
          if (ok && allMath(str.slice(s0))) return;
          str = str.slice(0, s0); map.length = s0;
        }
      }
      str += "\n"; map.push({ node: c, boundary: true });
    });
    return { str: str, map: map };
  }

  function at(re, s, i) { re.lastIndex = i; var m = re.exec(s); return m; }
  function letterBefore(s, i) { return i > 0 && /[\p{L}\p{N}]/u.test(s.charAt(i - 1)); }

  // Một từ tố tại vị trí i; prev = từ tố đứng trước (cùng cụm) để biết số đứng trước đơn vị
  function token(s, i, prev, hasRel) {
    var m;
    if ((m = at(T.ws, s, i))) return { t: "ws", v: m[0] };
    if ((m = at(T.atom, s, i))) return { t: "atom", v: m[0] };
    var afterNum = prev && (prev.t === "num" || prev.t === "sup" || (prev.t === "ws" && prev.p && (prev.p.t === "num" || prev.p.t === "sup")));
    if (afterNum && (m = at(T.deg, s, i))) return { t: "deg", v: m[0] };
    if (afterNum && (m = at(T.unit, s, i)) && !(prev.t !== "ws" && /^[a-zA-Z]$/.test(m[0]) && NUM_ADJ.test(m[0]))) return { t: "unit", v: m[0] };
    if ((m = at(T.num, s, i))) {
      if (letterBefore(s, i)) return null;
      return { t: "num", v: m[0] };
    }
    if (prev && /^(num|close|id|atom|bar)$/.test(prev.t) && (m = at(T.sup, s, i))) return { t: "sup", v: m[0] };
    if ((m = at(T.punit, s, i))) return { t: "punit", v: m[0], u: m[1] };
    if (!letterBefore(s, i) && (m = at(T.unitw, s, i))) return { t: "unit", v: m[0] };
    if (!letterBefore(s, i) && (m = at(T.fn, s, i))) return { t: "fn", v: m[0] };
    var adj = prev && prev.t === "num";
    if (adj) { var ps = prev.p; while (ps && ps.t === "ws") ps = ps.p; if (!ps || !/^(rel|op|open|colon)$/.test(ps.t)) adj = false; }
    if (prev && prev.t === "num" && !adj && /[A-Za-z]/.test(s.charAt(i))) return null;
    var idOk = adj ? !/\./.test(prev.v) : !letterBefore(s, i) || (prev && /^(atom|id|sup)$/.test(prev.t));
    if (idOk && (m = at(T.known, s, i))) return { t: "id", v: m[0], tex: m[0].charAt(0) + "_{" + m[0].charAt(1) + "}" };
    if (idOk && (m = at(T.idsub, s, i))) return { t: "id", v: m[0], tex: m[0].charAt(0) + "_{" + m[0].slice(1).split("").map(function (c) { return SUB_MAP[c]; }).join("") + "}" };
    if (idOk && (m = at(T.caps, s, i))) { if (adj) return null; return { t: "id", v: m[0], tex: m[0] }; }
    if ((m = at(T.greek, s, i))) return { t: "id", v: m[0], tex: GREEK[m[0]] + " " };
    if (idOk && (m = at(T.letter, s, i))) {
      if (adj && !NUM_ADJ.test(m[0])) return null;
      return { t: "id", v: m[0], tex: m[0], lone: true };
    }
    if ((m = at(T.rel, s, i))) return { t: "rel", v: m[0] };
    if ((m = at(T.op, s, i))) return { t: "op", v: m[0] };
    if ((m = at(T.hyph, s, i)) && (!prev || prev.t === "ws" || prev.t === "rel" || prev.t === "open")) return { t: "op", v: m[0] };
    if ((m = at(T.root, s, i))) return { t: "root", v: m[0] };
    if ((m = at(T.open, s, i))) return { t: "open", v: m[0] };
    if (s.charAt(i) === "|") return { t: "bar", v: "|" };
    if ((m = at(T.close, s, i))) return { t: "close", v: m[0] };
    if (hasRel && (m = at(T.colon, s, i))) return { t: "colon", v: m[0] };
    return null;
  }
  function scan(s, i) {
    var toks = [];
    var prev = null;
    var hasRel = false;
    while (i < s.length) {
      var k = token(s, i, prev, hasRel);
      if (!k) break;
      k.s = i; k.e = i + k.v.length; k.p = prev;
      if (k.t === "rel") hasRel = true;
      toks.push(k);
      prev = k;
      i = k.e;
    }
    return toks;
  }
  function allMath(s) {
    var toks = scan(s, 0);
    var e = toks.length ? toks[toks.length - 1].e : 0;
    return e === s.length && /\S/.test(s);
  }

  var LEAD_OK = { atom: 1, num: 1, id: 1, open: 1, punit: 1, root: 1, fn: 1, unit: 1, bar: 1 };
  var TAIL_OK = { atom: 1, num: 1, id: 1, close: 1, unit: 1, deg: 1, sup: 1, punit: 1, bar: 1 };
  // Cắt dấu thừa hai đầu, tách tại ngoặc lẻ; trả về các cụm hợp lệ.
  // Dấu = ở đầu/cuối cụm đứng cạnh chữ ("Q_y = tổng…", "cuối đoạn = M_x") vẫn viết bằng LaTeX; dấu đứng riêng giữa hai chữ cũng vậy.
  var OPERAND = /^(num|id|atom|open|punit|root|fn|unit)$/;
  function refine(toks, out, s) {
    var a = 0, b = toks.length;
    var solid = toks.filter(function (k) { return k.t !== "ws"; });
    if (solid.length === 1 && (solid[0].t === "rel" || (solid[0].t === "op" && /[+−×]/.test(solid[0].v)))) {
      var k0 = solid[0];
      if (/\s/.test(s.charAt(k0.s - 1) || " ") && /\s/.test(s.charAt(k0.e) || " ")) out.push([k0]);
      return;
    }
    var later = function (i) { for (var j = i + 1; j < b; j++) if (OPERAND.test(toks[j].t)) return true; return false; };
    while (a < b && !(LEAD_OK[toks[a].t] || (toks[a].t === "rel" && later(a)) ||
      (toks[a].t === "op" && /[−\-±+]/.test(toks[a].v) && a + 1 < b && /^(num|id|atom)$/.test(toks[a + 1].t)))) a++;
    while (b > a && !TAIL_OK[toks[b - 1].t]) {
      if (toks[b - 1].t === "rel" && b - 1 > a && /^\s*\p{L}/u.test(s.slice(toks[b - 1].e))) break;
      b--;
    }
    toks = toks.slice(a, b);
    if (!toks.length) return;
    var depth = [];
    for (var i = 0; i < toks.length; i++) {
      if (toks[i].t === "open") depth.push(i);
      else if (toks[i].t === "close") {
        if (!depth.length) { refine(toks.slice(0, i), out, s); refine(toks.slice(i + 1), out, s); return; }
        depth.pop();
      }
    }
    if (depth.length) { var j = depth[0]; refine(toks.slice(0, j), out, s); refine(toks.slice(j + 1), out, s); return; }
    out.push(toks);
  }
  function qualifies(toks, s) {
    var n = 0, atoms = 0, rel = false, unit = false, id = false;
    toks.forEach(function (k) {
      if (k.t === "ws") return;
      n++;
      if (k.t === "atom") atoms++;
      if (k.t === "rel") rel = true;
      if (k.t === "unit" || k.t === "deg" || k.t === "punit") unit = true;
      if (k.t === "id" || k.t === "fn") id = true;
    });
    if (n === atoms && n <= 1) return false;          // chỉ một ký hiệu đã đổi
    if (n === 1 && toks[0].t === "id" && toks[0].lone) {
      var c = toks[0].v, after = s.charAt(toks[0].e), before = s.slice(0, toks[0].s);
      if (/[a-z]/.test(c) && (after === "." || after === ")") && /(^|[.:;(\n]\s*)$/.test(before)) return false;   // "a. ", "b)": ý của câu hỏi
      if (/[A-Z]/.test(c) && after === "." && !/\S/.test(before)) return false;  // "A. ..." phương án trắc nghiệm
      if (/dụng\s*$/.test(before)) return false;                              // tên môn "Cơ ứng dụng C"
    }
    var sol = toks.filter(function (k) { return k.t !== "ws"; });
    if (sol.length === 3 && sol[0].t === "open" && sol[1].t === "op" && sol[2].t === "close") return true;   // (+), (−)
    if (sol.length === 1 && sol[0].t === "op") return true;                                                   // + đứng giữa hai chữ
    if (sol.length >= 2 && sol[0].t === "op" && sol[1].t === "num") return true;                               // +10, −20
    return rel || unit || id || atoms > 0 && n > 1 || toks.some(function (k) { return k.t === "sup"; });
  }

  function texOf(toks, map) {
    var out = "";
    var bold = false;
    var closers = [];
    toks.forEach(function (k, i) {
      var b = !!(map[k.s] && map[k.s].group);
      if (k.t === "ws") {
        var p = toks[i - 1], q = toks[i + 1];
        var solid = function (x) { return x && /^(num|id|atom|close|unit|deg|punit|sup)$/.test(x.t); };
        if (solid(p) && (solid(q) || (q && q.t === "open")) && !(q.t === "unit")) out += "\\ ";
        else if (p && p.t === "fn" && q && q.t !== "open") out += " ";
        return;
      }
      if (b !== bold) { out += b ? "\\boldsymbol{" : "}"; bold = b; }
      switch (k.t) {
        case "num": out += numTex(k.v); break;
        case "sup": out += supTex(k.v); break;
        case "unit": { var pv = toks[i - 1] && toks[i - 1].t === "ws" ? toks[i - 2] : toks[i - 1]; out += (pv && /^(num|sup|close)$/.test(pv.t) ? "\\," : "") + unitTex(k.v, b); break; }
        case "fn": out += FN_TEX[k.v]; break;
        case "bar": out += "\\vert "; break;
        case "punit": out += "(" + unitTex(k.u, b) + ")"; break;
        case "deg": out += "^{\\circ}"; break;
        case "id": out += k.tex; break;
        case "atom": out += map[k.s].node.classList.contains("math-run") ? " " + map[k.s].tex + " " : "{" + map[k.s].tex + "}"; break;
        case "rel": out += REL_TEX[k.v]; break;
        case "op": out += OP_TEX[k.v]; break;
        case "root": break;
        case "open":
          if (toks[i - 1] && toks[i - 1].t === "root") { out += toks[i - 1].v === "∛" ? "\\sqrt[3]{" : "\\sqrt{"; closers.push("}"); }
          else { out += k.v === "[" ? "\\lbrack " : "("; closers.push(k.v === "[" ? "\\rbrack " : ")"); }
          break;
        case "close": out += closers.pop() || ")"; break;
        case "colon": out += "{:}\\;"; break;
      }
    });
    if (bold) out += "}";
    return out;
  }

  function makeRun(tex, plain) {
    var span = document.createElement("span");
    span.className = "math-run";
    span.setAttribute("data-sym", plain);
    if (!holdTex(span, tex, plain)) return null;
    var k = span.firstChild;
    if (k && k.setAttribute) k.setAttribute("aria-hidden", "true");
    var sr = document.createElement("span");
    sr.className = "visually-hidden";
    sr.textContent = plain;
    span.appendChild(sr);
    return span;
  }

  // numOk: ô số của bảng (td chỉ chứa một số) cũng viết bằng KaTeX, để cả bảng dùng một kiểu chữ số (rà soát độc lập 24/12, B4)
  function findRuns(s, numOk) {
    var runs = [];
    var i = 0;
    while (i < s.length) {
      var toks = scan(s, i);
      if (!toks.length) {
        // bỏ qua tới hết từ
        var j = i + 1;
        while (j < s.length && /[\p{L}\p{N}_]/u.test(s.charAt(j)) && /[\p{L}\p{N}_]/u.test(s.charAt(j - 1))) j++;
        i = j;
        continue;
      }
      var parts = [];
      refine(toks, parts, s);
      parts.forEach(function (p) {
        if (qualifies(p, s) || (numOk && p.filter(function (k) { return k.t !== "ws"; }).every(function (k) { return k.t === "num" || k.t === "op"; }))) runs.push(p);
      });
      i = toks[toks.length - 1].e;
    }
    return runs;
  }

  function mergeIn(box) {
    var hasText = Array.prototype.some.call(box.childNodes, function (c) { return c.nodeType === 3 && /\S/.test(c.data); }) ||
      Array.prototype.some.call(box.children, function (c) { return BOLD[c.tagName] || isAtomEl(c); });
    if (!hasText) return;
    var f = flatten(box);
    var s = f.str, map = f.map;
    var runs = findRuns(s, box.tagName === "TD" && /^\s*[−+\-]?\s*\d[\d.,\s]*$/.test(s));
    // Phần in đậm: cụm phải chứa trọn khối in đậm
    runs = runs.map(function (p) {
      var a = p[0].s, b = p[p.length - 1].e;
      var ga = map[a].group, gb = map[b - 1].group;
      if (ga) { while (a > 0 && map[a - 1].group === ga) a--; }
      if (gb) { while (b < map.length && map[b].group === gb) b++; }
      if (a !== p[0].s || b !== p[p.length - 1].e) { var t2 = scan(s.slice(0, b), a); if (!t2.length || t2[t2.length - 1].e !== b) return null; p = t2; }
      return p;
    }).filter(Boolean);
    for (var r = runs.length - 1; r >= 0; r--) {
      var p = runs[r];
      var a = p[0].s, b = p[p.length - 1].e;
      var tex = texOf(p, map);
      // Dấu câu đứng sát sau công thức (". , ; : )") đi cùng khối, không bị xuống dòng một mình
      if (b < s.length && /[.,;:)]/.test(s.charAt(b)) && !map[b].group && !map[b].atom && !map[b].whole && !map[b].boundary && !(map[b - 1].group)) {
        tex += "\\text{" + s.charAt(b) + "}";
        b++;
      }
      var plain = "";
      for (var x = a; x < b; x++) plain += map[x].atom ? map[x].plain : map[x].whole ? map[x].plain : s.charAt(x);
      var span = makeRun(tex, plain.replace(/\s+/g, " "));
      if (!span) continue;
      // Dòng kết luận in đậm cả dòng (σmax = … > [σ] = …): công thức cũng đậm
      // Sửa 24/12 (việc 4): đọc độ đậm sau khi sửa xong cả khối (boldLater), không đọc xen giữa các lần sửa DOM
      if (runs.length === 1 && !/\S/.test(s.slice(0, a) + s.slice(b)) && !/^(H[1-6]|LABEL|LEGEND|TH|DT)$/.test(box.tagName)) boldLater.push([span, box]);
      var range = document.createRange();
      var A = map[a], B = map[b - 1];
      if (A.group) range.setStartBefore(A.group); else if (A.atom || A.whole) range.setStartBefore(A.node); else range.setStart(A.node, A.off);
      if (B.group) range.setEndAfter(B.group); else if (B.atom || B.whole) range.setEndAfter(B.node); else range.setEnd(B.node, B.off + 1);
      range.deleteContents();
      range.insertNode(span);
    }
    Array.prototype.forEach.call(box.childNodes, function (c) { if (c.nodeType === 3 && c.data === "") box.removeChild(c); });
  }

  var RUN_SKIP = SKIP + ", .math-run";
  function mergeRuns(root) {
    var el = root.nodeType === 1 ? root : root.parentElement;
    if (!el) return;
    if (/^(SPAN|STRONG|B|EM|I|SUB|SUP|A|SMALL)$/.test(el.tagName) && el.parentElement) el = el.parentElement;
    if (el.closest(RUN_SKIP)) return;
    var list = [el];
    var w = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT, {
      acceptNode: function (n) { return n.matches(RUN_SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
    });
    var n;
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (b) { if (b.isConnected) mergeIn(b); b.__kh = 1; });
  }

  window.KyHieu = {
    // Chuỗi có cụm công thức không (dùng cho ô chọn)
    hasMath: function (str) { return findRuns(String(str).replace(new RegExp("[" + GREEK_CHARS + "]", "g"), ATOM)).length > 0; },
    convert: function (el) { convert(el); paintVisible(el); },
    // phần vừa hiện ra (tab, bài vừa chọn): vẽ công thức bên trong ngay
    wake: function (el) { paintVisible(el); },
    // vẽ hết các ô chờ (kiểm thử, in trang)
    paintAll: function () { Array.prototype.forEach.call(document.querySelectorAll(".kh-wait"), paintOne); }
  };

  // Chữ đọc được của một phần tử (thay KaTeX bằng chữ gốc) — dùng khi cần lấy tên, tiêu đề
  window.chuDoc = function (el) {
    if (!el) return "";
    var c = el.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll("[data-sym]"), function (s) { s.replaceWith(document.createTextNode(s.getAttribute("data-sym"))); });
    return c.textContent;
  };

  var boldLater = [];
  function convert(root) {
    if (!root || skipped(root)) return;
    convertText(root);
    convertSubs(root);
    mergeRuns(root);
    if (boldLater.length) {
      var list = boldLater; boldLater = [];
      var w = list.map(function (x) { return x[1].isConnected ? parseInt(window.getComputedStyle(x[1]).fontWeight, 10) : 0; });
      list.forEach(function (x, i) { if (w[i] >= 600) x[0].classList.add("is-bold"); });
    }
  }

  convert(document.body);
  paintVisible();
  // in trang: vẽ hết công thức còn chờ (phần nằm dưới chưa cuộn tới)
  window.addEventListener("beforeprint", function () { window.KyHieu.paintAll(); });

  if (typeof MutationObserver !== "undefined") {
    var pending = [], reveal = [];
    var scheduled = false;
    var flush = function () {
      scheduled = false;
      var list = pending;
      pending = [];
      list.forEach(function (node) { if (node.isConnected) convert(node.nodeType === 3 ? node.parentNode : node); });
      reveal.forEach(function (el) { if (el.isConnected) paintVisible(el); });
      reveal = [];
      paintVisible();
      // Bỏ các thay đổi do chính bước đổi ký hiệu vừa làm (tách chữ, chèn khối KaTeX), không xử lý lại
      if (obs) obs.takeRecords();
    };
    var obs = new MutationObserver(function (records) {
      records.forEach(function (r) {
        // phần ẩn vừa hiện ra (bỏ hidden, mở details): vẽ công thức bên trong trước khi trình duyệt vẽ trang
        if (r.type === "attributes") {
          if ((r.attributeName === "hidden" && !r.target.hidden) || (r.attributeName === "open" && r.target.open)) reveal.push(r.target);
          return;
        }
        Array.prototype.forEach.call(r.addedNodes, function (node) {
          if (node.nodeType === 1 && node.classList && node.classList.contains("sym")) return;
          // khối đã dựng công thức rồi chỉ được dời chỗ (công cụ chuyển giữa tab Học và Làm bài): không quét lại
          if (node.nodeType === 1 && node.__kh) return;
          if (node.nodeType !== 1 && node.nodeType !== 3) return;
          if (skipped(node)) return;
          pending.push(node);
        });
        if (r.type === "characterData" && !skipped(r.target)) pending.push(r.target);
      });
      if ((pending.length || reveal.length) && !scheduled) {
        scheduled = true;
        (window.queueMicrotask || function (f) { Promise.resolve().then(f); })(flush);
      }
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["hidden", "open"] });
  }
})();
