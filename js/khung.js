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
      // Hiệu chỉnh 20/12: quay lại tab Học giữ nguyên dữ kiện đang có (không tự nạp lại ví dụ mẫu);
      // hướng dẫn được dựng lại theo dữ kiện đó. Chỉ nút "Ví dụ mẫu" mới đưa về đề mẫu.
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
      // Hiệu chỉnh 20/12 (mục VI): Xem giải cũng mở từng bước (có Xem tất cả, Thu gọn); Tự làm thêm ô nhập phản lực có gợi ý
      if (window.TinhTool && window.TinhTool.steps) window.TinhTool.steps(false);
      if (window.TinhTool && window.TinhTool.self) window.TinhTool.self(m === "self");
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
    // Quay lại tab Làm bài: giữ công tắc Tự làm / Xem giải em đã chọn (tab Học dùng chung công cụ nên đã đổi chế độ)
    var m = lamMode();
    if (!pressed(P + (m === "self" ? "-btn-self" : "-btn-full"))) setLamMode(m);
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

  /* Sửa lỗi 20/12 (Kéo – nén: đổi vị trí P1 về x = 0, bấm Vẽ sơ đồ thì mất khung hướng dẫn): vẽ lại sơ đồ đưa công cụ về
   * trạng thái chưa chọn cách học. Sau mỗi lần vẽ lại (nút Vẽ sơ đồ, Ví dụ mẫu, Đề ngẫu nhiên), dựng lại đúng phần của tab đang mở
   * theo dữ kiện mới: tab Học dựng lại hướng dẫn từ bước 1, tab Làm bài giữ công tắc Tự làm / Xem giải. */
  function reapply() {
    if (current === "hoc" && !TINH) { if (drawn() && !pressed(P + "-btn-guide")) click(P + "-btn-guide"); }
    else if (current === "lam") setLamMode(lamMode());
  }
  var form = $(TINH ? "beam-form" : P + "-form");
  if (form) form.addEventListener("submit", function () { setTimeout(reapply, 0); });
  [TINH ? "btn-example" : P + "-example", P + "-random"].forEach(function (id) {
    var b = $(id);
    if (b) b.addEventListener("click", function () { setTimeout(reapply, 0); });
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
  // Mỗi phương án sai có nhận xét riêng; pre: bước hình hiện trước khi trả lời (chưa lộ đáp án)
  var TINH_CARDS = [
    { pre: 0, rule: "Bước đầu: chọn vật cần xét (vật khảo sát).",
      q: "Trong bài toán này, vật khảo sát là gì?",
      opts: [["Dầm AB", true, "Ta tách dầm AB để xem có những lực nào đang tác dụng lên dầm."],
        ["Gối A", false, "Gối A là bộ phận giữ dầm. Trong bài này, ta cần tìm các lực tác dụng lên dầm. Em thử chọn lại vật đang chịu tải trọng nhé."],
        ["Lực P", false, "P là lực tác dụng lên vật. Em hãy tìm bộ phận đang chịu tác dụng của lực P."]],
      hints: ["Vật khảo sát là vật mà ta tìm các lực tác dụng lên nó.", "Gối là vật giữ, P là lực; vật chịu cả hai là gì?", "Đáp án: dầm AB."] },
    { pre: 0, rule: "Lực chủ động là tải trọng đề cho sẵn trị số và chiều.",
      q: "Lực chủ động tác dụng lên dầm là lực nào?",
      opts: [["Lực P tại C", true, "P đề cho sẵn trị số và chiều; đó là lực chủ động."],
        ["Phản lực tại gối A", false, "Phản lực là lực của gối tác dụng lại lên dầm, chưa biết trị số. Lực chủ động là lực đề cho sẵn."],
        ["Phản lực tại gối B", false, "Phản lực tại B cũng là ẩn cần tìm, không phải lực đề cho sẵn."]],
      hints: ["Lực chủ động biết trước trị số và chiều.", "Phản lực chưa biết, phải tính.", "Đáp án: lực P tại C."] },
    { pre: 0, rule: "Liên kết là vật giữ dầm: gối, ngàm.",
      q: "Dầm AB có mấy liên kết?",
      opts: [["1", false, "Còn một vật nữa đang giữ dầm. Nhìn cả hai đầu dầm."],
        ["2", true, "Gối cố định A và gối di động B."],
        ["3", false, "Lực P không phải liên kết. Liên kết là vật giữ dầm: gối, ngàm."]],
      hints: ["Hỏi: vật nào đang giữ dầm?", "Nhìn hai đầu dầm.", "Đáp án: 2 (gối A và gối B)."] },
    { pre: 3, rule: "Gối di động lý tưởng chỉ cản dầm theo phương vuông góc mặt tựa: một phản lực.",
      q: "Gối di động B được thay bằng phản lực nào?",
      opts: [["Y<sub>B</sub> vuông góc mặt tựa", true, "Gối di động lý tưởng chỉ cản dầm theo phương vuông góc mặt tựa, nên có một phản lực Y<sub>B</sub>."],
        ["X<sub>B</sub> và Y<sub>B</sub>", false, "Hai phản lực X, Y là của gối cố định. Gối di động có con lăn, dầm trượt dọc mặt tựa được nên không có X<sub>B</sub>."],
        ["Y<sub>B</sub> và mômen m<sub>B</sub>", false, "Mômen phản lực chỉ có ở ngàm. Gối di động không cản sự quay của dầm."]],
      hints: ["Gối di động có con lăn, dầm trượt dọc mặt tựa được.", "Gối chỉ cản theo phương vuông góc mặt tựa.", "Đáp án: Y<sub>B</sub> vuông góc mặt tựa."] },
    { pre: 3, rule: "Hệ lực gồm lực chủ động và tất cả phản lực.",
      q: "Sơ đồ tĩnh sau khi giải phóng liên kết có những lực nào?",
      opts: [["P, X<sub>A</sub>, Y<sub>A</sub>, Y<sub>B</sub>", true, "Đủ lực chủ động và các phản lực thì mới lập được phương trình cân bằng."],
        ["Chỉ có P", false, "Bỏ gối đi thì phải thay bằng phản lực, nếu không dầm sẽ không cân bằng."],
        ["Chỉ có X<sub>A</sub>, Y<sub>A</sub>, Y<sub>B</sub>", false, "Lực chủ động P vẫn còn trên dầm sau khi bỏ gối."]],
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
        return { t: o[0], ok: o[1] === true, fb: o[1] === true ? "Chính xác. " + o[2] : o[2] };
      }) };
      var box = document.createElement("div");
      box.innerHTML = window.Predict.html(ask, "th-pd-" + i);
      while (box.firstChild) li.appendChild(box.firstChild);
      // Quy tắc và giải thích của bước chỉ hiện sau khi trả lời đúng
      var rule = document.createElement("p");
      rule.className = "step-rule";
      rule.innerHTML = c.rule;
      rev.insertBefore(rule, rev.firstChild);
      li.appendChild(rev);
      window.Predict.bind(li.querySelector(".predict"), ask, false, function () { seen[i] = true; sync(); }, { noSkip: true });
    });
    // Nút Tiếp chỉ mở khi đã trả lời đúng thẻ đang hiện (bước cuối: nút Làm lại luôn bấm được)
    var fig = $("fbd");
    function sync() {
      var k = steps.findIndex(function (li) { return li.classList.contains("active"); });
      next.disabled = k >= 0 && k < steps.length - 1 && !seen[k];
      // Hình: trước khi trả lời, chưa tô sáng đáp án (chưa vẽ phản lực); trả lời đúng mới hiện hình của bước
      if (fig && k >= 0 && TINH_CARDS[k]) {
        var want = String(seen[k] ? k + 1 : TINH_CARDS[k].pre);
        if (fig.getAttribute("data-step") !== want) fig.setAttribute("data-step", want);
      }
    }
    new MutationObserver(sync).observe($("step-list"), { attributes: true, subtree: true, attributeFilter: ["class"] });
    if (fig) new MutationObserver(sync).observe(fig, { attributes: true, attributeFilter: ["data-step"] });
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

  /* ===== Xem giải: lời giải mở từng bước (hiệu chỉnh chuyên sâu 20/12, mục VI) =====
   * Lời giải đầy đủ của công cụ (Uốn, Kéo – nén, Xoắn) gồm: tiêu đề, dòng kết quả chính (.sol-main), rồi các mục <h4>.
   * Mỗi mục thành một bước gập được (<details>); mặc định chỉ mở bước 1. Nút Bước tiếp mở thêm một bước (bước đã xem vẫn giữ),
   * Xem tất cả mở hết, Thu gọn lời giải gập các bước lại (vẫn bấm mở lại từng bước được). Không cuộn trang khi mở bước. */
  function stepify(block) {
    if (!block || block.getAttribute("data-steps")) return;
    var steps = [], cur = null;
    Array.prototype.slice.call(block.children).forEach(function (k) {
      if (k.tagName === "H4") { cur = { h: k, els: [] }; steps.push(cur); }
      else if (cur) cur.els.push(k);
    });
    if (steps.length < 2) return;
    block.setAttribute("data-steps", "1");
    var list = document.createElement("div");
    list.className = "sol-steps";
    var items = steps.map(function (st, i) {
      var d = document.createElement("details");
      d.className = "sol-step";
      d.open = i === 0;
      d.hidden = i > 0;
      var sm = document.createElement("summary");
      sm.innerHTML = "<span class=\"sol-step-no\">Bước " + (i + 1) + "</span> <span class=\"sol-step-title\">" + st.h.innerHTML + "</span>";
      d.appendChild(sm);
      var body = document.createElement("div");
      body.className = "sol-step-body";
      st.els.forEach(function (e) { body.appendChild(e); });
      // Giải thích chuyên sâu (khung "Vì sao…", "Mở rộng") gập sẵn: em mở khi cần
      Array.prototype.forEach.call(body.querySelectorAll("details"), function (x) { x.open = false; });
      d.appendChild(body);
      st.h.parentNode.removeChild(st.h);
      list.appendChild(d);
      return d;
    });
    block.appendChild(list);
    var bar = document.createElement("div");
    bar.className = "sol-controls";
    bar.innerHTML = "<button type=\"button\" class=\"btn sol-next\"></button>" +
      "<button type=\"button\" class=\"btn btn-outline sol-all\">Xem tất cả</button>" +
      "<button type=\"button\" class=\"btn btn-outline sol-fold\">Thu gọn lời giải</button>";
    block.appendChild(bar);
    var shown = 1;
    var next = bar.querySelector(".sol-next"), all = bar.querySelector(".sol-all"), fold = bar.querySelector(".sol-fold");
    function sync() {
      items.forEach(function (d, i) { d.hidden = i >= shown; });
      var done = shown >= items.length;
      next.disabled = done;
      all.disabled = done && items.every(function (d) { return d.open; });
      next.textContent = done ? "Đã xem hết các bước" : "Bước tiếp (" + (shown + 1) + "/" + items.length + ")";
    }
    next.addEventListener("click", function () { if (shown < items.length) { items[shown].open = true; shown++; sync(); } });
    all.addEventListener("click", function () { shown = items.length; items.forEach(function (d) { d.open = true; }); sync(); });
    fold.addEventListener("click", function () { items.forEach(function (d) { d.open = false; }); sync(); });
    items.forEach(function (d) { d.addEventListener("toggle", sync); });
    sync();
  }
  function watchFull() {
    var pn = $(P + "-panel");
    if (!pn || TINH || typeof MutationObserver === "undefined") return;
    function run() { if (pressed(P + "-btn-full")) stepify(pn.querySelector(".solution-block")); }
    new MutationObserver(run).observe(pn, { childList: true });
    run();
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
      watchFull();
      show(name);
      if (h && h !== "#lam-bai" && h !== "#tra-cuu" && !/^#tu-tao/.test(h)) {
        var el = document.getElementById(decodeURIComponent(h.slice(1)));
        if (el && el.scrollIntoView) el.scrollIntoView({ block: "start" });
      }
    }, 0);
  });
})();
