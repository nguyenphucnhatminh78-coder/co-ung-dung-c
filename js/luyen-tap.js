/* Cơ ứng dụng C – Bài tập tự luyện (dùng chung cho các module)
 * Mỗi bài: đề (lấy từ phần Bài tập của giáo trình, đổi về mô hình của website), các câu hỏi nhập số hoặc chọn,
 * nút "Kiểm tra đáp án", "Mở đề trong công cụ" (nạp đề vào phần Tự tạo bài toán) và "Xem đáp số".
 * Đáp án do bộ tính của module tính ra; câu hỏi số chấp nhận sai số tương đối nhỏ (tol) để
 * chấp nhận cả đáp số tính tay theo dạng gần đúng của giáo trình (alt).
 */
(function () {
  "use strict";

  var MAX_ABS = 1e9;

  // Đọc ô nhập: chỉ bỏ khoảng trắng hai đầu; chấp nhận dấu trừ "−" và dấu phẩy thập phân.
  // Trả về { x } hoặc { err } (lời nhắc cho sinh viên).
  function parseInput(text) {
    var s = String(text).replace(/^\s+|\s+$/g, "").replace(/[\u2212\u2013]/g, "-");
    if (s === "") return { empty: true, err: "Hãy nhập một số." };
    if (/\s/.test(s)) return { err: "Số không được có khoảng trắng ở giữa (ví dụ: 10, không viết 1 0)." };
    if ((s.match(/,/g) || []).length + (s.match(/\./g) || []).length > 1) return { err: "Chỉ dùng một dấu phẩy thập phân (ví dụ: −0,0048)." };
    s = s.replace(",", ".");
    if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(s)) return { err: "Hãy nhập một số (ví dụ: 12 hoặc −0,0048)." };
    var x = Number(s);
    if (!Number.isFinite(x) || Math.abs(x) > MAX_ABS) return { err: "Số quá lớn. Kiểm tra lại đơn vị." };
    return { x: x };
  }

  function parseNum(text) {
    var r = parseInput(text);
    return r.err ? NaN : r.x;
  }

  function within(x, target, q) {
    var tol = q.tol === undefined ? 0.02 : q.tol;
    var abs = q.abs === undefined ? 1e-9 : q.abs;
    return Math.abs(x - target) <= Math.max(abs, tol * Math.abs(target));
  }

  function atLimit(x, q) {
    return Math.abs(x - q.limit) <= 1e-9 * Math.max(1, Math.abs(q.limit));
  }

  // Ô số. Đáp án chính (giáo trình) là cách 0, các đáp án thay thế (alt) là cách 1, 2…
  // Nếu ô có giới hạn (limit, ví dụ [σ]), số nhập chỉ khớp một cách khi nằm cùng phía giới hạn với số đúng của cách đó:
  // sai số cho phép không được làm đổi kết luận bền.
  // Trả về { ok, msg, x, method } với method = cách khớp (−1 nếu không khớp).
  function checkNum(q, raw) {
    var p = parseInput(raw);
    if (p.err) return { ok: false, empty: !!p.empty, msg: p.err, method: -1 };
    var x = p.x;
    var cands = [q.answer].concat(q.alt || []);
    var hasLimit = typeof q.limit === "number" && isFinite(q.limit);
    function side(v) { return v <= q.limit; }
    var near = cands.map(function (c, i) { return { i: i, c: c, d: Math.abs(x - c) }; })
      .filter(function (o) { return within(x, o.c, q); });
    if (hasLimit && near.length) {
      var sides = near.map(function (o) { return side(o.c); });
      if (atLimit(x, q) && sides.indexOf(true) >= 0 && sides.indexOf(false) >= 0)
        return { ok: false, x: x, method: -1, msg: "Số này đúng bằng giới hạn " + fmtIn(q.limit) + " nên chưa kết luận được. Hãy ghi thêm chữ số (ví dụ 3 chữ số thập phân)." };
      near = near.filter(function (o) { return side(o.c) === side(x); });
    }
    near.sort(function (a, b) { return a.d - b.d; });
    if (near.length) {
      var m = near[0].i;
      return { ok: true, x: x, method: m, msg: m === 0 ? "Đúng." : (q.altMsg || "Đúng (theo cách tính gần đúng của giáo trình).") };
    }
    if (q.signCheck && within(-x, q.answer, q)) return { ok: false, x: x, method: -1, msg: "Sai dấu. Trị số đúng nhưng dấu phải ngược lại." };
    return { ok: false, x: x, method: -1, msg: q.hint || "Chưa đúng. Xem lại đề hoặc mở đề trong công cụ." };
  }

  // Ô chọn. Nếu có link (chỉ số ô số cùng bài), lựa chọn phải nhất quán với ô số đó:
  // - ô số có giới hạn: "ok" khi số em nhập ≤ giới hạn, "fail" khi lớn hơn;
  // - đáp án thay thế (alt[i]) chỉ được nhận khi ô số khớp đúng cách tính i + 1.
  function checkChoice(q, raw, linked) {
    if (!raw) return { ok: false, empty: true, msg: "Hãy chọn một đáp án." };
    var answers = [q.answer].concat(q.alt || []);
    if (!linked) {
      if (raw === q.answer) return { ok: true, msg: q.okMsg || "Đúng." };
      if ((q.alt || []).indexOf(raw) >= 0) return { ok: true, msg: q.altMsg || "Chấp nhận." };
      return { ok: false, msg: q.hint || "Chưa đúng. Xem lại đề hoặc mở đề trong công cụ." };
    }
    var lq = linked.q, lr = linked.r;
    if (typeof lq.limit === "number" && typeof lr.x === "number" && !atLimit(lr.x, lq)) {
      var expect = lr.x <= lq.limit ? "ok" : "fail";
      if (raw !== expect)
        return { ok: false, msg: "Em đã tính được " + fmtIn(lr.x) + (lq.unit ? " " + lq.unit : "") + ". Giá trị này " +
          (expect === "ok" ? "không lớn hơn" : "lớn hơn") + " " + (lq.limitName || "giới hạn") + " = " + fmtIn(lq.limit) + (lq.unit ? " " + lq.unit : "") +
          ". Hãy kiểm tra lại lựa chọn của em." };
    }
    // Đáp án đúng theo cách tính mà ô số đã dùng (thiếu thì lấy đáp án chính)
    var want = lr.method > 0 && answers[lr.method] !== undefined ? answers[lr.method] : q.answer;
    if (raw === want) return want === q.answer ? { ok: true, msg: q.okMsg || "Đúng." } : { ok: true, msg: q.altMsg || "Chấp nhận." };
    if (raw === q.answer || answers.indexOf(raw) > 0) return { ok: false, msg: q.mixMsg || q.hint || "Chưa đúng. Dùng cùng một cách tính cho cả bài." };
    return { ok: false, msg: q.hint || "Chưa đúng. Xem lại đề hoặc mở đề trong công cụ." };
  }

  // Trả về { ok, msg } (giữ cho mã cũ: chấm một ô không liên kết)
  function checkOne(q, raw) {
    return q.type === "choice" ? checkChoice(q, raw, null) : checkNum(q, raw);
  }

  // Chấm cả bài: ô số trước, ô chọn sau (ô chọn có thể dựa vào ô số).
  function checkAll(questions, raws) {
    var res = [];
    questions.forEach(function (q, j) { if (q.type !== "choice") res[j] = checkNum(q, raws[j]); });
    questions.forEach(function (q, j) {
      if (q.type !== "choice") return;
      var linked = typeof q.link === "number" && questions[q.link] ? { q: questions[q.link], r: res[q.link] } : null;
      res[j] = checkChoice(q, raws[j], linked);
    });
    return res;
  }

  function fmtIn(v) {
    var s = String(Math.round(v * 1e6) / 1e6).replace(".", ",");
    return s.charAt(0) === "-" ? "−" + s.slice(1) : s;
  }

  // A9: lưu bài làm trên máy (localStorage). Trình duyệt chặn lưu thì vẫn chạy bình thường, chỉ không lưu.
  var SAVE_PREFIX = "cudc-v1:lt:";
  function getStore() {
    try {
      var st = window.localStorage, t = "__cudc_test";
      st.setItem(t, t); st.removeItem(t);
      return st;
    } catch (e) { return null; }
  }
  function loadSaved(st, key) {
    if (!st) return {};
    try { var o = JSON.parse(st.getItem(key) || "{}"); return o && typeof o === "object" ? o : {}; }
    catch (e) { return {}; }
  }
  function writeSaved(st, key, data) {
    if (!st) return;
    try { st.setItem(key, JSON.stringify(data)); } catch (e) { /* hết chỗ lưu: bỏ qua */ }
  }
  function plainTitle(t) { return String(t).replace(/<[^>]*>/g, ""); }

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
      // opts.fold: mỗi bài chỉ hiện tên bài và nút "Làm bài này" (A1: trang ngắn hơn); bấm thì mở đề và ô trả lời
      var bodyId = prefix + "-body-" + k;
      return "<article class=\"lt-card" + (opts.fold ? " is-folded" : "") + "\" data-k=\"" + k + "\">" +
        "<header class=\"lt-head\"><span class=\"lt-num\">" + (k + 1) + "</span><div><h3>" + ex.title + "</h3>" +
        (ex.tag ? "<p class=\"lt-tag\">" + ex.tag + "</p>" : "") + "</div>" +
        (opts.fold ? "<button type=\"button\" class=\"btn btn-outline btn-small lt-toggle\" aria-expanded=\"false\" aria-controls=\"" + bodyId + "\">Làm bài</button>" : "") +
        "</header>" +
        "<div class=\"lt-body\" id=\"" + bodyId + "\"" + (opts.fold ? " hidden" : "") + ">" +
        (ex.figure ? "<figure class=\"lt-figure\"><svg class=\"nz-svg lt-fig-svg" + (opts.figureClass ? " " + opts.figureClass : "") + "\" role=\"img\" aria-label=\"Hình đề " + ex.title.replace(/<[^>]*>/g, "") + "\"></svg>" +
          "<figcaption>" + (ex.figureCaption || "Sơ đồ đề bài (vẽ theo số liệu của đề)") + "</figcaption></figure>" : "") +
        "<div class=\"lt-text\">" + ex.text + "</div>" +
        "<div class=\"lt-qs\">" + qs + "</div>" +
        "<div class=\"builder-actions\"><button type=\"button\" class=\"btn lt-check\">Kiểm tra đáp án</button>" +
        (ex.open ? "<button type=\"button\" class=\"btn btn-outline lt-open\">Mở đề trong công cụ</button>" : "") +
        "<button type=\"button\" class=\"btn btn-outline lt-show\" aria-expanded=\"false\">Xem đáp số</button></div>" +
        "<p class=\"lt-score\" role=\"status\"></p>" +
        "<div class=\"lt-solution\" hidden>" + ex.solution + "</div></div></article>";
    }).join("");

    var store = opts.save ? getStore() : null;
    var saveKey = SAVE_PREFIX + prefix;
    var saved = loadSaved(store, saveKey);
    var done = {};
    var bar = null;
    if (store) {
      bar = document.createElement("div");
      bar.className = "lt-save";
      bar.innerHTML = "<p class=\"lt-save-text\" role=\"status\"></p>" +
        "<button type=\"button\" class=\"btn btn-outline btn-small lt-clear\">Xóa bài đã làm</button>";
      container.insertBefore(bar, container.firstChild);
    }
    function updateBar() {
      if (!bar) return;
      var a = Object.keys(done).filter(function (k) { return done[k]; }).length;
      bar.querySelector(".lt-save-text").innerHTML = "Đã làm đúng trọn <strong>" + a + "/" + list.length + "</strong> bài. " +
        "Bài làm được lưu trên máy này, tải lại trang vẫn còn.";
      bar.querySelector(".lt-clear").hidden = !Object.keys(loadSaved(store, saveKey)).length;
    }
    function saveCard(card, checked) {
      if (!store) return;
      var k = card.getAttribute("data-k");
      var raws = [];
      card.querySelectorAll(".lt-q").forEach(function (qd) { raws[Number(qd.getAttribute("data-j"))] = qd.querySelector("input, select").value; });
      var any = raws.some(function (v) { return v !== ""; });
      saved = loadSaved(store, saveKey);
      if (any) saved[k] = { t: plainTitle(list[Number(k)].title), v: raws, c: !!checked };
      else delete saved[k];
      writeSaved(store, saveKey, saved);
      updateBar();
    }

    container.querySelectorAll(".lt-card").forEach(function (card) {
      var ex = list[Number(card.getAttribute("data-k"))];
      var score = card.querySelector(".lt-score");
      var toggle = card.querySelector(".lt-toggle");
      if (toggle) toggle.addEventListener("click", function () {
        var body = card.querySelector(".lt-body");
        body.hidden = !body.hidden;
        card.classList.toggle("is-folded", body.hidden);
        toggle.setAttribute("aria-expanded", String(!body.hidden));
        toggle.textContent = body.hidden ? "Làm bài" : "Thu gọn";
      });
      // Sửa bất kỳ ô nào thì bỏ kết quả chấm cũ của cả bài (các ô có thể liên quan nhau)
      function clearMarks() {
        card.querySelectorAll(".lt-q").forEach(function (qd) {
          qd.classList.remove("is-ok", "is-wrong");
          qd.querySelector(".lt-mark").textContent = "";
          qd.querySelector(".lt-msg").textContent = "";
        });
        score.textContent = "";
        score.className = "lt-score";
        if (done[card.getAttribute("data-k")]) { done[card.getAttribute("data-k")] = false; updateBar(); }
      }
      function onEdit() { clearMarks(); saveCard(card, false); }
      card.querySelectorAll(".lt-q input, .lt-q select").forEach(function (inp) {
        inp.addEventListener("input", onEdit);
        inp.addEventListener("change", onEdit);
      });
      card._clearMarks = clearMarks;
      card.querySelector(".lt-check").addEventListener("click", function () {
        var qds = Array.prototype.slice.call(card.querySelectorAll(".lt-q"));
        var raws = [];
        qds.forEach(function (qd) { raws[Number(qd.getAttribute("data-j"))] = qd.querySelector("input, select").value; });
        var res = checkAll(ex.questions, raws);
        var good = 0;
        qds.forEach(function (qd) {
          var r = res[Number(qd.getAttribute("data-j"))];
          qd.classList.toggle("is-ok", r.ok);
          qd.classList.toggle("is-wrong", !r.ok);
          qd.querySelector(".lt-mark").textContent = r.ok ? "✔" : "✘";
          qd.querySelector(".lt-msg").textContent = r.msg;
          if (r.ok) good++;
        });
        var n = ex.questions.length, all = good === n;
        score.textContent = all ? "🎉 Đúng " + good + "/" + n + " ô trong bài!" : "Đúng " + good + "/" + n + " ô. Sửa các ô có dấu ✘ rồi kiểm tra lại.";
        score.className = "lt-score " + (all ? "is-ok" : "is-wrong");
        done[card.getAttribute("data-k")] = all;
        updateBar();
        saveCard(card, true);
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
      var fig = card.querySelector(".lt-fig-svg");
      if (fig) drawFigure(fig, ex, prefix + "-" + card.getAttribute("data-k"));
    });

    // Khôi phục bài đã làm: điền lại ô, mở bài, chấm lại nếu lần trước đã bấm Kiểm tra
    if (store) {
      container.querySelectorAll(".lt-card").forEach(function (card) {
        var k = card.getAttribute("data-k"), rec = saved[k];
        if (!rec || !Array.isArray(rec.v) || rec.t !== plainTitle(list[Number(k)].title)) return;
        card.querySelectorAll(".lt-q").forEach(function (qd) {
          var v = rec.v[Number(qd.getAttribute("data-j"))];
          var inp = qd.querySelector("input, select");
          if (typeof v !== "string") return;
          if (inp.tagName === "SELECT" && !inp.querySelector("option[value=\"" + v.replace(/["\\]/g, "") + "\"]")) return;
          inp.value = v;
        });
        var body = card.querySelector(".lt-body");
        var tg = card.querySelector(".lt-toggle");
        if (tg && body.hidden) tg.click();
        if (rec.c) card.querySelector(".lt-check").click();
      });
      updateBar();
      bar.querySelector(".lt-clear").addEventListener("click", function () {
        try { store.removeItem(saveKey); } catch (e) { /* bỏ qua */ }
        saved = {};
        container.querySelectorAll(".lt-card").forEach(function (card) {
          card.querySelectorAll(".lt-q input, .lt-q select").forEach(function (inp) { inp.value = ""; });
          card._clearMarks();
        });
        done = {};
        updateBar();
      });
    }
  }

  // Bề rộng vẽ ≈ bề rộng hiển thị, để chữ trên hình không bị thu nhỏ trên điện thoại
  function figWidth(svg) {
    var w = svg.getBoundingClientRect().width;
    return Math.max(320, Math.min(640, Math.round(w || 640)));
  }

  // Mỗi hình có bản sao định nghĩa mũi tên riêng: đổi id cho khỏi trùng giữa các hình
  function uniqueIds(svg, suffix) {
    svg.querySelectorAll("[id]").forEach(function (node) {
      var oldId = node.getAttribute("id"), newId = oldId + "-" + suffix;
      node.setAttribute("id", newId);
      ["marker-end", "marker-start", "fill", "stroke", "clip-path"].forEach(function (a) {
        svg.querySelectorAll("[" + a + "=\"url(#" + oldId + ")\"]").forEach(function (u) { u.setAttribute(a, "url(#" + newId + ")"); });
      });
    });
  }

  function drawFigure(svg, ex, suffix) {
    var lastW = 0;
    function redraw() {
      var w = figWidth(svg);
      if (Math.abs(w - lastW) < 8) return;
      lastW = w;
      try { ex.figure(svg, w); uniqueIds(svg, suffix); }
      catch (e) { var f = svg.closest(".lt-figure"); if (f) f.hidden = true; }
    }
    redraw();
    // Font chữ tải xong thì vẽ lại (bề rộng nhãn đo theo font thật)
    if (typeof document !== "undefined" && document.fonts && document.fonts.ready) document.fonts.ready.then(function () { lastW = 0; redraw(); });
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(redraw).observe(svg);
  }

  var api = { render: render, checkOne: checkOne, checkAll: checkAll, parseNum: parseNum, parseInput: parseInput };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.LuyenTap = api;
})();
