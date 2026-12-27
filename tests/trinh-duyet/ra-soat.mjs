/* Rà soát toàn trang trên trình duyệt thật (yêu cầu 23/12/2026, phần 3, tiêu chí a–j; hiệu chỉnh D7 mục VII, VIII).
 *   node tests/trinh-duyet/ra-soat.mjs [http://127.0.0.1:8080] [--json ket-qua.json]
 * Cần Playwright và một máy chủ tĩnh ở thư mục gốc (tests/chay-tat-ca.mjs tự bật máy chủ).
 * Biến môi trường CHROME_PATH (tùy chọn): đường dẫn Chromium dùng thay bản Playwright tải về.
 *
 * a  Trang × 320/390/1280: không lỗi JS, không tràn ngang, không ảnh hỏng, không phần tử lòi ra khỏi thẻ,
 *    không "NaN", "undefined", "null", "Infinity", mã LaTeX thô hay lỗi KaTeX trong chữ nhìn thấy.
 * b  Mỗi chương: đi hết các bước Học (trả lời câu đoán) không bị kẹt; mọi mục Lộ trình có phản hồi; Làm bài mở được mọi lời giải.
 * c  34 bài: nhập đúng thì chấm đúng hết; đổi dấu thì báo sai dấu; chữ, ô trống, số âm không làm hỏng trang.
 * d  Phản lực và đáp số khớp bảng đáp số giáo trình: xem tests/doi-chieu-doc-lap.test.js (chạy trong tests/chay-tat-ca.mjs).
 * e  Số hiển thị đúng quy tắc: |x| ≥ 0,1 tối đa 3 chữ số thập phân; |x| < 0,1 ghi 3 chữ số có nghĩa
 *    (ngoại lệ: đoạn có lời giải thích "chữ số", khi hai số trông bằng nhau mà kết luận khác).
 * f  Mọi bài có phản lực khác dấu với đáp số giáo trình có câu "Hai kết quả là một".
 * h  Tự làm không lộ đáp án: chuỗi Xem giải → Tự làm → Đổi đề → Phóng to → Thu nhỏ → Kiểm tra → Sửa → Xem giải → Tự làm
 *    (thêm vào các kiểm thử cũ tu-lam.mjs, lo-dap-an.mjs).
 * i  Chuẩn thẩm mỹ phần 2 đo ở 390 × 844: chiều cao tab khi mới mở, cỡ chữ, vùng bấm ≥ 44 px, một nút chính mỗi màn hình,
 *    đoạn ghi chú ≤ 2 dòng. Chiều cao tab là ngưỡng cứng; các chuẩn còn lại so với bản trước (không được tệ hơn) khi có --so-voi.
 * VII Kích thước màn hình 320×568 … 1920×1080: không lỗi, không tràn; trình chiếu ở 1366×768 giữ bước đang học.
 * T   Tràn ngang sau khi bấm: 4 chương × 3 tab × 320/360/390 px, cả trình duyệt chưa hiểu :has() (sửa 24/12 chiều).
 * VIII Đổi đề sau khi chấm, sửa ô sau khi chấm, nút và chữ trong hình không chồng nhau, điều hướng tab.
 */
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const BASE = args.find((a) => /^https?:/.test(a)) || "http://127.0.0.1:8080";
const jsonOut = args.includes("--json") ? args[args.indexOf("--json") + 1] : null;
const CMP = args.includes("--so-voi") ? args[args.indexOf("--so-voi") + 1] : null;   // máy chủ bản trước, để so chuẩn i
const ONLY = args.includes("--chi") ? args[args.indexOf("--chi") + 1].split(",") : null;   // chạy riêng vài phần: a,b,c,h,VII,T,VIII
const run = (c) => !ONLY || ONLY.includes(c);
const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});

const R = {};
const styleNow = {};
function rec(c, ok, msg) {
  R[c] = R[c] || { dat: 0, sai: [] };
  if (ok) R[c].dat++; else R[c].sai.push(msg);
}
const CHAP = ["tinh-hoc", "keo-nen", "xoan", "uon"];
const PFX = { "tinh-hoc": "", "keo-nen": "nz", xoan: "mz", uon: "uon" };
const NEXT = { "tinh-hoc": "#step-next", "keo-nen": "#nz-g-next", xoan: "#mz-g-next", uon: "#uon-g-next" };
const sleep = (p, ms) => p.waitForTimeout(ms);
const VERBOSE = args.includes("--tien-do");
const say = (m) => { if (VERBOSE) console.error("· " + m); };

async function open(url, W, H) {
  // Rà soát độc lập 24/12 (A1): màn ≤ 430 px giả lập điện thoại thật (isMobile: trình duyệt tự nới innerWidth khi trang tràn)
  const ctx = await b.newContext(W <= 430 ? { viewport: { width: W, height: H || 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: W, height: H || 844 } });
  ctx._W = W;
  const p = await ctx.newPage();
  p.setDefaultTimeout(8000);
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("console", (m) => { if (m.type() === "error" && !/favicon/.test(m.text())) errs.push(m.text()); });
  await p.goto(url, { waitUntil: "networkidle" });
  await sleep(p, 450);
  return { p, ctx, errs };
}

