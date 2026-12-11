import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateGrowth, scenarios } from '../../dm/assets/gga-model.mjs';
import { createDmServer } from '../../services/dm-v2/server.mjs';

test('GGA growth model keeps project costs, splits, gross profit and contribution reconciled', () => {
  const value = calculateGrowth({...scenarios.base,china:40,global:60});
  assert.equal(value.qualified,140);
  assert.equal(value.paid,21);
  assert.equal(value.service,189000);
  assert.equal(value.revenue,239000);
  assert.equal(value.directCosts,62000);
  assert.equal(value.gross,177000);
  assert.equal(value.contribution,135000);
  assert.equal(value.breakEven,6);
  assert.equal(value.parties.reduce((total,party)=>total+party.contribution,0),value.contribution);
  assert.equal(value.parties[0].projectGross,7200);
  assert.equal(value.recurring.at(-1),value.service);
  assert.deepEqual(value.sensitivity.map(point=>point.contribution),[72000,135000,198000]);
});

test('GGA growth model rejects excessive allocation and handles absence of paying clients', () => {
  assert.throws(()=>calculateGrowth({...scenarios.base,china:60,global:60}), /allocation/);
  assert.throws(()=>calculateGrowth({...scenarios.base,china:0,global:100,companies:-1}), /companies/);
  const value = calculateGrowth({...scenarios.base,china:0,global:100,companies:0,fee:0});
  assert.equal(value.customerGross,null);
  assert.equal(value.breakEven,null);
  assert.equal(value.contribution,-54000);
});

test('GGA previews require the designated operator and isolate private sample rows', async t => {
  const shenzhen = 'fixture-only-shenzhen-preview';
  const dct = 'fixture-only-international-preview';
  const server = createDmServer({origin:'http://127.0.0.1',env:{GGA_SHENZHEN_PASSWORD:shenzhen,GGA_DCT_PASSWORD:dct}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const source = 'http://127.0.0.1:' + server.address().port;
  const creds = (user, key) => ({Authorization:'Basic '+Buffer.from(user+':'+key).toString('base64')});
  for (const language of ['', 'en/']) {
    const china = source + '/dm/' + language + 'portal/shenzhen/';
    const global = source + '/dm/' + language + 'portal/dct/';
    assert.equal((await fetch(china)).status,401);
    assert.equal((await fetch(global,{headers:creds('shenzhen',shenzhen)})).status,401);
    const response = await fetch(china,{headers:creds('shenzhen',shenzhen)});
    assert.equal(response.status,200);
    assert.match(response.headers.get('Cache-Control'), /no-store/);
    const chinaBody = await response.text();
    assert.match(chinaBody,/S-ZH-01/);
    assert.match(chinaBody,/S-JOINT-01/);
    assert.doesNotMatch(chinaBody,/S-SG-01/);
    const globalBody = await (await fetch(global,{headers:creds('dct',dct)})).text();
    assert.match(globalBody,/S-SG-01/);
    assert.match(globalBody,/S-JOINT-01/);
    assert.doesNotMatch(globalBody,/S-ZH-01/);
  }
});
