import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { backup } from 'node:sqlite';
import { openCrm, csvRows } from './crm.mjs';
import { createDmServer } from './server.mjs';
import { assessRfq, ruleResult } from './rfq.mjs';
import { partners } from '../../dm/en/assets/partners.mjs';

let dir, crm, server, base;
const origin = 'https://dm.example.test';
const password = 'test-only-private-password';
const admin = { Authorization:'Basic ' + Buffer.from('admin:' + password).toString('base64') };
const writeAdmin = { ...admin, Origin:origin, 'X-DM-Admin':'1' };
const payload = (type, number = 1) => ({
  ...Object.fromEntries(partners.find(partner=>partner.id===type).fields.map(field=>[
    field.id, field.options?.[0] ?? (field.type === 'email' ? `test${number}@example.test` : field.type === 'url' ? 'https://example.test' : 'Example business'),
  ])),
  type, consent:true,
});
function send(path, body, headers = {}, method = 'POST') {
  return fetch(base + path, { method, body:JSON.stringify(body), headers:{'Content-Type':'application/json',...headers} });
}
const publicHeaders = { Origin:origin, 'X-DM-Language':'en' };

before(async () => {
  dir = await mkdtemp(join(tmpdir(),'dm-v2-'));
  crm = openCrm(join(dir,'crm.db'));
  server = createDmServer({ crm, origin, password, env:{}, serveStatic:true, trustProxy:true });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
after(async () => {
  await new Promise(resolve=>server.close(resolve));
  crm.db.close();
  await rm(dir,{recursive:true,force:true});
});

test('bilingual static pages work; backend code and customer data are unavailable to the public', async () => {
  for (const lang of ['', 'en/']) for (const route of ['', 'platform/', 'lab/', 'partners/', 'opportunities/', 'lab/rfq/']) {
    const response = await fetch(base + '/dm/' + lang + route);
    assert.equal(response.status,200);
    assert.match(await response.text(), /hreflang="en"/);
  }
  assert.equal((await fetch(base + '/dm/admin/')).status,401);
  assert.equal((await fetch(base + '/dm/admin/applications')).status,401);
  assert.equal((await fetch(base + '/dm/api/applications')).status,404);
  assert.equal((await fetch(base + '/dm/%2e%2e%2fservices%2fdm-v2%2fserver.mjs')).status,404);
});

test('validates consent and origin, persists distinct IDs, rejects duplicates and supports audited review and backup', async () => {
  const path = '/dm/api/applications';
  assert.equal((await send(path,payload('manufacturer'))).status,403);
  assert.equal((await send(path,{...payload('manufacturer'),consent:false},publicHeaders)).status,422);
  assert.equal((await send(path,{...payload('manufacturer'),fax:'spam'},publicHeaders)).status,422);
  assert.equal((await send(path,{...payload('manufacturer'),products:'x'.repeat(1300)},publicHeaders)).status,422);
  const first = await send(path,{...payload('manufacturer'),opportunity:'AIDC-01'},publicHeaders);
  const second = await send(path,payload('buyer',2),publicHeaders);
  assert.equal(first.status,201);
  assert.equal(second.status,201);
  const {applicationId:id} = await first.json();
  const {applicationId:otherId} = await second.json();
  assert.notEqual(id,otherId);
  assert.equal((await send(path,{...payload('manufacturer'),opportunity:'AIDC-01'},publicHeaders)).status,409);
  const adminPath = '/dm/admin/applications/' + id;
  const phase = { status:'Validated', owner:'CRM reviewer', note:'Fixture reviewed' };
  assert.equal((await send(adminPath,phase,admin,'PATCH')).status,403);
  assert.equal((await send(adminPath,{...phase,status:'Closed'},writeAdmin,'PATCH')).status,409);
  assert.equal((await send(adminPath,phase,writeAdmin,'PATCH')).status,200);
  const history = await (await fetch(base+adminPath,{headers:admin})).json();
  assert.match(history.history[0].detail,/Fixture reviewed/);
  const list = await (await fetch(base+'/dm/admin/applications?type=manufacturer&status=Validated',{headers:admin})).json();
  assert.deepEqual(list.rows.map(row=>row.id),[id]);
  const csv = await fetch(base+'/dm/admin/applications?format=csv',{headers:admin});
  assert.match(await csv.text(), /test1@example.test/);
  assert.match(csvRows([{organization:'=1+1'}]), /'=1\+1/);
  const snapshot = join(dir,'restored.db');
  await backup(crm.db,snapshot);
  const restored = openCrm(snapshot);
  assert.deepEqual(restored.list({type:'manufacturer'}).map(row=>row.id),[id]);
  assert.equal(restored.history(id).length,2);
  restored.db.close();
  assert.equal((await send(adminPath,{},writeAdmin,'DELETE')).status,200);
  assert.equal(crm.history(id).length,0);
  assert.equal(crm.list({type:'manufacturer'}).length,0);
});

test('application submissions are rate limited', async () => {
  for (let i=0;i<12;i++) {
    assert.equal((await send('/dm/api/applications',{}, {...publicHeaders,'X-DM-Client-IP':'192.0.2.1'})).status,422);
  }
  assert.equal((await send('/dm/api/applications',{}, {...publicHeaders,'X-DM-Client-IP':'192.0.2.1'})).status,429);
});

test('RFQ simulation, absent measurements and hard rejection are explicit', async () => {
  const requirement = 'Rack must provide 40 kW and delivery within 12 weeks.';
  const rule = { label:'Rack power', op:'min', limit:40, unit:'kW', actualUnit:'W', actual:39_000 };
  assert.equal(ruleResult(rule),'Fail');
  assert.equal(ruleResult({...rule,actual:40_000}),'Pass');
  assert.equal(ruleResult({...rule,actual:null}),'Unknown');
  const res = await send('/dm/api/rfq',{requirement,language:'en',rules:[rule]},publicHeaders);
  assert.equal(res.status,200);
  const result = await res.json();
  assert.equal(result.mode,'Simulation');
  assert.equal(result.decision,'Rejected');
  assert.deepEqual(result.report.mandatory,[requirement]);
});

test('provider adapter validates output, requires consent, and cannot override hard rejection', async () => {
  const env = {DM_AI_PROVIDER:'openai',DM_OPENAI_MODEL:'test-model',OPENAI_API_KEY:'fixture'};
  const body = {requirement:'Industrial rack power must be 48 kW.',rules:[{label:'power',op:'min',limit:48,actual:40,unit:'kW'}]};
  await assert.rejects(assessRfq(body,env),{status:422});
  const simulated = await assessRfq(body,{});
  const fetcher = async (url, request) => {
    assert.equal(url,'https://api.openai.com/v1/chat/completions');
    assert.equal(JSON.parse(request.body).response_format.type,'json_schema');
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(simulated.report)}}]});
  };
  const real = await assessRfq({...body,providerConsent:true},env,fetcher);
  assert.equal(real.mode,'OpenAI');
  assert.equal(real.decision,'Rejected');
  const fallback = await assessRfq({...body,providerConsent:true},env,async ()=>Response.json({bad:true}));
  assert.equal(fallback.mode,'Simulation');
  assert.equal(fallback.fallback,true);
});

test('Dify workflow output uses the same validated report contract and refuses insecure origins', async () => {
  const body = {requirement:'Inspection must run at a stable line speed.',providerConsent:true};
  const template = await assessRfq(body,{});
  const env = {DM_AI_PROVIDER:'dify',DM_DIFY_ORIGIN:'https://workflow.example.test',DIFY_API_KEY:'fixture'};
  const response = await assessRfq(body,env,async (url,request)=>{
    assert.equal(url.href,'https://workflow.example.test/v1/workflows/run');
    assert.equal(request.headers.Authorization,'Bearer fixture');
    assert.deepEqual(JSON.parse(request.body).inputs,{requirement:body.requirement,language:'zh'});
    return Response.json({data:{status:'succeeded',outputs:{report:template.report}}});
  });
  assert.equal(response.mode,'Dify');
  const fallback = await assessRfq(body,{...env,DM_DIFY_ORIGIN:'http://workflow.example.test'},async()=>assert.fail('Insecure origin reached'));
  assert.equal(fallback.mode,'Simulation');
  assert.equal(fallback.fallback,true);
});