/* ---------- Kiểm tra trong trang (chạy trong trình duyệt) ---------- */
// iw: bề rộng màn đã đặt (không đọc innerWidth/clientWidth của trang: trên điện thoại hai số này nới theo trang tràn)
const AUDIT = (iw) => {
  const shown = (e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; const s = getComputedStyle(e); return s.visibility !== "hidden" && s.opacity !== "0"; };
  // Chữ nhìn thấy: bỏ phần MathML ẩn của KaTeX, chữ chỉ cho trình đọc màn hình, phần bị ẩn
  const texts = [];
  const tw = document.createTreeWalker(document.querySelector("main") || document.body, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    const el = n.parentElement;
    if (!el || !n.textContent.trim()) continue;
    if (el.closest(".katex-mathml, .visually-hidden, script, style, [hidden], details:not([open]) > :not(summary), template")) continue;
    if (!shown(el)) continue;
    texts.push({ t: n.textContent, el });
  }
  const bad = [];
  const BAD = /\bNaN\b|\bundefined\b|\bnull\b|Infinity|\\(frac|sigma|tau|cdot|mathrm|text|sqrt|left|right|Delta|varphi|theta)\b|\$[^$\s][^$]*\$/;
  texts.forEach((o) => { const m = BAD.exec(o.t); if (m) bad.push(m[0] + " ← " + o.t.trim().slice(0, 60)); });
  document.querySelectorAll("main .katex-error").forEach((e) => { if (shown(e)) bad.push("lỗi KaTeX: " + e.textContent.slice(0, 40)); });
  // −0 thừa (không phải −0,…)
  texts.forEach((o) => { if (/(^|[\s(=])−0(?![,\d])/.test(o.t)) bad.push("−0 ← " + o.t.trim().slice(0, 60)); });
  // Quy tắc hiển thị số
  const num = [];
  texts.forEach((o) => {
    const re = /(?<![\d,.·])(\d+),(\d+)(?![\d,])/g;
    let m;
    while ((m = re.exec(o.t))) {
      const v = Number(m[1] + "." + m[2]), dp = m[2], sig = (m[1] + dp).replace(/^0+/, "");
      const badN = (v >= 0.1 && dp.length > 3) || (v > 0 && v < 0.1 && sig.length > 3);
      if (!badN) continue;
      const blk = o.el.closest("p, li, dd, td, div");
      if (blk && /chữ số/.test(blk.textContent)) continue;         // có lời giải thích vì sao ghi thêm chữ số
      if (o.el.closest("input, textarea")) continue;
      if (["0,54936", "0,7848"].includes(m[0])) continue;   // số liệu đề Tĩnh học Ví dụ 1 (đổi N → kN đúng)
      num.push(m[0] + " ← " + o.t.trim().slice(0, 70));
    }
  });
  // Ảnh hỏng
  const imgs = [...document.querySelectorAll("img")].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute("src"));
  // Lòi ra khỏi thẻ (khung có viền / nền / bóng gần nhất)
  const isBox = (e) => { const s = getComputedStyle(e); if (e.closest("svg") || e.closest(".katex")) return false; if (s.display === "inline") return false;
    return (parseFloat(s.borderLeftWidth) > 0 && parseFloat(s.borderRightWidth) > 0) || (s.backgroundColor !== "rgba(0, 0, 0, 0)" && s.backgroundColor !== "transparent") || s.boxShadow !== "none"; };
  const stick = [];
  for (const e of document.querySelectorAll("main *")) {
    if (e.closest(".katex-mathml") || !shown(e)) continue;
    if (e.closest("svg") && e.tagName.toLowerCase() !== "svg") continue;
    if (e.closest(".katex") && !e.classList.contains("katex")) continue;
    if (getComputedStyle(e).position === "fixed") continue;
    let a = e.parentElement, clip = false;
    while (a && a !== document.body) { const s = getComputedStyle(a); if (/auto|scroll|hidden|clip/.test(s.overflowX)) { clip = true; break; } if (isBox(a)) break; a = a.parentElement; }
    if (!a || a === document.body || clip) continue;
    const r = e.getBoundingClientRect(), Rb = a.getBoundingClientRect();
    if (r.right > Rb.right + 2 || r.left < Rb.left - 2) stick.push(e.tagName + "." + String(e.className.baseVal ?? e.className).split(" ")[0] + " trong " + a.tagName + "." + String(a.className).split(" ")[0]);
  }
  return { ovf: document.documentElement.scrollWidth - iw, bad: [...new Set(bad)], num: [...new Set(num)], imgs, stick: [...new Set(stick)].slice(0, 6) };
};

/* Số sai quy tắc trong một phần tử (thẻ bài tập đã mở lời giải) */
const NUMSCAN = (root) => {
  const shown = (e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; const s = getComputedStyle(e); return s.visibility !== "hidden"; };
  const out = [], bad = [];
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    const el = n.parentElement;
    if (!el || !n.textContent.trim() || el.closest(".katex-mathml, .visually-hidden, [hidden], details:not([open]) > :not(summary), input") || !shown(el)) continue;
    const t = n.textContent;
    const m0 = /\bNaN\b|\bundefined\b|\bnull\b|Infinity/.exec(t); if (m0) bad.push(m0[0] + " ← " + t.trim().slice(0, 50));
    const re = /(?<![\d,.·])(\d+),(\d+)(?![\d,])/g; let m;
    while ((m = re.exec(t))) {
      const v = Number(m[1] + "." + m[2]), dp = m[2], sig = (m[1] + dp).replace(/^0+/, "");
      if (!((v >= 0.1 && dp.length > 3) || (v > 0 && v < 0.1 && sig.length > 3))) continue;
      const blk = el.closest("p, li, dd, td, div");
      if (blk && /chữ số/.test(blk.textContent)) continue;
      if (["0,54936", "0,7848"].includes(m[0])) continue;   // số liệu đề Tĩnh học Ví dụ 1: đổi N → kN đúng, không làm tròn
      out.push(m[0] + " ← " + t.trim().slice(0, 70));
    }
  }
  return { num: [...new Set(out)], bad };
};

