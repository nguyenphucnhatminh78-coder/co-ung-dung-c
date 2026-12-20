/* Cơ ứng dụng C – Ô chọn có ký hiệu, công thức (D7, 20/12: "latex hết")
 * Danh sách thả xuống của trình duyệt chỉ hiện chữ thường, không hiện được LaTeX (b × h, b₁ × h₁, W_x…).
 * Với ô chọn có công thức trong các lựa chọn: hiện một nút và danh sách tự vẽ, chữ được js/ky-hieu.js đổi sang KaTeX.
 * Ô chọn gốc vẫn giữ nguyên trong trang (trong suốt, nằm dưới nút): mọi mã đọc/ghi .value, sự kiện change,
 * lưu tiến độ và kiểm thử vẫn dùng ô gốc như cũ. Ô chọn không có công thức giữ nguyên kiểu của trình duyệt.
 */
(function () {
  "use strict";
  if (typeof window === "undefined" || !window.KyHieu || !document.body) return;

  var uid = 0;
  var proto = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
  var protoIdx = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "selectedIndex");

  function wanted(sel) {
    if (sel.multiple || sel.size > 1 || sel.closest(".no-tex, .tsel")) return false;
    // Chỉ có dấu (+), (−) (chọn dấu kéo/nén, chiều mômen) thì giữ ô chọn của trình duyệt
    return Array.prototype.some.call(sel.options, function (o) { return window.KyHieu.hasMath(o.textContent.replace(/\([+−-]\)/g, "")); });
  }

  function labelFor(sel) {
    var lab = sel.id ? document.querySelector("label[for=\"" + sel.id + "\"]") : null;
    if (!lab) lab = sel.closest("label");
    if (lab && !lab.id) lab.id = "tsel-lab-" + (++uid);
    return lab;
  }

  function enhance(sel) {
    if (sel.__tsel || !wanted(sel)) return;
    var n = ++uid;
    var wrap = document.createElement("span");
    wrap.className = "tsel";
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.classList.add("tsel-native");
    sel.tabIndex = -1;
    sel.setAttribute("aria-hidden", "true");

    var lab = labelFor(sel);
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tsel-btn";
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    var val = document.createElement("span");
    val.className = "tsel-val";
    val.id = "tsel-val-" + n;
    btn.appendChild(val);
    btn.setAttribute("aria-labelledby", (lab ? lab.id + " " : "") + val.id);
    var list = document.createElement("ul");
    list.className = "tsel-list";
    list.id = "tsel-list-" + n;
    list.setAttribute("role", "listbox");
    list.tabIndex = -1;
    if (lab) list.setAttribute("aria-labelledby", lab.id);
    list.hidden = true;
    btn.setAttribute("aria-controls", list.id);
    wrap.appendChild(btn);
    wrap.appendChild(list);

    var active = -1;
    function opts() { return Array.prototype.slice.call(sel.options); }
    function render() {
      var i = protoIdx.get.call(sel);
      var o = sel.options[i];
      val.textContent = o ? o.textContent : "";
      window.KyHieu.convert(val);
      Array.prototype.forEach.call(list.children, function (li, k) { li.setAttribute("aria-selected", k === i ? "true" : "false"); });
      btn.disabled = sel.disabled;
      wrap.hidden = sel.hidden;
    }
    function build() {
      list.innerHTML = "";
      opts().forEach(function (o, k) {
        var li = document.createElement("li");
        li.id = "tsel-" + n + "-" + k;
        li.setAttribute("role", "option");
        var t = document.createElement("span");
        t.className = "tsel-opt";
        t.textContent = o.textContent;
        li.appendChild(t);
        if (o.disabled) li.setAttribute("aria-disabled", "true");
        li.addEventListener("click", function (e) { e.preventDefault(); if (!o.disabled) choose(k); });
        li.addEventListener("mousemove", function () { setActive(k); });
        list.appendChild(li);
      });
      window.KyHieu.convert(list);
      render();
    }
    function setActive(k) {
      var lis = list.children;
      if (!lis.length) return;
      k = Math.max(0, Math.min(lis.length - 1, k));
      if (active >= 0 && lis[active]) lis[active].classList.remove("is-active");
      active = k;
      lis[k].classList.add("is-active");
      list.setAttribute("aria-activedescendant", lis[k].id);
      var r = lis[k], top = r.offsetTop, bot = top + r.offsetHeight;
      if (top < list.scrollTop) list.scrollTop = top;
      else if (bot > list.scrollTop + list.clientHeight) list.scrollTop = bot - list.clientHeight;
    }
    function open() {
      if (sel.disabled || !list.hidden) return;
      list.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      wrap.classList.add("is-open");
      // Lật lên trên nếu phía dưới không đủ chỗ
      var r = btn.getBoundingClientRect();
      var below = window.innerHeight - r.bottom, above = r.top;
      wrap.classList.toggle("tsel-up", below < Math.min(list.scrollHeight, 320) + 12 && above > below);
      setActive(Math.max(0, protoIdx.get.call(sel)));
      list.focus({ preventScroll: true });
      document.addEventListener("pointerdown", outside, true);
    }
    function close(refocus) {
      if (list.hidden) return;
      list.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      wrap.classList.remove("is-open");
      document.removeEventListener("pointerdown", outside, true);
      if (refocus) btn.focus({ preventScroll: true });
    }
    function outside(e) { if (!wrap.contains(e.target)) close(false); }
    function choose(k) {
      var changed = protoIdx.get.call(sel) !== k;
      protoIdx.set.call(sel, k);
      render();
      close(true);
      if (changed) {
        sel.dispatchEvent(new Event("input", { bubbles: true }));
        sel.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }

    btn.addEventListener("click", function () { if (list.hidden) open(); else close(true); });
    btn.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });
    list.addEventListener("keydown", function (e) {
      var k = active;
      if (e.key === "ArrowDown") { e.preventDefault(); setActive(k + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive(k - 1); }
      else if (e.key === "Home") { e.preventDefault(); setActive(0); }
      else if (e.key === "End") { e.preventDefault(); setActive(list.children.length - 1); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (k >= 0 && !sel.options[k].disabled) choose(k); }
      else if (e.key === "Escape") { e.preventDefault(); close(true); }
      else if (e.key === "Tab") close(false);
    });
    list.addEventListener("focusout", function (e) { if (!wrap.contains(e.relatedTarget)) close(false); });
    sel.addEventListener("focus", function () { btn.focus(); });
    sel.addEventListener("change", render);

    // Mã của trang đặt .value / .selectedIndex trực tiếp (không phát sự kiện) → cập nhật nút
    Object.defineProperty(sel, "value", {
      configurable: true,
      get: function () { return proto.get.call(sel); },
      set: function (v) { proto.set.call(sel, v); render(); }
    });
    Object.defineProperty(sel, "selectedIndex", {
      configurable: true,
      get: function () { return protoIdx.get.call(sel); },
      set: function (v) { protoIdx.set.call(sel, v); render(); }
    });
    new MutationObserver(function (rs) {
      var rebuild = rs.some(function (r) { return r.type === "childList" || r.attributeName === "selected" || r.target !== sel && r.type === "characterData"; });
      if (rebuild) build(); else render();
    }).observe(sel, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["disabled", "hidden", "selected"] });

    sel.__tsel = { render: render, build: build };
    build();
  }

  function scanFor(root) {
    if (root.nodeType !== 1) return;
    if (root.tagName === "SELECT") { enhance(root); return; }
    Array.prototype.forEach.call(root.querySelectorAll("select"), enhance);
  }
  scanFor(document.body);
  new MutationObserver(function (rs) {
    rs.forEach(function (r) { Array.prototype.forEach.call(r.addedNodes, function (nd) { if (nd.nodeType === 1 && !nd.closest(".tsel-list, .tsel-btn")) scanFor(nd); }); });
  }).observe(document.body, { childList: true, subtree: true });
  // Nội dung lựa chọn đổi khi đặt lại option.selected / reset form
  document.addEventListener("reset", function () { setTimeout(function () { Array.prototype.forEach.call(document.querySelectorAll("select.tsel-native"), function (s) { if (s.__tsel) s.__tsel.render(); }); }, 0); }, true);
})();
