/* Người dùng bật "giảm chuyển động" trong hệ điều hành: mọi lệnh cuộn của trang nhảy thẳng, không cuộn trượt */
(function () {
  "use strict";
  if (!window.matchMedia || !Element.prototype.scrollIntoView) return;
  var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  var orig = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (arg) {
    if (mq.matches && arg && typeof arg === "object" && arg.behavior === "smooth") {
      var a = {}; for (var k in arg) a[k] = arg[k];
      a.behavior = "auto";
      return orig.call(this, a);
    }
    return orig.apply(this, arguments);
  };
})();

/* D6: mép dưới thật của các thanh cố định ở đầu trang (đầu trang, thanh tab, thanh mục lục; có thể 2 dòng, đổi theo cỡ màn hình
 * và chế độ Trình chiếu). Dùng để cuộn tới một mục mà không để thanh che tiêu đề. Cũng ghi vào biến CSS --bars-h. */
window.fixedBarsBottom = function () {
  var els = Array.prototype.slice.call(document.querySelectorAll(".site-header, .tabbar-wrap, .subnav-bar"));
  var bottom = 0;
  for (var pass = 0; pass < 3; pass++) {
    els.forEach(function (x) {
      var cs = getComputedStyle(x);
      if (cs.position !== "sticky" && cs.position !== "fixed") return;
      if (cs.display === "none" || cs.visibility === "hidden") return;
      var r = x.getBoundingClientRect();
      if (r.height > 0 && r.top <= bottom + 1 && r.bottom > bottom) bottom = r.bottom;
    });
  }
  return Math.round(bottom);
};
(function () {
  "use strict";
  function measure() {
    // Đo khi trang ở đầu: thanh tab nằm ngay dưới đầu trang
    var h = document.querySelector(".site-header"), t = document.querySelector(".tabbar-wrap");
    var sum = (h ? h.offsetHeight : 0) + (t ? t.offsetHeight : 0);
    if (sum) document.documentElement.style.setProperty("--bars-h", sum + "px");
  }
  document.addEventListener("DOMContentLoaded", measure);
  window.addEventListener("resize", measure);
  window.addEventListener("load", measure);
})();

/* Cơ ứng dụng C – Học từ căn bản
 * Các tính năng tương tác: menu điện thoại, thẻ giải phóng liên kết,
 * bài tập trắc nghiệm và hướng dẫn từng bước.
 */
