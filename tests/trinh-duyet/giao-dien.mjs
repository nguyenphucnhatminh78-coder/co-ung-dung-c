/* Kiểm thử trên trình duyệt: D6 (rà soát lần 5, mục VII.C) tràn ngang, lỗi JavaScript và chiều cao tab Làm bài ở 12 cỡ khung nhìn
 * (gồm 599/600 px và thu phóng 125 %/150 % của 1366 × 768 quy đổi ra khung nhìn CSS).
 *   node tests/trinh-duyet/giao-dien.mjs [http://127.0.0.1:8080]   (cần Playwright, máy chủ tĩnh ở thư mục gốc)
 */
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://127.0.0.1:8080";
const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const sizes=[[320,568],[375,812],[390,844],[430,932],[599,900],[600,900],[768,1024],[1363,936],[1366,768],[1920,1080],[1093,614,"zoom125@1366"],[911,512,"zoom150@1366"]];
let problems=0;
for(const [W,H,tag] of sizes){
  const ctx=await b.newContext({viewport:{width:W,height:H}});const p=await ctx.newPage();const e=[];
  p.on('pageerror',x=>e.push(x.message));p.on('console',m=>{if(m.type()==='error')e.push(m.text())});
  const rows=[];
  const views=[["index",""],["bang-dau",""]];
  for(const pg of ["tinh-hoc","keo-nen","xoan","uon"]) for(const t of ["","#lam-bai","#lam-bai:self","#tra-cuu"]) views.push([pg,t]);
  for(const [pg,t] of views){
    await p.goto(`${BASE}/${pg}.html${t.replace(":self","")}`,{waitUntil:'networkidle'});await p.waitForTimeout(350);
    if(t.endsWith(":self")){await p.click('.mode-opt[data-mode=self]');await p.waitForTimeout(300);}
    const r=await p.evaluate(()=>{
      const iw=document.documentElement.clientWidth;
      const ovf=document.documentElement.scrollWidth-iw;
      // phần tử nhìn thấy tràn ra ngoài mép phải khung nhìn (không nằm trong vùng cuộn ngang riêng)
      const out=[...document.querySelectorAll('main *')].filter(el=>{const r=el.getBoundingClientRect(); if(!r.width||r.right<=iw+1) return false;
        for(let a=el.parentElement;a;a=a.parentElement){const s=getComputedStyle(a); if(/(auto|scroll|hidden|clip)/.test(s.overflowX)) return false;} return getComputedStyle(el).visibility!=='hidden';})
        .slice(0,3).map(el=>el.tagName+'.'+(el.className.baseVal??el.className).toString().split(' ')[0]);
      return {h:document.documentElement.scrollHeight, ovf, out};
    });
    const lab=pg+(t||"");
    if(r.ovf>0||r.out.length){problems++; rows.push(`${lab} TRÀN ${r.ovf} ${r.out.join(',')}`);}
    if(t==="#lam-bai") rows.push(`${pg}/lam ${(r.h/H).toFixed(2)} màn`);
  }
  console.log(`${W}x${H}${tag?" ("+tag+")":""}`, rows.join(' | '), e.length?"LỖI: "+e.slice(0,3).join(';'):"");
  if(e.length) problems++;
  await ctx.close();
}
await b.close(); console.log("vấn đề:",problems);
process.exit(problems ? 1 : 0);
