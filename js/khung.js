/* Khung trang chương mới (nhánh khung-moi): 3 tab Học · Làm bài · Tra cứu.
 * Chỉ điều hướng và bố cục: không tính toán gì. Công cụ của chương (một khối duy nhất, #<mod>-tool) được chuyển
 * giữa tab Học (bài mở đầu, học từng bước có câu hỏi) và tab Làm bài (đề mẫu vẽ sẵn, công tắc Tự làm / Xem giải).
 * Dùng các nút sẵn có của công cụ (Ví dụ mẫu, Học từng bước, Tự luyện, Xem lời giải đầy đủ) nên lời giải không đổi. */
(function () {
  "use strict";
  var main = document.querySelector("main.khung");
  if (!main) return;
  var mod = document.body.getAttribute("data-module");
  var P = { uon: "uon", "keo-nen": "nz", xoan: "mz" }[mod] || mod;
  var HASH = { hoc: "", lam: "#lam-bai", tra: "#tra-cuu" };
  var tabs = Array.prototype.slice.call(main.querySelectorAll(".tabbar .tab"));
  var current = null, started = false;

  function $(id) { return document.getElementById(id); }
  function click(id) { var b = $(id); if (b && !b.disabled) b.click(); return !!b; }
  function tool() { return $(P + "-tool"); }
  function builder() { var t = tool(); return t ? t.querySelector(".builder") : null; }
  function drawn() { var b = $(P + "-btn-full"); return b && !b.disabled; }
  function pressed(id) { var b = $(id); return b && b.getAttribute("aria-pressed") === "true"; }

  // Vẽ đề mẫu nếu công cụ chưa có hình (nút Ví dụ mẫu của công cụ vẽ luôn)
  function ensureDrawn() { if (!drawn()) click(P + "-example"); }
  function tryMode(on) { var b = builder(); if (b && window.TryMode) window.TryMode.set(b, on); }

  function startHoc() {
    ensureDrawn();
    tryMode(true);
    if (!pressed(P + "-btn-guide")) {
      // Quay lại tab Học sau khi đã mở đề khác ở tab Làm bài: học lại từ bài mở đầu
      if (started) click(P + "-example");
      click(P + "-btn-guide");
      // Câu khởi động (Uốn) mở khi bấm "Làm thử 1 bài": bấm thay bằng liên kết ẩn có sẵn của trang
      var a = $("khung-try");
      if (a && !started) a.click();
    }
    started = true;
  }

  function setLamMode(m) {
    Array.prototype.forEach.call(main.querySelectorAll(".mode-opt"), function (o) {
      o.setAttribute("aria-pressed", String(o.getAttribute("data-mode") === m));
    });
    click(P + (m === "self" ? "-btn-self" : "-btn-full"));
  }

  function startLam() {
    ensureDrawn();
    tryMode(true);
    var w = $(P + "-warmup");
    if (w) w.hidden = true;
    var self = pressed(P + "-btn-self");
    if (!self && !pressed(P + "-btn-full")) setLamMode("full");
  }

  function show(name, focus) {
    if (name === current) return;
    current = name;
    tabs.forEach(function (t) {
      var on = t.id === "tab-" + name + "-btn";
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      var panel = $(t.getAttribute("aria-controls"));
      if (panel) panel.hidden = !on;
      if (on && focus) t.focus();
    });
    var slot = $("slot-" + name), tl = tool();
    if (slot && tl && tl.parentNode !== slot) slot.appendChild(tl);
    if (name === "hoc") startHoc();
    if (name === "lam") startLam();
    if (history.replaceState) history.replaceState(null, "", location.pathname + location.search + HASH[name]);
  }

  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () {
      show(t.id.replace(/^tab-|-btn$/g, ""));
      var bar = main.querySelector(".tabbar-wrap");
      if (bar && bar.getBoundingClientRect().top < 0) bar.scrollIntoView({ block: "start" });
    });
    t.addEventListener("keydown", function (e) {
      var k = e.key, j = -1;
      if (k === "ArrowRight") j = (i + 1) % tabs.length;
      else if (k === "ArrowLeft") j = (i + tabs.length - 1) % tabs.length;
      else if (k === "Home") j = 0;
      else if (k === "End") j = tabs.length - 1;
      if (j < 0) return;
      e.preventDefault();
      e.stopPropagation();
      show(tabs[j].id.replace(/^tab-|-btn$/g, ""), true);
    });
  });

  Array.prototype.forEach.call(main.querySelectorAll(".mode-opt"), function (o) {
    o.addEventListener("click", function () { setLamMode(o.getAttribute("data-mode")); });
  });
  Array.prototype.forEach.call(main.querySelectorAll("[data-click]"), function (b) {
    b.addEventListener("click", function () {
      ensureDrawn();
      click(b.getAttribute("data-click"));
      var pn = $(P + "-panel");
      if (pn && pn.scrollIntoView) pn.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
  // Bài tập: "Mở đề trong công cụ" đưa người học về tab Làm bài, nơi có công cụ
  main.addEventListener("click", function (e) {
    var op = e.target.closest ? e.target.closest(".lt-open") : null;
    if (op && current !== "lam") show("lam");
  }, true);

  // Bài tập tự luyện: một ô chọn bài, hiện từng bài một (thay cho danh sách dài nhiều nút)
  function buildPicker() {
    Array.prototype.forEach.call(main.querySelectorAll(".lt-list"), function (list) {
      if (list.getAttribute("data-picker")) return;
      var cards = Array.prototype.slice.call(list.querySelectorAll(".lt-card"));
      if (cards.length < 2) return;
      list.setAttribute("data-picker", "1");
      var id = list.id + "-pick";
      var wrap = document.createElement("div");
      wrap.className = "lt-pick";
      wrap.innerHTML = "<label for=\"" + id + "\">Chọn bài (" + cards.length + " bài)</label><select id=\"" + id + "\">" +
        cards.map(function (c, i) {
          var h = c.querySelector(".lt-head h3");
          return "<option value=\"" + i + "\">" + (i + 1) + ". " + (h ? h.textContent : "Bài " + (i + 1)) + "</option>";
        }).join("") + "</select>";
      list.insertBefore(wrap, cards[0]);
      var sel = wrap.querySelector("select");
      function pick(k) { cards.forEach(function (c, i) { c.hidden = i !== k; }); }
      sel.addEventListener("change", function () { pick(Number(sel.value)); });
      pick(0);
    });
  }

  // Mở tab theo địa chỉ: #lam-bai, #tra-cuu, hoặc một mục nằm trong tab đó (ví dụ #bai-tap, #ly-thuyet)
  function fromHash() {
    var h = location.hash;
    if (h === "#lam-bai") return "lam";
    if (h === "#tra-cuu") return "tra";
    var el = h && h.length > 1 ? document.getElementById(decodeURIComponent(h.slice(1))) : null;
    var panel = el && el.closest ? el.closest(".tab-panel") : null;
    return panel ? panel.id.replace("tab-", "") : "hoc";
  }
  document.addEventListener("DOMContentLoaded", function () {
    var name = fromHash(), h = location.hash;
    // Chờ công cụ của chương khởi tạo xong (cùng sự kiện DOMContentLoaded, gắn trước)
    setTimeout(function () {
      buildPicker();
      show(name);
      if (h && h !== "#lam-bai" && h !== "#tra-cuu") {
        var el = document.getElementById(decodeURIComponent(h.slice(1)));
        if (el && el.scrollIntoView) el.scrollIntoView({ block: "start" });
      }
    }, 0);
  });
})();
