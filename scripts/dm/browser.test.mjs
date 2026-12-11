import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, expect } from '@playwright/test';
import { openCrm } from '../../services/dm-v2/crm.mjs';
import { createDmServer } from '../../services/dm-v2/server.mjs';

let browser, server, crm, dir, origin;
const evidence = process.env.DM_SCREENSHOTS;
const password = 'local-browser-test-password';
const shenzhenPassword = 'browser-test-only-shenzhen-portal';
const dctPassword = 'browser-test-only-dct-portal';
const industries = ['aidc','industrial-ai','pet','robotics','agents','silver','security','heritage'];
const routes = ['', 'platform/', 'lab/', 'partners/', 'opportunities/', 'lab/rfq/', 'lab/technical-assessment/', 'lab/export-readiness/', 'lab/calculators/', 'platform/runtime/', 'technology/proof/', 'industries/', 'ecosystem/', 'ai-street/', 'insights/',
  ...['','china/','global/','services/','growth/','markets/','governance/','join/'].map(route=>'alliance/'+route),
  ...['rack-power-cooling','cdu-direct-to-chip','vlm-vision','multi-agent-graphrag','home-robotics','pet-aiot','assistive-living','private-heritage-graph'].map(id=>'insights/'+id+'/'),
  ...industries.map(id=>'industries/'+id+'/')];

before(async () => {
  dir = await mkdtemp(join(tmpdir(),'dm-browser-'));
  crm = openCrm(join(dir,'crm.db'));
  server = createDmServer({ crm, origin:() => origin, password, env:{GGA_SHENZHEN_PASSWORD:shenzhenPassword,GGA_DCT_PASSWORD:dctPassword}, serveStatic:true });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ executablePath:process.env.DM_CHROMIUM || undefined });
  if (evidence) await mkdir(evidence,{recursive:true});
});

test('GGA simulator requires explicit shares and preserves the existing application flow',async()=>{
  const page = await browser.newPage({viewport:{width:390,height:900}});
  await page.goto(origin+'/dm/en/alliance/growth/');
  await expect(page.locator('#gga-growth-error')).toContainText('allocation shares');
  await page.locator('[name=china]').fill('45');
  await page.locator('[name=global]').fill('55');
  await expect(page.locator('#gga-growth-output')).toContainText('135,000');
  await page.locator('[name=scenario]').selectOption('growth');
  await expect(page.locator('#gga-growth-output')).toContainText('754,000');
  await page.goto(origin+'/dm/en/alliance/join/?service=GGA-05');
  await expect(page.locator('[name=service]')).toHaveValue('GGA-05');
  await page.locator('[name=role]').selectOption('3');
  await expect(page.locator('#gga-enquiry-route')).toContainText('overseas procurement');
  await expect(page.locator('#gga-enquiry-link')).toHaveAttribute('href','/dm/en/partners/?type=buyer#apply');
  await page.close();
});

test('the two GGA workspaces show only their own and shared sample projects',async()=>{
  for (const [role,password,own,other] of [
    ['shenzhen',shenzhenPassword,'S-ZH-01','S-SG-01'],['dct',dctPassword,'S-SG-01','S-ZH-01'],
  ]) {
    for (const width of evidence ? [1440,390] : [390]) {
      const page = await browser.newPage({viewport:{width,height:900},httpCredentials:{username:role,password}});
      for (const segment of evidence ? ['', 'en/'] : ['en/']) {
        await page.goto(origin+'/dm/'+segment+'portal/'+role+'/');
        await expect(page.getByText(own)).toBeVisible();
        await expect(page.getByText('S-JOINT-01')).toBeVisible();
        await expect(page.getByText(other)).toHaveCount(0);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
        if (evidence) await page.screenshot({path:join(evidence,'gga-portal-'+(segment?'en':'zh')+'-'+role+'-'+width+'.png'),fullPage:true});
      }
      await page.close();
    }
  }
});

after(async () => {
  await browser?.close();
  if (server?.listening) await new Promise(resolve=>server.close(resolve));
  crm?.db.close();
  if (dir) await rm(dir,{recursive:true,force:true});
});

