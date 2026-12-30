import test from 'node:test';
import assert from 'node:assert/strict';
import {buildMap,mapEdges} from '../dist/map-layout.js';
import {categories,stage,groupsFor} from '../dist/goals.js';
import {planFor,sequenceFor,sanitizeState,comparisonFor,formatPlan} from '../dist/deep-engine.js';
import {blueprints,platforms,regionOptions} from '../dist/depth.js';
import {resources} from '../dist/resources.js';
import {isPublishingGoal,goalGroup} from '../dist/market-status.js';

function checkMap(m){
 const ids=m.nodes.map(n=>n.id);
 assert.equal(ids.length,new Set(ids).size,'unique node identities');
 assert.equal(m.nodes.filter(n=>n.kind==='root').length,1);
 const edges=mapEdges(m);
 assert.equal(edges.length,m.nodes.length-1,'each node connected');
 const byId=new Map(m.nodes.map(n=>[n.id,n]));
 for(const n of m.nodes){assert.ok(n.x>=0&&n.x<=m.width);assert.ok(n.y>=0&&n.y<=m.height);
   let cur=n,seen=new Set();while(cur.parent){assert.ok(!seen.has(cur.id),'acyclic');seen.add(cur.id);cur=byId.get(cur.parent);assert.ok(cur,'valid parent')}
   assert.equal(cur.id,'root');
 }
 for(const e of edges){assert.match(e.d,/^M .+ C /);assert.ok(byId.get(e.to).x>byId.get(e.from).x,'all branches grow to the right')}
}
test('one Explore node initially, then opens a compact ten-category fan',()=>{
 for(const small of [false,true]){
  const closed=buildMap({},small,390);checkMap(closed);assert.equal(closed.nodes.length,1);assert.equal(closed.nodes[0].label,'Explore');assert.equal(mapEdges(closed).length,0);
  const m=buildMap({expanded:true},small,390);checkMap(m);assert.equal(m.nodes.length,11);
  const cats=m.nodes.filter(n=>n.kind==='category');assert.equal(cats.length,10);assert.equal(cats.filter(c=>c.upcoming).length,6);assert.ok(cats.every(n=>n.parent==='root'&&n.x>m.nodes[0].x));
  assert.equal(cats.at(-1).y-cats[0].y,9*(small?35:31));assert.ok(cats.every(n=>n.x===cats[0].x));
  assert.deepEqual([closed.nodes[0].x,closed.nodes[0].y],[m.nodes[0].x,m.nodes[0].y]);
 }
});
test('every goal has a complete, correctly attached deep journey in both layouts',()=>{
 let n=0;const used=new Set();
 for(const category of categories)for(const goal of category.goals){
  const b=blueprints[goal.id];assert.ok(b);assert.equal(b.learn.length,2);assert.ok(b.outcome);assert.ok(b.options.length>=2);
  for(const choice of goal.choices){assert.ok(b.compare[choice.id]);for(const ctx of goal.context?.options||[{id:null}])for(const st of stage.options)for(const region of isPublishingGoal(goal)?regionOptions:[{id:null}])for(const platform of isPublishingGoal(goal)?platforms:[{id:null}])for(const focus of b.options){
   const s={category:category.id,group:category.available?goalGroup(goal):null,goal:goal.id,stage:st.id,ready:'yes',choice:choice.id,context:ctx.id,region:region.id,platform:platform.id,focus:focus.id},p=planFor(s);
   assert.ok(p,JSON.stringify(s));assert.ok(p.steps.length>=8);assert.equal(p.learn.length,2);assert.ok(p.groups.at(-1).items.length);assert.equal(sanitizeState(s).focus,focus.id);
   for(const item of p.items){assert.ok(resources[item.id]);assert.match(item.url,/^https:\/\//);assert.ok(item.action&&item.cost&&item.caveat&&item.checked);used.add(item.id)}
   for(const small of [false,true]){
    const m=buildMap(s,small,390);checkMap(m);
    let parent='category:'+category.id;
    for(const row of sequenceFor(s)){const selected=m.nodes.find(x=>x.kind===row.key&&x.selected);assert.ok(selected,row.key);assert.equal(selected.parent,parent);parent=selected.id;}
    assert.ok(m.nodes.filter(x=>['resource','roadmap','library'].includes(x.kind)).every(x=>x.parent===parent));n++;
   }
  }}
 }
 console.log('Verified full desktop/compact layouts:',n,'Unique resources used:',used.size);assert.equal(used.size,Object.keys(resources).length);
});
test('partial paths open only their next decision, including the optional learning gate',()=>{
 const s={category:'creator'};let m=buildMap(s);checkMap(m);assert.equal(m.nodes.filter(n=>n.kind==='group').length,groupsFor(categories.find(c=>c.id==='creator')).length);assert.equal(m.nodes.filter(n=>n.kind==='goal').length,0);assert.equal(m.nodes.filter(n=>n.kind==='choice').length,0);
 m=buildMap({...s,group:'Video & social platforms'});checkMap(m);assert.equal(m.nodes.filter(n=>n.kind==='goal').length,6);
 m=buildMap({...s,goal:'shorts',stage:'new'});checkMap(m);assert.equal(m.nodes.filter(n=>n.kind==='learning').length,2);assert.equal(m.nodes.filter(n=>n.kind==='choice').length,0);
 m=buildMap({...s,goal:'shorts',stage:'new',ready:'yes',choice:'faceless'});checkMap(m);assert.equal(m.nodes.filter(n=>n.kind==='context').length,2);assert.equal(m.nodes.filter(n=>n.kind==='region').length,0);
});
test('platform comparison and localized financial choices',()=>{
 const s={category:'creator',goal:'fashion-creator',stage:'new',ready:'yes',choice:'style',region:'india',platform:'youtube',focus:'ideas'};
 const a=planFor(s);assert.ok(a);assert.match(formatPlan(a),/Gumroad/i);assert.equal(comparisonFor(s,'platform').rows.length,4);
 const other=planFor({...s,platform:'instagram'});assert.notDeepEqual(a.items.map(r=>r.id),other.items.map(r=>r.id));
 const f={category:'finance',goal:'budget',stage:'new',ready:'yes',focus:'worksheet',choice:'india'};
 assert.notDeepEqual(planFor(f).groups.at(-1).items,planFor({...f,choice:'us'}).groups.at(-1).items);
});
test('expanding a branch does not move its node or any sibling',()=>{
 for(const small of [false,true]){
  let a=buildMap({expanded:true},small,390),b=buildMap({category:'creator'},small,390),c=buildMap({category:'creator',goal:'shorts'},small,390);
  for(const old of a.nodes){const now=b.nodes.find(n=>n.id===old.id);assert.equal(now.x,old.x);assert.equal(now.y,old.y)}
  for(const old of b.nodes){const now=c.nodes.find(n=>n.id===old.id);assert.equal(now.x,old.x);assert.equal(now.y,old.y)}
 }
});