/* Chuẩn thẩm mỹ (i) ở trạng thái đang thấy */
const STYLE = () => {
  const shown = (e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; const s = getComputedStyle(e); return s.visibility !== "hidden" && s.opacity !== "0"; };
  const main = document.querySelector("main") || document.body;
  const ALLOWED = [14, 16, 18, 24];
  const fonts = {};
  for (const e of main.querySelectorAll("*")) {
    if (!shown(e) || e.closest(".katex-mathml, .visually-hidden") || e.classList.contains("vlist-s")) continue;   // vlist-s: khoảng trắng 0 px của KaTeX
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.replace(/\u200b/g, "").trim())) continue;
    const fs = Math.round(parseFloat(getComputedStyle(e).fontSize) * 10) / 10;
    const inSvg = !!e.closest("svg"), sub = !!e.closest("sub, sup, .msupsub, .vlist"), kx = !!e.closest(".katex");
    const homeTitle = e.closest("h1") && /index\.html$|\/$/.test(location.pathname);
    let okF;
    if (inSvg) okF = fs >= 12;                         // nhãn trong hình
    else if (sub) okF = fs >= 12;                      // chỉ số dưới, chỉ số trên
    else if (kx) okF = fs >= 14;                       // công thức: cỡ do KaTeX tính theo chữ quanh nó
    else if (homeTitle) okF = fs >= 24;
    else okF = ALLOWED.includes(fs);
    if (!okF) { const k = fs + "px"; fonts[k] = (fonts[k] || 0) + 1; }
  }
  // Vùng bấm ≥ 44 px (liên kết nằm giữa câu chữ không tính)
  const small = [];
  for (const e of main.querySelectorAll("button, a, select, input:not([type=hidden]), summary, [role=button]")) {
    if (!shown(e) || e.closest("svg")) continue;
    if (e.tagName === "A" && getComputedStyle(e).display === "inline" && e.parentElement && e.parentElement.textContent.trim() !== e.textContent.trim()) continue;
    if (e.tagName === "INPUT" && /checkbox|radio/.test(e.type)) continue;
    const r = e.getBoundingClientRect();
    if (r.height < 43.5) small.push(e.tagName + "." + String(e.className).split(" ")[0] + " " + Math.round(r.height) + "px \"" + e.textContent.trim().slice(0, 20) + "\"");
  }
  // Nút chính (nền đặc) cùng một màn hình
  const H = innerHeight, prim = {};
  for (const e of main.querySelectorAll(".btn")) {
    if (!shown(e) || e.disabled) continue;
    const s = getComputedStyle(e);
    if (/btn-outline|btn-ghost|btn-link|tab|mode-opt|predict-opt/.test(e.className)) continue;
    if (s.backgroundColor === "rgba(0, 0, 0, 0)" || s.backgroundColor === "transparent") continue;
    const k = Math.floor((e.getBoundingClientRect().top + scrollY) / H);
    prim[k] = (prim[k] || 0) + 1;
  }
  const multi = Object.values(prim).filter((n) => n > 1).length;
  // Đoạn ghi chú hướng dẫn quá 2 dòng
  const long = [];
  for (const e of main.querySelectorAll(".field-note, .hoc-path-note, .step-rule, .vd-note, .guide-note")) {
    if (!shown(e) || e.closest("details:not([open])")) continue;
    const lh = parseFloat(getComputedStyle(e).lineHeight) || parseFloat(getComputedStyle(e).fontSize) * 1.5;
    const lines = Math.round(e.getBoundingClientRect().height / lh);
    if (lines > 2) long.push(lines + " dòng: " + e.textContent.trim().slice(0, 40));
  }
  return { h: document.documentElement.scrollHeight / innerHeight, fonts, small, multi, long };
};

