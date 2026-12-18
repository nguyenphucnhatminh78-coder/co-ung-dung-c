/* giao-dien.js — chỉ phục vụ giao diện (không liên quan đến tính toán).
   Đánh dấu mục đang đọc trên thanh mục lục của module khi cuộn trang. */
(function () {
  "use strict";
  var bar = document.querySelector(".subnav-bar");
  if (!bar) return;
  var links = Array.prototype.slice.call(bar.querySelectorAll('.subnav-link[href^="#"]'));
  var items = links.map(function (a) {
    return { link: a, target: document.getElementById(a.getAttribute("href").slice(1)) };
  }).filter(function (it) { return it.target; });
  // Mục nằm trong phần lý thuyết đang thu gọn (ẩn) thì lấy vị trí của cả phần đó
  function topOf(el) {
    var box = el.closest ? el.closest(".fold-body[hidden]") : null;
    if (box) el = box.closest("section") || el;
    return el.getBoundingClientRect().top;
  }
  if (!items.length) return;

  var current = null;
  var pinned = null;
  var pinnedReached = false;
  var pinnedAt = 0;
  var ticking = false;

  // Bấm một mục: giữ đánh dấu mục đó (hai mục có thể bắt đầu ở cùng một chỗ)
  items.forEach(function (it) {
    it.link.addEventListener("click", function () {
      pinned = it;
      pinnedReached = false;
      pinnedAt = Date.now();
      setCurrent(it);
    });
  });

  function setCurrent(item) {
    if (item === current) return;
    if (current) {
      current.link.classList.remove("is-current");
      current.link.removeAttribute("aria-current");
    }
    current = item;
    if (!item) return;
    item.link.classList.add("is-current");
    item.link.setAttribute("aria-current", "location");
    // Đưa mục đang đọc vào tầm nhìn khi thanh mục lục phải cuộn ngang (điện thoại)
    var ul = item.link.closest("ul");
    if (ul && ul.scrollWidth > ul.clientWidth) {
      var l = item.link.offsetLeft - ul.offsetLeft;
      ul.scrollTo({ left: Math.max(0, l - 16), behavior: "smooth" });
    }
  }

  function update() {
    ticking = false;
    var limit = bar.getBoundingClientRect().bottom + 24;
    var found = null;
    var bestTop = -Infinity;
    for (var i = 0; i < items.length; i++) {
      var top = topOf(items[i].target);
      // Mục gần nhất phía trên vạch (thứ tự trong trang có thể khác thứ tự mục lục)
      if (top <= limit && top >= bestTop) { found = items[i]; bestTop = top; }
    }
    if (pinned) {
      var pt = topOf(pinned.target);
      if (pt <= limit && pt >= bestTop - 2) {
        found = pinned;
        pinnedReached = true;
      } else if (!pinnedReached && Date.now() - pinnedAt < 2500) {
        found = pinned; // đang cuộn tới mục vừa bấm
      } else {
        pinned = null;
      }
    }
    // Cuộn tới cuối trang: chọn mục cuối
    if ((window.innerHeight + window.scrollY) >= document.documentElement.scrollHeight - 2) {
      found = items[items.length - 1];
    }
    setCurrent(found);
  }

  // Chiều cao thật của thanh mục lục (có thể 2 dòng) để khi bấm mục lục, tiêu đề không bị che
  function measure() {
    document.documentElement.style.setProperty("--subnav-actual", bar.offsetHeight + "px");
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { measure(); onScroll(); });
  measure();
  update();
})();

/* Trên điện thoại: sau khi bấm nút vẽ (Vẽ sơ đồ…), tự cuộn tới hình để thấy ngay hình và các nút bước tiếp theo.
   Chỉ là giao diện, không ảnh hưởng tính toán. */
(function () {
  "use strict";
  document.addEventListener("submit", function (e) {
    var form = e.target;
    if (!form || !form.classList || !form.classList.contains("builder-form")) return;
    window.setTimeout(function () {
      if (window.innerWidth > 860) return;
      var errs = form.querySelectorAll(".field-error, .form-message.is-error");
      for (var i = 0; i < errs.length; i++) {
        if (errs[i].textContent.trim() && !errs[i].hidden) return; // còn lỗi nhập: để sinh viên sửa
      }
      var builder = form.closest(".builder");
      var fig = builder && builder.querySelector(".builder-figure");
      if (!fig) return;
      var top = fig.getBoundingClientRect().top;
      if (top >= 0 && top < window.innerHeight * 0.5) return;
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      fig.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }, 80);
  }, true);
})();
