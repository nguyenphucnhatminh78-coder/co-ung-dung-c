/* Tầng tính toán (Node, không cần trình duyệt): validate + solve của website so với lời giải đối chứng doi-chung.mjs.
 * Sai số tương đối ≤ 1e-6; với số rất gần 0 cho phép sai tuyệt đối 1e-8 (website làm tròn kết quả trung gian tới 1e-9 để tránh sai số dấu phẩy động).
 * Dùng: import { kiemTinhToan } ; hoặc chạy qua chay.mjs --tang tinh-toan */
import { createRequire } from "node:module";
import { sinhDe } from "./sinh-de.mjs";
import { giaiDam, giaiKeoNen, giaiXoan } from "./doi-chung.mjs";

const require = createRequire(import.meta.url);
const W = {
  "tinh-hoc": require("../../js/bai-toan.js"),
  uon: require("../../js/uon.js"),
  "keo-nen": require("../../js/keo-nen.js"),
  xoan: require("../../js/xoan.js"),
};
const TOL = 1e-6;
const khac = (a, b) => !(Number.isFinite(a) && Number.isFinite(b)) || Math.abs(a - b) > Math.max(TOL * Math.max(Math.abs(a), Math.abs(b)), 1e-8);
const f = (x) => Number.isFinite(x) ? +x.toPrecision(10) : String(x);

