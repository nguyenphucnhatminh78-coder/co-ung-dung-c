/* Cơ ứng dụng C – Bài tập tự luyện (dùng chung cho các module)
 * Mỗi bài: đề (lấy từ phần Bài tập của giáo trình, đổi về mô hình của website), các câu hỏi nhập số hoặc chọn,
 * nút "Kiểm tra đáp án", "Mở đề trong công cụ" (nạp đề vào phần Tự tạo bài toán) và "Xem đáp số".
 * Đáp án chính theo công thức của giáo trình; câu hỏi số chấm theo số chữ số em ghi (lệch tối đa 1 đơn vị
 * ở chữ số cuối), đáp án thay thế (alt) là cách tính chính xác có π.
 */
(function () {
  "use strict";

  var MAX_ABS = 1e9;

  // Đọc ô nhập: chỉ bỏ khoảng trắng hai đầu; chấp nhận dấu trừ "−", dấu phẩy thập phân
  // và dạng a·10⁻ⁿ như giáo trình in (2,38.10-3; 2,38·10^-3; 2,38e-3).
  // Trả về { x, dec, sig } (dec: số chữ số thập phân em ghi, sig: số chữ số có nghĩa) hoặc { err }.
  function parseInput(text) {
    var s = String(text).replace(/^\s+|\s+$/g, "").replace(/[\u2212\u2013]/g, "-");
    if (s === "") return { empty: true, err: "Hãy nhập một số." };
    // Sửa 24/12 chiều (việc 5): dài quá 15 ký tự cũng không nhận
    if (s.length > 15) return { err: "Số quá lớn: chỉ nhập số có trị tuyệt đối không quá 10⁹ và dài không quá 15 ký tự." };
    var exp = 0;
    var m = s.match(/^([+-]?[\d.,]+)\s*(?:[eE]|[·*×x.]\s*10\s*\^?)\s*([+-]?\d{1,3})$/);
    if (m && /\d/.test(m[1])) { s = m[1]; exp = Number(m[2]); }
    // Sửa 24/12: em ghi kèm đơn vị (12 kN, 3,5cm) thì nói đúng lỗi, không báo "khoảng trắng"
    if (/^[+-]?[\d.,]*\d[\d.,]*\s*[a-zA-Zµ°%\u00b2\u00b3/·]/.test(s)) return { err: "Chỉ nhập số, không ghi đơn vị (đơn vị đã ghi sẵn ở đề và bên cạnh ô)." };
    if (/\s/.test(s)) return { err: "Số không được có khoảng trắng ở giữa (ví dụ: 10, không viết 1 0)." };
    if ((s.match(/,/g) || []).length + (s.match(/\./g) || []).length > 1) return { err: "Chỉ dùng một dấu phẩy thập phân (ví dụ: −0,0048)." };
    s = s.replace(",", ".");
    if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(s)) return { err: "Hãy nhập một số (ví dụ: 12; −0,0048 hoặc 2,38·10⁻³)." };
    var x = Number(s + (exp ? "e" + exp : ""));
    if (!Number.isFinite(x) || Math.abs(x) > MAX_ABS) return { err: "Số quá lớn: chỉ nhập số có trị tuyệt đối không quá 10⁹ và dài không quá 15 ký tự. Kiểm tra lại đơn vị." };
    var digits = s.replace(/^[+-]/, "");
    var dot = digits.indexOf(".");
    var dec = (dot < 0 ? 0 : digits.length - dot - 1) - exp;
    var sig = digits.replace(".", "").replace(/^0+/, "").length;
    return { x: x, dec: dec, sig: sig };
  }

  function parseNum(text) {
    var r = parseInput(text);
    return r.err ? NaN : r.x;
  }

  // Giới hạn ngoài (tol tương đối hoặc abs): số ở xa hơn chắc chắn là sai.
  function within(x, target, q) {
    var tol = q.tol === undefined ? 0.02 : q.tol;
    var abs = q.abs === undefined ? 1e-9 : q.abs;
    return Math.abs(x - target) <= Math.max(abs, tol * Math.abs(target));
  }

  function round(v, d) { var k = Math.pow(10, d); return Math.round(v * k) / k; }

  // Chấm theo đúng số chữ số em ghi (rà soát lần 2):
  // - đúng tuyệt đối: nhận;
  // - câu yêu cầu số chữ số thập phân (q.dec): làm tròn cả hai về q.dec chữ số rồi so;
  // - còn lại: lệch không quá 1 đơn vị ở chữ số cuối em ghi (hoặc 0,2 % do làm tròn giữa chừng)
  //   và không vượt giới hạn ngoài (tol/abs).
  // Trả về "ok", "digits" (gần đúng nhưng ghi quá ít chữ số) hoặc "" (không khớp).
  function match(p, c, q) {
    var x = p.x;
    if (Math.abs(x - c) <= 1e-9 * Math.max(1, Math.abs(c))) return "ok";
    if (!within(x, c, q)) return "";
    if (q.dec !== undefined) {
      if (p.dec < q.dec) return "digits";
      return Math.abs(round(x, q.dec) - round(c, q.dec)) < 0.5 * Math.pow(10, -q.dec) ? "ok" : "";
    }
    if (p.sig < (q.minSig === undefined ? 3 : q.minSig) && Math.abs(c) >= Math.pow(10, -p.dec)) return "digits";
    var slack = Math.max(q.abs === undefined ? 0 : q.abs, Math.pow(10, -p.dec), (q.slack === undefined ? 0.002 : q.slack) * Math.abs(c));
    return Math.abs(x - c) <= slack ? "ok" : "";
  }

  function atLimit(x, q) {
    return Math.abs(x - q.limit) <= 1e-9 * Math.max(1, Math.abs(q.limit));
  }

  function unitText(q) { return q.unit ? " " + q.unit : ""; }

  // Cách sửa từng bước (q.fix: mảng câu do website soạn), nối sau lời nhắn khi em trả lời sai
  function fixList(q) {
    return q.fix && q.fix.length ? "<span class=\"lt-fix-title\">Cách sửa từng bước:</span><ol class=\"lt-fix\">" +
      q.fix.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ol>" : "";
  }
  function nearRel(a, b, tol) { return Math.abs(b) > 1e-12 && Math.abs(a - b) <= tol * Math.abs(b); }

  // Ô số. Đáp án chính (giáo trình) là cách 0, các đáp án thay thế (alt) là cách 1, 2…
  // Nếu ô có giới hạn (limit, ví dụ [σ]), số nhập chỉ khớp một cách khi nằm cùng phía giới hạn với số đúng của cách đó.
  // Trả về { ok, msg, x, method, pending } với method = cách khớp (−1 nếu không khớp);
  // pending: chưa chấm được vì số ghi quá ít chữ số hoặc đúng bằng giới hạn (ô kết luận đi kèm cũng chờ).
  /* Hiệu chỉnh D7 23/12 (P0): ba loại câu số.
   * A. Giá trị tính được (mặc định): so với đáp số trong dung sai.
   * B. Kích thước chọn (q.pick): thay kích thước em chọn vào điều kiện bền của giáo trình. Đúng khi thỏa điều kiện
   *    và nhỏ nhất theo bước 0,1 cm (bớt 0,1 cm thì không thỏa; số lẻ hơn bước thì nhắc làm tròn lên). Không chấm theo dung sai.
   * C. Tải hoặc mômen cho phép lớn nhất (q.upper): không nhận số lớn hơn giới hạn, dù chỉ lớn hơn một chút. */
  function checkPick(q, p) {
    var x = p.x, pk = q.pick, u = unitText(q), st = 0.1;   // bước 0,1 cm (giảng viên chọn 23/12/2026)
    if (!(x > 0)) return { ok: false, x: x, method: -1, msg: "Kích thước phải là số dương." };
    var onGrid = Math.abs(x * 10 - Math.round(x * 10)) < 1e-9;
    if (!onGrid && pk.ok(x)) return { ok: false, pending: true, x: x, method: -1,
      msg: "Kích thước này đủ bền, nhưng ô này chọn theo bước 0,1" + u + ": làm tròn LÊN tới một chữ số thập phân rồi kiểm tra lại." };
    if (onGrid) x = Math.round(x * 10) / 10;
    var prev = Math.round((x - st) * 10) / 10;
    if (pk.ok(x)) {
      if (!pk.ok(prev)) return { ok: true, x: x, method: 0, msg: "Đúng. " + pk.why(x) + " Bớt 0,1" + u + " thì không thỏa, nên đây là kích thước nhỏ nhất." };
      if (pk.okPi && pk.okPi(x) && !pk.okPi(prev))
        return { ok: true, x: x, method: 1, msg: "Đúng nếu em dùng công thức chính xác có π. Theo công thức của giáo trình, kích thước nhỏ hơn 0,1" + u + " vẫn thỏa điều kiện bền." };
      return { ok: false, x: x, method: -1, msg: "Kích thước này đủ bền nhưng chưa phải nhỏ nhất: bớt 0,1" + u + " vẫn thỏa điều kiện bền. Em hãy chọn số nhỏ nhất (làm tròn lên từ giá trị tính được)." };
    }
    var near = pk.min > 0 && Math.abs(x - pk.min) <= 0.02 * pk.min;
    return { ok: false, x: x, method: -1, msg: (near
      ? "Em đã tính gần đúng giá trị cần tìm. Tuy nhiên, nếu chọn kích thước này thì ứng suất vẫn vượt giới hạn cho phép. Em hãy làm tròn lên và kiểm tra lại."
      : "Kích thước này chưa đủ bền.") + " " + pk.why(x) + fixList(q) };
  }

  function checkNum(q, raw) {
    var p = parseInput(raw);
    if (p.err) return { ok: false, empty: !!p.empty, msg: p.err, method: -1 };
    if (q.pick) return checkPick(q, p);
    var x = p.x;
    if (q.upper && x > q.answer * (1 + 1e-9) + 1e-12)
      return { ok: false, x: x, method: -1, msg: (Math.abs(x - q.answer) <= 0.02 * Math.abs(q.answer)
        ? "Em đã tính gần đúng, nhưng số này lớn hơn giá trị cho phép lớn nhất " + (q.upperName || "") + ": dùng số này thì ứng suất vượt giới hạn. Giá trị cho phép phải làm tròn xuống."
        : "Số này lớn hơn giá trị cho phép lớn nhất.") + fixList(q) };
    var cands = [q.answer].concat(q.alt || []);
    var hasLimit = typeof q.limit === "number" && isFinite(q.limit);
    function side(v) { return v <= q.limit; }
    var marks = cands.map(function (c) { return match(p, c, q); });
    var near = cands.map(function (c, i) { return { i: i, c: c, d: Math.abs(x - c) }; })
      .filter(function (o) { return marks[o.i] === "ok"; });
    if (hasLimit && near.length) {
      var sides = near.map(function (o) { return side(o.c); });
      if (atLimit(x, q) && sides.indexOf(true) >= 0 && sides.indexOf(false) >= 0)
        return { ok: false, pending: true, x: x, method: -1, msg: "Số này đúng bằng giới hạn " + fmtIn(q.limit) + unitText(q) +
          ". Số của em có thể đã bị làm tròn. Hãy nhập thêm chữ số (ví dụ 3 chữ số thập phân)." };
      near = near.filter(function (o) { return side(o.c) === side(x); });
    }
    near.sort(function (a, b) { return a.d - b.d; });
    if (near.length) {
      var mth = near[0].i;
      return { ok: true, x: x, method: mth, msg: mth === 0 ? (q.okMsg || "Đúng.") :
        ((q.altMsgs && q.altMsgs[mth - 1]) || q.altMsg || "Đúng nếu em dùng công thức chính xác có π. Theo công thức gần đúng của giáo trình: " + fmtIn(q.answer) + unitText(q) + ".") };
    }
    if (hasLimit && atLimit(x, q) && marks.indexOf("digits") >= 0)
      return { ok: false, pending: true, x: x, method: -1, msg: "Số này đúng bằng giới hạn " + fmtIn(q.limit) + unitText(q) +
        ". Số của em có thể đã bị làm tròn. Hãy nhập thêm chữ số (ví dụ 3 chữ số thập phân)." };
    if (marks.indexOf("digits") >= 0)
      return { ok: false, pending: true, x: x, method: -1, msg: q.dec !== undefined
        ? "Câu này yêu cầu ghi " + q.dec + " chữ số thập phân. Hãy ghi đủ rồi kiểm tra lại."
        : "Số của em gần đúng nhưng ghi quá ít chữ số nên chưa chấm được. Hãy ghi ít nhất 3 chữ số có nghĩa." };
    var flipped = cands.some(function (c) { return match({ x: -x, dec: p.dec, sig: p.sig }, c, q) === "ok"; });
    if (flipped && x < 0 && /\||max/.test(plainTitle(q.label).split("=")[0]))
      return { ok: false, x: x, method: -1, msg: "Trị số đúng, nhưng ô này hỏi <strong>trị tuyệt đối</strong> (có dấu | |) nên không ghi dấu trừ." };
    if (q.signCheck && flipped)
      return { ok: false, x: x, method: -1, msg: "Sai dấu. Trị số đúng nhưng dấu phải ngược lại." + (q.signWhy ? " " + q.signWhy : "") + fixList(q) };
    // Nguyên nhân thường gặp khi đổi đơn vị (chỉ nêu khi số em nhập khớp đúng hệ số đó)
    var a = Math.abs(q.answer), ax = Math.abs(x);
    if (q.unit === "kN/cm²" && a > 1e-9 && nearRel(ax * 100, a, 0.01))
      return { ok: false, x: x, method: -1, msg: "Số của em nhỏ hơn đáp số đúng 100 lần. " + (!/N/.test(plainTitle(q.label))
        ? "Nguyên nhân thường gặp: chưa đổi mômen từ kN·m sang kN·cm (1 kN·m = 100 kN·cm)."
        : "Nguyên nhân thường gặp: tính diện tích F theo mm² thay vì cm² (1 cm² = 100 mm²).") + fixList(q) };
    if (q.unit === "cm" && q.cubeRoot && a > 1e-9 && nearRel(ax * Math.cbrt(100), a, 0.01))
      return { ok: false, x: x, method: -1, msg: "Số của em nhỏ hơn đáp số đúng khoảng 4,64 lần (= ∛100). Nguyên nhân thường gặp: chưa đổi mômen từ kN·m sang kN·cm trước khi lấy căn bậc ba." + fixList(q) };
    var wrongs = q.wrongCoef ? [].concat(q.wrongCoef) : [];
    for (var w = 0; w < wrongs.length; w++)
      if (a > 1e-9 && nearRel(ax, a * wrongs[w].ratio, 0.01)) return { ok: false, x: x, method: -1, msg: wrongs[w].msg + fixList(q) };
    if (/^kN/.test(q.unit || "") && Math.abs(q.answer) > 1e-9 && within(Math.abs(x), 1000 * Math.abs(q.answer), { tol: 0.01 }))
      return { ok: false, x: x, method: -1, msg: "Số của em lớn gấp 1000 lần. Có thể em đang ghi theo N. Hãy đổi sang " + q.unit + " (1 kN = 1000 N)." };
    return { ok: false, x: x, method: -1, msg: (q.hint || "Chưa đúng. Xem lại đề hoặc mở đề trong công cụ.") + fixList(q) };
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
    if (lr.empty) {
      if (raw === q.answer) return { ok: true, msg: q.okMsg || "Đúng." };
      if ((q.alt || []).indexOf(raw) >= 0)
        return { ok: true, msg: q.altEmptyMsg || "Chấp nhận nếu em tính bằng công thức chính xác có π. Hãy nhập số ở ô trên để chấm chắc chắn." };
      return { ok: false, msg: q.hint || "Chưa đúng. Xem lại đề hoặc mở đề trong công cụ." };
    }
    if (lr.pending)
      return { ok: false, pending: true, msg: "Chưa chấm kết luận: số ở ô " + plainTitle(lq.label).replace(/ =.*$/, "") + " cần ghi thêm chữ số. Nếu ứng suất đúng bằng giới hạn thì vẫn thỏa điều kiện bền." };
    // Ứng suất so với giới hạn theo trị tuyệt đối (em có thể ghi dấu trừ cho ứng suất nén)
    var lx = typeof lr.x === "number" ? Math.abs(lr.x) : lr.x;
    if (typeof lq.limit === "number" && typeof lx === "number" && !atLimit(lx, lq)) {
      var expect = lx <= lq.limit ? "ok" : "fail";
      var cell = plainTitle(lq.label).replace(/ =.*$/, "");
      // Ô số sai nhưng kết luận đúng với số em tính: chấm đúng kết luận (lỗi đã trừ ở ô số), nhắc sửa ô số.
      if (!lr.ok && raw === expect)
        return { ok: true, msg: "Kết luận đúng với số em đã tính. Hãy sửa ô " + cell + " trước." };
      // Ô số sai, kết luận đúng với đáp số nhưng ngược với số em tính: chưa chấm, sửa ô số trước.
      if (!lr.ok && raw !== expect && answers.indexOf(raw) >= 0)
        return { ok: false, pending: true, msg: "Kết luận này khớp với đáp số, nhưng không khớp với số em tính ở ô " + cell + ". Hãy sửa ô " + cell + " trước rồi kiểm tra lại." };
      if (raw !== expect)
        return { ok: false, msg: "Em đã tính được " + fmtIn(lx) + (lq.unit ? " " + lq.unit : "") + ". Giá trị này " +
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
    var a = Math.round(Math.abs(v) * 1e6) / 1e6;   // làm tròn đối xứng (B2)
    var s = String(v < 0 && a ? -a : a).replace(".", ",");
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
      var cells = ex.questions.map(function (q, j) {
        var id = prefix + "-" + k + "-" + j;
        var input = q.type === "choice"
          ? "<select class=\"lt-input\" id=\"" + id + "\"><option value=\"\">— Chọn —</option>" +
            q.choices.map(function (c) { return "<option value=\"" + c.v + "\">" + c.t + "</option>"; }).join("") + "</select>"
          : "<input class=\"lt-input\" id=\"" + id + "\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\">";
        // Hiệu chỉnh 20/12 (mục IX): ba mức gợi ý cho ô nhập số (nguyên lý → lập phương trình → thay số), mở lần lượt khi em bấm
        var hints = q.hints && q.hints.length ? "<div class=\"lt-hint-box\"><ol class=\"lt-hints\" id=\"" + id + "-h\" aria-live=\"polite\"></ol>" +
          "<button type=\"button\" class=\"btn btn-outline btn-small lt-hint-btn\" aria-controls=\"" + id + "-h\">Gợi ý 1/" + q.hints.length + "</button></div>" : "";
        return "<div class=\"field lt-q\" data-j=\"" + j + "\"><label for=\"" + id + "\">" + q.label + (q.unit ? " <span class=\"lt-unit\">(" + q.unit + ")</span>" : "") + "</label>" +
          "<div class=\"lt-row\">" + input + "<span class=\"lt-mark\" aria-live=\"polite\"></span></div>" + hints + "</div>";
      });
      // Rà soát lần 2: ô kết luận đi cặp với ô số mà nó dựa vào (ví dụ σ và "Thỏa/Không thỏa")
      var qs = "";
      for (var j = 0; j < cells.length; j++) {
        var nx = ex.questions[j + 1];
        if (nx && nx.type === "choice" && nx.link === j) { qs += "<div class=\"lt-pair\">" + cells[j] + cells[j + 1] + "</div>"; j++; }
        else qs += cells[j];
      }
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
        "<ul class=\"lt-feedback\" aria-live=\"polite\" hidden></ul>" +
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
      var any = Object.keys(loadSaved(store, saveKey)).length > 0;
      bar.querySelector(".lt-clear").hidden = !any;
      // Hiệu chỉnh 20/12: chưa làm bài nào thì chưa cần dòng tiến độ (trang ngắn hơn); làm bài đầu tiên thì dòng này hiện
      bar.hidden = !any;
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
      card._ex = ex; // kiểm thử trình duyệt (tests/trinh-duyet/ra-soat.mjs) đọc câu hỏi và đáp án của bài
      var score = card.querySelector(".lt-score"), fb = card.querySelector(".lt-feedback");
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
          qd.classList.remove("is-ok", "is-wrong", "is-pending");
          qd.querySelector(".lt-mark").textContent = "";
        });
        fb.innerHTML = "";
        fb.hidden = true;
        score.textContent = "";
        score.className = "lt-score";
        if (done[card.getAttribute("data-k")]) { done[card.getAttribute("data-k")] = false; updateBar(); }
      }
      function onEdit(e) {
        clearMarks();
        saveCard(card, false);
        // D6: báo cho công cụ (Tự làm) ô nào vừa sửa, để khóa lại phần phụ thuộc cho tới khi kiểm tra lại
        var qd = e && e.target && e.target.closest ? e.target.closest(".lt-q") : null;
        if (opts.onEdit && qd) opts.onEdit(Number(qd.getAttribute("data-j")), ex);
      }
      card.querySelectorAll(".lt-q input, .lt-q select").forEach(function (inp) {
        inp.addEventListener("input", onEdit);
        inp.addEventListener("change", onEdit);
      });
      card._clearMarks = clearMarks;
      card.querySelectorAll(".lt-hint-btn").forEach(function (hb) {
        var qd = hb.closest(".lt-q"), q = ex.questions[Number(qd.getAttribute("data-j"))], ol = qd.querySelector(".lt-hints"), k = 0;
        hb.addEventListener("click", function () {
          if (k >= q.hints.length) return;
          var li = document.createElement("li");
          li.innerHTML = "<span class=\"lt-hint-lv\">Gợi ý " + (k + 1) + ":</span> " + q.hints[k];
          ol.appendChild(li);
          k++;
          hb.textContent = k >= q.hints.length ? "Đã xem hết gợi ý" : "Gợi ý tiếp (" + (k + 1) + "/" + q.hints.length + ")";
          hb.disabled = k >= q.hints.length;
        });
      });
      card.querySelector(".lt-check").addEventListener("click", function () {
        var qds = Array.prototype.slice.call(card.querySelectorAll(".lt-q"));
        var raws = [];
        qds.forEach(function (qd) { raws[Number(qd.getAttribute("data-j"))] = qd.querySelector("input, select").value; });
        var res = checkAll(ex.questions, raws);
        var good = 0, notes = [], blanks = 0;
        // Hiệu chỉnh D7 23/12 (mục V): "Cách sửa từng bước" hiện dần, mỗi lần kiểm tra vẫn sai thì thêm một bước
        // (điểm lấy mômen → cánh tay đòn → phương trình → tự giải); đáp số chỉ có ở nút Xem đáp số.
        var tries = card._tries || (card._tries = {});
        function stepwise(msg, jj) {
          var m = /<ol class="lt-fix">([^]*?)<\/ol>/.exec(msg);
          if (!m) return msg;
          var items = m[1].match(/<li>[^]*?<\/li>/g) || [];
          var k = Math.min(items.length, tries[jj] || 1);
          var more = k < items.length ? "<li class=\"lt-fix-more\">Sửa theo bước trên rồi bấm Kiểm tra. Nếu vẫn sai, em sẽ thấy bước tiếp theo (" + k + "/" + items.length + ").</li>" : "";
          return msg.replace(m[0], "<ol class=\"lt-fix\">" + items.slice(0, k).join("") + more + "</ol>");
        }
        qds.forEach(function (qd) {
          var jj = Number(qd.getAttribute("data-j")), r = res[jj];
          qd.classList.toggle("is-ok", r.ok);
          qd.classList.toggle("is-wrong", !r.ok && !r.pending);
          qd.classList.toggle("is-pending", !!r.pending);
          qd.querySelector(".lt-mark").textContent = r.ok ? "✔" : r.pending ? "?" : "✘";
          // Lời nhắn đặt chung bên dưới nhóm ô (lời nhắn do website soạn, có <sub>; số em nhập chỉ hiện qua fmtIn)
          if (!r.ok && !r.pending && !r.empty) tries[jj] = (tries[jj] || 0) + 1;
          if (r.ok) delete tries[jj];
          if (r.empty) blanks++;
          else if (r.msg && (!r.ok || r.msg !== "Đúng."))
            notes.push("<li class=\"" + (r.ok ? "is-ok" : r.pending ? "is-pending" : "is-wrong") + "\"><span class=\"lt-fb-mark\" aria-hidden=\"true\">" +
              (r.ok ? "✔" : r.pending ? "?" : "✘") + "</span><span><strong>" + ex.questions[jj].label.replace(/\s*=\s*$/, "") + ":</strong> " + stepwise(r.msg, jj) + "</span></li>");
          if (r.ok) good++;
        });
        // Ô bỏ trống: gộp thành một dòng thay cho nhiều dòng "Hãy nhập một số"
        if (blanks) notes.push("<li class=\"is-wrong\"><span class=\"lt-fb-mark\" aria-hidden=\"true\">✘</span><span>Còn " + blanks + " ô chưa nhập hoặc chưa chọn.</span></li>");
        fb.innerHTML = notes.join("");
        fb.hidden = !notes.length;
        var n = ex.questions.length, all = good === n;
        var wait = res.some(function (r) { return r.pending; });
        score.textContent = all ? "Đúng " + good + "/" + n + " ô trong bài!" : "Đúng " + good + "/" + n + " ô. Sửa các ô có dấu ✘" +
          (wait ? ", đọc lời nhắc ở ô có dấu ?" : "") + " rồi kiểm tra lại.";
        score.className = "lt-score " + (all ? "is-ok" : "is-wrong");
        done[card.getAttribute("data-k")] = all;
        updateBar();
        saveCard(card, true);
        // Hiệu chỉnh chuyên sâu 20/12: công cụ (Tự làm) chỉ hiện trên hình phần đã làm đúng
        if (opts.onCheck) opts.onCheck(res.map(function (r) { return !!r.ok; }), ex);
      });
      var show = card.querySelector(".lt-show");
      var sol = card.querySelector(".lt-solution");
      show.addEventListener("click", function () {
        sol.hidden = !sol.hidden;
        show.setAttribute("aria-expanded", String(!sol.hidden));
        show.textContent = sol.hidden ? "Xem đáp số" : "Ẩn đáp số";
        if (opts.onShow) opts.onShow(!sol.hidden, ex);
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
