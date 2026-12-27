/* Mã chạy TRONG trang (nạp bằng addInitScript): bấm các nút như sinh viên và đo trang.
 * window.__NN.chay(chuong, bai, seed): nạp đề, mở "Xem tất cả", chạy chuỗi ứng suất → bền → biến dạng → cứng → chọn kích thước.
 * window.__NN.do(W): đo trang (số đang in, công thức, nhãn, nét gạch qua chữ, tràn ngang). */
(function () {
  "use strict";
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hatGiong(chuong, seed) {
    var h = 2166136261 >>> 0, s = chuong + "#" + seed;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h;
  }
  var $ = function (id) { return document.getElementById(id); };
  var vis = function (e) { return !!e && e.getClientRects().length > 0; };
  var cho = function (ms) { return new Promise(function (r) { setTimeout(function () { requestAnimationFrame(function () { requestAnimationFrame(r); }); }, ms || 0); }); };
  var buoc = [];       // nhật ký các bước đã bấm (để ghi lỗi)
  var chup = [];       // ảnh chụp số liệu trang sau mỗi giai đoạn (lời giải đầy đủ, ứng suất, bền, biến dạng…)
  var Wman = 0;
  function luu(ten) { var t = doTrang(Wman); t.giaiDoan = ten; chup.push(t); if (window.__NN_DUNG === ten) throw new Error("__DUNG__"); }   // __NN_DUNG: dừng sau một bước (để soi trang)
  // an = true: nút chuyển chế độ có thể đang ẩn (sinh viên vào bằng nút "Ứng suất · Bền →" trong lời giải), vẫn bấm
  function bam(id, an) {
    var e = typeof id === "string" ? ($(id) || document.querySelector(id)) : id; if (!e || e.disabled || (!an && !vis(e))) return false;
    e.click(); buoc.push("bấm " + (e.id || e.textContent.trim().slice(0, 20)));
    // Ghi lại lời báo lỗi trang hiện ra (để biết đề không chạy tiếp được vì sao)
    [].slice.call(document.querySelectorAll("#tab-lam .form-message.is-error, #tab-lam .field-error")).forEach(function (m) { if (vis(m) && m.textContent.trim()) buoc.push("trang báo: " + m.textContent.trim().slice(0, 100)); });
    return true;
  }
  function dien(id, v) {
    var e = $(id); if (!e) return false;
    e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true }));
    buoc.push(id + " = " + v); return true;
  }
  // Mở hết lời giải: "Xem tất cả", các nút "Tiếp →" của phần ứng suất, mọi mục gập
  async function moHet() {
    for (var lap = 0; lap < 3; lap++) {
      var co = false;
      document.querySelectorAll("button.sol-all, #btn-all-steps").forEach(function (b) { if (vis(b) && !b.disabled) { b.click(); co = true; } });
      // Nút "Tiếp →" của phần ứng suất / biến dạng: bấm tới bước cuối (nút đổi thành "Làm lại ↺" thì dừng; nút được vẽ lại sau mỗi lần bấm)
      var ids = [].slice.call(document.querySelectorAll("#tab-lam button[id$='-next']")).map(function (b) { return b.id; })
        .filter(function (id) { return /-(s|t|e|c|k|b|g|d|w|th)-next$/.test(id); });
      for (var i = 0; i < ids.length; i++) {
        for (var k = 0; k < 40; k++) {
          var nb = $(ids[i]);
          if (!nb || !vis(nb) || nb.disabled || /Làm lại/.test(nb.textContent)) break;
          nb.click(); co = true; await cho(0);
        }
      }
      document.querySelectorAll("#tab-lam details").forEach(function (d) { if (!d.open) { d.open = true; co = true; } });
      await cho(30);
      if (!co) break;
    }
  }
  async function veLai(form) { var f = $(form); if (f) { if (f.requestSubmit) f.requestSubmit(); else f.submit(); buoc.push("vẽ lại"); } await cho(60); }

  var CHAY = {
    "tinh-hoc": async function (bai) {
      window.TinhTool.load(JSON.parse(JSON.stringify(bai.de)));
      await cho(80);
      var hinh = [await doHinh("#beam-svg", "sơ đồ")];
      if (bam("btn-release")) { await cho(60); hinh.push(await doHinh("#beam-svg", "giải phóng liên kết")); }
      bam("btn-all-steps"); await cho(60); await moHet(); luu("lời giải");
      return hinh;
    },
    uon: async function (bai) {
      window.UonTool.load(JSON.parse(JSON.stringify(bai.de)), "full");
      await cho(120); await moHet(); luu("lời giải");
      var hinh = [await doHinh("#uon-svg", "sơ đồ, Qy, Mx")];
      if (bam("uon-btn-ben", true)) {
        await cho(60);
        var s = bai.sec, sk = $("uon-sk");
        if (sk) { sk.value = s.kind; sk.dispatchEvent(new Event("change", { bubbles: true })); await cho(30); }
        Object.keys(s).forEach(function (k) { if (k !== "kind") dien("uon-s-" + k, s[k]); });
        dien("uon-allow", bai.sigmaCP);
        bam("uon-ben-go"); await cho(60); await moHet(); luu("kiểm tra bền");
        // Chọn kích thước: dạng mặt cắt theo danh sách của trang (tròn đặc, vành khăn biết η, chữ nhật biết k = h/b)
        var zk = $("uon-zk"), dang = s.kind === "circle" ? "circle" : s.kind === "ring" ? "ring" : "rect";
        if (zk) { zk.value = dang; zk.dispatchEvent(new Event("change", { bubbles: true })); buoc.push("chọn kích thước: " + dang); }
        var so = function (x) { return Number(String(x).replace(",", ".")); };
        var thamSo = dang === "ring" ? so(s.d) / so(s.D) : s.kind === "rect" ? so(s.h) / so(s.b) : s.kind === "box" ? so(s.h1) / so(s.b1) : 0;
        if (dang !== "circle") dien("uon-zp", String(Math.round(thamSo * 1000) / 1000).replace(".", ","));
        bam("uon-size-go"); await cho(60); await moHet(); luu("chọn kích thước");
      }
      return hinh;
    },
    "keo-nen": async function (bai) {
      await sua("nz", bai);
      bam("nz-btn-full", true); await cho(60); await moHet(); luu("lời giải");
      var hinh = [await doHinh("#nz-svg", "Nz")];
      if (bam("nz-btn-stress", true)) {
        await cho(60);
        dien("nz-F0", bai.F0);
        for (var i = 0; i < bai.doi.length; i++) {
          bam("nz-sec-add"); await cho(20);
          var fx = function (sel, v) { var e = document.querySelectorAll(sel)[i]; if (e) { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); } };
          fx("#nz-panel input[id^='nz-sx-']", bai.doi[i].x); fx("#nz-panel input[id^='nz-sF-']", bai.doi[i].F);
          buoc.push("đổi tiết diện " + JSON.stringify(bai.doi[i]));
        }
        bam("nz-stress-go"); await cho(60); await moHet(); luu("ứng suất");
        dien("nz-allow", bai.sigmaCP); bam("nz-check-go"); await cho(60); await moHet(); luu("kiểm tra bền");
        dien("nz-E", bai.E); bam("nz-elong-go"); await cho(60); await moHet(); luu("biến dạng");
        bam("nz-d-go"); await cho(60); await moHet(); luu("chọn kích thước");
      }
      return hinh;
    },
    xoan: async function (bai) {
      var um = $("mz-unit-m");
      if (um && bai.donViM !== "kNm") { um.value = bai.donViM; um.dispatchEvent(new Event("change", { bubbles: true })); buoc.push("đơn vị mômen " + bai.donViM); }
      await sua("mz", bai, true);
      bam("mz-btn-full", true); await cho(60); await moHet(); luu("lời giải");
      var hinh = [await doHinh("#mz-svg", "Mz")];
      if (bam("mz-btn-tau", true)) {
        await cho(60);
        var ud = $("mz-unit-d"); if (ud) { ud.value = bai.donViD; ud.dispatchEvent(new Event("change", { bubbles: true })); }
        var k0 = $("mz-s0-k"); if (k0) { k0.value = bai.s0.kind; k0.dispatchEvent(new Event("change", { bubbles: true })); await cho(20); }
        dien("mz-s0-D", bai.s0.D); if (bai.s0.kind === "rong") dien("mz-s0-d", bai.s0.d);
        for (var i = 0; i < bai.doi.length; i++) {
          bam("mz-sec-add"); await cho(20);
          var c = bai.doi[i];
          // Mỗi lần gõ, trang có thể vẽ lại các dòng: tìm lại dòng trước mỗi ô
          var fi = function (sel, v) {
            var row = [].slice.call(document.querySelectorAll("#mz-panel .mz-sec-row:not(#mz-s0)"))[i]; if (!row) return;
            var e = row.querySelector(sel); if (!e) return;
            e.value = v; e.dispatchEvent(new Event(e.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
          };
          fi("[data-k=kind]", c.kind); await cho(10);
          fi("[data-k=x]", c.x); fi("[data-k=D]", c.D); if (c.kind === "rong") fi("[data-k=d]", c.d);
          buoc.push("đổi tiết diện " + JSON.stringify(c));
        }
        bam("mz-tau-go"); await cho(60); await moHet(); luu("ứng suất");
        dien("mz-allow", bai.tauCP); bam("mz-check-go"); await cho(60); await moHet(); luu("kiểm tra bền");
        dien("mz-G", bai.G); bam("mz-twist-go"); await cho(60); await moHet(); luu("góc xoắn");
        var tu = $("mz-thunit"); if (tu) { tu.value = bai.thetaDonVi; tu.dispatchEvent(new Event("change", { bubbles: true })); }
        dien("mz-allowth", bai.thetaCP); bam("mz-stiff-go"); await cho(60); await moHet(); luu("kiểm tra cứng");
        bam("mz-dz-ben"); await cho(40); bam("mz-dz-cung"); await cho(40); await moHet(); luu("chọn kích thước");
      }
      return hinh;
    }
  };
  // Sửa ô sau khi bấm "Đề ngẫu nhiên" (đề lẻ), đọc lại đề đang có trong ô nhập
  async function sua(pre, bai, laMomen) {
    var rows = [].slice.call(document.querySelectorAll("#" + pre + (laMomen ? "-moments" : "-loads") + " .load-row"));
    var ten = laMomen ? "M" : "P";
    var o = function (r, k) { return rows[r] && rows[r].querySelector("input[data-k='" + k + "']"); };
    var set = function (e, v) { if (!e) return; e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); };
    var de = bai.de, rowsDe = laMomen ? de.moments : de.loads;
    // Ô L và các ô của từng dòng phải trùng đề (sau khi sửa)
    set($(pre + "-L"), de.L);
    rowsDe.forEach(function (r, i) { set(o(i, "x"), r.x); set(o(i, laMomen ? "M" : "P"), r[ten]); });
    if (bai.sua.length || laMomen) buoc.push("sửa: " + JSON.stringify(bai.sua));
    await veLai(pre + "-form");
  }

  /* ===================== Đo hình ===================== */
  function strokeOf(el) {
    var cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none" || cs.stroke === "none" || !cs.stroke) return 0;
    var w = parseFloat(cs.strokeWidth); if (!(w > 0)) return 0;
    if (parseFloat(cs.strokeOpacity) === 0 || parseFloat(cs.opacity) === 0) return 0;
    // khối cha bị ẩn (display none, opacity 0: ví dụ phản lực chưa hiện ở bước "sơ đồ") thì nét không hiện trên màn
    for (var a = el.parentElement; a && a.tagName.toLowerCase() !== "svg"; a = a.parentElement) {
      var ca = getComputedStyle(a);
      if (ca.display === "none" || ca.visibility === "hidden" || parseFloat(ca.opacity) === 0) return 0;
    }
    return w;
  }
  function hopNhan(t) {
    var r = t.getBoundingClientRect();
    // Hộp chữ: bỏ phần đệm trên dưới của dòng chữ (khoảng 18% chiều cao mỗi bên)
    var h = r.height, cy = 0.18 * h;
    return { x1: r.left + 1, x2: r.right - 1, y1: r.top + cy, y2: r.bottom - cy, raw: r };
  }
  function trongHop(b, x, y) { return x > b.x1 && x < b.x2 && y > b.y1 && y < b.y2; }
  // Đoạn thẳng sg có đi qua bên trong hộp b không (Liang–Barsky)
  function catHop(sg, b) {
    var x0 = sg.a[0], y0 = sg.a[1], dx = sg.b[0] - x0, dy = sg.b[1] - y0, t0 = 0, t1 = 1;
    var p = [-dx, dx, -dy, dy], q = [x0 - b.x1, b.x2 - x0, y0 - b.y1, b.y2 - y0];
    for (var i = 0; i < 4; i++) {
      if (p[i] === 0) { if (q[i] <= 0) return false; continue; }
      var r = q[i] / p[i];
      if (p[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
    }
    return t1 - t0 > 1e-6;
  }
  async function doHinh(sel, trangThai) {
    var svg = document.querySelector(sel);
    var out = { hinh: sel + " (" + trangThai + ")", nhan: 0, de: [], ngoai: [], nho: [], nan: [], gach: [] };
    if (!svg || !vis(svg)) return out;
    // Chờ dàn nhãn xong (tikz-ve dời nhãn khi trình duyệt rảnh)
    await cho(90);
    var box = svg.getBoundingClientRect();
    var vb = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width ? svg.viewBox.baseVal : null;
    var scale = vb ? box.width / vb.width : 1;
    [].slice.call(svg.querySelectorAll("*")).forEach(function (e) {
      for (var i = 0; i < e.attributes.length; i++) { var a = e.attributes[i]; if (/NaN|undefined|Infinity/.test(a.value)) out.nan.push(e.tagName + "[" + a.name + "=" + a.value.slice(0, 40) + "]"); }
    });
    var texts = [].slice.call(svg.querySelectorAll("text")).filter(function (t) { return t.textContent.trim() && t.getBoundingClientRect().width > 0 && getComputedStyle(t).visibility !== "hidden"; });
    out.nhan = texts.length;
    var labs = texts.map(function (t) { var r = t.getBoundingClientRect(); return { el: t, t: t.textContent.trim().replace(/\s+/g, " "), x1: r.left, y1: r.top, x2: r.right, y2: r.bottom, hop: hopNhan(t) }; });
    labs.forEach(function (a, i) {
      if (a.x1 < box.left - 0.5 || a.x2 > box.right + 0.5 || a.y1 < box.top - 0.5 || a.y2 > box.bottom + 0.5) out.ngoai.push(a.t);
      // Cỡ chữ hiển thị = cỡ chữ CSS × hệ số phóng của ma trận màn hình (gồm viewBox, transform, cả khi hình bị thu nhỏ)
      var ctm = a.el.getScreenCTM(), k = ctm ? Math.sqrt(Math.abs(ctm.a * ctm.d - ctm.b * ctm.c)) : scale;
      var fs = parseFloat(getComputedStyle(a.el).fontSize) * k;
      // chỉ số dưới/trên (tz-s, sub, sup) nhỏ hơn chữ chính theo kiểu toán: không tính
      [].slice.call(a.el.querySelectorAll("tspan")).forEach(function (sp) {
        if (!sp.textContent.trim() || /\b(tz-s|sub|sup)\b/.test(sp.getAttribute("class") || "") || sp.querySelector("tspan")) return;
        fs = Math.min(fs, parseFloat(getComputedStyle(sp).fontSize) * k);
      });
      if (fs < 9.5) out.nho.push(a.t + " (" + fs.toFixed(1) + " px)");
      for (var j = i + 1; j < labs.length; j++) {
        var c = labs[j];
        var w = Math.min(a.x2, c.x2) - Math.max(a.x1, c.x1), h = Math.min(a.y2, c.y2) - Math.max(a.y1, c.y1);
        if (w <= 0 || h <= 0) continue;
        var small = Math.min((a.x2 - a.x1) * (a.y2 - a.y1), (c.x2 - c.x1) * (c.y2 - c.y1));
        if (w * h > 0.18 * small) out.de.push(a.t + " ↔ " + c.t);
      }
    });
    // Nét gạch qua chữ: (1) document.elementsFromPoint tại 5 điểm trong hộp chữ; (2) dò hình học dọc mọi nét vẽ
    // Vòng tròn bao quanh chính nhãn (dấu ⊕, ⊖) là một phần của nhãn, không tính là nét gạch qua
    var vongCuaNhan = function (e, b) {
      if (e.tagName.toLowerCase() !== "circle") return false;
      var r = e.getBoundingClientRect(), cx = (b.raw.left + b.raw.right) / 2, cy = (b.raw.top + b.raw.bottom) / 2;
      return cx > r.left && cx < r.right && cy > r.top && cy < r.bottom && r.width >= Math.min(b.raw.width, b.raw.height);
    };
    var strokes = [].slice.call(svg.querySelectorAll("line, polyline, polygon, path, rect, circle, ellipse"))
      .filter(function (e) { return !e.closest("text, defs, marker, clipPath, mask, pattern, symbol") && strokeOf(e) > 0; });
    var strokeSet = new Set(strokes);
    // Đổi mọi nét về các đoạn thẳng theo tọa độ màn hình (đường cong: lấy mẫu mỗi khoảng 2 px)
    var segs = [];
    strokes.forEach(function (e) {
      var m = e.getScreenCTM ? e.getScreenCTM() : null; if (!m) return;
      var T = function (x, y) { var P = new DOMPoint(x, y).matrixTransform(m); return [P.x, P.y]; };
      var pts = [], tag = e.tagName.toLowerCase(), closed = false;
      try {
        if (tag === "line") pts = [T(e.x1.baseVal.value, e.y1.baseVal.value), T(e.x2.baseVal.value, e.y2.baseVal.value)];
        else if (tag === "polyline" || tag === "polygon") { for (var i = 0; i < e.points.numberOfItems; i++) { var q = e.points.getItem(i); pts.push(T(q.x, q.y)); } closed = tag === "polygon"; }
        else if (tag === "rect") { var x = e.x.baseVal.value, y = e.y.baseVal.value, w = e.width.baseVal.value, h = e.height.baseVal.value; pts = [T(x, y), T(x + w, y), T(x + w, y + h), T(x, y + h)]; closed = true; }
        else {
          var len = e.getTotalLength(); if (!(len > 0)) return;
          var n = Math.min(500, Math.max(2, Math.ceil(len * scale / 2)));
          for (var k2 = 0; k2 <= n; k2++) { var q2 = e.getPointAtLength(len * k2 / n); pts.push(T(q2.x, q2.y)); }
        }
      } catch (er) { return; }
      if (closed && pts.length) pts.push(pts[0]);
      var leader = /leader/.test(e.getAttribute("class") || "");
      var ten = nameOf(e);
      for (var j = 0; j + 1 < pts.length; j++) {
        var A = pts[j], B = pts[j + 1];
        if (leader) {   // đường dẫn: bỏ 2,5 px ở hai đầu (đầu chạm nhãn của chính nó)
          var dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy); if (L < 5.5) continue;
          var u = 2.5 / L;
          if (j === 0) A = [A[0] + dx * u, A[1] + dy * u];
          if (j + 2 === pts.length) B = [B[0] - dx * u, B[1] - dy * u];
        }
        segs.push({ ten: ten, a: A, b: B, el: e });
      }
    });
    labs.forEach(function (a) {
      var b = a.hop, found = {};
      var pts = [[0.5, 0.5], [0.2, 0.35], [0.8, 0.35], [0.2, 0.65], [0.8, 0.65]];
      pts.forEach(function (p) {
        var x = b.x1 + (b.x2 - b.x1) * p[0], y = b.y1 + (b.y2 - b.y1) * p[1];
        document.elementsFromPoint(x, y).forEach(function (e) {
          if (strokeSet.has(e) && svg.contains(e) && !vongCuaNhan(e, b)) {
            // điểm trúng phần nét (không phải phần tô) mới tính
            if (e.isPointInStroke) {
              var m = e.getScreenCTM && e.getScreenCTM(); if (m) { var Q = new DOMPoint(x, y).matrixTransform(m.inverse()); var P = svg.createSVGPoint(); P.x = Q.x; P.y = Q.y; if (!e.isPointInStroke(P)) return; }   // Chromium cũ chỉ nhận SVGPoint
            }
            found[nameOf(e)] = 1;
          }
        });
      });
      segs.forEach(function (sg) {
        if (found[sg.ten] || vongCuaNhan(sg.el, b)) return;
        if (catHop(sg, b)) found[sg.ten] = 1;
      });
      var k = Object.keys(found);
      if (k.length) out.gach.push(a.t + " ← " + k.slice(0, 3).join(", "));
    });
    return out;
  }
  function nameOf(e) {
    var c = (e.getAttribute("class") || "").trim().split(/\s+/)[0];
    return e.tagName + (c ? "." + c : "");
  }

  /* ===================== Đọc trang ===================== */
  // Chữ đọc được của phần tử, KHÔNG gồm chữ trong hình (nhãn SVG đứng sát nhau sẽ dính thành số giả); xuống dòng sau mỗi khối
  // boCongThuc: bỏ hẳn công thức (KaTeX), chỉ giữ "chữ thường" (yêu cầu 2.3 d: số quá 4 chữ số thập phân trong chữ thường)
  function chu(e, boCongThuc) {
    var c = e.cloneNode(true);
    [].slice.call(c.querySelectorAll("svg, script, style, select, option, button, .visually-hidden" + (boCongThuc ? ", .katex, [data-tex]" : ""))).forEach(function (x) { x.remove(); });
    [].slice.call(c.querySelectorAll("[data-sym]")).forEach(function (x) { x.replaceWith(document.createTextNode(x.getAttribute("data-sym"))); });
    [].slice.call(c.querySelectorAll(".katex")).forEach(function (x) { var a = x.querySelector("annotation"); x.replaceWith(document.createTextNode(x.getAttribute("data-doc") || (a ? a.textContent : x.textContent))); });
    // Dòng đáp số Tĩnh học (lớp dong-dap-so): cho phép tới 6 chữ số thập phân (thầy chọn 26/12); từ 7 chữ số vẫn báo lỗi
    if (boCongThuc) [].slice.call(c.querySelectorAll(".dong-dap-so")).forEach(function (d) {
      var w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT), n, ds = [];
      while ((n = w.nextNode())) ds.push(n);
      ds.forEach(function (t) { t.nodeValue = t.nodeValue.replace(/(\d+,)(\d{5,6})(?!\d)/g, function (m, a, b) { return a + b.slice(0, 4) + "§"; }); });
    });
    [].slice.call(c.querySelectorAll("p, li, div, tr, h1, h2, h3, h4, h5, summary, br, td, th")).forEach(function (x) { x.appendChild(document.createTextNode(/^(TD|TH)$/.test(x.tagName) ? " " : "\n")); });
    return c.textContent.replace(/[ \t]+/g, " ");
  }
  function doTrang(W, chuong) {
    var root = document.getElementById("tab-lam") || document.body;
    var kq = { sw: document.documentElement.scrollWidth, W: W, tex: [], katexLoi: [], chu: "", bang: [], nhanHinh: [], tranCongThuc: [], buoc: buoc.slice(), rong: [] };
    // Trang rộng hơn màn: ghi các khối lòi ra mép phải (không nằm trong khung cuộn ngang) để biết khối nào gây tràn
    var Wn = parseInt(W, 10);
    if (Wn && kq.sw > Wn) {
      [].slice.call(document.querySelectorAll("body *")).forEach(function (e) {
        if (kq.rong.length >= 6) return;
        var r = e.getBoundingClientRect(); if (!r.width || r.right <= Wn + 1) return;
        for (var a = e.parentElement; a; a = a.parentElement) { if (/(auto|scroll|hidden)/.test(getComputedStyle(a).overflowX) && a.getBoundingClientRect().right <= Wn + 1) return; }
        if (!kq.rong.length) { var ch = []; for (var q = e.parentElement; q && q !== document.body; q = q.parentElement) { var rq = q.getBoundingClientRect(); ch.push(q.tagName.toLowerCase() + (q.id ? "#" + q.id : "") + (typeof q.className === "string" && q.className ? "." + q.className.trim().split(/\s+/).slice(0, 2).join(".") : "") + "[" + Math.round(rq.width) + "," + getComputedStyle(q).display + "]"); } kq.chuoiCha = ch.join(" < "); }
        kq.rong.push(e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : "") + " (" + Math.round(r.right) + " px)");
      });
    }
    // Công thức: mã LaTeX trong thẻ annotation của KaTeX (chỉ công thức đang hiện)
    [].slice.call(root.querySelectorAll(".katex")).forEach(function (k) {
      if (!vis(k)) return;
      var a = k.querySelector('annotation[encoding="application/x-tex"]');
      if (a) kq.tex.push(a.textContent);
    });
    [].slice.call(root.querySelectorAll(".katex-error")).forEach(function (e) { kq.katexLoi.push(e.textContent.slice(0, 80)); });
    // Chữ đọc được của lời giải và các khung kết quả
    var panels = [].slice.call(root.querySelectorAll("#solve-steps, #equations, .solution, [id$='-panel'], .result, .builder-output")).filter(vis);
    var seen = new Set(), parts = [];
    var thuong = [];
    panels.forEach(function (p) { if ([].some.call(panels, function (q) { return q !== p && q.contains(p); })) return; if (!seen.has(p)) { seen.add(p); parts.push(chu(p)); thuong.push(chu(p, true)); } });
    kq.chu = parts.join("\n");
    kq.chuThuong = thuong.join("\n");
    // Bảng
    [].slice.call(root.querySelectorAll("table")).filter(vis).forEach(function (t) {
      kq.bang.push({ lop: t.className, hang: [].slice.call(t.rows).map(function (r) { return [].slice.call(r.cells).map(function (c) { return chu(c).replace(/\s+/g, " ").trim(); }); }) });
    });
    // Nhãn số trên hình
    [].slice.call(root.querySelectorAll("svg")).filter(vis).forEach(function (s) {
      [].slice.call(s.querySelectorAll("text")).forEach(function (t) { if (t.textContent.trim()) kq.nhanHinh.push({ svg: s.id, lop: t.getAttribute("class") || "", t: t.textContent.trim().replace(/\s+/g, " ") }); });
    });
    // Công thức, bảng vượt mép phải khung lời giải (trừ khi nằm trong khối cuộn ngang)
    var frames = [].slice.call(root.querySelectorAll(".solution, .sol-step, [id$='-panel'], .builder-output")).filter(vis);
    [].slice.call(root.querySelectorAll(".katex, table")).filter(vis).forEach(function (e) {
      var f = frames.filter(function (fr) { return fr.contains(e); }).pop(); if (!f) return;
      for (var p = e.parentElement; p && p !== f; p = p.parentElement) {
        var ox = getComputedStyle(p).overflowX; if (ox === "auto" || ox === "scroll" || ox === "hidden") return;
      }
      var r = e.getBoundingClientRect(), fr = f.getBoundingClientRect();
      if (r.right > fr.right + 1) kq.tranCongThuc.push((e.tagName === "TABLE" ? "bảng " : "công thức ") + (e.querySelector && e.querySelector("annotation") ? e.querySelector("annotation").textContent.slice(0, 60) : "") + " vượt " + Math.round(r.right - fr.right) + " px");
    });
    return kq;
  }

  window.__NN = {
    chay: async function (chuong, bai, seed, W) { buoc = []; chup = []; Wman = W; var hinh = await CHAY[chuong](bai, seed); var cuoi = doTrang(W); return { hinh: hinh, chup: chup, sw: Math.max.apply(null, chup.map(function (c) { return c.sw; }).concat([cuoi.sw])), buoc: buoc.slice() }; },
    doTrang: doTrang,
    // Bấm nút "Đề ngẫu nhiên" có sẵn (Math.random thay bằng bộ sinh có hạt giống), trả về đề trang vừa điền
    nut: async function (chuong, seed) {
      var pre = chuong === "keo-nen" ? "nz" : "mz";
      var um = $("mz-unit-m"); if (um && um.value !== "kNm") { um.value = "kNm"; um.dispatchEvent(new Event("change", { bubbles: true })); }
      var goc = Math.random; Math.random = mulberry32(hatGiong(chuong + "-nut", seed));
      try { bam(pre + "-random"); } finally { Math.random = goc; }
      await cho(60);
      var d = window.__NN.deDangCo(pre, chuong === "xoan");
      var k = chuong === "xoan" ? "M" : "P";
      var rows = d.rows.map(function (r) { var o = { x: r.x, sign: r.sign }; o[k] = r[k]; return o; });
      var out = { L: d.L }; out[chuong === "xoan" ? "moments" : "loads"] = rows;
      return out;
    },
    doHinh: doHinh,
    deDangCo: function (pre, laMomen) {
      var rows = [].slice.call(document.querySelectorAll("#" + pre + (laMomen ? "-moments" : "-loads") + " .load-row"));
      return { L: ($(pre + "-L") || {}).value, rows: rows.map(function (r) { var o = {}; r.querySelectorAll("input[data-k], select[data-k]").forEach(function (i) { o[i.dataset.k] = i.value; }); return o; }) };
    }
  };
})();
