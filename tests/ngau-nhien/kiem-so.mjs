/* Kiểm tra số liệu ĐANG IN trên trang (tầng trình duyệt), số học trong lời giải và cách viết.
 * Đầu vào: ảnh chụp trang (trong-trang.js → doTrang) và lời giải đối chứng doi-chung.mjs. */

/* ---------- Đọc số viết kiểu Việt Nam ---------- */
const SUPD = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-" };
export const SO = "[−+-]?\\d+(?:,\\d+)?(?:·10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?";
export function docSo(s) {
  s = String(s).trim().replace(/^\+/, "").replace(/−/g, "-");
  const m = /^(-?\d+(?:,(\d+))?)(?:·10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?$/.exec(s);
  if (!m) return null;
  const v = Number(m[1].replace(",", "."));
  const dec = m[2] ? m[2].length : 0;
  // số nguyên lớn ghi 4 chữ số có nghĩa (17920000): sai số theo chữ số có nghĩa cuối
  const z = !m[2] && !m[3] && /^-?\d{5,}$/.test(m[1]) ? (/0+$/.exec(m[1]) || [""])[0].length : 0;
  if (!m[3]) return { v, tol: 0.5 * 10 ** (z - dec) };
  const e = Number(m[3].split("").map((c) => SUPD[c]).join(""));
  return { v: v * 10 ** e, tol: 0.5 * 10 ** (e - dec) };
}
const khop = (so, ref) => Math.abs(so.v - ref) <= so.tol * (1 + 1e-4) + 1e-12;

/* ---------- Số in trên trang so với đối chứng ---------- */
// ky: [{ ten: "YA", v }] tên phản lực như website đặt (A, B… theo vị trí), giá trị đối chứng
export function kiemSoIn(chuong, chup, dc, ky) {
  const loi = [];
  const chu = chup.map((c) => c.chu).join("\n");
  // 1. Phản lực: mọi chỗ "YA = … kN" / "YA ≈ … kN"; câu dương/âm khớp dấu
  for (const r of ky || []) {
    // số đứng riêng (không phải số hạng đầu của một phép tính), có hoặc không có đơn vị
    // tên đứng đầu một mệnh đề (không phải số hạng giữa phương trình "… + YD = 0")
    const re = new RegExp("(?<=(?:^|[⇒→:;,(\\n]|\\. )\\s*)" + r.ten + "\\s*(=|≈)\\s*(" + SO + ")(?![\\d,]|\\s*[+−·×*/(-]\\s*[\\d(A-Za-z])\\s*(?:kN(?:·m)?)?([^.;\\n]{0,90})", "g");
    let m, co = 0;
    while ((m = re.exec(chu))) {
      co++;
      const so = docSo(m[2]);
      if (!so) continue;
      const sau = m[3];
      // "Ở hình: YA = 7,767 kN hướng xuống": trị số độ lớn kèm chiều thật
      const doLon = /^\s*(hướng (xuống|lên|sang trái|sang phải)|(quay )?(cùng|ngược) chiều)/.test(sau);
      if (!khop(so, r.v) && !(doLon && khop(so, Math.abs(r.v)))) loi.push({ loai: "số in sai: phản lực", chi_tiet: `${r.ten} in ${m[2]}, đối chứng ${r.v.toPrecision(8)}: "${chu.slice(Math.max(0, m.index - 50), m.index + m[0].length).replace(/\s+/g, " ")}"` });
      if (/dương|âm/.test(sau)) {
        const duong = /–\s*dương/.test(sau), am = /–\s*âm/.test(sau);
        if ((so.v > 0 && (!duong || !/đúng chiều/.test(sau))) || (so.v < 0 && (!am || !/ngược chiều/.test(sau))))
          loi.push({ loai: "câu dương/âm sai dấu", chi_tiet: `${r.ten} = ${m[2]}: "${sau.trim().slice(0, 70)}"` });
      }
    }
    if (!co) loi.push({ loai: "không thấy phản lực trên trang", chi_tiet: r.ten });
  }
  // 2. Trị lớn nhất
  const lonNhat = { uon: ["\\|Mx\\|max", dc.MmaxAbs], "keo-nen": ["\\|Nz\\|max", dc.NmaxAbs], xoan: ["\\|Mz\\|max", dc.MzMaxAbs] }[chuong];
  if (lonNhat) {
    const re = new RegExp(lonNhat[0] + "\\s*=\\s*(" + SO + ")", "g");
    let m, co = 0;
    while ((m = re.exec(chu))) { co++; const so = docSo(m[1]); if (so && !khop(so, lonNhat[1])) loi.push({ loai: "số in sai: trị lớn nhất", chi_tiet: `${lonNhat[0].replace(/\\/g, "")} in ${m[1]}, đối chứng ${lonNhat[1].toPrecision(8)}` }); }
    if (!co) loi.push({ loai: "không thấy trị lớn nhất trên trang", chi_tiet: lonNhat[0].replace(/\\/g, "") });
  }
  // 3. Uốn: nhãn số trên biểu đồ Qy, Mx; bảng Qy, Mx từng đoạn
  if (chuong === "uon") {
    const Qs = dc.diem.flatMap((d) => [d.QL, d.QR]);
    const Ms = [...dc.diem.flatMap((d) => [d.ML, d.MR]), ...dc.cucTri.map((c) => c.M)];
    const thuoc = (so, set) => set.some((v) => khop(so, v) || khop(so, Math.abs(v)));
    let nhom = null;
    for (const n of chup[0].nhanHinh) {
      if (n.svg !== "uon-svg") continue;
      if (/uon-dtitle/.test(n.lop)) { nhom = /^Q/.test(n.t) ? "Q" : /^M/.test(n.t) ? "M" : null; continue; }
      if (!/uon-val/.test(n.lop) || !nhom) continue;
      const so = docSo(n.t);
      if (!so) { loi.push({ loai: "nhãn số đọc không được", chi_tiet: n.t }); continue; }
      if (!thuoc(so, nhom === "Q" ? Qs : Ms)) loi.push({ loai: "số in sai: nhãn biểu đồ", chi_tiet: `${nhom === "Q" ? "Qy" : "Mx"}: nhãn ${n.t} không trùng giá trị đúng nào` });
    }
    for (const c of chup) for (const b of c.bang) {
      if (!/uon-table/.test(b.lop)) continue;
      const h = b.hang[0] || [];
      const iQ = h.findIndex((x) => /^Qy/.test(x)), iM = h.findIndex((x) => /^Mx/.test(x));
      b.hang.slice(1).forEach((r) => {
        for (const [i, set, ten] of [[iQ, Qs, "Qy"], [iM, Ms, "Mx"]]) {
          if (i < 0 || !r[i]) continue;
          const txt = r[i].replace(/^(Qy|Mx) \([^)]*\)/, "").replace(/tại x = [^)]*/g, "");
          for (const t of txt.match(new RegExp(SO, "g")) || []) { const so = docSo(t); if (so && !thuoc(so, set)) loi.push({ loai: "số in sai: bảng", chi_tiet: `${ten} đoạn ${r[0]}: ${t}` }); }
        }
      });
    }
  }
  // 4. Kéo – nén, Xoắn: ô trong bảng. Bảng có cột tiết diện (F, D) dùng lời giải có đổi tiết diện (dc), bảng khác dùng dc0 (chưa có tiết diện)
  if (chuong === "keo-nen" || chuong === "xoan") {
    for (const c of chup) for (const b of c.bang) {
      const h = b.hang[0] || [];
      const cot = (re) => h.findIndex((x) => re.test(x));
      const coTD = h.some((x) => /^(F \(|D \(|d \(|W|J|Tiết diện)/.test(x));
      const ds = coTD ? dc.doan : (dc.doan0 || dc.doan);
      const map = chuong === "keo-nen"
        ? [[cot(/^Nz/), "N"], [cot(/^σz/), "sigma"], [cot(/^ΔL/), "dL"]]
        : [[cot(/^Mz/), "Mz"], [cot(/^τ/), "tau"], [cot(/^φ/), "phi"]];
      b.hang.slice(1).forEach((r, k) => {
        if (/^Tổng/.test(r[0] || "")) return;
        const d = ds[k];
        if (!d) return;
        for (const [i, key] of map) {
          if (i < 0 || !r[i]) continue;
          const hdr = h[i];
          let f = 1;
          if (key === "Mz") { if (/\(N·m\)/.test(hdr)) f = 1000; else if (!/kN·m/.test(hdr)) continue; }
          if (key === "tau") { if (/MPa/.test(hdr)) f = 10; else if (!/kN\/cm/.test(hdr)) continue; }
          const t = (r[i].slice(hdr.length).match(new RegExp(SO)) || [])[0];
          const so = t && docSo(t);
          if (!so) continue;
          const ref = d[key] * f;
          if (!khop(so, ref) && !khop(so, Math.abs(ref))) loi.push({ loai: "số in sai: bảng", chi_tiet: `${hdr} hàng ${k + 1} (${r[0]}): in ${t}, đối chứng ${ref.toPrecision(8)}` });
        }
      });
      const tong = b.hang.find((x) => /^Tổng: ΔL/.test(x[0] || ""));
      if (tong && chuong === "keo-nen") {
        const t = (tong[1] || "").match(new RegExp(SO)); const so = t && docSo(t[0]);
        if (so && !khop(so, dc.dL)) loi.push({ loai: "số in sai: ΔL", chi_tiet: `tổng ΔL in ${t[0]}, đối chứng ${dc.dL.toPrecision(8)}` });
      }
    }
    // φ_A (Xoắn): "φ… = … rad" trong kết quả
    if (chuong === "xoan") {
      const re = new RegExp("(?<![A-Za-z])φ[A-Z](?![A-Z])\\s*=\\s*(?:Σ[^=]*=\\s*)?(" + SO + ")\\s*rad", "g");
      let m; while ((m = re.exec(chu))) { const so = docSo(m[1]); if (so && !khop(so, dc.phi) && !khop(so, Math.abs(dc.phi))) loi.push({ loai: "số in sai: φ", chi_tiet: `in ${m[1]} rad, đối chứng ${dc.phi.toPrecision(8)}` }); }
    }
  }
  return loi;
}

/* ---------- Số học trong lời giải: mã LaTeX của KaTeX ---------- */
function boNgoac(s, cmd, f) {
  // thay \cmd{...} (ngoặc lồng nhau) bằng f(nội dung)
  let i;
  while ((i = s.indexOf(cmd + "{")) >= 0) {
    let d = 0, j = i + cmd.length;
    for (; j < s.length; j++) { if (s[j] === "{") d++; else if (s[j] === "}") { d--; if (d === 0) break; } }
    s = s.slice(0, i) + f(s.slice(i + cmd.length + 1, j)) + s.slice(j + 1);
  }
  return s;
}
function nhom(s, i) { // đọc nhóm {…} bắt đầu tại s[i] === "{"
  let d = 0, j = i;
  for (; j < s.length; j++) { if (s[j] === "{") d++; else if (s[j] === "}") { d--; if (d === 0) break; } }
  return [s.slice(i + 1, j), j + 1];
}
export function chuanTex(t) {
  let s = t;
  s = s.replace(/\\(text|mathrm|operatorname)\{\s*(kN|N|cm|mm|m|MPa|rad|độ|kN\/cm|kN\/m)[^{}]*\}(\^\{?\d\}?)?/g, " ");
  s = boNgoac(s, "\\boldsymbol", (x) => x);
  s = boNgoac(s, "\\mathbf", (x) => /^(kN|N|cm|mm|m)/.test(x) ? " " : x);
  s = boNgoac(s, "\\text", (x) => /^[\s:.,;()✔]*$/.test(x) ? " " : "§" + x + "§");
  s = boNgoac(s, "\\mathrm", (x) => /^(kN|N|cm|mm|m|MPa|rad)\b/.test(x) ? " " : "§" + x + "§");
  s = s.replace(/\{,\}/g, ".");
  // \frac{a}{b}
  let k;
  while ((k = s.indexOf("\\frac{")) >= 0) {
    const [a, j1] = nhom(s, k + 5); const [b, j2] = nhom(s, j1);
    s = s.slice(0, k) + "((" + a + ")/(" + b + "))" + s.slice(j2);
  }
  while ((k = s.indexOf("\\sqrt{")) >= 0) { const [a, j1] = nhom(s, k + 5); s = s.slice(0, k) + "sqrt(" + a + ")" + s.slice(j1); }
  s = s.replace(/\^\{?\\circ\}?/g, "°").replace(/\\(cos|sin|tan)\s*/g, "$1 ");
  s = s.replace(/\\left|\\right|\\big|\\Big/g, "").replace(/\\lvert|\\rvert|\\vert/g, "|");
  s = s.replace(/\\cdot|\\times/g, "*").replace(/−/g, "-").replace(/\\approx/g, "≈").replace(/\\leq?(?![a-z])/g, "≤").replace(/\\geq?(?![a-z])/g, "≥")
    .replace(/\\Leftrightarrow|\\Rightarrow|\\rightarrow|\\to(?![a-z])|\\implies/g, "⇒").replace(/\\neq/g, "≠").replace(/\\pi/g, "π")
    .replace(/\\[,;!:]|\\quad|\\qquad|\\ |~/g, " ").replace(/\\lbrack|\\rbrack/g, "§");
  s = s.replace(/\^\{([^{}]*)\}/g, "^($1)").replace(/[{}]/g, "");
  return s;
}
function giaTri(side) {
  let e = side.trim().replace(/°/g, "*π/180").replace(/(\d)\s+(?=\d)/g, "$1").replace(/\s+/g, "");
  if (!e) return null;
  if (!/^[-+*/^().\d πcosintaqr|]+$/.test(e) || /[|§]/.test(e)) return null;
  if (/[a-z]/.test(e.replace(/cos|sin|tan|sqrt/g, ""))) return null;
  if (!/\d/.test(e)) return null;
  e = e.replace(/\^/g, "**").replace(/π/g, "Math.PI").replace(/(cos|sin|tan)(\(?)([\d.]+(?:\*Math\.PI\/180)?)(\)?)/g, "Math.$1($3)").replace(/sqrt/g, "Math.sqrt");
  try { const v = Function("return (" + e + ")")(); return Number.isFinite(v) ? v : null; } catch (er) { return null; }
}
function laSoDon(side) {
  const t = side.trim().replace(/\s+/g, "");
  // số viết dạng a·10ⁿ (ví dụ −5,53·10⁻³) cũng là một số đứng riêng
  const mm = /^(-?\d+)(?:\.(\d+))?\*10\^\(?(-?\d+)\)?$/.exec(t);
  if (mm) { const k = 10 ** Number(mm[3]); return { v: Number(mm[1] + (mm[2] ? "." + mm[2] : "")) * k, tol: 0.5 * 10 ** -(mm[2] ? mm[2].length : 0) * k }; }
  const m = /^(-?)(\d+)(?:\.(\d+))?(°)?$/.exec(t);
  if (!m) return null;
  const f = m[4] ? Math.PI / 180 : 1;   // số đo góc (độ) đổi ra rad, sai số đổi theo
  return { v: Number(t.replace("°", "")) * f, tol: 0.5 * 10 ** -(m[3] ? m[3].length : 0) * f };
}
export function kiemSoHoc(texs) {
  const loi = [], da = new Set();
  for (const raw of texs) {
    if (da.has(raw)) continue; da.add(raw);
    const s = chuanTex(raw);
    for (const cau of s.split("⇒")) {
      const parts = cau.split(/(=|≈|≤|≥|<|>)/);
      for (let i = 1; i + 1 < parts.length; i += 2) {
        const op = parts[i], a = parts[i - 1], b = parts[i + 1];
        const va = giaTri(a), vb = giaTri(b);
        if (va === null || vb === null) continue;
        if (op === "=" || op === "≈") {
          const la = laSoDon(a), lb = laSoDon(b);
          if (la && lb) continue;                       // hai số đứng riêng (ví dụ 0 ≈ 0)
          const lit = lb || la, val = lb ? va : vb;
          if (!lit) continue;
          if (Math.abs(val - lit.v) > lit.tol * (1 + 1e-4) + 1e-12)
            loi.push({ loai: "số học sai", chi_tiet: `${a.trim()} ${op} ${b.trim()}: bấm máy ra ${+val.toPrecision(8)} (công thức: ${raw.slice(0, 120)})` });
        } else {
          const ok = op === "≤" ? va <= vb + 1e-12 : op === "≥" ? va >= vb - 1e-12 : op === "<" ? va < vb : va > vb;
          if (!ok) loi.push({ loai: "bất đẳng thức sai", chi_tiet: `${a.trim()} ${op} ${b.trim()} (công thức: ${raw.slice(0, 120)})` });
        }
      }
    }
  }
  return loi;
}

/* ---------- Chữ thường và cách viết ---------- */
export function kiemChu(chup) {
  const loi = [];
  const chu = chup.map((c) => c.chu).join("\n");
  const tex = [...new Set(chup.flatMap((c) => c.tex))];
  const them = (loai, re, src, ten) => { const m = src.match(re); if (m) { if (process.env.NN_GO_LOI) console.error(loai, JSON.stringify(src.slice(Math.max(0, m.index - 120), m.index + 60))); loi.push({ loai, chi_tiet: `${ten || ""}"${(m.index !== undefined ? src.slice(Math.max(0, m.index - 30), m.index + 40) : m[0]).replace(/\s+/g, " ")}"` }); } };
  them("chữ lạ NaN/undefined/Infinity", /NaN|undefined|Infinity/, chu);
  them("số −0", /(^|[^\d,·])[−-]0(?![,\d])(?!\s*[≤<])/m, chu);
  // chỉ chữ thường (ngoài công thức) và ô bảng; trong công thức, số trung gian có thể in thêm chữ số để phép tính đúng khi bấm máy (việc 4)
  them("số quá 4 chữ số thập phân", /\d+,\d{5,}/, chup.map((c) => (c.chuThuong !== undefined ? c.chuThuong : c.chu)).join("\n"));
  for (const c of chup) for (const k of c.katexLoi) loi.push({ loai: "lỗi KaTeX", chi_tiet: k });
  // Số hình, mục của giáo trình ("Hình 6.3", "H8.30", "mục 7.2") không phải số thập phân
  them("dấu chấm thập phân", /(?<![\d.])\d+\.\d+(?![\d.])/, chu.replace(/(Hình|H|mục|Mục|Bảng|Chương|Ví dụ)\s*\d+\.\d+/g, "").replace(/\d+\.\d+\.\d+/g, ""));
  // bỏ lũy thừa "·10⁻⁵" (chỉ số mũ viết bằng chữ số nhỏ); bản trước bỏ nhầm "10" + chữ số thường, biến 0,0104 thành 0,0
  them("số 0 thừa cuối số", /(?<![\d,])\d+,\d*0(?![\d,])/, chu.replace(/10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, ""));
  them("ký hiệu dính liền đơn vị", /\d(kN|cm|mm|MPa)(?![a-zA-Z])/, chu);
  them("chữ viết tắt", /(?<![\p{L}])(KĐH|FBD|ĐKB|ĐKC|SĐLK)(?![\p{L}])/u, chu);
  for (const t of tex) {
    const s = t.replace(/\\(text|mathrm|mathbf|operatorname)\{[^{}]*\}/g, "U");
    them("cách viết: + −", /\+\s*-/, t, "LaTeX ");
    them("cách viết: · −a thiếu ngoặc", /\\cdot\s*-|\\times\s*-/, t, "LaTeX ");
    them("cách viết: số hạng nhân 0", /\\cdot\s*0(?![{,.\d])|(?<![\d,}.])0\s*\\cdot/, t, "LaTeX ");
    them("cách viết: đơn vị in nghiêng", /\d\}?\s*(\\,|\\;|\\ |~)?\s*(kN|cm|mm|MPa|rad)(?![a-zA-Z])/, s, "LaTeX ");
  }
  return loi;
}
