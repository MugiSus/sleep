import test from 'node:test';
import assert from 'node:assert/strict';
import {convertHuawei,validateData,demoData,clock,dateFor} from '../src/lib/sleep.mjs';
test('730 synthetic rows are valid',()=>assert.equal(validateData(demoData()).rows.length,730));
test('noon-to-noon clock and date',()=>{assert.equal(clock(0),'12:00');assert.equal(clock(720),'00:00');assert.equal(clock(1440),'12:00');assert.equal(dateFor('2026-01-01',1),'2025-12-31');});
test('interval crossing noon JST is split across two newest-first days',()=>{
 const a=Date.parse('2026-01-01T11:59:00+09:00'),b=a+120000;
 const {data}=convertHuawei([{type:9,samplePoints:[{startTime:a,endTime:b,key:'PROFESSIONAL_SLEEP_DEEP'}]}]);
 assert.deepEqual(data,{latest:'2026-01-02',rows:[[[0,1,0]],[[1439,1440,0]]]});
});
test('contiguous stages merge and missing days remain empty',()=>{
 const a=Date.parse('2026-01-01T00:00:00+09:00'),d=86400000;
 const points=[a,a+60000,a+2*d].map(startTime=>({startTime,endTime:startTime+60000,key:'PROFESSIONAL_SLEEP_SHALLOW'}));
 assert.deepEqual(convertHuawei([{type:9,samplePoints:points}]).data,{latest:'2026-01-03',rows:[[[720,721,1]],[],[[720,722,1]]]});
});
test('overlapping input is rejected',()=>assert.throws(()=>validateData({latest:'2026-01-01',rows:[[[10,20,0],[15,30,1]]]})));
test('Huawei ZIP import reads stage points, not unrelated files',async()=>{
 const {zipSync,strToU8}=await import('fflate');
 const {importSleep}=await import('../src/lib/import.mjs');
 const a=Date.parse('2026-01-01T00:00:00+09:00');
 const payload=[{type:9,samplePoints:[{startTime:a,endTime:a+60000,key:'PROFESSIONAL_SLEEP_DREAM'}]}];
 const zip=zipSync({'Health detail data & description/record.json':strToU8(JSON.stringify(payload)),'other.txt':strToU8('ignored')});
 assert.deepEqual((await importSleep(new File([zip],'demo.zip'))).data,{latest:'2026-01-01',rows:[[[720,721,2]]]});
});