(function () {
  "use strict";

  /* ===== Menu trên điện thoại ===== */
  function initNav() {
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.getElementById("main-nav");
    if (!toggle || !nav) return;

    function setOpen(open) {
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
    }

    toggle.addEventListener("click", function () {
      setOpen(!nav.classList.contains("open"));
    });

    // Đóng menu sau khi chọn một mục
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setOpen(false);
    });
  }

  /* ===== Thẻ liên kết: bật/tắt giải phóng liên kết ===== */
  function initSupportCards() {
    var buttons = document.querySelectorAll(".toggle-release");
    buttons.forEach(function (btn) {
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", function () {
        var card = btn.closest(".support-card");
        var released = card.classList.toggle("released");
        btn.setAttribute("aria-pressed", String(released));
        btn.textContent = released ? "Lắp lại liên kết" : "Giải phóng liên kết";
      });
    });
  }

  /* ===== Bài tập trắc nghiệm ===== */
  var QUESTIONS = [
    {
      q: "Gối cố định (bản lề cố định) trong bài toán phẳng có bao nhiêu thành phần phản lực chưa biết?",
      options: ["1", "2", "3", "0"],
      answer: 1,
      explain: "Theo giáo trình, phản lực của bản lề cố định có phương bất kỳ, được phân tích thành hai thành phần vuông góc X<sub>A</sub>, Y<sub>A</sub> → 2 ẩn."
    },
    {
      q: "Phản lực của gối di động (bản lề di động) có giá như thế nào?",
      options: [
        "Song song với mặt tựa",
        "Theo phương bất kỳ",
        "Vuông góc với mặt tựa",
        "Luôn nằm ngang"
      ],
      answer: 2,
      explain: "Phản lực Y của gối di động (bản lề di động) đặt tại tâm chốt, giá vuông góc với mặt tựa, chiều chưa biết (1 ẩn)."
    },
    {
      q: "Ngàm phẳng có những phản lực nào?",
      options: [
        "Chỉ có X và Y",
        "X, Y và mômen m",
        "Chỉ có mômen m",
        "Chỉ có một lực N"
      ],
      answer: 1,
      explain: "Theo giáo trình, phản lực ngàm gồm thành phần X<sub>A</sub>, thành phần Y<sub>A</sub> và mômen tập trung tại ngàm (3 ẩn)."
    },
    {
      q: "Lực căng của dây mềm có phương, chiều như thế nào?",
      options: [
        "Trùng với dây treo, chiều từ điểm treo đến vật",
        "Vuông góc với dây",
        "Trùng với dây treo, chiều từ vật khảo sát đến điểm treo",
        "Thẳng đứng hướng xuống"
      ],
      answer: 2,
      explain: "Theo giáo trình, lực căng T đặt tại điểm dây buộc vào vật, giá trùng với dây treo, chiều từ vật khảo sát đến điểm treo."
    },
    {
      q: "Phản lực của mặt tựa nhẵn (không ma sát) có phương, chiều như thế nào?",
      options: [
        "Vuông góc với mặt tiếp xúc chung, chiều từ tiếp điểm vào vật",
        "Song song với mặt tiếp xúc",
        "Vuông góc với mặt tiếp xúc chung, chiều từ vật ra tiếp điểm",
        "Theo phương của trọng lực"
      ],
      answer: 0,
      explain: "Theo giáo trình, phản lực N của liên kết tựa nhẵn đặt tại điểm tiếp xúc, giá vuông góc với mặt tiếp xúc chung, chiều từ tiếp điểm vào vật khảo sát."
    },
    {
      q: "“Giải phóng liên kết” nghĩa là gì?",
      options: [
        "Bỏ hết các lực tác dụng lên vật",
        "Bỏ liên kết và thay bằng phản lực liên kết tương ứng",
        "Thêm liên kết để vật đứng yên",
        "Chỉ vẽ lại vật cho đẹp"
      ],
      answer: 1,
      explain: "Giải phóng liên kết là tách riêng vật khảo sát khỏi liên kết và thay các liên kết bằng các phản lực liên kết tương ứng. Khi đó vật khảo sát được xem là vật tự do cân bằng dưới tác dụng của lực chủ động và phản lực liên kết."
    },
    {
      q: "Dầm AB có A là gối cố định, B là gối di động. Tổng số phản lực chưa biết là bao nhiêu?",
      options: ["2", "3", "4", "5"],
      answer: 1,
      explain: "Gối cố định A có 2 ẩn (X<sub>A</sub>, Y<sub>A</sub>), gối di động B có 1 ẩn (Y<sub>B</sub>). Tổng cộng 3 ẩn."
    },
    {
      q: "Phản lực S của liên kết thanh có giá như thế nào?",
      options: [
        "Vuông góc với đường nối hai tâm bản lề",
        "Luôn thẳng đứng",
        "Luôn nằm ngang",
        "Là đường nối hai tâm bản lề ở hai đầu thanh"
      ],
      answer: 3,
      explain: "Theo giáo trình, phản lực S đặt tại tâm bản lề gắn với vật, giá là đường nối hai tâm bản lề ở hai đầu thanh, chiều phụ thuộc thanh chịu kéo hay nén."
    }
  ];

  function initQuiz() {
    var container = document.getElementById("quiz");
    var scoreEl = document.getElementById("quiz-score");
    var doneEl = document.getElementById("quiz-done");
    var totalEl = document.getElementById("quiz-total");
    var resetBtn = document.getElementById("quiz-reset");
    if (!container) return;

    var score = 0;
    var done = 0;
    // A9: lưu câu đã chọn trên máy (localStorage); trình duyệt chặn lưu thì vẫn chạy, chỉ không lưu
    var SAVE_KEY = "cudc-v1:quiz:" + (container.getAttribute("data-quiz") || "tinh-hoc");
    var store = null;
    try { store = window.localStorage; store.setItem("__cudc_test", "1"); store.removeItem("__cudc_test"); }
    catch (e) { store = null; }
    function loadAnswers() {
      if (!store) return {};
      try {
        var o = JSON.parse(store.getItem(SAVE_KEY) || "{}");
        return o && o.n === QUESTIONS.length && o.a && typeof o.a === "object" ? o.a : {};
      } catch (e) { return {}; }
    }
    function saveAnswers(a) {
      if (!store) return;
      try { store.setItem(SAVE_KEY, JSON.stringify({ n: QUESTIONS.length, a: a })); } catch (e) { /* bỏ qua */ }
    }
    var answers = {};

    function updateScore() {
      scoreEl.textContent = String(score);
      doneEl.textContent = String(done);
      totalEl.textContent = String(QUESTIONS.length);
    }

    function render(restore) {
      score = 0;
      done = 0;
      answers = restore ? loadAnswers() : {};
      container.innerHTML = "";

      QUESTIONS.forEach(function (item, qi) {
        var card = document.createElement("div");
        card.className = "question";

        var fieldset = document.createElement("fieldset");
        var legend = document.createElement("legend");
        legend.textContent = "Câu " + (qi + 1) + ". " + item.q;
        fieldset.appendChild(legend);

        var options = document.createElement("div");
        options.className = "options";

        item.options.forEach(function (text, oi) {
          var label = document.createElement("label");
          label.className = "option";

          var input = document.createElement("input");
          input.type = "radio";
          input.name = "q" + qi;
          input.value = String(oi);

          var span = document.createElement("span");
          span.textContent = String.fromCharCode(65 + oi) + ". " + text;

          label.appendChild(input);
          label.appendChild(span);
          options.appendChild(label);
        });

        var feedback = document.createElement("p");
        feedback.className = "feedback";
        feedback.setAttribute("aria-live", "polite");

        fieldset.appendChild(options);
        card.appendChild(fieldset);
        card.appendChild(feedback);
        container.appendChild(card);

        function choose(chosen) {
          if (card.classList.contains("answered")) return;
          var labels = options.querySelectorAll(".option");
          if (!labels[chosen]) return;
          labels[chosen].querySelector("input").checked = true;
          var isCorrect = chosen === item.answer;

          card.classList.add("answered");
          labels[item.answer].classList.add("correct");
          if (!isCorrect) labels[chosen].classList.add("wrong");
          options.querySelectorAll("input").forEach(function (inp) {
            inp.disabled = true;
          });

          feedback.className = "feedback " + (isCorrect ? "is-correct" : "is-wrong");
          // item.explain là chuỗi cố định trong mã, có thẻ <sub> cho ký hiệu
          feedback.innerHTML = (isCorrect ? "✔ Chính xác! " : "✘ Chưa đúng. Đáp án đúng là " +
            String.fromCharCode(65 + item.answer) + ". ") + item.explain;

          done += 1;
          if (isCorrect) score += 1;
          updateScore();
        }
        options.addEventListener("change", function (e) {
          if (card.classList.contains("answered")) return;
          var chosen = Number(e.target.value);
          choose(chosen);
          answers[qi] = chosen;
          saveAnswers(answers);
        });
        if (typeof answers[qi] === "number") choose(answers[qi]);
      });

      updateScore();
    }

    resetBtn.addEventListener("click", function () {
      if (store) { try { store.removeItem(SAVE_KEY); } catch (e) { /* bỏ qua */ } }
      render(false);
    });
    render(true);
  }

  /* ===== Hướng dẫn từng bước ===== */
  function initStepper() {
    var figure = document.getElementById("fbd");
    var steps = document.querySelectorAll("#step-list .step");
    var prevBtn = document.getElementById("step-prev");
    var nextBtn = document.getElementById("step-next");
    var counter = document.getElementById("step-counter");
    var progress = document.getElementById("step-progress");
    if (!figure || !steps.length) return;

    var total = steps.length;
    var current = 1;

    function show(n) {
      current = Math.min(Math.max(n, 1), total);
      steps.forEach(function (step) {
        step.classList.toggle("active", Number(step.dataset.step) === current);
      });
      figure.setAttribute("data-step", String(current));
      counter.textContent = "Bước " + current + " / " + total;
      progress.style.width = (current / total) * 100 + "%";
      prevBtn.disabled = current === 1;
      nextBtn.textContent = current === total ? "Làm lại ↺" : "Tiếp →";
      // D6 (rà soát lần 5, trang 6): lời mời "Tự giải lại ví dụ này" chỉ hiện khi đã tới bước cuối (giữ hiện sau đó)
      var cont = document.querySelector(".example-continue");
      if (cont) { if (current === total) reachedEnd = true; cont.hidden = !reachedEnd; }
    }
    var reachedEnd = false;

    /* D6 (rà soát lần 5, trang 6): đổi bước mà phần đầu của hình hoặc tiêu đề bước đã khuất dưới các thanh cố định
     * (đầu trang + thanh tab, đo chiều cao thật) thì cuộn lại cho cả hai nằm dưới mép thanh thêm 16 px. */
    function keepInView() {
      var bars = window.fixedBarsBottom ? window.fixedBarsBottom() : 0;
      var act = document.querySelector("#step-list .step.active h3");
      var tops = [figure.getBoundingClientRect().top];
      if (act) tops.push(act.getBoundingClientRect().top);
      var top = Math.min.apply(null, tops);
      if (top < bars + 12) window.scrollBy(0, top - (bars + 16));
    }

    prevBtn.addEventListener("click", function () {
      show(current - 1);
      keepInView();
    });

    nextBtn.addEventListener("click", function () {
      show(current === total ? 1 : current + 1);
      keepInView();
    });

    show(1);
  }

  // Thu gọn lý thuyết (A1): mỗi section[data-fold] chỉ hiện nhãn, tiêu đề, một dòng tóm tắt và nút mở.
  // Liên kết tới một chỗ bên trong phần đang thu gọn thì tự mở phần đó trước.
  function initFold() {
    var n = 0;
    Array.prototype.forEach.call(document.querySelectorAll("section[data-fold]"), function (sec) {
      var box = sec.querySelector(".container");
      var h2 = box && box.querySelector("h2");
      if (!h2) return;
      var body = document.createElement("div");
      body.className = "fold-body";
      body.id = "fold-" + (++n);
      body.hidden = true;
      while (h2.nextSibling) body.appendChild(h2.nextSibling);
      var bar = document.createElement("div");
      bar.className = "fold-bar";
      var lead = document.createElement("p");
      lead.className = "fold-lead";
      lead.innerHTML = sec.getAttribute("data-fold-lead") || "";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-outline btn-small fold-btn";
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-controls", body.id);
      var label = sec.getAttribute("data-fold-btn") || "Xem";
      btn.textContent = label;
      btn.addEventListener("click", function () { setOpen(!body.hidden ? false : true); });
      function setOpen(open) {
        body.hidden = !open;
        sec.classList.toggle("is-folded", !open);
        btn.setAttribute("aria-expanded", String(open));
        btn.textContent = open ? "Thu gọn" : label;
      }
      sec._foldOpen = function () { setOpen(true); };
      bar.appendChild(lead);
      bar.appendChild(btn);
      box.insertBefore(bar, h2.nextSibling);
      box.appendChild(body);
      sec.classList.add("is-folded");
    });
  }

  function openFoldFor(target) {
    var sec = target && target.closest ? target.closest("section[data-fold]") : null;
    if (sec && sec._foldOpen && sec.classList.contains("is-folded")) sec._foldOpen();
  }

  function initFoldLinks() {
    document.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest("a[href^='#']") : null;
      if (!a || a.hasAttribute("data-try")) return;
      var id = decodeURIComponent(a.getAttribute("href").slice(1));
      if (id) openFoldFor(document.getElementById(id));
    });
    function fromHash() {
      var id = decodeURIComponent(location.hash.slice(1));
      var t = id && document.getElementById(id);
      if (t && t.closest("section[data-fold].is-folded")) { openFoldFor(t); t.scrollIntoView(); }
    }
    window.addEventListener("hashchange", fromHash);
    fromHash();
  }

  // Nút "Làm thử 1 bài" (A1): nạp ví dụ có sẵn, mở chế độ hướng dẫn từng bước rồi cuộn tới đó.
  function initTry() {
    Array.prototype.forEach.call(document.querySelectorAll("a.btn-try"), function (a) {
      a.addEventListener("click", function (e) {
        var clicks = (a.getAttribute("data-try") || "").split("|").filter(Boolean);
        var show = document.querySelector(a.getAttribute("data-try-show") || a.getAttribute("href"));
        if (!clicks.length && !show) return;
        e.preventDefault();
        clicks.forEach(function (sel) { var el = document.querySelector(sel); if (el && !el.disabled) el.click(); });
        // Rà soát lần 2: "Làm thử 1 bài" chỉ hiện hình và bước đầu tiên; phần nhập dữ kiện gập vào nút "Đổi dữ kiện".
        var builder = show && show.closest ? show.closest(".builder") : null;
        if (builder) setTryMode(builder, true);
        if (show && !a.hasAttribute("data-noscroll")) {
          openFoldFor(show);
          var target = builder ? builder.previousElementSibling || show : show;
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });
  }

  function setTryMode(builder, on) {
    var bar = builder.previousElementSibling && builder.previousElementSibling.classList.contains("try-bar") ? builder.previousElementSibling : null;
    if (on && !bar) {
      bar = document.createElement("div");
      bar.className = "try-bar";
      var khung = !!document.querySelector(".khung");
      bar.innerHTML = (khung ? "<p class=\"try-bar-text\">Muốn thử với số liệu khác?</p>"
        : "<p class=\"try-bar-text\"><strong>Bài mở đầu.</strong> Nhìn hình, rồi làm từng bước ở phần hướng dẫn.</p>") +
        "<button type=\"button\" class=\"btn btn-outline btn-small try-edit\" aria-expanded=\"false\">" + (khung ? "Tự tạo bài toán" : "Đổi dữ kiện") + "</button>";
      builder.parentNode.insertBefore(bar, builder);
      var tb = bar.querySelector(".try-edit");
      // Hiệu chỉnh 20/12: trong khung mới, nút "Tự tạo bài toán" nằm gọn ở góc trên của hình (cạnh nút Phóng to),
      // không còn dải thông báo chạy hết bề ngang phía trên hình
      var figBox = khung ? builder.querySelector(".builder-figure") : null;
      if (figBox) { figBox.appendChild(tb); bar.hidden = true; }
      tb.addEventListener("click", function () {
        var open = builder.classList.toggle("is-try");
        this.setAttribute("aria-expanded", String(!open));
        this.textContent = open ? (khung ? "Tự tạo bài toán" : "Đổi dữ kiện") : (khung ? "Gập phần tự tạo" : "Gập phần nhập dữ kiện");
      });
    }
    builder.classList.toggle("is-try", on);
    if (bar) {
      var b = bar.querySelector(".try-edit") || builder.querySelector(".builder-figure > .try-edit");
      var kh = !!document.querySelector(".khung");
      b.setAttribute("aria-expanded", String(!on));
      b.textContent = on ? (kh ? "Tự tạo bài toán" : "Đổi dữ kiện") : (kh ? "Gập phần tự tạo" : "Gập phần nhập dữ kiện");
    }
  }

  window.TryMode = { set: setTryMode };

  // "Nhìn hình, chọn dấu": bấm sai thì giải thích vì sao, bấm đúng thì mở câu tiếp theo
  function initSignPick() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-sign-pick]"), function (box) {
      var qs = box.querySelectorAll(".sign-pick-q");
      Array.prototype.forEach.call(qs, function (q, i) {
        var msg = q.querySelector(".sign-pick-msg");
        var opts = q.querySelectorAll(".sign-pick-opt");
        Array.prototype.forEach.call(opts, function (btn) {
          btn.addEventListener("click", function () {
            var ok = btn.hasAttribute("data-ok");
            Array.prototype.forEach.call(opts, function (o) { o.classList.remove("is-ok", "is-bad"); o.setAttribute("aria-pressed", "false"); });
            btn.classList.add(ok ? "is-ok" : "is-bad");
            btn.setAttribute("aria-pressed", "true");
            msg.textContent = btn.getAttribute("data-msg");
            msg.className = "sign-pick-msg " + (ok ? "is-ok" : "is-bad");
            if (ok && qs[i + 1]) qs[i + 1].hidden = false;
          });
        });
      });
    });
  }

  /* Trang chủ "Học tiếp" (rà soát lần 4): chỉ hiện khi máy này có bài làm đã lưu thật (A9, localStorage).
   * Không đoán tiến độ: ghi đúng số bài đã bấm "Kiểm tra đáp án" ở từng chương. */
  function initContinue() {
    var box = document.getElementById("tiep-tuc"), list = document.getElementById("continue-list");
    if (!box || !list) return;
    var st = null;
    try { st = window.localStorage; st.getItem("__cudc_test"); } catch (e) { return; }
    var read = function (k) { try { var o = JSON.parse(st.getItem(k) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } };
    var CH = [
      { n: 1, name: "Tĩnh học", href: "tinh-hoc.html", lt: "thlt", ltAnchor: "#tu-luyen", quiz: "tinh-hoc", quizAnchor: "#bai-tap" },
      { n: 2, name: "Kéo – nén đúng tâm", href: "keo-nen.html", lt: "nzlt", ltAnchor: "#bai-tap" },
      { n: 3, name: "Xoắn thuần túy", href: "xoan.html", lt: "mzlt", ltAnchor: "#bai-tap" },
      { n: 4, name: "Uốn ngang phẳng", href: "uon.html", lt: "uonlt", ltAnchor: "#bai-tap" }
    ];
    var items = [];
    CH.forEach(function (c) {
      var lt = read("cudc-v1:lt:" + c.lt);
      var checked = Object.keys(lt).filter(function (k) { return lt[k] && lt[k].c; }).length;
      var started = Object.keys(lt).length;
      var q = c.quiz ? read("cudc-v1:quiz:" + c.quiz) : {};
      var qn = q.a ? Object.keys(q.a).length : 0;
      if (!started && !qn) return;
      var parts = [];
      if (qn) parts.push(qn + " câu trắc nghiệm");
      if (started) parts.push(checked + " bài tự luyện đã kiểm tra" + (started > checked ? ", " + (started - checked) + " bài đang làm dở" : ""));
      items.push("<li><a href=\"" + c.href + (started ? c.ltAnchor : c.quizAnchor) + "\"><span class=\"continue-num\">Chương " + c.n + "</span> " +
        "<strong>" + c.name + "</strong></a><span class=\"continue-meta\">" + parts.join(" · ") + "</span></li>");
    });
    if (!items.length) return;
    list.innerHTML = items.join("");
    box.hidden = false;
  }

  /* Ba cách học thống nhất (yêu cầu 19/12 mục V): Học từng bước / Tự luyện / Xem lời giải đầy đủ.
   * Đang ở chế độ Học từng bước thì nút chế độ thành nhãn "Đang học từng bước" (không phải nút xanh thứ hai cạnh nút Tiếp). */
  function initModeLabel() {
    Array.prototype.forEach.call(document.querySelectorAll("[id$='-btn-guide']"), function (b) {
      if (b.closest && b.closest("form")) return;
      var off = b.textContent;
      var sync = function () {
        var on = b.getAttribute("aria-pressed") === "true";
        var t = on ? "Đang học từng bước" : off;
        if (b.textContent !== t) b.textContent = t;
        b.classList.toggle("is-current", on);
      };
      sync();
      if (window.MutationObserver) new MutationObserver(sync).observe(b, { attributes: true, attributeFilter: ["aria-pressed"] });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initContinue();
    initModeLabel();
    initNav();
    initSupportCards();
    initQuiz();
    initStepper();
    initSignPick();
    initFold();
    initFoldLinks();
    initTry();
  });
})();

