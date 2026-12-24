/* Một lệnh chạy toàn bộ kiểm thử, cũ và mới (yêu cầu 23/12/2026, phần 3, tiêu chí j).
 *   node tests/chay-tat-ca.mjs            chạy kiểm thử Node rồi kiểm thử trình duyệt
 *   node tests/chay-tat-ca.mjs --node     chỉ kiểm thử Node (không cần trình duyệt)
 * Tự bật một máy chủ tĩnh ở thư mục gốc (cổng 8090, hoặc biến PORT) cho kiểm thử trình duyệt.
 * Kiểm thử trình duyệt cần Playwright (npm i playwright); CHROME_PATH tùy chọn.
 * Thoát với mã 1 nếu có kiểm thử sai.
 */
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, dirname, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync, spawn } from "node:child_process";
import { createServer } from "node:http";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const onlyNode = process.argv.includes("--node");
const results = [];

function runOne(cmd, args, label) {
  const t0 = Date.now();
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const ok = r.status === 0;
  const out = ((r.stdout || "") + (r.stderr || "")).trim().split("\n");
  results.push({ label, ok, s: ((Date.now() - t0) / 1000).toFixed(1) });
  console.log(`${ok ? "ĐẠT" : "SAI"}  ${label} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  if (!ok) out.filter((l) => /SAI|LỆCH|Error|lỗi|–/.test(l)).slice(0, 15).forEach((l) => console.log("     " + l));
  return ok;
}

// 1. Kiểm thử Node (tính toán, chấm điểm, đối chiếu độc lập với giáo trình)
for (const f of readdirSync(HERE).filter((f) => /\.test\.m?js$/.test(f)).sort()) runOne(process.execPath, [join(HERE, f)], f);

// 2. Kiểm thử trình duyệt
if (!onlyNode) {
  const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml",
    ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".json": "application/json", ".ico": "image/x-icon" };
  const server = createServer((req, res) => {
    let p = decodeURIComponent((req.url || "/").split("?")[0]);
    if (p.endsWith("/")) p += "index.html";
    const f = normalize(join(ROOT, p));
    if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end("404"); return; }
    res.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" });
    res.end(readFileSync(f));
  });
  const port = Number(process.env.PORT || 8090);
  await new Promise((ok) => server.listen(port, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${port}`;
  const dir = join(HERE, "trinh-duyet");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".mjs")).sort()) {
    // chạy bất đồng bộ để máy chủ trong tiến trình này vẫn trả lời
    const t0 = Date.now();
    const ok = await new Promise((done) => {
      const c = spawn(process.execPath, [join(dir, f), base], { cwd: ROOT });
      let out = "";
      c.stdout.on("data", (d) => { out += d; });
      c.stderr.on("data", (d) => { out += d; });
      c.on("close", (code) => {
        const pass = code === 0;
        console.log(`${pass ? "ĐẠT" : "SAI"}  trinh-duyet/${f} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
        if (!pass) out.split("\n").filter((l) => /SAI|Error|lỗi|–/.test(l)).slice(0, 20).forEach((l) => console.log("     " + l));
        done(pass);
      });
    });
    results.push({ label: "trinh-duyet/" + f, ok, s: ((Date.now() - t0) / 1000).toFixed(1) });
  }
  server.close();
}

const bad = results.filter((r) => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} bộ kiểm thử đạt.`);
process.exit(bad.length ? 1 : 0);
