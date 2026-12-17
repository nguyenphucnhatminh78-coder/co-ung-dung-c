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
      var top = items[i].target.getBoundingClientRect().top;
      // Mục gần nhất phía trên vạch (thứ tự trong trang có thể khác thứ tự mục lục)
      if (top <= limit && top >= bestTop) { found = items[i]; bestTop = top; }
    }
    if (pinned) {
      var pt = pinned.target.getBoundingClientRect().top;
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
