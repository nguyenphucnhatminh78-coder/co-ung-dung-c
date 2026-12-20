/* Kiểm thử trên trình duyệt: D6 (rà soát lần 5, trang 5) gợi ý ba mức và trạng thái đáp án ở câu khởi động Uốn, Tự làm Uốn.
 * Cần Playwright: npm i playwright, rồi chạy máy chủ tĩnh ở thư mục gốc (python3 -m http.server 8080) và
 *   node tests/trinh-duyet/goi-y-trang-thai.mjs [http://127.0.0.1:8080]
 */
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://127.0.0.1:8080";
const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
let fails=0; const ok=(n,c,x)=>{if(!c)fails++;console.log((c?"ok   ":"SAI  ")+n+(c?"":"  "+(x||"")));};
await p.goto(`${BASE}/uon.html`,{waitUntil:'networkidle'});await p.waitForTimeout(800);
await p.locator('.warmup-opts button',{hasText:'Hai gối bằng nhau'}).click();await p.waitForTimeout(200);
const wi=p.locator('#uon-warm-in');
await wi.fill('10');await p.click('#uon-warm-go');await p.waitForTimeout(200);
ok("câu 1: nhập 10 đúng, có nút sang câu sau", await p.locator('#uon-warm-next').count()===1);
await wi.fill('20');await p.waitForTimeout(100);
ok("câu 1: sửa thành 20 thì nút sang câu sau mất ngay", await p.locator('#uon-warm-next').count()===0);
await p.click('#uon-warm-go');await p.waitForTimeout(200);
const r=await p.locator('#uon-warm-res').innerText();
ok("câu 1: kiểm tra lại 20 báo sai, không còn dòng đúng", /chưa|Chưa|cả tải|Gợi ý/.test(r) && !/^Đúng/.test(r) && await p.locator('#uon-warm-next').count()===0, r);
ok("câu 1: chỉ một dòng kết quả", await p.locator('.warmup-more .warmup-msg.is-ok').count()===0);
await wi.fill('10');await p.click('#uon-warm-go');await p.waitForTimeout(200);
await p.click('#uon-warm-next');await p.waitForTimeout(500);
await p.locator('.warmup-opts button',{hasText:'A đỡ nhiều hơn'}).click();await p.waitForTimeout(200);
await p.locator('#uon-warm-in').fill('10');await p.click('#uon-warm-go');await p.waitForTimeout(200);
const r2=await p.locator('#uon-warm-res').innerText();
ok("câu 2: nhập 10 có nhận xét riêng (tổng lực đứng chưa đủ, cần phương trình mômen)", /mômen/.test(r2), r2);
for (let i=0;i<3;i++){await p.click('#uon-warm-hint');await p.waitForTimeout(80);}
// D7: công thức viết bằng KaTeX; đọc chữ gốc (data-sym) thay cho phần KaTeX
const hs=await p.evaluate(()=>[...document.querySelectorAll('.warm-hints .lt-hints li')].map(li=>window.chuDoc(li).replace(/\s+/g,' ')));
ok("câu 2: ba gợi ý theo ba lần bấm, đúng câu chữ", hs.length===3 && /mômen tại C/.test(hs[0]) && /4 m/.test(hs[1]) && /4 ×[^]*= 20 × 3/.test(hs[2]), JSON.stringify(hs));
ok("câu 2: gợi ý chưa lộ đáp số", !hs.join(" ").includes("15"));
await p.click('#uon-warm-hint');await p.waitForTimeout(80);
ok("câu 2: bấm lần 4 mới hiện đáp số", (await p.locator('.warm-hints .lt-hints li').allInnerTexts()).join(" ").includes("15"));
await p.locator('#uon-warm-in').fill('15');await p.click('#uon-warm-go');await p.waitForTimeout(200);
const r3=await p.locator('#uon-warm-res').innerText();
ok("câu 2: đúng 15, giải thích vì sao gối gần lực đỡ nhiều hơn và kiểm tra YC = 20 − YA", /gần lực/.test(r3) && /= 20 −/.test(r3), r3);

// Uốn Tự làm: sửa ô phản lực sau khi đúng thì hình thôi hiện phản lực, công cụ phụ khóa lại
{
  const q=await (await b.newContext({viewport:{width:1366,height:768}})).newPage();
  await q.goto(`${BASE}/uon.html#lam-bai`,{waitUntil:'networkidle'});await q.waitForTimeout(500);
  await q.click(".mode-opt[data-mode=self]");await q.waitForTimeout(300);
  const labels=await q.locator('#uon-self .lt-q').allInnerTexts();
  const ins=q.locator('#uon-self .lt-q input');
  await ins.nth(0).fill('10');await ins.nth(1).fill('10');
  await q.click('#uon-self .lt-check');await q.waitForTimeout(300);
  const f1=await q.evaluate(()=>[...document.querySelectorAll('#uon-svg text')].map(t=>t.textContent).join('|'));
  ok("Uốn Tự làm: đúng hai phản lực thì hình hiện phản lực", /YA = 10/.test(f1), labels.slice(0,2).join(' / ')+' :: '+f1.slice(0,80));
  await ins.nth(0).fill('12');await q.waitForTimeout(200);
  const f2=await q.evaluate(()=>[...document.querySelectorAll('#uon-svg text')].map(t=>t.textContent).join('|'));
  ok("Uốn Tự làm: sửa YA sau khi đúng thì hình thôi hiện phản lực", !/YA = 10/.test(f2), f2.slice(0,80));
}
ok("không lỗi JS", e.length===0, e.join(";"));
await b.close(); console.log(fails?fails+" SAI":"Tất cả đạt."); process.exit(fails?1:0);