/* Nút "Phần tiếp theo" ở bước cuối hướng dẫn: bấm nút công cụ tương ứng rồi cuộn tới phần vừa mở */
document.addEventListener("click", function (e) {
  var go = e.target.closest ? e.target.closest("[data-go]") : null;
  if (!go) return;
  var target = document.getElementById(go.getAttribute("data-go"));
  if (!target || target.disabled) return;
  target.click();
  var panel = go.closest(".nz-panel");
  if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: "smooth", block: "start" });
});

/* Phóng to hình (D3, rà soát lần 3): nút "Phóng to" trên hình công cụ và hình bài tập; bấm vào hình minh họa
 * (hinh/*.svg) cũng mở. Hình mở trong hộp thoại rộng gần hết màn hình, có nút To hơn / Nhỏ lại để xem chi tiết
 * khi chiếu lên lớp hay xem trên điện thoại. */
(function () {
  "use strict";
  if (typeof document === "undefined") return;
  var dlg, body, title, level = 0;
  var LEVELS = [1, 1.5, 2, 3];

  function ensure() {
    if (dlg) return;
    dlg = document.createElement("dialog");
    dlg.className = "fig-zoom";
    dlg.setAttribute("aria-label", "Hình phóng to");
    dlg.innerHTML = "<div class=\"fig-zoom-bar\"><p class=\"fig-zoom-title\"></p>" +
      "<button type=\"button\" class=\"btn btn-outline btn-small\" data-z=\"out\">Nhỏ lại</button>" +
      "<button type=\"button\" class=\"btn btn-outline btn-small\" data-z=\"in\">To hơn</button>" +
      "<button type=\"button\" class=\"btn btn-small\" data-z=\"close\">Đóng</button></div>" +
      "<div class=\"fig-zoom-body\"></div>";
    document.body.appendChild(dlg);
    body = dlg.querySelector(".fig-zoom-body");
    title = dlg.querySelector(".fig-zoom-title");
    dlg.addEventListener("click", function (e) {
      var b = e.target.closest("[data-z]");
      if (e.target === dlg) { dlg.close(); return; }
      if (!b) return;
      var z = b.getAttribute("data-z");
      if (z === "close") dlg.close();
      else setLevel(level + (z === "in" ? 1 : -1));
    });
  }
  function setLevel(i) {
    level = Math.max(0, Math.min(LEVELS.length - 1, i));
    var el = body.firstChild;
    if (el) el.style.width = (LEVELS[level] * 100) + "%";
    dlg.querySelector("[data-z=out]").disabled = level === 0;
    dlg.querySelector("[data-z=in]").disabled = level === LEVELS.length - 1;
  }
  function open(src, name) {
    ensure();
    var c = src.cloneNode(true);
    c.removeAttribute("id");
    c.removeAttribute("width");
    c.removeAttribute("height");
    c.removeAttribute("loading");
    c.classList.add("fig-zoom-item");
    body.innerHTML = "";
    body.appendChild(c);
    title.textContent = name || "Hình";
    setLevel(0);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    body.scrollTop = 0;
    body.scrollLeft = 0;
  }
  function figOf(box) {
    var all = box.querySelectorAll("svg, img");
    for (var i = 0; i < all.length; i++) {
      var r = all[i].getBoundingClientRect();
      if (r.width > 0 && (all[i].tagName.toLowerCase() === "img" || all[i].childNodes.length)) return all[i];
    }
    return null;
  }
  function chu(el) { return (window.chuDoc ? window.chuDoc(el) : el.textContent).replace(/\s+/g, " ").trim(); }
  function nameOf(box) {
    var t = box.querySelector(".figure-title");
    if (t && chu(t)) return chu(t);
    var card = box.closest(".lt-card");
    var h = card && card.querySelector(".lt-title, h3, h4");
    return h ? chu(h) : "Hình";
  }
  function capOf(im) {
    var f = im.closest("figure");
    var cap = f && f.querySelector("figcaption");
    return cap && chu(cap) ? chu(cap) : "Hình minh họa";
  }
  function addButtons(root) {
    Array.prototype.forEach.call(root.querySelectorAll(".builder-figure, .lt-figure"), function (box) {
      if (box.querySelector(":scope > .fig-zoom-btn")) return;
      var b = document.createElement("button");
      b.type = "button";
      b.className = "fig-zoom-btn";
      b.textContent = "Phóng to";
      b.setAttribute("aria-label", "Phóng to hình");
      box.appendChild(b);
    });
  }
  document.addEventListener("DOMContentLoaded", function () {
    addButtons(document);
    // Hình bài tập được tạo khi mở thẻ bài: thêm nút khi có hình mới
    if (typeof MutationObserver !== "undefined") {
      var queued = false;
      new MutationObserver(function () {
        if (queued) return;
        queued = true;
        requestAnimationFrame(function () { queued = false; addButtons(document); });
      }).observe(document.body, { childList: true, subtree: true });
    }
    Array.prototype.forEach.call(document.querySelectorAll("main img[src^=\"hinh/\"]"), function (im) {
      im.classList.add("fig-zoomable");
      im.setAttribute("tabindex", "0");
      im.setAttribute("role", "button");
      im.setAttribute("aria-label", (im.getAttribute("alt") || "Hình") + ". Bấm để phóng to.");
    });
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest(".fig-zoom-btn") : null;
    if (b) {
      var box = b.parentNode;
      var f = figOf(box);
      if (f) open(f, nameOf(box));
      return;
    }
    var im = e.target.closest ? e.target.closest("img.fig-zoomable") : null;
    if (im && !im.closest("a, button, dialog")) open(im, capOf(im));
  });
  document.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("fig-zoomable")) {
      e.preventDefault();
      open(e.target, capOf(e.target));
    }
  });
})();

