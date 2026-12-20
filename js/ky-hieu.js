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
  function makeSym(tex, plain, read) {
    var span = document.createElement("span");
    span.className = "sym";
    span.setAttribute("data-sym", plain);
    try {
      window.katex.render(tex, span, { throwOnError: true, strict: "ignore", output: "htmlAndMathml" });
    } catch (e) {
      return null;
    }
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
    var ann = inner.querySelector("annotation");
    if (!ann) return false;
    var tex = pair[1] + ann.textContent + pair[2] + "_{" + texSub(subText) + "}";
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
    if (/[0-9]/.test(prev)) return false;                       // "20 N·m": đơn vị
    if (next === "·" && /^·\s*m(?![\p{L}])/u.test(b)) return false; // "N·m"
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

  function convert(root) {
    if (!root || skipped(root)) return;
    convertText(root);
    convertSubs(root);
  }

  convert(document.body);

  if (typeof MutationObserver !== "undefined") {
    var pending = [];
    var scheduled = false;
    var flush = function () {
      scheduled = false;
      var list = pending;
      pending = [];
      list.forEach(function (node) { if (node.isConnected) convert(node.nodeType === 3 ? node.parentNode : node); });
    };
    new MutationObserver(function (records) {
      records.forEach(function (r) {
        Array.prototype.forEach.call(r.addedNodes, function (node) {
          if (node.nodeType === 1 && node.classList && node.classList.contains("sym")) return;
          if (node.nodeType !== 1 && node.nodeType !== 3) return;
          if (skipped(node)) return;
          pending.push(node);
        });
        if (r.type === "characterData" && !skipped(r.target)) pending.push(r.target);
      });
      if (pending.length && !scheduled) {
        scheduled = true;
        (window.queueMicrotask || function (f) { Promise.resolve().then(f); })(flush);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
})();
