import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from '../../dm/assets/calculations.mjs';

const result = (key,values) => calculate(key,values).map(([value])=>value);
test('AIDC engineering equations match independent reference examples',()=>{
  assert.deepEqual(result('flow',{load:60,delta:10,heat:4,density:1000}),[1.5,90,5.4]);
  assert.deepEqual(result('cdu',{load:200,coverage:75,margin:20,rating:100}),[180,2,3,200,300]);
  assert.deepEqual(result('rack',{servers:10,power:4,usage:75}),[30,30,40]);
  assert.deepEqual(result('ups',{load:36,minutes:15,efficiency:90,discharge:50}),[20]);
  assert.equal(result('cdu',{load:200,coverage:100,margin:10,rating:220})[1],1);
  assert.deepEqual(result('pue',{power:100,pue:1.25,hours:8000}),[800000,1000000,200000]);
  assert.deepEqual(result('savings',{baseline:1200,optimized:800,tariff:0.25,cost:300}),[400,100,3]);
});
test('machine vision formulas match independent reference examples',()=>{
  assert.deepEqual(result('fov',{width:200,pixels:2000,target:0.5}),[0.1,5]);
  assert.deepEqual(result('line',{speed:1,pitch:0.25}),[4000]);
  assert.deepEqual(result('throughput',{cycle:100,stations:2,availability:50}),[600]);
});
test('zero load, zero or negative savings, missing values and invalid ratios',()=>{
  assert.deepEqual(result('cdu',{load:0,coverage:75,margin:20,rating:100}),[0,0,0,0,0]);
  assert.deepEqual(result('savings',{baseline:10,optimized:20,tariff:1,cost:1}),[-10,-10,null]);
  assert.deepEqual(result('savings',{baseline:10,optimized:10,tariff:1,cost:0}),[0,0,null]);
  assert.throws(()=>calculate('flow',{load:1,delta:0,heat:4,density:1000}),RangeError);
  assert.throws(()=>calculate('pue',{power:1,pue:0.9,hours:8760}),RangeError);
  assert.throws(()=>calculate('fov',{width:200,pixels:2.5,target:0.5}),RangeError);
  assert.throws(()=>calculate('line',{pitch:0.1}),RangeError);
});
