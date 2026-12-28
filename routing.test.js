const {test} = require('node:test');
const assert = require('node:assert/strict');
const {route,events} = require('./routing');
const a = events[0];
const one = changes => route([{...a,...changes}]).rows[0];
test('replay is idempotent and changed payloads go to review', () => {
  const {rows,load} = route([a,a,{...a,region:'East'}]);
  assert.deepEqual(rows.map(r => r.state),['Assigned','Replay','Review']);
  assert.equal(load.Ivy,1);
});
test('normalized duplicates preserve the first owner across territories', () => {
  const {rows} = route([a,{...a,id:'B',region:'East',email:' JUNE@EXAMPLE.INVALID '}]);
  assert.equal(rows[1].state,'Duplicate');
  assert.equal(rows[1].agent,'Ivy');
});
test('consent comes before matching, even for an existing contact', () => {
  const r = route([a,{...a,id:'B',consent:false}]).rows[1];
  assert.equal(r.state,'Held');
  assert.equal(r.agent,null);
  assert.equal(one({consent:'yes'}).state,'Held');
});
test('reject malformed addresses and missing ids', () => {
  for (const email of [null,'a@@b.test','a@','a b@example.test']) assert.equal(one({email}).state,'Rejected');
  assert.equal(one({id:''}).state,'Rejected');
});
test('rotation and capacity are scoped by territory', () => {
  const r=route(events);
  assert.deepEqual(r.rows.slice(0,3).map(x=>x.agent),['Ivy','Rae','Luca']);
  assert.equal(r.rows[10].reason,'No capacity in territory');
  assert.deepEqual(r.load,{Ivy:2,Luca:2,Rae:1,Finn:0});
});
test('away or cross-territory owners require a decision', () => {
  assert.equal(route([a],{away:['Ivy']}).rows[0].agent,'Luca');
  assert.equal(one({owner:'Finn'}).state,'Review');
  assert.equal(one({region:'Unknown'}).state,'Review');
  assert.ok(route(events,{limit:0}).rows.every(x=>x.state!=='Assigned'));
});
test('least load compensates for explicit ownership', () => {
  const batch=[{...a,owner:'Ivy'},events[2]];
  assert.equal(route(batch,{strategy:'least'}).rows[1].agent,'Luca');
  assert.equal(route(batch).rows[1].agent,'Ivy');
});
test('pure replay across runs', () => assert.deepEqual(route(events),route(events)));