export function kiemTinhToan(chuong, seed) {
  const bai = sinhDe(chuong, seed);
  const loi = [];
  const ghi = (loai, chiTiet) => loi.push({ chuong, seed, man: "node", loai, chi_tiet: chiTiet, de: bai });
  try {
    if (chuong === "tinh-hoc" || chuong === "uon") {
      const M = W[chuong];
      const v = M.validate(JSON.parse(JSON.stringify(bai.de)));
      if (!v.ok) { ghi("đề bị website từ chối", JSON.stringify(v.errors)); return loi; }
      const s = M.solve(v.model);
      const dc = giaiDam(bai.de);
      // Phản lực (trị số và dấu)
      const sup = bai.de.support;
      for (const r of s.reactions) {
        let ref;
        if (r.key === "X") ref = dc.phanLuc.find((p) => p.loai === "X");
        else if (r.key === "Y") ref = dc.phanLuc.find((p) => p.loai === "Y" && Math.abs(p.x - r.x) < 1e-9 && p.goi !== "di-dong");
        else if (r.key === "Y2" || r.key === "N") ref = dc.phanLuc.find((p) => p.loai === "Y" && p.goi === "di-dong");
        else if (r.key === "mA" || r.key === "M") ref = dc.phanLuc.find((p) => p.loai === "M");
        if (!ref) { ghi("phản lực không đối chiếu được", `${r.key} tại x = ${r.x}`); continue; }
        if (Math.abs(ref.x - r.x) > 1e-9) ghi("phản lực sai vị trí", `${r.key}: website x = ${f(r.x)}, đối chứng x = ${f(ref.x)}`);
        if (khac(r.value, ref.v)) ghi("phản lực sai", `${r.plain || r.key} (${sup.type}): website ${f(r.value)}, đối chứng ${f(ref.v)}`);
      }
      if (chuong === "uon") {
        // Qy, Mx hai phía mọi điểm đặc biệt
        for (const d of dc.diem) {
          const p = s.points.find((o) => Math.abs(o.x - d.x) < 1e-9);
          if (!p) { ghi("thiếu điểm đặc biệt", `x = ${f(d.x)}`); continue; }
          for (const k of ["QL", "QR", "ML", "MR"]) if (khac(p[k], d[k])) ghi(k[0] === "Q" ? "Qy sai" : "Mx sai", `${k} tại ${p.name} (x = ${f(d.x)}): website ${f(p[k])}, đối chứng ${f(d[k])}`);
        }
        // Cực trị nơi Qy = 0
        const zs = s.segments.filter((g) => g.zero).map((g) => g.zero);
        for (const c of dc.cucTri) {
          const z = zs.find((o) => Math.abs(o.x - c.x) < 1e-6 * Math.max(1, s.L));
          if (!z) { ghi("thiếu cực trị Mx", `Qy = 0 tại x = ${f(c.x)}, Mx = ${f(c.M)}`); continue; }
          if (khac(z.M, c.M)) ghi("Mx cực trị sai", `x = ${f(c.x)}: website ${f(z.M)}, đối chứng ${f(c.M)}`);
        }
        if (zs.length > dc.cucTri.length) ghi("cực trị thừa", `website ${zs.length}, đối chứng ${dc.cucTri.length}`);
        if (khac(s.Mmax, dc.MmaxAbs)) ghi("|Mx|max sai", `website ${f(s.Mmax)}, đối chứng ${f(dc.MmaxAbs)}`);
      }
    } else if (chuong === "keo-nen") {
      const K = W["keo-nen"];
      const v = K.validate(JSON.parse(JSON.stringify(bai.de)));
      if (!v.ok) { ghi("đề bị website từ chối", JSON.stringify(v.errors)); return loi; }
      const nz = K.buildNz(v.model);
      const vs = K.validateSections(bai.F0, bai.doi, v.model.L);
      if (!vs.ok) { ghi("tiết diện bị website từ chối", JSON.stringify(vs.errors)); return loi; }
      const st = K.computeStress(nz, vs.F0, vs.changes);
      const el = K.computeElong(st, Number(bai.E));
      const dc = giaiKeoNen(bai);
      if (st.rows.length !== dc.doan.length) ghi("số đoạn khác", `website ${st.rows.length}, đối chứng ${dc.doan.length}`);
      st.rows.forEach((r, i) => {
        const d = dc.doan[i]; if (!d) return;
        if (khac(r.N, d.N)) ghi("Nz sai", `đoạn ${r.name}: website ${f(r.N)}, đối chứng ${f(d.N)}`);
        if (khac(r.sigma, d.sigma)) ghi("σz sai", `đoạn ${r.name}: website ${f(r.sigma)}, đối chứng ${f(d.sigma)}`);
        if (khac(el.rows[i].dL, d.dL)) ghi("ΔL đoạn sai", `đoạn ${r.name}: website ${f(el.rows[i].dL)}, đối chứng ${f(d.dL)}`);
      });
      if (khac(el.dL, dc.dL)) ghi("ΔL sai", `website ${f(el.dL)}, đối chứng ${f(dc.dL)}`);
      if (khac(st.maxAbs, dc.sigmaMaxAbs)) ghi("|σz|max sai", `website ${f(st.maxAbs)}, đối chứng ${f(dc.sigmaMaxAbs)}`);
    } else {
      const X = W.xoan;
      const fM = X.UNIT_M[bai.donViM].f, fD = X.UNIT_D[bai.donViD].f;
      const raw = { L: bai.de.L, moments: bai.de.moments.map((m) => ({ ...m, M: X.toBase(m.M, fM) })) };
      const v = X.validate(raw);
      if (!v.ok) { ghi("đề bị website từ chối", JSON.stringify(v.errors)); return loi; }
      const mz = X.buildMz(v.model);
      const sb = (s) => ({ ...s, D: X.toBase(s.D, fD), d: s.kind === "rong" ? X.toBase(s.d, fD) : s.d });
      const vs = X.validateShaftSections(sb(bai.s0), bai.doi.map(sb), v.model.L);
      if (!vs.ok) { ghi("tiết diện bị website từ chối", JSON.stringify(vs.errors)); return loi; }
      const ta = X.computeTau(mz, vs.sec0, vs.changes);
      const tw = X.computeTwist(ta, Number(bai.G));
      const dc = giaiXoan(bai);
      if (ta.rows.length !== dc.doan.length) ghi("số đoạn khác", `website ${ta.rows.length}, đối chứng ${dc.doan.length}`);
      ta.rows.forEach((r, i) => {
        const d = dc.doan[i]; if (!d) return;
        if (khac(r.Mz, d.Mz)) ghi("Mz sai", `đoạn ${r.name}: website ${f(r.Mz)}, đối chứng ${f(d.Mz)}`);
        if (khac(r.tau, d.tau)) ghi("τmax sai", `đoạn ${r.name}: website ${f(r.tau)}, đối chứng ${f(d.tau)}`);
        if (khac(tw.rows[i].phi, d.phi)) ghi("φ đoạn sai", `đoạn ${r.name}: website ${f(tw.rows[i].phi)}, đối chứng ${f(d.phi)}`);
      });
      if (khac(tw.phiTotal, dc.phi)) ghi("φ sai", `website ${f(tw.phiTotal)}, đối chứng ${f(dc.phi)}`);
      if (khac(ta.maxTau, dc.tauMax)) ghi("τmax sai", `website ${f(ta.maxTau)}, đối chứng ${f(dc.tauMax)}`);
    }
  } catch (e) { ghi("lỗi JavaScript", e.message); }
  return loi;
}
