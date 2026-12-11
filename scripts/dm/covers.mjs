import { readFile, readdir, mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const entries = await readdir('dm',{recursive:true,withFileTypes:true});
const pages = entries.filter(entry=>entry.isFile()&&entry.name==='index.html').map(entry=>entry.parentPath+'/index.html');
const logo = (await readFile('dm/assets/brand/logo-horizontal.webp')).toString('base64');
const browser = await chromium.launch({executablePath:process.env.DM_CHROMIUM || undefined});
try {
  const page = await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1});
  for (const filename of pages) {
    if (/\/(?:lab\/calculators|alliance)(?:\/|$)/.test(filename.replaceAll('\\','/'))) continue;
    const html = await readFile(filename,'utf8');
    const cover = html.match(/property="og:image" content="https:\/\/dcdeeptech.com\/(dm\/assets\/covers\/[a-z\d-]+\.png)"/)?.[1];
    if (!cover) throw new Error('Missing share image: '+filename);
    const title = html.match(/<title>(.*?)<\/title>/)?.[1].replace(/\s+\|\s+DC Deep Tech$/,'');
    const heading = html.match(/<h1>([^<>]+)<\/h1>/)?.[1];
    await page.setContent(`<!doctype html><html lang="${html.startsWith('<!doctype html>\n<html lang="en"') || html.startsWith('<!doctype html><html lang="en"')?'en':'zh-Hans'}"><meta charset="utf-8"><style>
body{margin:0;height:630px;color:#f5f8fc;background:#0c1117;font-family:"Noto Sans CJK SC",system-ui,sans-serif}
main{position:absolute;inset:76px 74px;display:grid;align-content:center;border-left:5px solid #73d9c7;padding-left:42px}
img{width:246px;height:auto;margin-bottom:18px}small{color:#89e7d1;font:700 20px system-ui;letter-spacing:.19em}h1{margin:20px 0 0;font-size:57px;max-width:970px;line-height:1.25}
svg{position:absolute;right:25px;bottom:26px;opacity:.32}path,circle{stroke:#73d9c7;fill:none;stroke-width:2}
</style><svg viewBox="0 0 450 310" width="450" height="310" aria-hidden="true"><path d="M40 240 145 145 250 215 355 120 430 170M145 145 228 46 355 120M250 215l62 67"/><circle cx="145" cy="145" r="11"/><circle cx="250" cy="215" r="14"/><circle cx="355" cy="120" r="11"/><circle cx="228" cy="46" r="8"/></svg><main><img src="data:image/webp;base64,${logo}" alt="DC DEEPTECH"><small>INDUSTRIAL INTELLIGENCE</small><h1></h1></main></html>`);
    await page.locator('h1').evaluate((node,value)=>{
      const decoded=document.createElement('textarea');
      decoded.innerHTML=value;
      node.textContent=decoded.value;
    },heading||title);
    await page.evaluate(()=>document.fonts.ready);
    await mkdir('dm/assets/covers',{recursive:true});
    await page.screenshot({path:cover});
  }
} finally {
  await browser.close();
}