/* Câu hỏi dự đoán dùng chung (yêu cầu 19/12 mục V, VIII): ask = { q, opts: [{ t, ok, fb }], hints: [3 mức] }.
 * Chọn một đáp án: hiện nhận xét, tô đáp án đúng, mở phần giải thích của bước. Không bắt buộc trả lời. */
window.Predict = (function () {
  "use strict";
  /* Hiệu chỉnh 20/12: thứ tự phương án được đảo theo một hạt giống chọn ngẫu nhiên khi mở trang (mỗi lượt học một thứ tự),
   * nhưng giữ nguyên cho cùng một câu trong suốt lượt: chọn sai, mở gợi ý hay quay lại bước trước đều không đổi thứ tự.
   * Chấm theo mã phương án (data-i là chỉ số gốc), không theo vị trí hiển thị.
   * Không đảo khi câu hỏi đánh dấu fixed hoặc mọi phương án là số (thứ tự 1, 2, 3 có nghĩa). */
  var SEED = Math.floor(Math.random() * 2147483647);
  function hash(str) {
    var h = SEED ^ 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function order(ask) {
    var idx = ask.opts.map(function (o, i) { return i; });
    var numeric = ask.opts.every(function (o) { return /^\s*[0-9]+\s*$/.test(String(o.t)); });
    if (ask.fixed || numeric || idx.length < 2) return idx;
    var h = hash(String(ask.q));
    for (var k = idx.length - 1; k > 0; k--) {
      h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
      var j = h % (k + 1), t = idx[k]; idx[k] = idx[j]; idx[j] = t;
    }
    return idx;
  }
  function html(ask, id) {
    return "<div class=\"predict\" role=\"group\" aria-labelledby=\"" + id + "-q\">" +
      "<p class=\"predict-label\">Em đoán trước</p>" +
      "<p class=\"predict-q\" id=\"" + id + "-q\">" + ask.q + "</p>" +
      "<div class=\"predict-opts\">" + order(ask).map(function (i) {
        var o = ask.opts[i];
        return "<button type=\"button\" class=\"predict-opt\" data-i=\"" + i + "\">" + o.t + "</button>";
      }).join("") + "</div>" +
      "<p class=\"predict-fb\" aria-live=\"polite\"></p>" +
      "<div class=\"predict-tools\">" +
      (ask.hints && ask.hints.length ? "<button type=\"button\" class=\"btn btn-outline btn-small predict-hint\">Gợi ý</button>" : "") +
      "<button type=\"button\" class=\"btn btn-outline btn-small predict-skip\">Bỏ qua, xem giải thích</button>" +
      // Chỉ hiện ở chế độ trình chiếu: giảng viên mở đáp án mà không cần chọn phương án
      "<button type=\"button\" class=\"btn btn-outline btn-small predict-show\">Hiện đáp án</button></div>" +
      "<ol class=\"predict-hints\" hidden></ol></div>";
  }
  function bind(box, ask, seen, onSeen, opt) {
    if (!box) return;
    var fb = box.querySelector(".predict-fb");
    var reveal = box.parentNode.querySelector(".predict-reveal");
    var skip = box.querySelector(".predict-skip");
    if (opt && opt.noSkip && skip) { skip.parentNode.removeChild(skip); skip = null; }
    var opts = box.querySelectorAll(".predict-opt");
    var hintBtn = box.querySelector(".predict-hint"), hintList = box.querySelector(".predict-hints");
    var level = 0;
    function open() {
      if (reveal) reveal.hidden = false;
      if (skip) skip.hidden = true;
      onSeen();
    }
    if (seen) open();
    Array.prototype.forEach.call(opts, function (b) {
      b.addEventListener("click", function () {
        var o = ask.opts[Number(b.getAttribute("data-i"))];
        Array.prototype.forEach.call(opts, function (x) {
          var xo = ask.opts[Number(x.getAttribute("data-i"))];
          x.classList.remove("is-ok", "is-bad");
          if (xo.ok && o.ok) x.classList.add("is-ok");
        });
        if (!o.ok) b.classList.add("is-bad");
        fb.innerHTML = (o.ok ? "✔ " : "✘ ") + o.fb;
        fb.className = "predict-fb " + (o.ok ? "is-ok" : "is-bad");
        if (o.ok) open();
        var sb = box.querySelector(".predict-show");
        if (o.ok && sb) { sb.textContent = "Đã hiện đáp án"; sb.disabled = true; }
      });
    });
    if (skip) skip.addEventListener("click", open);
    var show = box.querySelector(".predict-show");
    if (show) show.addEventListener("click", function () {
      var ok = Array.prototype.filter.call(opts, function (x) { return ask.opts[Number(x.getAttribute("data-i"))].ok; })[0];
      if (ok) ok.click();
      // Hiệu chỉnh 20/12 (mục XI.7): đã hiện đáp án thì nút đổi trạng thái, không bấm lại
      show.textContent = "Đã hiện đáp án";
      show.disabled = true;
    });
    if (seen && show) { show.textContent = "Đã hiện đáp án"; show.disabled = true; }
    if (hintBtn) hintBtn.addEventListener("click", function () {
      if (level >= ask.hints.length) return;
      var li = document.createElement("li");
      li.innerHTML = "<strong>Gợi ý " + (level + 1) + ":</strong> " + ask.hints[level];
      hintList.appendChild(li);
      hintList.hidden = false;
      level += 1;
      hintBtn.textContent = level >= ask.hints.length ? "Đã hiện hết gợi ý" : "Gợi ý tiếp (" + (level + 1) + "/" + ask.hints.length + ")";
      hintBtn.disabled = level >= ask.hints.length;
    });
  }
  return { html: html, bind: bind };
})();

/* Chế độ trình chiếu (yêu cầu 19/12 mục X): chữ và hình lớn hơn, gập thanh mục lục và chân trang.
 * Phím ← / → chuyển bước hướng dẫn đang thấy trên màn hình; không chạy khi đang gõ vào ô nhập. */
(function () {
  "use strict";
  var KEY = "cudc-v1:trinh-chieu";
  function store() { try { return window.sessionStorage; } catch (e) { return null; } }
  function setPresent(on, btn) {
    document.documentElement.classList.toggle("is-present", on);
    if (btn) {
      btn.setAttribute("aria-pressed", String(on));
      btn.textContent = on ? "Thoát trình chiếu" : "Trình chiếu";
    }
    var st = store();
    if (st) { try { if (on) st.setItem(KEY, "1"); else st.removeItem(KEY); } catch (e) { /* bỏ qua */ } }
  }
  function isTyping(t) {
    if (!t) return false;
    var tag = (t.tagName || "").toLowerCase();
    return tag === "input" || tag === "textarea" || tag === "select" || t.isContentEditable;
  }
  function visibleControls() {
    var list = document.querySelectorAll(".step-controls");
    var best = null, bestD = Infinity, mid = window.innerHeight / 2;
    Array.prototype.forEach.call(list, function (c) {
      if (!c.offsetParent) return;
      var r = c.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      var d = Math.abs((r.top + r.bottom) / 2 - mid);
      if (d < bestD) { bestD = d; best = c; }
    });
    // Không có thanh Trước/Tiếp trong màn hình (lời giải dài đẩy xuống dưới): dùng thanh của phần đang mở
    if (!best) best = Array.prototype.filter.call(list, function (c) { return !!c.offsetParent; })[0] || null;
    return best;
  }
  document.addEventListener("DOMContentLoaded", function () {
    var head = document.querySelector(".header-inner");
    if (head) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "present-toggle";
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = "Trình chiếu";
      btn.title = "Chữ và hình lớn hơn để chiếu lên lớp. Dùng phím ← → để chuyển bước.";
      head.appendChild(btn);
      btn.addEventListener("click", function () { setPresent(!document.documentElement.classList.contains("is-present"), btn); });
      var st = store();
      if (st && st.getItem(KEY) === "1") setPresent(true, btn);
    }
    document.addEventListener("keydown", function (e) {
      // Esc: thoát trình chiếu (không tác động khi đang gõ hoặc khi đang mở hộp phóng to hình)
      if (e.key === "Escape" && document.documentElement.classList.contains("is-present") && !isTyping(e.target) && !document.querySelector("dialog[open]")) {
        setPresent(false, document.querySelector(".present-toggle"));
        return;
      }
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || isTyping(e.target)) return;
      if (document.querySelector("dialog[open]")) return;
      var c = visibleControls();
      if (!c) return;
      var btns = c.querySelectorAll("button");
      if (!btns.length) return;
      var b = e.key === "ArrowRight" ? btns[btns.length - 1] : btns[0];
      if (!b || b.disabled || /Làm lại/.test(b.textContent)) return;
      e.preventDefault();
      b.click();
      var nc = visibleControls() || c;
      if (nc && nc.querySelector("button")) {
        var keep = e.key === "ArrowRight" ? nc.querySelectorAll("button")[nc.querySelectorAll("button").length - 1] : nc.querySelector("button");
        if (keep && keep.focus) keep.focus({ preventScroll: true });
      }
    });
  });
})();