test('bilingual pages, alternate links and responsive width at seven viewports',async()=>{
  for (const width of [1920,1440,1280,1024,768,390,360]) {
    const page = await browser.newPage({viewport:{width,height:900}});
    for (const lang of ['', 'en/']) for (const route of routes) {
      const path = '/dm/'+lang+route;
      const response = await page.goto(origin+path);
      assert.equal(response.status(),200,path);
      assert.ok(await page.title(),path);
      const canonical = await page.locator('link[rel=canonical]').getAttribute('href');
      assert.equal(canonical,'https://dcdeeptech.com'+path,path);
      const alternate = await page.locator(`link[hreflang=${lang?'zh-Hans':'en'}]`).getAttribute('href');
      assert.equal(alternate,'https://dcdeeptech.com/dm/'+(lang?'':'en/')+route,path);
      const cover = await page.locator('meta[property="og:image"]').getAttribute('content');
      assert.ok(cover?.endsWith('.png'),path);
      if (width === 1440) assert.equal((await page.request.get(origin+new URL(cover).pathname)).status(),200,path);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth - innerWidth),0,path+' @ '+width);
      if (evidence && [1440,390].includes(width) && ['', 'platform/', 'lab/', 'partners/','opportunities/','industries/aidc/','lab/rfq/'].includes(route)) {
        await page.screenshot({path:join(evidence,'v2-'+lang.replace('/','-')+(route||'home').replaceAll('/','-')+width+'.png')});
      }
    }
    await page.close();
  }
});

test('merged bilingual navigation opens the platform and industry resources',async()=>{
  const page = await browser.newPage({viewport:{width:390,height:900}});
  for (const lang of ['', 'en/']) {
    const root = '/dm/' + lang;
    await page.goto(origin + root);
    const nav = page.locator('.dct-main-nav');
    await expect(nav).toBeHidden();
    await page.locator('.dct-menu-toggle').click();
    await expect(nav).toBeVisible();
    const industriesMenu = nav.locator('details').first();
    await industriesMenu.locator('summary').press('Enter');
    await expect(industriesMenu.locator('a')).toHaveCount(9);
    await page.keyboard.press('Escape');
    await expect(industriesMenu).not.toHaveAttribute('open','');
    await page.keyboard.press('Escape');
    await expect(nav).toBeHidden();
    await page.locator('.anchor-bar a[href="#ai-platform"]').click();
    await expect(page.locator('#ai-platform')).toBeVisible();
    await page.locator('#agent-search').fill('A00');
    await expect(page.locator('.agent-item:visible')).toHaveCount(1);
    await page.locator('.dct-menu-toggle').click();
    await industriesMenu.locator('summary').click();
    await nav.locator('a[href$="/industries/"]').click();
    await expect(page.locator('#industry-knowledge .dct-industry-tile')).toHaveCount(8);
    await expect(page.locator('#ecosystem-insights a')).toHaveCount(3);
    await expect(page.locator('#industry-research a[href*="/insights/"][href$="/"]')).toHaveCount(8);
    await page.locator('a[href="#benchmarks"]').click();
    await expect(page.locator('#benchmarks tbody tr')).toHaveCount(6);
    await expect(page.locator('#benchmarks')).toContainText('WeWork / German Accelerator');
  }
  await page.close();
});

test('merged opportunity filters, attributed submission and authenticated administration',async()=>{
  const page = await browser.newPage({viewport:{width:390,height:900}});
  await page.goto(origin+'/dm/en/partners/#opportunities');
  const filters = page.locator('#opportunity-filters');
  await expect(page.locator('[data-opportunity][aria-pressed]')).toHaveCount(0);
  await filters.locator('select[name=industry]').selectOption('aidc');
  await expect(page.locator('#opportunity-count')).toHaveText('2 opportunities');
  await filters.locator('select[name=partner]').selectOption('manufacturer');
  await expect(page.locator('#opportunity-count')).toHaveText('1 opportunity');
  await page.locator('#AIDC-01 a').click();
  await expect(page.locator('#application-opportunity')).toHaveText('Proposed opportunity: AIDC-01');
  await expect(page.locator('#application-form [type=submit]')).toHaveText('Submit application');
  for (const name of ['organization','region','contact','email','products','advantages','support','goal']) {
    await page.locator(`#field-${name}`).fill(name==='email'?'contact@example.test':'Browser test '+name);
  }
  await page.locator('#field-industry').selectOption({index:1});
  await page.locator('input[name=consent]').check();
  await page.locator('#application-form [type=submit]').click();
  await expect(page.locator('#application-status')).toHaveText(/Application saved\. Reference: DCT-/);
  assert.equal(crm.list()[0].opportunity,'AIDC-01');
  assert.equal((await page.request.get(origin+'/dm/admin/')).status(),401);
  await page.close();
  const admin = await browser.newPage({httpCredentials:{username:'admin',password}});
  await admin.goto(origin+'/dm/admin/');
  await admin.locator('summary').filter({hasText:'Browser test organization'}).click();
  await admin.getByText('Internal note / 内部备注').locator('textarea').fill('Validated in Chromium');
  await admin.locator('#results select').selectOption('Validated');
  await admin.getByRole('button',{name:'Save / 保存'}).click();
  await expect(admin.locator('#notice')).toHaveText('Saved / 已保存');
  assert.equal(crm.list()[0].status,'Validated');
  await admin.close();
});