/* ============ a, i: các trang ở 320/390/1280 ============ */
if (run("a")) try {
const VIEWS = [["index", ""], ["bang-dau", ""]];
for (const pg of CHAP) for (const t of ["", "#lam-bai", "#tra-cuu"]) VIEWS.push([pg, t]);
const TABLIM = { "": 2.5, "#lam-bai": 3, "#tra-cuu": 4 };
for (const W of [320, 390, 1280]) {
  for (const [pg, t] of VIEWS) {
    const { p, ctx, errs } = await open(`${BASE}/${pg}.html${t}`, W);
    const a = await p.evaluate(AUDIT, W);
    const lab = `${pg}${t} @${W}`;
    rec("a", errs.length === 0, `${lab}: lỗi JS ${errs.slice(0, 2).join("; ")}`);
    rec("a", a.ovf <= 0, `${lab}: tràn ngang ${a.ovf}px`);
    rec("a", a.imgs.length === 0, `${lab}: ảnh hỏng ${a.imgs.join(", ")}`);
    rec("a", a.stick.length === 0, `${lab}: lòi khỏi thẻ ${a.stick.join(" | ")}`);
    rec("a", a.bad.length === 0, `${lab}: chữ lạ ${a.bad.slice(0, 3).join(" | ")}`);
    rec("e", a.num.length === 0, `${lab}: số sai quy tắc ${a.num.slice(0, 3).join(" | ")}`);
    if (W === 390) {
      const s = await p.evaluate(STYLE);
      styleNow[pg + t] = s;
      if (CHAP.includes(pg)) rec("i", s.h <= TABLIM[t] + 1e-9, `${pg}${t}: tab cao ${s.h.toFixed(2)} màn hình (giới hạn ${TABLIM[t]})`);
    }
    await ctx.close();
  }
}

/* So chuẩn i với bản trước (không được tệ hơn) */
if (CMP) {
  for (const [pg, t] of VIEWS) {
    const { p, ctx } = await open(`${CMP}/${pg}.html${t}`, 390);
    const old = await p.evaluate(STYLE), now = styleNow[pg + t];
    const sum = (o) => Object.values(o).reduce((x, y) => x + y, 0);
    rec("i", sum(now.fonts) <= sum(old.fonts), `${pg}${t}: cỡ chữ ngoài 14/16/18/24 tăng ${sum(old.fonts)} → ${sum(now.fonts)} ${JSON.stringify(now.fonts)}`);
    rec("i", now.small.length <= old.small.length, `${pg}${t}: vùng bấm < 44 px tăng ${old.small.length} → ${now.small.length}: ${now.small.slice(0, 3).join(" | ")}`);
    rec("i", now.multi <= old.multi, `${pg}${t}: màn hình có hơn một nút chính tăng ${old.multi} → ${now.multi}`);
    rec("i", now.long.length <= old.long.length, `${pg}${t}: ghi chú quá 2 dòng tăng ${old.long.length} → ${now.long.length}: ${now.long.slice(0, 2).join(" | ")}`);
    await ctx.close();
  }
}

} catch (e) { rec("lỗi", false, "bài thử dừng: " + e.message.split("\n")[0]); }

/* ============ b: đi hết các bước Học, Lộ trình, mở lời giải ============ */
if (run("b")) try {
for (const pg of CHAP) {
  const { p, ctx, errs } = await open(`${BASE}/${pg}.html`, 390);
  // Uốn: hai câu khởi động (chọn phương án, nhập số)
  if (pg === "uon") {
    for (const [ans, more] of [["10", "Thử dời"], ["15", null]]) {
      for (let k = 0; k < 3; k++) {
        const done = await p.evaluate(() => /^Đúng/.test(((document.querySelector("#uon-warmup .warmup-msg") || {}).textContent || "").trim()));
        if (done) break;
        await p.locator("#uon-warmup .warmup-opt").nth(k).click(); await sleep(p, 200);
      }
      if (await p.locator("#uon-warm-in").count()) { await p.fill("#uon-warm-in", ans); await p.click("#uon-warm-go"); await sleep(p, 300); }
      if (more) { const nx = p.locator("#uon-warmup button", { hasText: more }).first(); if (await nx.count()) { await nx.click(); await sleep(p, 450); } }
    }
  }
  let end = false, stuck = "", seenCnt = new Set();
  for (let it = 0; it < 160 && !end; it++) {
    const st = await p.evaluate((ns) => {
      const vis = (e) => e && e.offsetParent !== null;
      const n = document.querySelector(ns);
      const cnt = (document.querySelector("#step-counter, .step-counter") || {}).textContent || "";
      window.__tried = window.__tried || new Set();
      const open = [...document.querySelectorAll(".predict")].filter(vis).filter((bx) => !(bx.querySelector(".predict-fb") || {}).className?.includes("is-ok"));
      return { next: n ? (vis(n) ? (n.disabled ? "dis" : "on") : "hidden") : "none", txt: n ? n.textContent : "", cnt, open: open.length };
    }, NEXT[pg]);
    if (st.cnt) seenCnt.add(st.cnt.replace(/\s*·.*$/, ""));
    const m = /Bước (\d+) \/ (\d+)/.exec(st.cnt);
    if (/Làm lại/.test(st.txt) || (m && m[1] === m[2] && st.next === "on" && st.open === 0)) { end = true; break; }
    if (st.open) {
      const k = await p.evaluate(() => {
        const vis = (e) => e && e.offsetParent !== null;
        const bx = [...document.querySelectorAll(".predict")].filter(vis).find((x) => !(x.querySelector(".predict-fb") || {}).className?.includes("is-ok"));
        const key = (o) => (bx.querySelector(".predict-q") || {}).textContent + "#" + o.dataset.i;
        const o = [...bx.querySelectorAll(".predict-opt")].find((x) => !window.__tried.has(key(x)));
        if (!o) return 0;
        window.__tried.add(key(o)); o.click(); return 1;
      });
      await sleep(p, 200);
      if (!k) { stuck = `${st.cnt}: đã thử hết phương án mà chưa đúng`; break; }
      continue;
    }
    if (st.next === "on") { await p.click(NEXT[pg]); await sleep(p, 220); continue; }
    stuck = `${st.cnt}: nút Tiếp ${st.next}`; break;
  }
  say(pg + " Học xong: " + end + " " + stuck);
  rec("b", end, `${pg}: Học kẹt ở ${stuck || "?"} (đã qua ${[...seenCnt].slice(-3).join(", ")})`);
  // Lộ trình: mọi mục có phản hồi nhìn thấy
  const n = await p.$$eval("#hoc-path .hoc-path-btn", (x) => x.length);
  for (let i = n - 1; i >= 0; i--) {
    const before = await p.evaluate(() => ({ cur: [...document.querySelectorAll("#hoc-path .hoc-path-btn")].findIndex((x) => x.getAttribute("aria-current") === "step"), y: scrollY, len: document.body.innerText.length }));
    await p.locator("#hoc-path .hoc-path-btn").nth(i).click(); await sleep(p, 450);
    const after = await p.evaluate(() => ({ cur: [...document.querySelectorAll("#hoc-path .hoc-path-btn")].findIndex((x) => x.getAttribute("aria-current") === "step"), y: scrollY, len: document.body.innerText.length,
      msg: (document.querySelector(".hoc-path-msg:not([hidden])") || {}).textContent || "" }));
    const fb = after.msg || after.cur !== before.cur || Math.abs(after.y - before.y) > 5 || after.len !== before.len;
    rec("b", fb, `${pg}: mục Lộ trình ${i + 1} bấm không có phản hồi`);
  }
  rec("b", errs.length === 0, `${pg}: lỗi JS khi học ${errs.slice(0, 2).join("; ")}`);
  await ctx.close();
}

} catch (e) { rec("lỗi", false, "bài thử dừng: " + e.message.split("\n")[0]); }

