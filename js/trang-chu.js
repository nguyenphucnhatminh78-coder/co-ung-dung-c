/* Trang chủ khung mới (nhánh khung-moi): nút "Học tiếp" và thanh tiến độ của 4 chương.
 * Tiến độ = số bài tự luyện đã bấm "Kiểm tra đáp án" (lưu trên máy này, localStorage), không đoán thêm. */
(function () {
  "use strict";
  function read(st, k) {
    try { var o = JSON.parse(st.getItem(k) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; }
  }
  document.addEventListener("DOMContentLoaded", function () {
    var links = Array.prototype.slice.call(document.querySelectorAll(".home-card-link"));
    if (!links.length) return;
    var st = null;
    try { st = window.localStorage; st.getItem("__cudc_test"); } catch (e) { st = null; }
    var info = links.map(function (a) {
      var total = Number(a.getAttribute("data-total")) || 0;
      var lt = st ? read(st, "cudc-v1:lt:" + a.getAttribute("data-lt")) : {};
      var done = Object.keys(lt).filter(function (k) { return lt[k] && lt[k].c; }).length;
      var started = Object.keys(lt).length;
      // Tĩnh học: câu trắc nghiệm đã làm cũng tính là đã bắt đầu chương
      if (st && a.getAttribute("href") === "tinh-hoc.html") {
        var q = read(st, "cudc-v1:quiz:tinh-hoc");
        if (q.a && Object.keys(q.a).length) started = Math.max(started, 1);
      }
      done = Math.min(done, total);
      var bar = a.querySelector(".home-progress-bar"), meta = a.querySelector(".home-card-meta");
      if (bar) bar.style.width = (total ? Math.round(done / total * 100) : 0) + "%";
      if (meta) meta.textContent = done ? "Đã làm " + done + "/" + total + " bài tự luyện" : started ? "Đang học · " + total + " bài tự luyện" : "Chưa làm bài tự luyện · " + total + " bài";
      return { a: a, total: total, done: done, started: started };
    });
    // Học tiếp: chương xa nhất đã bắt đầu; nếu chương đó đã làm hết bài thì sang chương sau
    var k = -1;
    info.forEach(function (c, i) { if (c.started) k = i; });
    var btn = document.getElementById("home-next"), lab = btn && btn.querySelector(".home-next-label"), ch = document.getElementById("home-next-ch");
    if (!btn || k < 0) return;
    if (info[k].done >= info[k].total && k < info.length - 1) k += 1;
    var c = info[k];
    btn.href = c.a.getAttribute("href") + (c.started ? "#bai-tap" : "");
    if (lab) lab.textContent = "Học tiếp";
    if (ch) ch.textContent = c.a.querySelector(".home-card-num").textContent + " · " + c.a.querySelector(".home-card-name").textContent;
  });
})();