test('RFQ rejects the entered hard check and the coolant calculator computes independently',async()=>{
  const page = await browser.newPage({viewport:{width:360,height:900}});
  await page.goto(origin+'/dm/en/lab/rfq/');
  await expect(page.locator('#provider-status')).toContainText('Simulation');
  await page.locator('#requirement').fill('Rack must provide 40 kW of capacity.');
  await page.locator('#add-rule').click();
  await page.locator('input[name=label]').fill('Rack power');
  await page.locator('input[name=limit]').fill('40');
  await page.locator('input[name=actual]').fill('39');
  await page.locator('select[name=unit]').selectOption('kW');
  await page.getByRole('button',{name:'Analyze RFQ'}).click();
  await expect(page.locator('#rfq-result')).toContainText('Rejected');
  await page.goto(origin+'/dm/en/industries/aidc/');
  const flow = page.locator('[data-calculator=flow]');
  for (const [name,value] of Object.entries({load:'60',delta:'10',heat:'4',density:'1000'})) {
    await flow.locator(`input[name=${name}]`).fill(value);
  }
  await flow.getByRole('button').click();
  await expect(flow.locator('output')).toHaveText('1.5 kg/s · 90 L/min · 5.4 m³/h');
  await page.close();
});

test('the existing interactive graph can zoom and select a relationship on mobile',async()=>{
  const page = await browser.newPage({viewport:{width:390,height:900}});
  await page.goto(origin+'/dm/en/platform/#arch-6');
  const graph = page.locator('#arch-6');
  await graph.scrollIntoViewIfNeeded();
  await expect(graph.locator('.graph-stage svg')).toBeVisible();
  await graph.getByRole('button',{name:'Zoom into graph'}).click();
  await expect(graph.locator('output')).not.toHaveText('100%');
  await graph.locator('.toggle-list button').first().click();
  await expect(graph.locator('.graph-detail')).not.toBeEmpty();
  await page.close();
});

test('technical and export assessments preserve unknowns and download Markdown',async()=>{
  const page = await browser.newPage({viewport:{width:390,height:900}});
  await page.goto(origin+'/dm/en/lab/technical-assessment/');
  await page.locator('[name=industry]').fill('Data centres');
  await page.locator('[name=market]').fill('Singapore');
  await page.locator('[name=specification]').fill('Application: rack power\nRated power 48 kW');
  await page.getByRole('button',{name:'Generate assessment'}).click();
  await expect(page.locator('#assessment-result')).toContainText('48 kW · Source line 2');
  await expect(page.locator('#assessment-result')).toContainText('Pressure · Unknown');
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button',{name:'Export Markdown'}).click();
  assert.equal((await downloaded).suggestedFilename(),'dct-technical.md');
  await page.goto(origin+'/dm/en/lab/export-readiness/');
  await page.locator('[name=product]').selectOption('3');
  await page.getByRole('button',{name:'Generate assessment'}).click();
  await expect(page.locator('#assessment-result')).toContainText('Rated dimensions: 1/9');
  await expect(page.locator('#assessment-result')).toContainText('Channel readiness · Unknown');
  await page.close();
});

test('the five original AI Lab simulations remain usable',async()=>{
  const page = await browser.newPage({viewport:{width:390,height:900}});
  await page.goto(origin+'/dm/en/lab/');
  async function show(name) {
    const tool = page.locator(`[data-feature="${name}"]`);
    await tool.scrollIntoViewIfNeeded();
    return tool;
  }
  const radar = await show('radar');
  await expect(radar.getByRole('status')).toContainText('simulated opportunities');
  await radar.locator('select[name=industry]').selectOption('aidc');
  await expect(radar.locator('.radar-results')).not.toBeEmpty();

  const assessment = await show('assessment');
  const before = await assessment.locator('#assessment-result').textContent();
  await assessment.locator('select[name=gate-0]').selectOption('fail');
  await expect(assessment.locator('#assessment-result')).not.toHaveText(before);

  const matching = await show('matching');
  await matching.getByRole('button',{name:'Run matching rules'}).click();
  await expect(matching.getByRole('status')).toContainText('Checked 3 sample candidates');

  const decision = await show('decision');
  await expect(decision.locator('#decision-result')).toContainText('human approval required');
  const graph = await show('graph');
  await expect(graph.locator('.graph-stage svg')).toBeVisible();
  await graph.getByRole('button',{name:'Zoom into graph'}).click();
  await expect(graph.locator('output')).not.toHaveText('100%');
  await page.close();
});