/* ============ c, e, f: 34 bài tập ============ */
if (run("c")) try {
let nEx = 0, signCards = 0, signNeed = 0;
for (const pg of CHAP) {
  const { p, ctx, errs } = await open(`${BASE}/${pg}.html#lam-bai`, 390);
  const cards = await p.$$eval(".lt-card", (x) => x.length);
  nEx += cards;
  for (let k = 0; k < cards; k++) {
    // Ô "Chọn bài": hiện từng bài một
    await p.evaluate((k) => { const s = document.querySelector(".lt-pick select"); if (s) { s.value = String(k); s.dispatchEvent(new Event("change", { bubbles: true })); } }, k);
    await sleep(p, 150);
    const card = p.locator(".lt-card").nth(k);
    await card.scrollIntoViewIfNeeded();
    const title = (await card.locator("h3").first().textContent()).trim();
    say(pg + " · " + title);
    const tg = card.locator(".lt-toggle");
    if (await tg.count() && (await tg.getAttribute("aria-expanded")) !== "true") { await tg.click(); await sleep(p, 250); }
    // Đáp án đúng lấy từ dữ liệu câu hỏi của thẻ
    const qs = await card.evaluate((c) => (c._ex ? c._ex.questions : []).map((q, j) => ({ j, type: q.type || "num", answer: q.answer, dec: q.dec, sign: !!q.signCheck, label: q.label.replace(/<[^>]+>/g, "") })));
    const fmt = (q, neg) => {
      if (q.type === "choice") return q.answer;
      let v = neg ? -q.answer : q.answer;
      let s = q.dec !== undefined ? v.toFixed(q.dec) : String(Number(v.toPrecision(9)));
      if (/e/.test(s)) s = v.toFixed(12).replace(/0+$/, "");
      return s.replace(".", ",").replace("-", "−");
    };
    // Điền và chấm ngay trong trang (nhanh hơn gõ từng ô); trả về điểm và lời nhắn
    async function fill(vals) {
      await card.evaluate((c, vals) => {
        c.querySelectorAll(".lt-q").forEach((d) => {
          const j = d.getAttribute("data-j"), v = vals[j], f = d.querySelector("input, select");
          if (!f || v === undefined) return;
          f.value = v; f.dispatchEvent(new Event("input", { bubbles: true })); f.dispatchEvent(new Event("change", { bubbles: true }));
        });
        c.querySelector(".lt-check").click();
      }, vals);
      await sleep(p, 60);
    }
    const right = {}; qs.forEach((q) => { right[q.j] = fmt(q, false); });
    await fill(right);
    const score = await card.evaluate((c) => (c.querySelector(".lt-score") || {}).textContent || "");
    rec("c", new RegExp("Đúng " + qs.length + "/" + qs.length).test(score), `${pg} · ${title}: nhập đúng mà chấm "${score.trim()}" ${await card.evaluate((c) => (c.querySelector(".lt-feedback") || {}).innerText || "")}`.slice(0, 300));
    // Đổi dấu từng ô có kiểm tra dấu
    for (const q of qs.filter((x) => x.sign && Math.abs(x.answer) > 1e-6)) {
      const vals = { ...right }; vals[q.j] = fmt(q, true);
      await fill(vals);
      const fbt = await card.evaluate((c) => (c.querySelector(".lt-feedback") || {}).innerText || "");
      rec("c", /Sai dấu/.test(fbt), `${pg} · ${title}: đổi dấu ô ${q.label} không báo sai dấu: ${fbt.slice(0, 120)}`);
    }
    // Chữ, ô trống, số âm
    for (const junk of ["abc", "", "-5", "1e400", "∞"]) {
      const vals = {}; qs.forEach((q) => { vals[q.j] = q.type === "choice" ? "" : junk; });
      await fill(vals);
      const txt = await card.evaluate((c) => c.innerText);
      rec("c", !/NaN|undefined|Infinity/.test(txt), `${pg} · ${title}: nhập "${junk}" hiện chữ lạ`);
    }
    // Sửa sau khi chấm, rồi chấm lại (VIII): vẫn đúng hết
    await fill(right);
    rec("c", /Đúng (\d+)\/\1/.test(await card.evaluate((c) => (c.querySelector(".lt-score") || {}).textContent || "")), `${pg} · ${title}: sửa lại đúng sau khi chấm sai không còn đúng hết`);
    // Mở lời giải (b), câu khác dấu (f)
    await card.evaluate((c) => { const sh = c.querySelector(".lt-show"); if (sh && c.querySelector(".lt-solution").hidden) sh.click(); });
    await sleep(p, 120);
    const sol = await card.evaluate((c) => c.querySelector(".lt-solution").innerText);
    const ns = await card.evaluate(NUMSCAN);
    rec("e", ns.num.length === 0, `${pg} · ${title} (đề và lời giải): số sai quy tắc ${ns.num.slice(0, 3).join(" | ")}`);
    rec("a", ns.bad.length === 0, `${pg} · ${title} (đề và lời giải): chữ lạ ${ns.bad.slice(0, 2).join(" | ")}`);
    rec("b", sol.trim().length > 20, `${pg} · ${title}: lời giải trống`);
    if (pg === "uon") {
      const need = qs.some((q) => /^[YXm][A-Z]$/.test(q.label.trim()) && q.answer < -1e-9);
      const has = (sol.match(/Hai kết quả là một/g) || []).length;
      if (need) signNeed++;
      if (has) signCards++;
      rec("f", need ? has === 1 : has === 0, `${title}: khác dấu ${need ? "có" : "không"}, câu "Hai kết quả là một" xuất hiện ${has} lần`);
    }
  }
  const a = await p.evaluate(AUDIT, p.context()._W);
  rec("e", a.num.length === 0, `${pg} Làm bài (đã mở lời giải): số sai quy tắc ${a.num.slice(0, 4).join(" | ")}`);
  rec("a", a.bad.length === 0, `${pg} Làm bài (đã mở lời giải): chữ lạ ${a.bad.slice(0, 3).join(" | ")}`);
  rec("c", errs.length === 0, `${pg} Làm bài: lỗi JS ${errs.slice(0, 2).join("; ")}`);
  await ctx.close();
}
rec("c", nEx === 34, `số bài tập là ${nEx}, cần 34`);
rec("f", signNeed === 10 && signCards === 10, `bài Uốn khác dấu: cần 10, đếm được ${signNeed}, có câu ${signCards}`);

} catch (e) { rec("lỗi", false, "bài thử dừng: " + e.message.split("\n")[0]); }

