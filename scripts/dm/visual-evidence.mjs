import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { chromium } from '@playwright/test';

const [checkout, output, phase, only] = process.argv.slice(2);
if (!checkout || !output || !phase) throw new Error('Pass checkout, output directory and phase.');
const root = resolve(checkout, 'dm');
const out = resolve(output, phase);
const mime = {'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml'};
const server = createServer(async (req,res) => {
  const url = new URL(req.url,'http://localhost');
  if (url.pathname === '/dm/api/status') {
    res.writeHead(200, {'Content-Type':'application/json'});
    return res.end(JSON.stringify({applications:false,rfq:'simulation'}));
  }
  const file = resolve(root, url.pathname.slice(4) + (url.pathname.endsWith('/') ? 'index.html' : ''));
  try {
    if (!file.startsWith(root + sep)) throw new Error('Outside DM');
    const contents = await readFile(file);
    res.writeHead(200, {'Content-Type':mime[extname(file)] || 'application/octet-stream'});
    res.end(contents);
  } catch { res.writeHead(404).end(); }
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ executablePath:process.env.DM_CHROMIUM || undefined });
const entries = await readdir(root,{withFileTypes:true,recursive:true});
const routes = entries.filter(entry=>entry.isFile() && entry.name==='index.html')
  .map(entry=>relative(root,entry.parentPath).replaceAll('\\','/')).sort()
  .filter(route=>!only || route.includes(only));
const report = [];
const axe = process.env.DM_AXE;
const issues = [];
try {
  for (const width of [1440,390]) {
    const context = await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
    await context.addInitScript(() => {
      const result = {lcpMs:null,cls:0,interactionMs:null,largestShift:null};
      let session = 0, sessionStart = -Infinity, last = -Infinity;
      window.visualMetrics = result;
      new PerformanceObserver(list=>{ for (const entry of list.getEntries()) result.lcpMs = Math.round(entry.startTime); })
        .observe({type:'largest-contentful-paint',buffered:true});
      new PerformanceObserver(list=>{ for (const entry of list.getEntries()) {
        if (entry.hadRecentInput) continue;
        if (entry.startTime-last > 1000 || entry.startTime-sessionStart > 5000) {
          session = 0;
          sessionStart = entry.startTime;
        }
        session += entry.value;
        last = entry.startTime;
        result.cls = Math.max(result.cls,session);
        if (!result.largestShift || entry.value > result.largestShift.value) {
          result.largestShift = {value:entry.value,sources:entry.sources.map(({node})=>node?.id||String(node?.className||node?.nodeName||''))};
        }
      }})
        .observe({type:'layout-shift',buffered:true});
      new PerformanceObserver(list=>{ for (const entry of list.getEntries()) if (entry.interactionId) result.interactionMs = Math.max(result.interactionMs || 0, entry.duration); })
        .observe({type:'event',buffered:true,durationThreshold:16});
    });
    for (const route of routes) {
      const page = await context.newPage();
      const path = '/dm/' + (route ? route + '/' : '');
      const response = await page.goto(origin + path);
      if (response.status() !== 200) throw new Error(path + ' returned ' + response.status());
      await page.evaluate(()=>document.fonts.ready);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const name = route ? route.replaceAll('/','-') : 'home';
      const target = join(out,String(width),name+'.png');
      await mkdir(dirname(target),{recursive:true});
      await page.screenshot({path:target});
      const initial = await page.evaluate(()=>({...window.visualMetrics,cls:Number(window.visualMetrics.cls.toFixed(4)),overflow:document.documentElement.scrollWidth-innerWidth}));
      if (axe && /^(?:en(?:\/|$))?(?:alliance(?:\/(?:growth|join))?|industries\/aidc|lab|partners)?$/.test(route)) {
        await page.addScriptTag({path:axe});
        const violations = await page.evaluate(async()=> (await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations
          .map(({id,impact,nodes})=>({id,impact,targets:nodes.map(node=>node.target)})));
        issues.push({path,width,violations});
      }
      const control = page.locator('[data-network="0"], .dct-menu-toggle:visible, .dct-mega summary').first();
      if (await control.count()) await control.click({timeout:2000}).catch(()=>{});
      const interactionMs = await page.evaluate(()=>window.visualMetrics.interactionMs);
      report.push({path,width,...initial,interactionMs});
      if (route.endsWith('alliance/growth')) {
        await page.locator('[name=china]').fill('40');
        await page.locator('[name=global]').fill('60');
        await page.locator('#gga-growth-output').scrollIntoViewIfNeeded();
        await page.screenshot({path:join(out,String(width),name+'-results.png')});
      }
      await page.close();
    }
    await context.close();
  }
  await writeFile(join(out,'metrics.json'),JSON.stringify(report,null,2) + '\n');
  if (axe) await writeFile(join(out,'accessibility.json'),JSON.stringify(issues,null,2) + '\n');
  console.log(`${phase}: ${report.length} viewport captures, ${report.filter(entry=>entry.overflow).length} with overflow`);
} finally {
  await browser.close();
  server.close();
}