/* Sửa lỗi (20/12): thanh mục lục vuốt ngang bị cắt chữ ở mép phải mà không có dấu hiệu. Khi còn mục ở bên phải,
 * thanh mờ dần ở mép phải và hiện mũi tên "›"; vuốt tới cuối thì hết mờ. */
(function () {
  "use strict";
  function sync(nav, bar) {
    var more = nav.scrollWidth - nav.clientWidth - nav.scrollLeft > 4;
    var less = nav.scrollLeft > 4;
    bar.classList.toggle("has-more", more);
    bar.classList.toggle("has-less", less);
  }
  document.addEventListener("DOMContentLoaded", function () {
    Array.prototype.forEach.call(document.querySelectorAll(".subnav-bar"), function (bar) {
      var nav = bar.querySelector(".subnav ul");
      if (!nav) return;
      var f = function () { sync(nav, bar); };
      nav.addEventListener("scroll", f, { passive: true });
      window.addEventListener("resize", f);
      f();
    });
  });
})();

/* Bảng trên điện thoại (hiệu chỉnh chuyên sâu 20/12, mục V): dưới 600 px mỗi dòng bảng thành một thẻ.
 * Mỗi ô nhận thêm nhãn cột (chép từ tiêu đề cột, giữ ký hiệu công thức); CSS chỉ hiện nhãn này khi màn hình hẹp.
 * Số liệu không đổi: vẫn là ô của chính bảng do công cụ tính ra. */