/* ============ h: chuỗi chuyển chế độ không lộ đáp án ============ */
if (run("h")) try {
const BAN = { uon: [/Y[AC] = /, /Qy \(kN\)/, /Mx \(kN·m\)/], "keo-nen": [/Kéo \(\+\)/, /Nén \(−\)/, /Bước nhảy/], xoan: [/\(\+\)/, /\(−\)/], "tinh-hoc": [/[XY][AB] = /] };
const figText = (p) => p.evaluate(() => [...document.querySelectorAll("#tab-lam svg")].filter((s) => s.getBoundingClientRect().height > 0)
  .map((s) => [...s.querySelectorAll("text")].map((t) => t.textContent).join("|")).join(" || "));
for (const pg of CHAP) {
  const { p, ctx, errs } = await open(`${BASE}/${pg}.html#lam-bai`, 390);
  const mode = async (m) => { const o = p.locator(`.mode-opt[data-mode=${m}]`); if (await o.count()) { await o.click(); await sleep(p, 300); } };
  const leak = async (step) => { const t = await figText(p); rec("h", !BAN[pg].some((re) => re.test(t)), `${pg}: lộ đáp án sau "${step}": ${t.slice(0, 120)}`); };
  await mode("full"); await mode("self"); await leak("Xem giải → Tự làm");
  const rnd = p.locator(`#${PFX[pg] || "btn"}-random, #random-btn`).first();
  if (await rnd.count() && await rnd.isVisible()) { await rnd.click(); await sleep(p, 400); await mode("self"); await leak("Đổi đề"); }
  const z = p.locator("#tab-lam .fig-zoom-btn:visible").first();
  if (await z.count()) {
    await z.click(); await sleep(p, 300);
    const dlgT = await p.evaluate(() => [...document.querySelectorAll("dialog[open] svg text")].map((t) => t.textContent).join("|"));
    rec("h", !BAN[pg].some((re) => re.test(dlgT)), `${pg}: hình phóng to lộ đáp án: ${dlgT.slice(0, 100)}`);
    await p.keyboard.press("Escape"); await sleep(p, 200); await leak("Phóng to → Thu nhỏ");
  }
  const chk = p.locator("#tab-lam [id$=-check]:visible, #tab-lam .self-check:visible").first();
  if (await chk.count()) { await chk.click(); await sleep(p, 250); await leak("Kiểm tra (chưa nhập)"); }
  const inp = p.locator("#tab-lam input:visible").first();
  if (await inp.count()) { await inp.fill("3"); await sleep(p, 150); await leak("Sửa ô"); }
  await mode("full"); await mode("self"); await leak("Xem giải → Tự làm lần hai");
  rec("h", errs.length === 0, `${pg}: lỗi JS khi chuyển chế độ ${errs.slice(0, 2).join("; ")}`);
  await ctx.close();
}

} catch (e) { rec("lỗi", false, "bài thử dừng: " + e.message.split("\n")[0]); }

