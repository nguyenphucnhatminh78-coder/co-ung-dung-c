/* Sửa 24/12/2026 (việc 2): mọi quy tắc CSS có color-mix() đều có màu dự phòng cho trình duyệt cũ, đặt ngay sau quy tắc đó:
 *   } @supports not (color: color-mix(in srgb, red 50%, blue)) { <cùng bộ chọn> { <thuộc tính>: <màu thường>; } } + chú thích "dự phòng"
 * (tạo bằng tools/mau-du-phong.mjs; kiểm thử trên trình duyệt: tests/trinh-duyet/mau-du-phong.mjs).
 * Chạy: node tests/mau-du-phong.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var SUP = " @supports not (color: color-mix(in srgb, red 50%, blue)) { ";
var fails = 0, n = 0, total = 0, before = 0;
function expect(name, ok, extra) { n++; if (!ok) fails++; if (!ok) console.log("SAI  " + name + "  " + (extra || "")); }
function rules(css) {
  var out = [], i = 0;
  function skipWs() { for (;;) { while (i < css.length && /\s/.test(css[i])) i++; if (css.startsWith("/*", i)) { var e = css.indexOf("*/", i + 2); i = e < 0 ? css.length : e + 2; } else return; } }
  function block() {
    for (;;) {
      skipWs();
      if (i >= css.length) return;
      if (css[i] === "}") { i++; return; }
      var j = i, head = "";
      while (j < css.length && css[j] !== "{" && css[j] !== ";") { if (css.startsWith("/*", j)) { j = css.indexOf("*/", j + 2) + 2; continue; } head += css[j]; j++; }
      if (css[j] === ";") { i = j + 1; continue; }
      i = j + 1; head = head.trim();
      if (/^@supports not \(color: color-mix/.test(head)) { var d = 1; while (i < css.length && d) { if (css[i] === "{") d++; else if (css[i] === "}") d--; i++; } continue; }
      if (/^@(media|supports|layer|container)/.test(head)) { block(); continue; }
      if (/^@/.test(head)) { var d2 = 1; while (i < css.length && d2) { if (css[i] === "{") d2++; else if (css[i] === "}") d2--; i++; } continue; }
      var k = i;
      while (k < css.length && css[k] !== "}") { if (css.startsWith("/*", k)) { k = css.indexOf("*/", k + 2) + 2; continue; } k++; }
      var body = css.slice(i, k).replace(/\/\*[\s\S]*?\*\//g, "");
      i = k + 1;
      out.push({ sel: head.replace(/\s+/g, " "), end: i, decls: body.split(/;(?![^(]*\))/).map(function (x) { return x.trim(); }).filter(Boolean)
        .map(function (x) { var c = x.indexOf(":"); return [x.slice(0, c).trim(), x.slice(c + 1).trim()]; }) });
    }
  }
  block();
  return out;
}
["css/style.css", "css/theme.css", "css/khung.css"].forEach(function (f) {
  var css = fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  rules(css).forEach(function (r) {
    var mix = r.decls.filter(function (d) { return d[1].indexOf("color-mix(") >= 0; });
    if (!mix.length) return;
    var line = css.slice(r.end, css.indexOf("\n", r.end));
    var ok = line.indexOf(SUP + r.sel + " { ") === 0 && /\} \} \/\* dự phòng \*\/$/.test(line);
    mix.forEach(function (d) {
      total++;
      var m = ok && new RegExp("[{;] " + d[0].replace(/[-]/g, "\\-") + ": ([^;]*);").exec(line.slice(SUP.length + r.sel.length));
      expect(f + " · " + r.sel + " { " + d[0] + " } có màu dự phòng ngay sau quy tắc", m && !/color-mix|color\(srgb|var\(--(bg-alt|border|primary-dark|green-bg|wrong-bg|shadow)/.test(m[1]), line.slice(0, 160));
      // B8 (rà soát độc lập 24/12): "mỗi chỗ color-mix() có một dòng màu thường đặt ngay trước" (cùng thuộc tính, trong cùng quy tắc)
      var body = css.slice(0, r.end);
      var at = body.lastIndexOf(d[0] + ": " + d[1].replace(/\s+/g, " ").slice(0, 20));
      var raw = css.slice(css.lastIndexOf("{", r.end - 2) + 1, r.end - 1);
      var re = new RegExp("(?:^|[;{\\s])" + d[0].replace(/-/g, "\\-") + ":\\s*([^;]*);\\s*(?:\\/\\*[^*]*\\*\\/\\s*)?" + d[0].replace(/-/g, "\\-") + ":\\s*[^;]*color-mix\\(");
      var mb = re.exec(raw);
      expect(f + " · " + r.sel + " { " + d[0] + " } có dòng màu thường ngay trước dòng color-mix", mb && !/color-mix/.test(mb[1]), raw.replace(/\s+/g, " ").slice(0, 160));
      before += mb ? 1 : 0;
    });
  });
  var raw = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@supports not \(color: color-mix\(in srgb, red 50%, blue\)\)/g, "");
  var nMix = (raw.match(/color-mix\(/g) || []).length, nFb = (css.match(/\/\* dự phòng \*\//g) || []).length;
  expect(f + ": số dòng dự phòng khớp số quy tắc có color-mix", nFb === rules(css).filter(function (r) { return r.decls.some(function (d) { return d[1].indexOf("color-mix(") >= 0; }); }).length, nFb + " / " + nMix);
});
console.log(fails ? fails + " / " + n + " kiểm tra SAI" : "Tất cả " + n + " kiểm tra đạt (" + total + " dòng color-mix đều có màu dự phòng ngay sau quy tắc, " + before + " dòng có màu thường ngay trước)");
process.exit(fails ? 1 : 0);
