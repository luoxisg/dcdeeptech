import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dimensions, exportReadiness, technicalProfile } from '../../dm/assets/assessments.mjs';

test('technical assessment links parameter candidates to original lines and preserves missing fields',()=>{
  const profile = technicalProfile('Supply temperature: 28 °C\nRated power 48 kW\nIEC 62368-1 pending review');
  assert.deepEqual(profile.find(row=>row.field==='power').evidence,[{value:'48 kW',line:2,context:'Rated power 48 kW'}]);
  assert.equal(profile.find(row=>row.field==='pressure').status,'Unknown');
  assert.equal(profile.find(row=>row.field==='certification').evidence[0].value,'IEC 62368-1');
});
test('export readiness reports score coverage and ranks unverified capabilities first',()=>{
  const values = Object.fromEntries(dimensions.map(([key])=>[key,null]));
  assert.equal(exportReadiness(values).score,null);
  assert.equal(exportReadiness(values).coverage,0);
  const result=exportReadiness({...values,product:3,sales:1});
  assert.equal(result.score,67);
  assert.equal(result.coverage,2);
  assert.equal(result.priorities.at(-1).id,'sales');
});