/* ============ VII: kích thước màn hình, trình chiếu ============ */
if (run("VII")) try {
const SIZES = [[320, 568], [360, 800], [390, 844], [430, 932], [599, 900], [600, 900], [768, 1024], [1366, 768], [1440, 900], [1920, 1080]];
for (const [W, H] of SIZES) {
  for (const pg of ["index", ...CHAP]) for (const t of pg === "index" ? [""] : ["", "#lam-bai"]) {
    const { p, ctx, errs } = await open(`${BASE}/${pg}.html${t}`, W, H);
    const ovf = await p.evaluate((W) => document.documentElement.scrollWidth - W, W);
    rec("VII", ovf <= 0 && errs.length === 0, `${pg}${t} @${W}×${H}: tràn ${ovf}px, lỗi ${errs.slice(0, 1).join("")}`);
    await ctx.close();
  }
}
for (const pg of CHAP) {
  const { p, ctx, errs } = await open(`${BASE}/${pg}.html`, 1366, 768);
  // tới bước 2 (nếu có câu đoán thì thử từng phương án) rồi bật trình chiếu: vẫn ở bước đó
  for (let k = 0; k < 4; k++) {
    if (await p.locator(NEXT[pg]).isEnabled().catch(() => false)) break;
    const n = await p.evaluate((k) => { const vis = (e) => e && e.offsetParent !== null; const x = [...document.querySelectorAll(".predict-opt")].filter(vis); if (x[k]) x[k].click(); return x.length; }, k);
    if (!n) break;
    await sleep(p, 150);
  }
  if (await p.locator(NEXT[pg]).isEnabled().catch(() => false)) { await p.click(NEXT[pg]); await sleep(p, 250); }
  const cnt = async () => p.evaluate(() => ((document.querySelector("#step-counter, .step-counter") || {}).textContent || "").replace(/\s*·.*$/, ""));
  const c1 = await cnt();
  const pres = p.locator(".present-toggle, #present-btn, [data-present]").first();
  if (await pres.count()) {
    await pres.click(); await sleep(p, 300);
    const c2 = await cnt();
    const ovf = await p.evaluate(() => document.documentElement.scrollWidth - 1366);
    rec("VII", c1 === c2 && ovf <= 0, `${pg}: trình chiếu 1366×768 đổi bước ${c1} → ${c2} hoặc tràn ${ovf}px`);
    await pres.click(); await sleep(p, 200);
  } else rec("VII", false, `${pg}: không tìm thấy nút Trình chiếu`);
  rec("VII", errs.length === 0, `${pg}: lỗi JS khi trình chiếu ${errs.join("; ")}`);
  await ctx.close();
}

} catch (e) { rec("lỗi", false, "bài thử dừng: " + e.message.split("\n")[0]); }

/* ============ T: tràn ngang sau khi bấm (sửa 24/12 chiều, việc 1) ============
 * 4 chương × 3 tab × 320, 360, 390 px (điện thoại), ở trình duyệt thường và trình duyệt chưa hiểu :has().
 * Học: đi hết Lộ trình; Làm bài: đề ngẫu nhiên, mọi nút tính (…-go), Xem lời giải đầy đủ; Tra cứu: mở mọi mục gập.
 * Sau mỗi bước: document.documentElement.scrollWidth ≤ bề rộng màn đã đặt. */
if (run("T")) try {
for (const noHas of [false, true]) for (const W of [320, 360, 390]) for (const pg of CHAP) {
  const ctx = await b.newContext({ viewport: { width: W, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  if (noHas) await ctx.route(/\/css\/[a-z-]+\.css/, async (r) => {
    const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace(/:has\(/g, ":khong-co-has("), headers: { ...res.headers(), "content-type": "text/css" } });
  });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`${BASE}/${pg}.html`, { waitUntil: "networkidle" }); await sleep(p, 400);
  const worst = await p.evaluate(async (W) => {
    const wait = () => new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), 30));
    let worst = { sw: document.documentElement.scrollWidth, at: "mở trang" };
    const look = (at) => { const sw = document.documentElement.scrollWidth; if (sw > worst.sw) worst = { sw, at }; };
    const tab = async (id) => { const t = document.getElementById(id); if (t) { t.click(); await wait(); } };
    await tab("tab-hoc-btn");
    const steps = [...document.querySelectorAll("#hoc-path .hoc-path-btn")];
    for (let i = 0; i < steps.length; i++) { steps[i].click(); await wait(); look("Học, Lộ trình " + (i + 1)); }
    await tab("tab-lam-btn"); look("Làm bài");
    for (let k = 0; k < 3; k++) {
      const rnd = [...document.querySelectorAll("#tab-lam button[id$='-random']")].find((x) => x.getClientRects().length);
      if (rnd) { rnd.click(); await wait(); look("Làm bài, đề ngẫu nhiên " + (k + 1)); }
      for (const bt of [...document.querySelectorAll("#tab-lam button")].filter((x) => /-(go|full|stress|ben|tau)$|btn-(full|stress|ben|tau)|btn-all-steps|btn-release/.test(x.id))) {
        if (bt.disabled || !bt.getClientRects().length) continue;
        bt.click(); await wait(); look("Làm bài, nút " + bt.id + " (đề " + (k + 1) + ")");
      }
    }
    await tab("tab-tra-btn");
    // Việc 3 (24/12 chiều): mở từng mục "Xem lý thuyết" rồi mọi mục gập; công thức (span.math-run) không vượt màn hình (trừ khi cuộn trong khung)
    for (const o of [...document.querySelectorAll("#tab-tra summary, #tab-tra button")].filter((e) => /lý thuyết/i.test(e.textContent))) {
      if (o.tagName === "SUMMARY") o.parentElement.open = true; else o.click(); await wait();
    }
    document.querySelectorAll("#tab-tra details").forEach((d) => { d.open = true; }); await wait(); look("Tra cứu, mở mọi mục");
    if (window.KyHieu) window.KyHieu.paintAll(); await wait();
    const ra = [...document.querySelectorAll("#tab-tra span.math-run")].filter((e) => e.getClientRects().length).filter((e) => {
      if (e.getBoundingClientRect().right <= W + 0.5) return false;
      for (let a = e; a && a.id !== "tab-tra"; a = a.parentElement) { const ox = getComputedStyle(a).overflowX; if ((ox === "auto" || ox === "scroll") && a.getBoundingClientRect().right <= W + 0.5) return false; }
      return true;
    });
    if (ra.length && worst.sw <= W) worst = { sw: Math.round(Math.max(...ra.map((e) => e.getBoundingClientRect().right))), at: "Tra cứu, công thức rộng hơn màn hình: " + (ra[0].getAttribute("data-sym") || "").slice(0, 40) };
    return worst;
  }, W).catch((e) => ({ sw: -1, at: "lỗi: " + e.message.slice(0, 80) }));
  rec("T", worst.sw >= 0 && worst.sw <= W && errs.length === 0, `${pg} @${W}${noHas ? " (chưa có :has)" : ""}: trang rộng nhất ${worst.sw}px ở "${worst.at}" ${errs.slice(0, 1).join("")}`);
  await ctx.close();
}
} catch (e) { rec("lỗi", false, "bài thử dừng: " + e.message.split("\n")[0]); }

