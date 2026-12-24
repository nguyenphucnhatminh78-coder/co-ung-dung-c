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

  /* Hiệu chỉnh 20/12 (mục X.2): Tự làm dùng chung công cụ với tab Học, nên khi chuyển tab bài em đang làm dở bị dựng lại.
   * Chụp lại ô em đã nhập trước khi rời tab Làm bài, rồi điền lại khi quay về nếu đề không đổi (so theo dữ kiện của đề). */
  var selfSnap = null;
  function formKey() {
    var f = $(TINH ? "beam-form" : P + "-form");
    return f ? Array.prototype.map.call(f.querySelectorAll("input, select"), function (x) { return x.value; }).join("|") : "";
  }
  function selfFields() { var pn = $(P + "-panel"); return pn ? Array.prototype.slice.call(pn.querySelectorAll("input, select")) : []; }
  function snapSelf() {
    if (TINH || current !== "lam" || lamMode() !== "self") return;
    var pn = $(P + "-panel");
    selfSnap = { key: formKey(), vals: selfFields().map(function (x) { return x.value; }),
      checked: !!(pn && pn.querySelector(".lt-q.is-ok, .lt-q.is-wrong, .self-row.is-ok, .self-row.is-wrong, [class*=is-ok], [class*=is-wrong]")) };
  }
  function restoreSelf() {
    var snap = selfSnap;
    selfSnap = null;
    if (!snap || snap.key !== formKey() || lamMode() !== "self") return;
    var els = selfFields();
    if (els.length !== snap.vals.length) return;
    els.forEach(function (x, i) {
      if (x.value === snap.vals[i]) return;
      x.value = snap.vals[i];
      x.dispatchEvent(new Event("input", { bubbles: true }));
      x.dispatchEvent(new Event("change", { bubbles: true }));
    });
    // Đã bấm Kiểm tra trước khi rời tab: chấm lại để giữ dấu đúng/sai (hình Tự làm hiện lại đúng phần đã đạt)
    if (snap.checked) { var chk = $(P + "-panel").querySelector(".lt-check, #" + P + "-check"); if (chk) chk.click(); }
  }

  function show(name, focus) {
    if (name === current) return;
    snapSelf();
    current = name;
    tabs.forEach(function (t) {
      var on = t.id === "tab-" + name + "-btn";
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      var panel = $(t.getAttribute("aria-controls"));
      if (panel) panel.hidden = !on;
      if (on && focus) t.focus();
    });
    // Sửa 24/12 (việc 4): công thức trong tab vẽ ngay khi tab hiện ra (xem ky-hieu.js, phần "vẽ khi hiện ra")
    if (window.KyHieu && window.KyHieu.wake) window.KyHieu.wake($("tab-" + name));
    var slot = $("slot-" + name), tl = tool();
    if (slot && tl && tl.parentNode !== slot) slot.appendChild(tl);
    if (name === "hoc") startHoc();
    if (name === "lam") { startLam(); restoreSelf(); }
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
    o.addEventListener("click", function () { closeAsk(false); setLamMode(o.getAttribute("data-mode")); });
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

  /* ===== D6 (rà soát lần 5, ưu tiên 1): một trạng thái lộ đáp án chung cho cả chương =====
   * Ở tab Làm bài, khi công tắc đang là Tự làm, công cụ tính phụ (ứng suất, bền, biến dạng; τ, góc xoắn; kiểm tra bền, chọn
   * kích thước) cần biểu đồ nội lực nên sẽ làm hiện đáp số. Chỉ mở khi em đã làm đúng hết phần nội lực (công cụ gắn
   * data-self-done="1") hoặc em chọn Xem giải. Ở lại Tự làm thì giữ nguyên số em đã nhập và hình đề. */
  var HELPER = { nz: "nz-btn-stress", mz: "mz-btn-tau", uon: "uon-btn-ben" }[P];
  var NEED = { nz: "biểu đồ N<sub>z</sub>", mz: "biểu đồ M<sub>z</sub>", uon: "phản lực, Q<sub>y</sub> và M<sub>x</sub>" }[P];
  var askBypass = false;
  function selfLocked() {
    var t = tool();
    return current === "lam" && lamMode() === "self" && !(t && t.getAttribute("data-self-done") === "1");
  }
  function closeAsk(focusBack) {
    var a = $("reveal-ask");
    if (!a) return;
    var back = a._from;
    a.parentNode.removeChild(a);
    if (focusBack && back && back.focus) back.focus();
  }
  function openAsk(from) {
    closeAsk(false);
    var a = document.createElement("div");
    a.id = "reveal-ask";
    a.className = "reveal-ask";
    a.setAttribute("role", "alertdialog");
    a.setAttribute("aria-labelledby", "reveal-ask-t");
    a.setAttribute("aria-describedby", "reveal-ask-d");
    a.innerHTML = "<p class=\"reveal-ask-t\" id=\"reveal-ask-t\">Phần này cần sử dụng kết quả nội lực. Em muốn tiếp tục tự làm hay xem lời giải?</p>" +
      "<p class=\"reveal-ask-d\" id=\"reveal-ask-d\">Em làm đúng hết " + NEED + " ở phần Tự làm rồi bấm Kiểm tra thì phần này tự mở, không cần xem giải.</p>" +
      "<div class=\"reveal-ask-btns\"><button type=\"button\" class=\"btn\" data-a=\"stay\">Tiếp tục tự làm</button>" +
      "<button type=\"button\" class=\"btn btn-outline\" data-a=\"show\">Xem giải</button></div>";
    a._from = from;
    var host = from.closest(".lam-next") || from.closest(".builder-actions") || from.parentNode;
    host.parentNode.insertBefore(a, host.nextSibling);
    a.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); closeAsk(true); } });
    a.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-a]") : null;
      if (!b) return;
      if (b.getAttribute("data-a") === "stay") { closeAsk(true); return; }
      closeAsk(false);
      // Xem giải: chuyển cả chương sang Xem giải rồi mới mở công cụ em vừa chọn
      setLamMode("full");
      askBypass = true;
      try { click(HELPER); } finally { askBypass = false; }
      var pn = $(P + "-panel");
      if (pn && pn.scrollIntoView) pn.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    var stay = a.querySelector("[data-a=stay]");
    if (stay) stay.focus({ preventScroll: true });
    if (a.scrollIntoView) a.scrollIntoView({ block: "nearest" });
  }
  if (HELPER) {
    main.addEventListener("click", function (e) {
      if (askBypass || !selfLocked()) return;
      var b = e.target.closest ? e.target.closest("#" + HELPER + ", [data-click=\"" + HELPER + "\"], [data-go=\"" + HELPER + "\"]") : null;
      if (!b) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      openAsk(b);
    }, true);
  }
  // Công tắc luôn theo đúng trạng thái của công cụ: bấm "Xem đáp án" trong phần Tự làm là chuyển sang Xem giải
  function watchModeButtons() {
    if (TINH || typeof MutationObserver === "undefined") return;
    var bf = $(P + "-btn-full"), bs = $(P + "-btn-self");
    if (!bf || !bs) return;
    new MutationObserver(function () {
      if (current !== "lam") return;
      var m = pressed(P + "-btn-full") ? "full" : pressed(P + "-btn-self") ? "self" : null;
      if (!m || m === lamMode()) return;
      Array.prototype.forEach.call(main.querySelectorAll(".mode-opt"), function (o) {
        o.setAttribute("aria-pressed", String(o.getAttribute("data-mode") === m));
      });
      closeAsk(false);
    }).observe(bf, { attributes: true, attributeFilter: ["aria-pressed"] });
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
      hints: ["Gỡ liên kết ra thì phải thay bằng phản lực.", "Lực chủ động vẫn còn trên dầm.", "Đáp án: P, X<sub>A</sub>, Y<sub>A</sub>, Y<sub>B</sub>."] },
    /* Hiệu chỉnh chuyên sâu 20/12 (mục VII): giai đoạn 2, lập và giải phương trình cho ví dụ L = 7 m, AC = 3 m, P = 14 kN.
     * Đáp số kiểm chứng: X_A = 0, Y_A = 8 kN, Y_B = 6 kN (tests/tinh-hoc.test.js). Hình hiện kích thước từ bước 6, trị số phản lực chỉ sau khi trả lời đúng. */
    { pre: 5, rule: "Hệ lực phẳng bất kỳ có ba phương trình cân bằng. Ba ẩn chỉ tìm được khi ba phương trình độc lập; dầm này thỏa điều đó.",
      q: "Sơ đồ tĩnh của dầm AB có mấy ẩn phản lực?",
      opts: [["2", false, "Gối cố định A có hai phản lực X<sub>A</sub>, Y<sub>A</sub>; gối di động B có thêm Y<sub>B</sub>."],
        ["3", true, "X<sub>A</sub>, Y<sub>A</sub>, Y<sub>B</sub>."],
        ["4", false, "Gối di động B chỉ có một phản lực Y<sub>B</sub>, không có X<sub>B</sub>."]],
      hints: ["Đếm phản lực ở từng gối.", "Gối cố định: 2 phản lực; gối di động: 1 phản lực.", "Đáp án: 3 ẩn."] },
    { pre: 6, rule: "Lấy mômen tại điểm có nhiều ẩn đi qua nhất: phương trình còn ít ẩn nhất.",
      q: "Muốn tìm Y<sub>B</sub> mà không cần biết X<sub>A</sub>, Y<sub>A</sub>, em lấy mômen tại điểm nào?",
      opts: [["Tại A", true, "X<sub>A</sub>, Y<sub>A</sub> đi qua A nên không tạo mômen; phương trình chỉ còn ẩn Y<sub>B</sub>."],
        ["Tại B", false, "Lấy mômen tại B thì Y<sub>B</sub> đi qua B nên biến mất khỏi phương trình. Cách này dùng để tìm Y<sub>A</sub>."],
        ["Tại C", false, "Tại C cả Y<sub>A</sub> và Y<sub>B</sub> đều tạo mômen, phương trình còn hai ẩn."]],
      hints: ["Lực đi qua điểm lấy mômen thì không tạo mômen.", "Những ẩn nào cùng đi qua một điểm?", "Đáp án: lấy mômen tại A."] },
    { pre: 7, rule: "Quy ước: mômen ngược chiều kim đồng hồ là (+), cùng chiều kim đồng hồ là (−).",
      q: "Lực P = 14 kN hướng xuống, cách A 3 m về bên phải. Mômen của P đối với A mang dấu gì?",
      opts: [["(−) P·3", true, "P kéo đầu bên phải xuống: dầm quay cùng chiều kim đồng hồ quanh A, nên dấu (−)."],
        ["(+) P·3", false, "Em hình dung ghim dầm tại A rồi ấn P xuống: dầm quay cùng chiều kim đồng hồ, là dấu (−)."],
        ["(−) P·7", false, "Dấu đúng nhưng cánh tay đòn của P là 3 m (khoảng cách từ A đến giá của P), không phải 7 m."]],
      hints: ["Ghim dầm tại A, xem lực làm dầm quay theo chiều nào.", "Cánh tay đòn là khoảng cách vuông góc từ A đến giá lực.", "Đáp án: (−) P·3."] },
    { pre: 8, rule: "Σm<sub>A</sub> = 0: −P·3 + Y<sub>B</sub>·7 = 0.",
      q: "Từ −14·3 + Y<sub>B</sub>·7 = 0, Y<sub>B</sub> bằng bao nhiêu?",
      opts: [["6 kN", true, "Y<sub>B</sub> = 14·3/7 = 6 kN."],
        ["8 kN", false, "8 kN là kết quả khi nhầm cánh tay đòn 4 m (khoảng cách từ C đến B). Cánh tay đòn của P đối với A là 3 m."],
        ["42 kN", false, "42 là mômen P·3 (kN·m). Còn phải chia cho cánh tay đòn 7 m của Y<sub>B</sub>."]],
      hints: ["Chuyển P·3 sang vế phải.", "Y<sub>B</sub>·7 = 14·3 = 42.", "Y<sub>B</sub> = 42 : 7."] },
    { pre: 9, rule: "Biết Y<sub>B</sub> rồi thì ΣY = 0 chỉ còn ẩn Y<sub>A</sub>; ΣX = 0 cho X<sub>A</sub>.",
      q: "ΣY = 0: Y<sub>A</sub> + Y<sub>B</sub> − P = 0, với Y<sub>B</sub> = 6 kN. Y<sub>A</sub> bằng bao nhiêu?",
      opts: [["8 kN", true, "Y<sub>A</sub> = 14 − 6 = 8 kN. Không có lực ngang nên X<sub>A</sub> = 0."],
        ["20 kN", false, "Em đã cộng 14 + 6. Y<sub>B</sub> cùng hướng lên với Y<sub>A</sub>, nên Y<sub>A</sub> = P − Y<sub>B</sub>."],
        ["−8 kN", false, "Sai dấu: Y<sub>A</sub> + 6 − 14 = 0 cho Y<sub>A</sub> = +8 kN."]],
      hints: ["Lực hướng lên (+), hướng xuống (−).", "Y<sub>A</sub> + 6 − 14 = 0.", "Y<sub>A</sub> = 14 − 6."] },
    { pre: 10, rule: "Kiểm tra bằng một phương trình chưa dùng: Σm<sub>B</sub> = 0.",
      q: "Thay Y<sub>A</sub> = 8 kN vào Σm<sub>B</sub> = −Y<sub>A</sub>·7 + P·4. Kết quả?",
      opts: [["−56 + 56 = 0: đúng", true, "Phương trình thứ tư cũng bằng 0, nên Y<sub>A</sub>, Y<sub>B</sub> đã tính đúng."],
        ["−56 − 56 = −112", false, "P nằm bên trái B, hướng xuống: quanh B làm dầm quay ngược chiều kim đồng hồ, nên P·4 mang dấu (+)."],
        ["Không cần kiểm tra", false, "Kiểm tra bằng phương trình chưa dùng giúp bắt lỗi dấu và cánh tay đòn trước khi dùng phản lực cho bước sau."]],
      hints: ["Ghim dầm tại B, xét chiều quay của Y<sub>A</sub> và P.", "Y<sub>A</sub> cách B 7 m, P cách B 4 m.", "−8·7 + 14·4."] },
    { pre: 11, rule: "Phản lực ra số dương: chiều thật đúng chiều giả định. Ra số âm: chiều thật ngược lại.",
      q: "Y<sub>A</sub> = 8 kN và Y<sub>B</sub> = 6 kN đều dương. Điều đó cho biết gì?",
      opts: [["Chiều thật hướng lên, đúng chiều giả định", true, "Kết luận: X<sub>A</sub> = 0, Y<sub>A</sub> = 8 kN, Y<sub>B</sub> = 6 kN."],
        ["Phản lực thật hướng xuống", false, "Số dương nghĩa là chiều thật trùng chiều đã giả định (hướng lên)."],
        ["Dầm chưa cân bằng", false, "Ba phương trình cân bằng đều thỏa và đã kiểm tra bằng Σm<sub>B</sub> = 0, nên dầm cân bằng."]],
      hints: ["So dấu kết quả với chiều đã vẽ.", "Dương: cùng chiều giả định.", "Đáp án: chiều thật hướng lên."] }
  ];
  /* D6 (rà soát lần 5, mục IV): lộ trình Tĩnh học cùng kiểu ba chương kia: Nhận dạng → Giải phóng → Cân bằng → Phản lực → Kiểm tra.
   * 12 thẻ chia thành 5 phần; lộ trình chỉ đánh dấu phần đang học (đi qua từng thẻ bằng nút Tiếp vì mỗi thẻ có câu hỏi). */
  var TINH_PHASES = [["Nhận dạng", 1, 3], ["Giải phóng liên kết", 4, 5], ["Cân bằng", 6, 8], ["Phản lực", 9, 10], ["Kiểm tra", 11, 12]];
  /* Rà soát 23/12 (việc 1): lộ trình Tĩnh học bấm được như ba chương kia. Phần đã tới: chuyển tới bước đầu của phần đó
   * (đi lùi/tiến bằng nút Trước/Tiếp, bước đã trả lời mới tiến được). Phần chưa tới: mờ đi, bấm thì báo làm phần đang học trước. */
  function pathMsg(nav, text) {
    var m = nav.querySelector(".hoc-path-msg");
    if (!m) {
      m = document.createElement("p");
      m.className = "hoc-path-msg";
      m.setAttribute("role", "status");
      nav.appendChild(m);
    }
    m.hidden = !text;
    m.textContent = "";
    if (text) setTimeout(function () { m.innerHTML = text; }, 30);
  }
  function buildTinhPath() {
    var stepper = main.querySelector("#tab-hoc .stepper"), list = $("step-list");
    if (!stepper || !list || $("hoc-path")) return;
    var nav = document.createElement("nav");
    nav.id = "hoc-path";
    nav.className = "hoc-path";
    nav.setAttribute("aria-label", "Lộ trình bài học");
    nav.innerHTML = "<p class=\"hoc-path-title\">Lộ trình bài học</p><ol>" + TINH_PHASES.map(function (ph, i) {
      return "<li><button type=\"button\" class=\"hoc-path-btn\" data-i=\"" + i + "\"><span class=\"hoc-path-no\">" + (i + 1) + "</span>" + ph[0] +
        " <span class=\"hoc-path-range\">(bước " + ph[1] + "–" + ph[2] + ")</span></button></li>";
    }).join("") + "</ol>";
    stepper.parentNode.insertBefore(nav, stepper);
    var reached = 1;
    function cur() {
      return Array.prototype.findIndex.call(list.querySelectorAll(".step"), function (li) { return li.classList.contains("active"); }) + 1;
    }
    function sync() {
      var k = cur();
      // Đã tới bước k; bước k đã trả lời đúng (nút Tiếp mở) thì coi như tới được bước k + 1
      var nx = $("step-next");
      reached = Math.max(reached, k + (nx && !nx.disabled ? 1 : 0));
      Array.prototype.forEach.call(nav.querySelectorAll(".hoc-path-btn"), function (b, i) {
        var on = k >= TINH_PHASES[i][1] && k <= TINH_PHASES[i][2];
        if (on) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
        b.classList.toggle("is-locked", TINH_PHASES[i][1] > reached);
      });
    }
    nav.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".hoc-path-btn") : null;
      if (!b) return;
      var i = Number(b.getAttribute("data-i")), want = TINH_PHASES[i][1];
      sync();
      if (want > reached) {
        var at = TINH_PHASES.filter(function (ph) { return cur() >= ph[1] && cur() <= ph[2]; })[0];
        pathMsg(nav, "Em làm xong bước " + cur() + (at ? " (phần " + at[0] + ")" : "") + " trước, rồi mới sang phần " + TINH_PHASES[i][0] + ".");
        return;
      }
      pathMsg(nav, "");
      var guard = 0;
      while (cur() > want && guard++ < 20) $("step-prev").click();
      while (cur() < want && guard++ < 40) { var nx = $("step-next"); if (!nx || nx.disabled) break; nx.click(); }
      var act = list.querySelector(".step.active h3");
      if (act && act.scrollIntoView) act.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    new MutationObserver(sync).observe(list, { attributes: true, subtree: true, attributeFilter: ["class"] });
    var nb = $("step-next");
    if (nb) new MutationObserver(sync).observe(nb, { attributes: true, attributeFilter: ["disabled"] });
    sync();
  }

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
      if (window.TinhTool && window.TinhTool.self) window.TinhTool.self(true);
      show("lam");
      if (sol && sol.scrollIntoView) setTimeout(function () { sol.scrollIntoView({ behavior: "smooth", block: "start" }); }, 50);
    });
  }

  /* ===== Tab Học: lộ trình đến kết quả cuối của chương (hiệu chỉnh chuyên sâu 20/12, mục VII) =====
   * Phần 1 là Học từng bước vẽ biểu đồ (có câu hỏi). Các phần sau dùng đúng các phần "Hướng dẫn tôi…" sẵn có của công cụ
   * (ứng suất, kiểm tra bền, biến dạng / góc xoắn, kiểm tra cứng / chọn kích thước); số liệu lấy từ đề đang xét hoặc ví dụ giáo trình. */
  /* D6 (rà soát lần 5, mục IV): lộ trình bốn chương cùng một kiểu, mỗi phần là một bước của bài toán.
   * Phần tử thứ 3 (tùy chọn) cho biết phần đó ứng với bước nào của Học từng bước ({ g: [chỉ số bước] }) hoặc của công cụ
   * kiểm tra bền ({ ben: "w" | "check" | "size" }), để lộ trình tự đánh dấu phần đang học. */
  var PATHS = {
    nz: [["Biểu đồ " + "N<sub>z</sub>", ["nz-btn-guide"]],
      ["Ứng suất σ<sub>z</sub>", ["nz-btn-stress", "nz-stress-go"]],
      ["Kiểm tra bền", ["nz-btn-stress", "nz-stress-go", "nz-check-guide"]],
      ["Biến dạng dài ΔL", ["nz-btn-stress", "nz-stress-go", "nz-elong-guide"]]],
    mz: [["Biểu đồ M<sub>z</sub>", ["mz-btn-guide"]],
      ["Ứng suất τ<sub>max</sub>", ["mz-btn-tau", "@ex", "mz-tau-go"]],
      ["Kiểm tra bền", ["mz-btn-tau", "@ex", "mz-tau-go", "mz-check-guide"]],
      ["Góc xoắn φ", ["mz-btn-tau", "@ex", "mz-tau-go", "mz-twist-guide"]],
      ["Kiểm tra cứng", ["mz-btn-tau", "@ex", "mz-tau-go", "mz-twist-go", "mz-stiff-guide"]]],
    uon: [["Phản lực", ["uon-btn-guide"], { g: [0, 1] }],
      ["Q<sub>y</sub>", ["uon-btn-guide"], { g: [2] }],
      ["M<sub>x</sub>", ["uon-btn-guide"], { g: [3] }],
      ["Mặt cắt nguy hiểm", ["uon-btn-guide"], { g: [4] }],
      ["W<sub>x</sub>", ["uon-btn-ben", "uon-ben-guide"], { ben: "w" }],
      ["Kiểm tra bền", ["uon-btn-ben", "uon-ben-guide"], { ben: "check" }],
      ["Chọn kích thước", ["uon-btn-ben", "uon-size-go"], { ben: "size" }]]
  };
  // Xoắn: phần 2–4 cần d, [τ], G, [θ]: dùng Ví dụ 8 của giáo trình (Hình 8.18, có đủ các số này) khi đề đang xét chưa có
  var PATH_NOTE = { mz: "Phần 2–5 dùng Ví dụ 8 của giáo trình (Hình 8.18): có đủ d, [τ], G và [θ].",
    nz: "Phần 2–4 dùng F, [σ], E điền sẵn trong công cụ (sửa được).", uon: "Phần 1–4 là Học từng bước trên đề đang xét. Phần 5–7 điền sẵn mặt cắt tròn đặc D = 12 cm và [σ] theo Ví dụ 7 (Hình 6.17) của giáo trình (sửa được)." };
  function buildPath() {
    var steps = PATHS[P], slot = $("slot-hoc");
    if (!steps || !slot || $("hoc-path")) return;
    var nav = document.createElement("nav");
    nav.id = "hoc-path";
    nav.className = "hoc-path";
    nav.setAttribute("aria-label", "Lộ trình bài học");
    nav.innerHTML = "<p class=\"hoc-path-title\">Lộ trình bài học</p><ol>" + steps.map(function (st, i) {
      return "<li><button type=\"button\" class=\"hoc-path-btn\" data-i=\"" + i + "\"" + (i === 0 ? " aria-current=\"step\"" : "") + "><span class=\"hoc-path-no\">" + (i + 1) + "</span>" + st[0] + "</button></li>";
    }).join("") + "</ol><p class=\"hoc-path-note\">" + PATH_NOTE[P] + "</p>";
    slot.parentNode.insertBefore(nav, slot);
    var exDone = false;
    var picked = -1;
    // Rà soát 23/12 (việc 1): phần của Học từng bước (g) chưa tới thì báo "làm xong bước … trước" và làm mờ phần đó
    var reachedG = 0;
    function guideAt() {
      var pn = $(P + "-panel"), c = pn && pressed(P + "-btn-guide") ? pn.querySelector(".step-counter") : null;
      var m = c ? /Bước (\d+)/.exec(c.textContent) : null;
      if (!m) return -1;
      var gi = Number(m[1]) - 1, nx = $(P + "-g-next");
      reachedG = Math.max(reachedG, gi + (nx && !nx.disabled ? 1 : 0));
      return gi;
    }
    function lockMarks() {
      guideAt();
      Array.prototype.forEach.call(nav.querySelectorAll(".hoc-path-btn"), function (b, j) {
        var g = steps[j][2] && steps[j][2].g;
        b.classList.toggle("is-locked", !!g && g[0] > reachedG);
      });
    }
    function run(i) {
      var stop = false;
      var g = steps[i][2] && steps[i][2].g;
      if (g) {
        var gi = guideAt();
        if (gi >= 0 && g[0] > reachedG) {
          var here = steps.filter(function (st) { return st[2] && st[2].g && st[2].g.indexOf(gi) >= 0; })[0];
          pathMsg(nav, "Em làm xong bước " + (gi + 1) + (here ? " (phần " + here[0] + ")" : "") + " trước, rồi mới sang phần " + steps[i][0] + ".");
          return;
        }
        if (gi >= 0) {
          pathMsg(nav, "");
          var guard = 0, pv, nx2;
          while ((gi = guideAt()) > g[0] && guard++ < 20 && (pv = $(P + "-g-prev")) && !pv.disabled) pv.click();
          while ((gi = guideAt()) < g[0] && guard++ < 40 && (nx2 = $(P + "-g-next")) && !nx2.disabled) nx2.click();
          var pn0 = $(P + "-panel"), gb = pn0 && pn0.querySelector(".guide-block");
          mark(i);
          if (gb && gb.scrollIntoView) gb.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
      }
      pathMsg(nav, g && g[0] > reachedG ? "Em bắt đầu từ bước 1 (phần " + steps[0][0] + "), làm xong từng bước rồi mới tới phần " + steps[i][0] + "." : "");
      picked = i;
      var badMsg = null;
      ensureDrawn();
      steps[i][1].forEach(function (id) {
        if (id === "@ex") {
          // chọn Ví dụ 8 trong ô "Chọn ví dụ giáo trình" của phần Ứng suất tiếp (chỉ lần đầu, giữ số em đã sửa)
          if (exDone) return;
          var sel = tool().querySelector("#" + P + "-panel select");
          if (sel) {
            var k = Array.prototype.findIndex.call(sel.options, function (o) { return /Ví dụ 8/.test(o.textContent); });
            if (k > 0) { sel.selectedIndex = k; sel.dispatchEvent(new Event("change", { bubbles: true })); exDone = true; }
          }
          return;
        }
        var b = $(id);
        if (stop || !b || b.disabled) return;
        // Ô dữ kiện còn trống (Uốn: tiết diện, [σ]): đưa em tới ô đó để nhập theo đề, không bấm tính khi chưa có số
        if (/-(go|guide)$/.test(id)) {
          var empty = Array.prototype.filter.call(tool().querySelectorAll("#" + P + "-panel input"), function (x) { return x.offsetParent && !x.value.trim(); })[0];
          if (empty && /ben|size/.test(id)) {
            stop = true; badMsg = empty; empty.focus({ preventScroll: true });
            // Sửa 24/12: nói rõ vì sao dừng, ngay dưới ô còn trống
            var fe = $(empty.id + "-err") || (empty.closest(".field") || empty.parentNode).querySelector(".field-error");
            if (fe && !fe.textContent.trim()) fe.textContent = "Ô này còn trống: em nhập số theo đề rồi bấm lại.";
            return;
          }
        }
        // nút chế độ đang bật thì không bấm lại (bấm lại sẽ dựng lại từ đầu)
        if (b.hasAttribute("aria-pressed") && b.getAttribute("aria-pressed") === "true") return;
        b.click();
        // Sửa 24/12: bước tính vừa báo lỗi (D = 0, ô trống…) thì dừng ở đó và đưa em tới lời báo, không bấm tiếp trong im lặng
        if (/-go$/.test(id)) {
          var bm = $(id.replace(/-go$/, "-msg"));
          if (bm && bm.offsetParent && /is-error/.test(bm.className) && bm.textContent.trim()) { stop = true; badMsg = bm; }
        }
      });
      Array.prototype.forEach.call(nav.querySelectorAll(".hoc-path-btn"), function (b, j) {
        if (j === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      });
      var pn = $(P + "-panel");
      var g = pn ? pn.querySelectorAll(".guide-block") : [];
      var tgt = g.length ? g[g.length - 1] : pn;
      if (badMsg && /-msg$/.test(badMsg.id || "")) {
        // Sửa 24/12 (việc 1): nút tính trước đó không ra kết quả → dừng chuỗi, nhắn, đưa con trỏ tới ô báo đỏ
        pathMsg(nav, "Hãy bấm Tính ứng suất trước (kiểm tra lại các ô báo đỏ).");
        var badIn = tool().querySelector("#" + P + "-panel input[aria-invalid=true]");
        if (badIn) { badIn.focus({ preventScroll: true }); badIn.scrollIntoView({ behavior: "smooth", block: "center" }); }
        else if (badMsg.scrollIntoView) badMsg.scrollIntoView({ behavior: "smooth", block: "center" });
      } else if (badMsg && badMsg.scrollIntoView) badMsg.scrollIntoView({ behavior: "smooth", block: "center" });
      else if (i > 0 && tgt && tgt.scrollIntoView) tgt.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    nav.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".hoc-path-btn") : null;
      if (b) run(Number(b.getAttribute("data-i")));
    });
    // Đánh dấu phần đang học theo bước của Học từng bước hoặc công cụ kiểm tra bền (Uốn)
    function mark(i) {
      Array.prototype.forEach.call(nav.querySelectorAll(".hoc-path-btn"), function (b, j) {
        if (j === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      });
    }
    function syncPath() {
      if (current !== "hoc") return;
      var pn = $(P + "-panel");
      if (!pn) return;
      var k = -1;
      if (pressed(P + "-btn-guide")) {
        var c = pn.querySelector(".step-counter"), m = c ? /Bước (\d+)/.exec(c.textContent) : null;
        var gi = m ? Number(m[1]) - 1 : 0;
        steps.forEach(function (st, j) { if (st[2] && st[2].g && st[2].g.indexOf(gi) >= 0) k = j; });
      } else if (P === "uon" && pressed("uon-btn-ben")) {
        var size = $("uon-size-out"), bc = pn.querySelector("#uon-ben-out .step-counter, .guide-block .step-counter");
        var bm = bc ? /Bước (\d+)/.exec(bc.textContent) : null;
        var want = size && size.innerHTML.trim() ? "size" : bm && Number(bm[1]) <= 2 ? "w" : "check";
        steps.forEach(function (st, j) { if (st[2] && st[2].ben === want) k = j; });
        // Em vừa bấm một phần của công cụ kiểm tra bền: giữ phần em chọn cho tới khi có kết quả chọn kích thước
        // (rà soát 23/12: kể cả khi đã có kết quả chọn kích thước; em bấm "Tính kích thước" thì về phần 7)
        if (picked >= 0 && steps[picked][2] && steps[picked][2].ben) k = picked;
      }
      if (k >= 0) mark(k);
      lockMarks();
    }
    var pnl = $(P + "-panel");
    if (pnl && typeof MutationObserver !== "undefined" && steps.some(function (st) { return st[2]; })) {
      new MutationObserver(syncPath).observe(pnl, { childList: true, subtree: true, characterData: true });
    }
    // Nút "Phần tiếp theo" ở bước cuối của Học từng bước cũng chuyển lộ trình sang phần 2
    main.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("#uon-size-go") && e.isTrusted) picked = -1;
      var go = e.target.closest ? e.target.closest("[data-go]") : null;
      if (go && current === "hoc") setTimeout(function () { run(1); }, 0);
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
          return "<option value=\"" + i + "\">" + (i + 1) + ". " + (h ? (window.chuDoc ? window.chuDoc(h) : h.textContent) : "Bài " + (i + 1)) + "</option>";
        }).join("") + "</select>";
      list.insertBefore(wrap, cards[0]);
      var sel = wrap.querySelector("select");
      function pick(k) {
        cards.forEach(function (c, i) { c.hidden = i !== k; });
        if (window.KyHieu && window.KyHieu.wake) window.KyHieu.wake(cards[k]);   // công thức của bài vẽ khi em chọn tới
      }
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
    if (el && el.tagName === "DETAILS") el.open = true;
    if (el && el.scrollIntoView && !el.classList.contains("tab-panel")) el.scrollIntoView({ block: "start" });
  });
  document.addEventListener("DOMContentLoaded", function () {
    var name = fromHash(), h = location.hash;
    // Chờ công cụ của chương khởi tạo xong (cùng sự kiện DOMContentLoaded, gắn trước)
    setTimeout(function () {
      buildPicker();
      initTinhCards();
      watchFull();
      watchModeButtons();
      if (!TINH) buildPath(); else buildTinhPath();
      show(name);
      if (h && h !== "#lam-bai" && h !== "#tra-cuu" && !/^#tu-tao/.test(h)) {
        var el = document.getElementById(decodeURIComponent(h.slice(1)));
        if (el && el.tagName === "DETAILS") el.open = true;
        if (el && el.scrollIntoView) el.scrollIntoView({ block: "start" });
      }
    }, 0);
  });
})();
