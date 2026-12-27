/* Lời giải đối chứng, viết ĐỘC LẬP với website (không gọi hàm nào trong js/).
 * Quy ước theo website (docs/05_QUY_UOC_WEBSITE.md): Y hướng lên dương, X sang phải dương, mômen ngược chiều kim đồng hồ dương (Tĩnh học, phản lực ngàm);
 * Qy: tổng lực bên trái mặt cắt, hướng lên dương; Mx: mômen của phần bên trái, căng thớ dưới dương.
 * Kéo – nén: đầu tự do x = 0, ngàm x = L; Nz trên đoạn = tổng các lực (kéo +, nén −) từ đầu tự do tới đầu đoạn.
 * Xoắn: Mz trên đoạn = tổng các mômen có dấu từ đầu tự do; Wρ = 0,2D³(1 − η⁴), Jρ = 0,1D⁴(1 − η⁴). */

const so = (s) => {
  const t = String(s).trim().replace(",", ".");
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(t)) return NaN;
  return Number(t);
};
const RAD = Math.PI / 180;
const GAN = 1e-9;

/* ---------- Dầm ---------- */
export function giaiDam(de) {
  const L = so(de.L);
  const luc = [], q = [], ngau = [];
  for (const t of de.loads) {
    const v = so(t.val), x = so(t.x);
    if (t.kind === "P") {
      let Fx = 0, Fy = 0;
      if (t.dir === "down") Fy = -v; else if (t.dir === "up") Fy = v;
      else {
        const a = so(t.ang) * RAD, c = v * Math.cos(a), s = v * Math.sin(a);
        Fx = t.dir === "dr" || t.dir === "ur" ? c : -c;
        Fy = t.dir === "ur" || t.dir === "ul" ? s : -s;
      }
      luc.push({ x, Fx, Fy });
    } else if (t.kind === "m") ngau.push({ x, C: t.dir === "ccw" ? v : -v });
    else q.push({ a: x, b: so(t.x2), w: t.dir === "up" ? v : -v });
  }
  const sFx = luc.reduce((s, f) => s + f.Fx, 0);
  const sFy = luc.reduce((s, f) => s + f.Fy, 0) + q.reduce((s, d) => s + d.w * (d.b - d.a), 0);
  const momen = (o) => luc.reduce((s, f) => s + f.Fy * (f.x - o), 0)
    + q.reduce((s, d) => s + d.w * (d.b - d.a) * ((d.a + d.b) / 2 - o), 0)
    + ngau.reduce((s, c) => s + c.C, 0);
  const sup = de.support;
  const phanLuc = [];
  if (sup.type === "goi") {
    const a = so(sup.pin), b = so(sup.roller);
    const Yb = -momen(a) / (b - a);
    const Ya = -sFy - Yb;
    phanLuc.push({ loai: "X", x: a, v: -sFx }, { loai: "Y", x: a, v: Ya, goi: "co-dinh" }, { loai: "Y", x: b, v: Yb, goi: "di-dong" });
  } else {
    const xf = sup.type === "ngam-trai" ? 0 : L;
    phanLuc.push({ loai: "X", x: xf, v: -sFx }, { loai: "Y", x: xf, v: -sFy }, { loai: "M", x: xf, v: -momen(xf) });
  }
  // Lực tập trung gồm cả phản lực; ngẫu lực gồm cả mômen ngàm
  const P = luc.map((f) => ({ x: f.x, F: f.Fy }));
  const C = ngau.slice();
  phanLuc.forEach((r) => { if (r.loai === "Y") P.push({ x: r.x, F: r.v }); if (r.loai === "M") C.push({ x: r.x, C: r.v }); });
  // Qy, Mx tại x, phía trái (ben = -1, chỉ tính các lực có x_i < x) hay phải (ben = +1, x_i ≤ x)
  const trai = (xi, x, ben) => ben < 0 ? xi < x - GAN : xi <= x + GAN;
  const QM = (x, ben) => {
    let Q = 0, M = 0;
    P.forEach((f) => { if (trai(f.x, x, ben)) { Q += f.F; M += f.F * (x - f.x); } });
    C.forEach((c) => { if (trai(c.x, x, ben)) M -= c.C; });
    q.forEach((d) => {
      const e = Math.min(d.b, x);
      if (e > d.a) { const l = e - d.a; Q += d.w * l; M += d.w * l * (x - (d.a + e) / 2); }
    });
    return { Q, M };
  };
  // Điểm đặc biệt
  const xs = [0, L, ...P.map((f) => f.x), ...C.map((c) => c.x), ...q.flatMap((d) => [d.a, d.b])].sort((u, v) => u - v);
  const diem = [];
  xs.forEach((x) => { if (!diem.length || Math.abs(diem[diem.length - 1] - x) > GAN) diem.push(x); });
  const diemQM = diem.map((x) => { const l = QM(x, -1), r = QM(x, 1); return { x, QL: x > GAN ? l.Q : 0, ML: x > GAN ? l.M : 0, QR: x < L - GAN ? r.Q : 0, MR: x < L - GAN ? r.M : 0 }; });
  // Cực trị nơi Qy = 0 bên trong đoạn có q
  const cucTri = [];
  for (let i = 0; i + 1 < diem.length; i++) {
    const x0 = diem[i], x1 = diem[i + 1], w = q.reduce((s, d) => s + (d.a <= x0 + GAN && d.b >= x1 - GAN ? d.w : 0), 0);
    if (Math.abs(w) < 1e-12) continue;
    const Q0 = QM(x0, 1).Q, xz = x0 - Q0 / w;
    if (xz > x0 + 1e-7 && xz < x1 - 1e-7) cucTri.push({ x: xz, M: QM(xz, 1).M });
  }
  const tatCaM = [...diemQM.flatMap((d) => [d.ML, d.MR]), ...cucTri.map((c) => c.M)];
  const tatCaQ = diemQM.flatMap((d) => [d.QL, d.QR]);
  return { L, phanLuc, diem: diemQM, cucTri,
    MmaxAbs: Math.max(...tatCaM.map(Math.abs)), QmaxAbs: Math.max(...tatCaQ.map(Math.abs)) };
}

