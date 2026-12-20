/* Khung trang chương mới (nhánh khung-moi): 3 tab Học · Làm bài · Tra cứu.
 * Chỉ điều hướng và bố cục: không tính toán gì. Công cụ của chương (một khối duy nhất, #<mod>-tool) được chuyển
 * giữa tab Học (bài mở đầu, học từng bước có câu hỏi) và tab Làm bài (đề mẫu vẽ sẵn, công tắc Tự làm / Xem giải).
 * Dùng các nút sẵn có của công cụ (Ví dụ mẫu, Học từng bước, Tự luyện, Xem lời giải đầy đủ) nên lời giải không đổi. */
(function () {
  "use strict";
  var main = document.querySelector("main.khung");
  if (!main) return;
  var mod = document.body.getAttribute("data-module");
  var P = { uon: "uon", "keo-nen": "nz", xoan: "mz", "tinh-hoc": "tinh" }[mod] || mod;
  var TINH = P === "tinh";   // Tĩnh học: công cụ khác dạng (Giải phóng liên kết, lời giải từng bước), xem phần TĨNH HỌC bên dưới
  var HASH = { hoc: "", lam: "#lam-bai", tra: "#tra-cuu" };
  var tabs = Array.prototype.slice.call(main.querySelectorAll(".tabbar .tab"));
  var current = null, started = false, lamStarted = false;

  function $(id) { return document.getElementById(id); }
  function click(id) { var b = $(id); if (b && !b.disabled) b.click(); return !!b; }
  function tool() { return $(P + "-tool"); }
  function builder() { var t = tool(); return t ? t.querySelector(".builder") : null; }
  function drawn() { var b = $(TINH ? "btn-release" : P + "-btn-full"); return b && !b.disabled; }
  function pressed(id) { var b = $(id); return b && b.getAttribute("aria-pressed") === "true"; }

  // Vẽ đề mẫu nếu công cụ chưa có hình (nút Ví dụ mẫu của công cụ vẽ luôn)
  function ensureDrawn() {
    if (!drawn()) click(TINH ? "btn-example" : P + "-example");
    if (TINH && !pressed("btn-release")) click("btn-release");
  }
  function tryMode(on) { var b = builder(); if (b && window.TryMode) window.TryMode.set(b, on); }

  function startHoc() {
    if (TINH) { started = true; return; }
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
    if (TINH) {
      ensureDrawn();
      var sol = $("solution");
      if (sol) sol.classList.toggle("is-self", m === "self");
      if (window.TinhTool && window.TinhTool.steps) window.TinhTool.steps(m === "full");
      return;
    }
    click(P + (m === "self" ? "-btn-self" : "-btn-full"));
  }

  function startLam() {
    ensureDrawn();
    tryMode(true);
    var w = $(P + "-warmup");
    if (w) w.hidden = true;
    if (TINH) { if (!lamStarted) setLamMode("full"); lamStarted = true; return; }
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
    // Tĩnh học: đề vừa mở được giải phóng liên kết và hiện lời giải theo công tắc đang chọn
    if (op && TINH) setTimeout(function () { setLamMode(lamMode()); }, 0);
  }, true);
  function lamMode() {
    var on = main.querySelector(".mode-opt[aria-pressed=\"true\"]");
    return on ? on.getAttribute("data-mode") : "full";
  }

  /* ===== TĨNH HỌC: 5 thẻ nhận dạng bài toán ở tab Học =====
   * Mỗi thẻ: một quy tắc ngắn, một câu hỏi bấm chọn; chọn đúng mới hiện phần giải thích và mở nút Tiếp.
   * Chỉ là chữ hướng dẫn cho ví dụ mẫu (dầm AB, gối cố định A, gối di động B, lực P tại C). */
  var TINH_CARDS = [
    { rule: "Bước đầu: chọn vật cần xét (vật khảo sát).",
      q: "Trong ví dụ này, vật khảo sát là gì?", opts: [["Dầm AB", 1], ["Gối A"], ["Lực P"]],
      why: "Ta xét các lực tác dụng lên dầm AB.",
      hints: ["Vật khảo sát là vật mà ta tìm lực tác dụng lên nó.", "Gối là vật giữ, P là lực, không phải vật.", "Đáp án: dầm AB."] },
    { rule: "Lực chủ động là tải trọng đề cho sẵn.",
      q: "Lực chủ động tác dụng lên dầm là lực nào?", opts: [["Lực P tại C", 1], ["Phản lực tại A"], ["Phản lực tại B"]],
      why: "P đề cho sẵn; phản lực là ẩn cần tìm.",
      hints: ["Lực chủ động biết trước trị số và chiều.", "Phản lực chưa biết, phải tính.", "Đáp án: lực P tại C."] },
    { rule: "Liên kết là vật giữ dầm: gối, ngàm.",
      q: "Dầm AB có mấy liên kết?", opts: [["2", 1], ["1"], ["3"]],
      why: "Gối cố định A và gối di động B.",
      hints: ["Hỏi: vật nào đang giữ dầm?", "Nhìn hai đầu dầm.", "Đáp án: 2 (gối A và gối B)."] },
    { rule: "Gối cố định: X và Y. Gối di động: một phản lực vuông góc mặt tựa.",
      q: "Gối di động B thay bằng phản lực nào?", opts: [["Y<sub>B</sub> thẳng đứng", 1], ["X<sub>B</sub> và Y<sub>B</sub>"], ["Mômen m<sub>B</sub>"]],
      why: "Gối di động có một phản lực, vuông góc mặt tựa.",
      hints: ["Gối di động có con lăn, dầm trượt ngang được.", "Nên gối di động chỉ cản theo phương vuông góc mặt tựa.", "Đáp án: Y<sub>B</sub> thẳng đứng."] },
    { rule: "Hệ lực gồm lực chủ động và tất cả phản lực.",
      q: "Sơ đồ tĩnh sau khi giải phóng liên kết có những lực nào?", opts: [["P, X<sub>A</sub>, Y<sub>A</sub>, Y<sub>B</sub>", 1], ["Chỉ có P"], ["Chỉ có X<sub>A</sub>, Y<sub>A</sub>, Y<sub>B</sub>"]],
      why: "Đủ lực chủ động và phản lực thì mới lập được phương trình.",
      hints: ["Gỡ liên kết ra thì phải thay bằng phản lực.", "Lực chủ động vẫn còn trên dầm.", "Đáp án: P, X<sub>A</sub>, Y<sub>A</sub>, Y<sub>B</sub>."] }
  ];
  function initTinhCards() {
    var steps = Array.prototype.slice.call(main.querySelectorAll("#step-list .step"));
    var next = $("step-next");
    if (!TINH || !steps.length || !next || !window.Predict) return;
    var seen = {};
    steps.forEach(function (li, i) {
      var c = TINH_CARDS[i];
      if (!c) return;
      var h3 = li.querySelector("h3");
      var rev = document.createElement("div");
      rev.className = "predict-reveal";
      rev.hidden = true;
      while (h3.nextSibling) rev.appendChild(h3.nextSibling);
      var ask = { q: c.q, hints: c.hints, opts: c.opts.map(function (o) {
        return { t: o[0], ok: !!o[1], fb: o[1] ? "Đúng. " + c.why : "Chưa đúng. Đọc lại quy tắc rồi chọn lại." };
      }) };
      var box = document.createElement("div");
      box.innerHTML = "<p class=\"step-rule\">" + c.rule + "</p>" + window.Predict.html(ask, "th-pd-" + i);
      while (box.firstChild) li.appendChild(box.firstChild);
      li.appendChild(rev);
      window.Predict.bind(li.querySelector(".predict"), ask, false, function () { seen[i] = true; sync(); }, { noSkip: true });
    });
    // Nút Tiếp chỉ mở khi đã trả lời đúng thẻ đang hiện (bước cuối: nút Làm lại luôn bấm được)
    function sync() {
      var k = steps.findIndex(function (li) { return li.classList.contains("active"); });
      next.disabled = k >= 0 && k < steps.length - 1 && !seen[k];
    }
    new MutationObserver(sync).observe($("step-list"), { attributes: true, subtree: true, attributeFilter: ["class"] });
    sync();
    // "Giải tiếp ví dụ này →": sang tab Làm bài, giữ chỗ bắt đầu ở bước lập phương trình (công tắc Tự làm)
    var cont = $("btn-continue-example");
    if (cont) cont.addEventListener("click", function () {
      lamStarted = true;
      Array.prototype.forEach.call(main.querySelectorAll(".mode-opt"), function (o) {
        o.setAttribute("aria-pressed", String(o.getAttribute("data-mode") === "self"));
      });
      var sol = $("solution");
      if (sol) sol.classList.add("is-self");
      show("lam");
      if (sol && sol.scrollIntoView) setTimeout(function () { sol.scrollIntoView({ behavior: "smooth", block: "start" }); }, 50);
    });
  }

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
    // Địa chỉ cũ (trước khung mới) vẫn mở đúng tab
    if (/^#tu-tao/.test(h) || h === "#tu-luyen") return "lam";
    if (h === "#huong-dan") return "hoc";
    var el = h && h.length > 1 ? document.getElementById(decodeURIComponent(h.slice(1))) : null;
    var panel = el && el.closest ? el.closest(".tab-panel") : null;
    return panel ? panel.id.replace("tab-", "") : "hoc";
  }
  // Bấm liên kết trong trang tới một mục ở tab khác (ví dụ #bai-tap, #ly-thuyet): mở tab đó rồi cuộn tới mục
  window.addEventListener("hashchange", function () {
    var h = location.hash;
    show(fromHash());
    var el = h.length > 1 ? document.getElementById(decodeURIComponent(h.slice(1))) : null;
    if (el && el.scrollIntoView && !el.classList.contains("tab-panel")) el.scrollIntoView({ block: "start" });
  });
  document.addEventListener("DOMContentLoaded", function () {
    var name = fromHash(), h = location.hash;
    // Chờ công cụ của chương khởi tạo xong (cùng sự kiện DOMContentLoaded, gắn trước)
    setTimeout(function () {
      buildPicker();
      initTinhCards();
      show(name);
      if (h && h !== "#lam-bai" && h !== "#tra-cuu" && !/^#tu-tao/.test(h)) {
        var el = document.getElementById(decodeURIComponent(h.slice(1)));
        if (el && el.scrollIntoView) el.scrollIntoView({ block: "start" });
      }
    }, 0);
  });
})();
