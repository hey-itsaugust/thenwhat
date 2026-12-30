import test from 'node:test';import assert from 'node:assert/strict';
import {categories} from '../dist/goals.js';
import {planFor} from '../dist/deep-engine.js';
import {searchIntent,sanitizePrefs,suggestRoute,nextTask,nextRelated,rankResources,safeHistory,upcomingSearch} from '../dist/dashboard-engine.js';
import {dashboardHtml} from '../dist/dashboard-ui.js';
test('natural language finds curated goals rather than inventing results',()=>{
 assert.equal(searchIntent('I want to earn online without showing my face using my phone')[0].goal.id,'shorts');
 assert.ok(['learn-ai','ai6-literacy'].includes(searchIntent('learn AI from scratch')[0].goal.id));assert.equal(searchIntent('secure my smartphone')[0].goal.id,'sec6-mobile-security');
 assert.equal(searchIntent('make a basic budget').length,0);assert.equal(upcomingSearch('make a basic budget')[0].id,'finance');assert.equal(searchIntent('build an app without coding')[0].goal.id,'ai6-no-code-app');assert.equal(searchIntent('become a freelance graphic designer')[0].goal.id,'fr-graphic-designer');
 assert.equal(searchIntent('qwxzvvpl unemployment xyzzy').length,0);
});
test('the exact requested creator journey gets one immediate useful step',()=>{
 const q='I want to earn online without showing my face using my phone';
 const suggested=suggestRoute('creator','shorts',q,{country:'india',time:'30',budget:'free'});
 const s=suggested.state,p=suggested.plan;assert.equal(s.choice,'faceless');assert.equal(s.context,'phone');assert.equal(s.region,'india');assert.equal(s.platform,'youtube');assert.equal(s.focus,'ideas');
 const task=nextTask(p,[],{time:'30'});assert.equal(task.text,'Write three questions your audience actually has.');assert.equal(task.minutes,30);
 assert.notEqual(nextTask(p,[task.index],{}).index,task.index);
 assert.equal(nextTask(p,p.steps.map((_,i)=>i),{}),null);assert.ok(planFor(nextRelated(p).state));
});
test('preferences change actual paths and resource priority',()=>{
 const a=suggestRoute('creator','shorts','make videos',{country:'india'}),b=suggestRoute('creator','shorts','make videos',{country:'us'});
 assert.equal(a.state.region,'india');assert.equal(b.state.region,'us');
 const phone=suggestRoute('creator','shorts','make videos',{device:'phone'}),desktop=suggestRoute('creator','shorts','make videos',{device:'desktop',experience:'existing'});
 assert.equal(phone.state.context,'phone');assert.equal(desktop.state.stage,'existing');assert.notDeepEqual(phone.plan.items,desktop.plan.items);
 assert.equal(suggestRoute('education','math','math',{format:'read'}).state.focus,'textbook');
 assert.equal(suggestRoute('robotics','electronics','electronics',{budget:'free'}),null);
 const items=[{type:'video',cost:'Paid',name:'A'},{type:'official guide',cost:'Free',name:'B'}];
 assert.equal(rankResources(items,{budget:'free',format:'read'})[0].name,'B');
 assert.equal(rankResources(items,{budget:'flexible',format:'watch'})[0].name,'A');
});
test('every curated goal has a valid shortcut, both new and experienced',()=>{
 for(const c of categories.filter(x=>x.available))for(const g of c.goals)for(const experience of ['new','existing']){
  const s=suggestRoute(c.id,g.id,g.label,{experience,country:'india',device:'phone',budget:'free',time:'15'});
  assert.ok(s?.plan,c.id+'/'+g.id);let completed=[];
  while(completed.length<s.plan.steps.length){const t=nextTask(s.plan,completed,{time:'15'});assert.ok(t&&!completed.includes(t.index));completed.push(t.index)}
  assert.equal(nextTask(s.plan,completed),null);
 }
});
test('dashboard renders real empty state, user input is escaped, and history is validated',()=>{
 const prefs=sanitizePrefs({country:'<script>',time:'-999'});assert.equal(prefs.country,'other');assert.equal(prefs.time,'30');
 assert.equal(safeHistory([{kind:'bad',at:'2020',goal:'x',text:'y'}]).length,0);
 const base={current:null,saved:[],history:[],bookmarks:[],prefs,query:'<script>alert(1)</script>',started:false,stuck:false,partial:false,legacy:[]};
 const html=dashboardHtml(base);assert.match(html,/No saved journeys yet/);assert.ok(!html.includes('<script>'));assert.match(html,/&lt;script&gt;/);
});
test('graphic designer is a genuine portfolio workflow, not a generic social post path',()=>{
 const s=suggestRoute('creator','fr-graphic-designer','freelance graphic designer portfolio',{budget:'free',experience:'new',country:'india'});
 assert.ok(s?.plan);assert.equal(s.state.focus,'portfolio');assert.equal(s.state.platform,null);
 const p=s.plan;assert.ok(p.items.some(r=>/canva\.com\/templates\//.test(r.url)&&/Customize free template/.test(r.cost)));
 assert.ok(p.items.some(r=>/gumroad\.com\/l\//.test(r.url)&&/\$0\+/.test(r.cost)));
 assert.match(nextTask(p,[],{}).text,/brief/i);assert.equal(nextRelated(p).state.goal,'fr-find-clients');
});

test('regional preferences select relevant career route without changing safety intent',()=>{assert.equal(suggestRoute('education','ed6-career-direction','career shift',{country:'india'}).state.choice,'india');assert.equal(suggestRoute('education','ed6-career-direction','career shift',{country:'us'}).state.choice,'us');assert.equal(suggestRoute('education','ed6-career-direction','career shift',{country:'other'}).state.choice,'general');});
