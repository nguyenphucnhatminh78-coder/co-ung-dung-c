/* Cơ ứng dụng C – Bài tập tự luyện (dùng chung cho các module)
 * Mỗi bài: đề (lấy từ phần Bài tập của giáo trình, đổi về mô hình của website), các câu hỏi nhập số hoặc chọn,
 * nút "Kiểm tra đáp án", "Mở đề trong công cụ" (nạp đề vào phần Tự tạo bài toán) và "Xem đáp số".
 * Đáp án do bộ tính của module tính ra; câu hỏi số chấp nhận sai số tương đối nhỏ (tol) để
 * chấp nhận cả đáp số tính tay theo dạng gần đúng của giáo trình (alt).
 */
(function () {
  "use strict";

  function parseNum(text) {
    var s = String(text).trim().replace(/\s/g, "").replace(",", ".").replace("−", "-");
    if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(s)) return NaN;
    return Number(s);
  }

  function within(x, target, q) {
    var tol = q.tol === undefined ? 0.02 : q.tol;
    var abs = q.abs === undefined ? 1e-9 : q.abs;
    return Math.abs(x - target) <= Math.max(abs, tol * Math.abs(target));
  }

  // Trả về { ok, msg }
  function checkOne(q, raw) {
    if (q.type === "choice") {
      if (!raw) return { ok: false, empty: true, msg: "Hãy chọn một đáp án." };
      if (raw === q.answer) return { ok: true, msg: q.okMsg || "Đúng." };
      if ((q.alt || []).indexOf(raw) >= 0) return { ok: true, msg: q.altMsg || "Chấp nhận." };
      return { ok: false, msg: q.hint || "Chưa đúng. Xem lại đề hoặc mở đề trong công cụ." };
    }
    if (String(raw).trim() === "") return { ok: false, empty: true, msg: "Hãy nhập một số." };
    var x = parseNum(raw);
    if (isNaN(x)) return { ok: false, msg: "Hãy nhập một số (ví dụ: 12 hoặc −0,0048)." };
    if (within(x, q.answer, q)) return { ok: true, msg: "Đúng." };
    if ((q.alt || []).some(function (a) { return within(x, a, q); })) return { ok: true, msg: q.altMsg || "Đúng (theo cách tính gần đúng của giáo trình)." };
    if (q.signCheck && within(-x, q.answer, q)) return { ok: false, msg: "Sai dấu. Trị số đúng nhưng dấu phải ngược lại." };
    return { ok: false, msg: q.hint || "Chưa đúng. Xem lại đề hoặc mở đề trong công cụ." };
  }

  function render(container, list, opts) {
    opts = opts || {};
    var prefix = opts.prefix || "lt";
    container.innerHTML = list.map(function (ex, k) {
      var qs = ex.questions.map(function (q, j) {
        var id = prefix + "-" + k + "-" + j;
        var input = q.type === "choice"
          ? "<select class=\"lt-input\" id=\"" + id + "\"><option value=\"\">— Chọn —</option>" +
            q.choices.map(function (c) { return "<option value=\"" + c.v + "\">" + c.t + "</option>"; }).join("") + "</select>"
          : "<input class=\"lt-input\" id=\"" + id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\">";
        return "<div class=\"field lt-q\" data-j=\"" + j + "\"><label for=\"" + id + "\">" + q.label + (q.unit ? " <span class=\"lt-unit\">(" + q.unit + ")</span>" : "") + "</label>" +
          "<div class=\"lt-row\">" + input + "<span class=\"lt-mark\" aria-live=\"polite\"></span></div><p class=\"lt-msg\"></p></div>";
      }).join("");
      return "<article class=\"lt-card\" data-k=\"" + k + "\">" +
        "<header class=\"lt-head\"><span class=\"lt-num\">" + (k + 1) + "</span><div><h3>" + ex.title + "</h3>" +
        (ex.tag ? "<p class=\"lt-tag\">" + ex.tag + "</p>" : "") + "</div></header>" +
        "<div class=\"lt-text\">" + ex.text + "</div>" +
        "<div class=\"lt-qs\">" + qs + "</div>" +
        "<div class=\"builder-actions\"><button type=\"button\" class=\"btn lt-check\">Kiểm tra đáp án</button>" +
        (ex.open ? "<button type=\"button\" class=\"btn btn-outline lt-open\">Mở đề trong công cụ</button>" : "") +
        "<button type=\"button\" class=\"btn btn-outline lt-show\" aria-expanded=\"false\">Xem đáp số</button></div>" +
        "<p class=\"lt-score\" role=\"status\"></p>" +
        "<div class=\"lt-solution\" hidden>" + ex.solution + "</div></article>";
    }).join("");

    container.querySelectorAll(".lt-card").forEach(function (card) {
      var ex = list[Number(card.getAttribute("data-k"))];
      var score = card.querySelector(".lt-score");
      card.querySelectorAll(".lt-q input, .lt-q select").forEach(function (inp) {
        inp.addEventListener("input", function () {
          var qd = inp.closest(".lt-q");
          qd.classList.remove("is-ok", "is-wrong");
          qd.querySelector(".lt-mark").textContent = "";
          qd.querySelector(".lt-msg").textContent = "";
          score.textContent = "";
          score.className = "lt-score";
        });
      });
      card.querySelector(".lt-check").addEventListener("click", function () {
        var good = 0;
        card.querySelectorAll(".lt-q").forEach(function (qd) {
          var q = ex.questions[Number(qd.getAttribute("data-j"))];
          var inp = qd.querySelector("input, select");
          var r = checkOne(q, inp.value);
          qd.classList.toggle("is-ok", r.ok);
          qd.classList.toggle("is-wrong", !r.ok);
          qd.querySelector(".lt-mark").textContent = r.ok ? "✔" : "✘";
          qd.querySelector(".lt-msg").textContent = r.msg;
          if (r.ok) good++;
        });
        var all = good === ex.questions.length;
        score.textContent = all ? "🎉 Chính xác cả " + good + " câu!" : "Đúng " + good + "/" + ex.questions.length + " câu. Sửa các câu có dấu ✘ rồi kiểm tra lại.";
        score.className = "lt-score " + (all ? "is-ok" : "is-wrong");
      });
      var show = card.querySelector(".lt-show");
      var sol = card.querySelector(".lt-solution");
      show.addEventListener("click", function () {
        sol.hidden = !sol.hidden;
        show.setAttribute("aria-expanded", String(!sol.hidden));
        show.textContent = sol.hidden ? "Xem đáp số" : "Ẩn đáp số";
      });
      var open = card.querySelector(".lt-open");
      if (open) open.addEventListener("click", function () { ex.open(); });
    });
  }

  var api = { render: render, checkOne: checkOne, parseNum: parseNum };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.LuyenTap = api;
})();
