import test from 'node:test';
import assert from 'node:assert/strict';
import {categories,totalGoals,launchGoalCount,stage} from '../dist/goals.js';
import {resources} from '../dist/resources.js';
import {planFor,findGoal,searchGoals,journeyKey,sanitizeSaved,formatPlan} from '../dist/engine.js';
test('ten categories, seventy launch journeys and retained prior research, stable unique IDs',()=>{
 assert.equal(categories.length,10);assert.equal(totalGoals,82);assert.equal(launchGoalCount,70);assert.equal(categories.filter(c=>c.available).length,4);
 assert.equal(new Set(categories.map(c=>c.id)).size,10);
 for(const c of categories){assert.ok(c.goals.length>=2);assert.equal(new Set(c.goals.map(g=>g.id)).size,c.goals.length);for(const g of c.goals){assert.ok(g.question);assert.ok(g.choices.length>=2);assert.equal(new Set(g.choices.map(o=>o.id)).size,g.choices.length)}}
});
test('every valid answer combination returns truthful resource data and usable checklist',()=>{
 let count=0;const used=new Set();
 for(const c of categories)for(const g of c.goals)for(const ch of g.choices)for(const cx of (g.context?.options||[{id:null}]))for(const st of stage.options){
  const p=planFor({category:c.id,goal:g.id,choice:ch.id,context:cx.id,stage:st.id});
  assert.ok(p,c.id+'/'+g.id+'/'+ch.id+'/'+cx.id+'/'+st.id);assert.ok(p.why);assert.ok(p.items.length);assert.ok(p.steps.length>=3);
  const expected=ch.variants?.[cx.id]?.items||ch.items;
  assert.deepEqual(p.items.map(x=>x.id),expected.map(x=>x.id));
  for(const r of p.items){assert.ok(resources[r.id]);assert.match(r.url,/^https:\/\//);assert.ok(r.action && r.cost && r.caveat && r.checked && r.verification);used.add(r.id)}
  count++;
 }
 console.log('Valid combinations:',count,'Unique recommended resources:',used.size);assert.ok(count>=80);
});
test('faceless phone vs desktop changes resources, and experience changes checklist',()=>{
 const s={category:'creator',goal:'shorts',choice:'faceless',context:'phone',stage:'new'};
 const phone=planFor(s),desktop=planFor({...s,context:'desktop'}),experienced=planFor({...s,stage:'existing'});
 assert.deepEqual(phone.items.map(r=>r.id),['ytregions','ytcreate']);assert.deepEqual(desktop.items.map(r=>r.id),['obs','kdenlive']);assert.notDeepEqual(phone.steps,experienced.steps);
 assert.equal(phone.context.label,'Phone only');
});
test('finance region selection changes official resource and has caution',()=>{
 const s={category:'finance',goal:'budget',choice:'india',stage:'new'};
 assert.equal(planFor(s).items[0].id,'rbi');assert.equal(planFor({...s,choice:'us'}).items[0].id,'cfpb');assert.match(planFor(s).notice,/Educational resources/);
});
test('health and dating guidance bounded and no false diagnosis',()=>{
 for (const id of ['health','finance'])for(const g of categories.find(c=>c.id===id).goals)assert.ok(g.notice);
 assert.ok(categories.find(c=>c.id==='social').goals.find(g=>g.id==='safe-dating').notice)
});
test('matching search and unknown query',()=>{
 assert.ok(searchGoals('faceless').some(x=>x.goal.id==='shorts'));assert.ok(searchGoals('budget').some(x=>x.goal.id==='budget'));assert.equal(searchGoals('xyzzy-non-existing-theme').length,0);
});
test('reject incomplete/unknown states and filter corrupted saved entries',()=>{
 assert.equal(planFor({category:'bad'}),null);
 const state={category:'creator',goal:'shorts',choice:'faceless',context:'desktop',stage:'new'};
 assert.equal(planFor({...state,context:'missing'}),null);assert.equal(planFor({...state,stage:'wrong'}),null);
 const saved=sanitizeSaved([{state,completed:[0,0,1,99,-1,'2']},{state:{category:'bad'}}]);
 assert.equal(saved.length,1);assert.deepEqual(saved[0].completed,[0,1]);assert.equal(journeyKey(saved[0].state),journeyKey(state));
});
test('roadmap export contains source URLs, checklist and honest cautions',()=>{
 const p=planFor({category:'finance',goal:'invest',choice:'us',stage:'existing'}),txt=formatPlan(p,[0]);
 assert.match(txt,/\[x\]/);assert.match(txt,/investor\.gov/);assert.match(txt,/No recommendation/);assert.match(txt,/Source checked/);
});