(function () {
  "use strict";
  var SEL = "table.summary-table, table.fc-table";
  function label(table) {
    if (table.getAttribute("data-cards")) return;
    var head = table.tHead && table.tHead.rows[0];
    if (!head || !table.tBodies.length) return;
    var names = Array.prototype.map.call(head.cells, function (c) { return c.innerHTML; });
    table.setAttribute("data-cards", names.length >= 6 ? "wide" : "1");
    Array.prototype.forEach.call(table.tBodies, function (tb) {
      Array.prototype.forEach.call(tb.rows, function (tr) {
        Array.prototype.forEach.call(tr.cells, function (td, i) {
          if (!names[i] || td.querySelector(".cell-label")) return;
          // Nội dung ô gói vào một khối để thẻ có đúng hai cột: nhãn | giá trị
          var v = document.createElement("span");
          v.className = "cell-val";
          while (td.firstChild) v.appendChild(td.firstChild);
          td.appendChild(v);
          var s = document.createElement("span");
          s.className = "cell-label";
          s.setAttribute("aria-hidden", "true");   // trình đọc màn hình vẫn đọc theo tiêu đề cột của bảng
          s.innerHTML = names[i];
          td.insertBefore(s, td.firstChild);
        });
      });
    });
  }
  // Màn hình rộng mà bảng nhiều cột vẫn tràn khung: chuyển sang thẻ (đo lại khi đổi cỡ màn hình)
  function fit(table) {
    var wrap = table.parentElement;
    if (!wrap) return;
    table.classList.remove("is-cards");
    if (table.scrollWidth > wrap.clientWidth + 1) table.classList.add("is-cards");
  }
  var ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(function (es) {
    es.forEach(function (e) { var t = e.target.querySelector(SEL); if (t) fit(t); });
  }) : null;
  function scan(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll(SEL), function (t) {
      var fresh = !t.getAttribute("data-cards");
      label(t);
      if (fresh) { fit(t); if (ro && t.parentElement) ro.observe(t.parentElement); }
    });
  }
  document.addEventListener("DOMContentLoaded", function () {
    scan();
    if (typeof MutationObserver === "undefined") return;
    var t = 0;
    new MutationObserver(function () {
      if (t) return;
      t = setTimeout(function () { t = 0; scan(); }, 30);
    }).observe(document.body, { childList: true, subtree: true });
  });
})();
