import test from 'node:test';
import assert from 'node:assert/strict';
import {quickFootprint,detailedFootprint,totalOf,contributionSchema,baselineSchema,experimentSchema,storeSchema,emptyStore,fundingBudget,duplicateContribution,gardenStage,daySchema} from '../lib/canopy.ts';
const quick={home:'average',mobility:'average',flights:'average',food:'average',consumption:'average'};
const contribution=(v={})=>contributionSchema.parse({id:'test',organisation:'Atmosfair',amount:30,date:'2026-09-11',quantifiedKg:null,status:'Self-reported',...v});
const experiment={id:'test',actionId:'commute',title:'Replace car journeys',target:2,unit:'journeys',direction:'at-least',due:'2026-09-20',started:'2026-09-11',measurement:null,note:'',status:'active'};
test('quick estimate has reproducible six categories',()=>{const c=quickFootprint(quick);assert.equal(c.length,6);assert.ok(Math.abs(totalOf(c)-10.3)<1e-10);assert.throws(()=>quickFootprint({...quick,home:'invented'}));});
test('detailed household energy is shared but personal travel is not',()=>{
  const v={people:2,electricityKwh:2000,heating:'gas',heatingKwh:10000,carKm:1000,carType:'petrol',transitKm:1000,shortFlights:1,longFlights:0,diet:'mixed',monthlySpend:100};
  const c=detailedFootprint(v);assert.ok(Math.abs(c[0].tonnes-1.604)<1e-10);assert.equal(c[1].tonnes,.233);assert.equal(c[2].tonnes,.45);assert.equal(c[4].tonnes,.984);
  assert.throws(()=>detailedFootprint({...v,people:0}));assert.throws(()=>detailedFootprint({...v,shortFlights:1.5}));assert.throws(()=>detailedFootprint({...v,carKm:Infinity}));
});
test('funding is year scoped and never changes emissions',()=>{assert.deepEqual(fundingBudget(10,[contribution(),contribution({id:'old',date:'2025-12-31',amount:300})],2026),{one:300,two:600,fundedKg:1000,remaining:270});assert.equal(fundingBudget(1,[contribution({amount:600})],2026).remaining,0);});
test('only published-rate provider gets a quantity and saved rates survive',()=>{assert.equal(contribution().quantifiedKg,1000);assert.equal(contribution({rateEuroPerTonne:60}).quantifiedKg,500);assert.equal(contribution({organisation:'Greenpeace',quantifiedKg:999}).quantifiedKg,null);});
test('receipts and registry links never imply provider verification',()=>{
  assert.equal(contribution({status:'Evidence attached',certificateName:'old.pdf'}).status,'Filename only');
  assert.equal(contribution({receipt:{name:'test.pdf',data:'data:application/pdf;base64,JVBERg=='}}).status,'Receipt saved');
  assert.equal(contribution({registryUrl:'https://registry.example/retirement/1'}).status,'Retirement reference');
  assert.throws(()=>contribution({status:'Verified'}));assert.throws(()=>contribution({registryUrl:'javascript:alert(1)'}));assert.throws(()=>contribution({registryUrl:'https://private:secret@example.org'}));
});
test('duplicate reference is detected without guessing equal payments are duplicates',()=>{const c=contribution({reference:'ABC-1'});assert.equal(duplicateContribution([c],contribution({reference:' abc-1 '})),true);assert.equal(duplicateContribution([c],contribution()),false);});
test('completion requires measured success and evidence',()=>{
  assert.equal(experimentSchema.safeParse(experiment).success,true);const complete={...experiment,status:'completed',completedAt:'2026-09-12'};
  assert.equal(experimentSchema.safeParse(complete).success,false);
  assert.equal(experimentSchema.safeParse({...complete,measurement:1,note:'My diary confirms one journey.'}).success,false);
  assert.equal(experimentSchema.safeParse({...complete,measurement:2,note:'My diary confirms two journeys.'}).success,true);
  assert.equal(experimentSchema.safeParse({...complete,direction:'at-most',measurement:1,note:'My diary confirms one journey.'}).success,true);
  assert.equal(experimentSchema.safeParse({...experiment,due:'2026-09-01'}).success,false);
});
test('garden advances only for completed experiments',()=>{assert.deepEqual(gardenStage([experiment]),{count:0,stage:0});assert.deepEqual(gardenStage([{...experiment,status:'completed'}]),{count:1,stage:1});assert.deepEqual(gardenStage(Array.from({length:5},()=>({...experiment,status:'completed'}))),{count:5,stage:2});});
test('backup roundtrip preserves records and rejects invalid data',()=>{
  const data={...emptyStore(),contributions:[contribution()]};assert.deepEqual(storeSchema.parse(JSON.parse(JSON.stringify(data))),data);
  assert.equal(storeSchema.safeParse({...data,version:99}).success,false);assert.equal(storeSchema.safeParse({...data,contributions:[contribution(),contribution()]}).success,false);
  assert.equal(storeSchema.safeParse({...data,contributions:[{...contribution(),amount:-1}]}).success,false);
  assert.equal(baselineSchema.safeParse({total:999,categories:quickFootprint(quick),mode:'Quick',savedAt:new Date().toISOString()}).success,false);
});
test('dates must exist in calendar',()=>{assert.equal(daySchema.safeParse('2026-02-30').success,false);assert.equal(daySchema.safeParse('2024-02-29').success,true);});