/* ---------- Kéo – nén ---------- */
export function giaiKeoNen(bai) {
  const L = so(bai.de.L);
  const P = bai.de.loads.map((r) => ({ x: so(r.x), F: (r.sign === "keo" ? 1 : -1) * so(r.P) }));
  const doi = (bai.doi || []).map((c) => ({ x: so(c.x), F: so(c.F) })).sort((a, b) => a.x - b.x);
  const xs = [0, L, ...P.map((f) => f.x), ...doi.map((c) => c.x)].sort((a, b) => a - b);
  const diem = [];
  xs.forEach((x) => { if (!diem.length || Math.abs(diem[diem.length - 1] - x) > GAN) diem.push(x); });
  const E = so(bai.E), F0 = so(bai.F0);
  const doan = [];
  for (let i = 0; i + 1 < diem.length; i++) {
    const x0 = diem[i], x1 = diem[i + 1];
    const N = P.reduce((s, f) => s + (f.x <= x0 + GAN ? f.F : 0), 0);
    let F = F0; doi.forEach((c) => { if (c.x <= x0 + GAN) F = c.F; });
    const sigma = N / F, dL = N * (x1 - x0) * 100 / (E * F);
    doan.push({ x0, x1, N, F, sigma, dL });
  }
  return { doan, NmaxAbs: Math.max(...doan.map((d) => Math.abs(d.N))), sigmaMaxAbs: Math.max(...doan.map((d) => Math.abs(d.sigma))),
    dL: doan.reduce((s, d) => s + d.dL, 0) };
}

/* ---------- Xoắn ---------- */
export function giaiXoan(bai) {
  const L = so(bai.de.L);
  const fM = bai.donViM === "Nm" ? 0.001 : 1, fD = bai.donViD === "mm" ? 0.1 : 1;
  const M = bai.de.moments.map((r) => ({ x: so(r.x), M: (r.sign === "pos" ? 1 : -1) * so(r.M) * fM }));
  const td = (s) => ({ D: so(s.D) * fD, d: s.kind === "rong" ? so(s.d) * fD : 0 });
  const s0 = td(bai.s0);
  const doi = (bai.doi || []).map((c) => ({ x: so(c.x), ...td(c) })).sort((a, b) => a.x - b.x);
  const xs = [0, L, ...M.map((m) => m.x), ...doi.map((c) => c.x)].sort((a, b) => a - b);
  const diem = [];
  xs.forEach((x) => { if (!diem.length || Math.abs(diem[diem.length - 1] - x) > GAN) diem.push(x); });
  const G = so(bai.G);
  const doan = [];
  for (let i = 0; i + 1 < diem.length; i++) {
    const x0 = diem[i], x1 = diem[i + 1];
    const Mz = M.reduce((s, m) => s + (m.x <= x0 + GAN ? m.M : 0), 0);
    let t = s0; doi.forEach((c) => { if (c.x <= x0 + GAN) t = c; });
    const eta = t.d / t.D, k = 1 - eta ** 4;
    const W = 0.2 * t.D ** 3 * k, J = 0.1 * t.D ** 4 * k;
    doan.push({ x0, x1, Mz, D: t.D, d: t.d, W, J, tau: Math.abs(Mz * 100) / W, phi: Mz * 100 * (x1 - x0) * 100 / (G * J) });
  }
  return { doan, MzMaxAbs: Math.max(...doan.map((d) => Math.abs(d.Mz))), tauMax: Math.max(...doan.map((d) => d.tau)),
    phi: doan.reduce((s, d) => s + d.phi, 0) };
}