/* ============ VIII: nút, ô nhập không đè chữ hay nét vẽ trong hình; điều hướng ============ */
if (run("VIII")) try {
for (const pg of CHAP) for (const t of ["", "#lam-bai"]) {
  const { p, ctx } = await open(`${BASE}/${pg}.html${t}`, 390);
  const nCards = await p.$$eval(".lt-card", (x) => x.length);
  const overAll = [];
  for (let k = 0; k < Math.max(1, nCards); k++) {
  if (nCards) { await p.evaluate((k) => { const s = document.querySelector(".lt-pick select"); if (s) { s.value = String(k); s.dispatchEvent(new Event("change", { bubbles: true })); } document.querySelectorAll(".lt-card:not([hidden]) .lt-toggle[aria-expanded=false]").forEach((x) => x.click()); }, k); await sleep(p, 200); }
  const over = await p.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width && r.height && (e.checkVisibility ? e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) : true); };
    const ctr = [...document.querySelectorAll("main button, main a.btn, main select, main input")].filter((e) => vis(e) && !e.closest("svg"));
    const marks = [...document.querySelectorAll("main svg text, main svg line, main svg path, main svg polygon")].filter((e) => vis(e) && !e.closest("button, label, .hoc-path"));
    const out = [];
    for (const c of ctr) { const a = c.getBoundingClientRect();
      for (const m of marks) { if (c.contains(m)) continue; const q = m.getBoundingClientRect();
        if (Math.min(a.right, q.right) - Math.max(a.left, q.left) > 1 && Math.min(a.bottom, q.bottom) - Math.max(a.top, q.top) > 1) { out.push((c.textContent || c.tagName).trim().slice(0, 14) + " × " + m.tagName + (m.tagName === "text" ? " \"" + m.textContent.slice(0, 8) + "\"" : "")); break; } } }
    return [...new Set(out)];
  });
  overAll.push(...over);
  if (!t) break;
  }
  rec("VIII", overAll.length === 0, `${pg}${t}: nút/ô đè lên hình: ${[...new Set(overAll)].slice(0, 4).join(" | ")}`);
  if (!t) {
    for (const tab of ["#tab-lam-btn", "#tab-tra-btn", "#tab-hoc-btn"]) {
      await p.click(tab); await sleep(p, 200);
      const okTab = await p.evaluate((tab) => document.querySelector(tab).getAttribute("aria-selected") === "true", tab);
      rec("VIII", okTab, `${pg}: bấm ${tab} không chuyển tab`);
    }
  }
  await ctx.close();
}

} catch (e) { rec("lỗi", false, "bài thử dừng: " + e.message.split("\n")[0]); }

await b.close();

/* ---------- Kết quả ---------- */
const ORDER = ["a", "b", "c", "e", "f", "h", "i", "VII", "T", "VIII", "lỗi"];
let fail = 0;
for (const c of ORDER) {
  const r = R[c] || { dat: 0, sai: [] };
  fail += r.sai.length;
  console.log(`${r.sai.length ? "SAI " : "ĐẠT "} ${c.padEnd(4)} ${r.dat} đạt, ${r.sai.length} sai`);
  r.sai.slice(0, 12).forEach((m) => console.log("       – " + m));
  if (r.sai.length > 12) console.log(`       … và ${r.sai.length - 12} chỗ khác`);
}
console.log("ĐẠT  d    xem tests/doi-chieu-doc-lap.test.js · j xem tests/chay-tat-ca.mjs");
if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ base: BASE, ket_qua: R, style: styleNow }, null, 1));
console.log(fail ? `\n${fail} chỗ SAI` : "\nTất cả tiêu chí đạt.");
process.exit(fail ? 1 : 0);
