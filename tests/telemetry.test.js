import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {createTelemetry,createTrafficAnalytics} from '../dist/telemetry-client.js';
import {handleTelemetry} from '../worker/telemetry-handler.js';

function memoryStorage() {
  const data = new Map();
  return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),
    removeItem:key=>data.delete(key),dump:()=>[...data.values()]};
}
const date = (dateString) => Date.parse(dateString+'T12:00:00Z');
function browser(start='2026-12-30', options={}) {
  let time=date(start);
  const messages=[],storage=options.storage??memoryStorage(),nav=options.navigator??{};
  const telemetry = createTelemetry({storage,navigator:nav,now:()=>time,
    fetch:async(url,init)=>{
      messages.push({url,init,data:JSON.parse(init.body)});
      return {status:options.status??204};
    }});
  return {telemetry,messages,storage,nav,setDay:s=>{time=date(s)}};
}

test('opt-in and opt-out: no prior or retroactive network events, no identity or arbitrary metadata', async()=>{
  const {telemetry,messages,storage}=browser();
  assert.equal(telemetry.getConsent(),'unset');
  await telemetry.event('task_done');
  await telemetry.event('journey_started');
  await telemetry.checkReturn();
  assert.equal(messages.length,0);
  assert.equal(await telemetry.setConsent(true),true);
  assert.equal(telemetry.isCollecting(),true);
  assert.equal(messages.length,1);
  assert.deepEqual(messages[0].data,{event:'cohort_start',cohort:'2026-12-30'});
  assert.equal(messages[0].url,'/api/telemetry');
  assert.equal(messages[0].init.referrerPolicy,'no-referrer');
  await telemetry.event('journey_started','my private goal');
  await telemetry.event('upcoming_interest','not-a-permitted-category');
  await telemetry.event('my search terms');
  assert.equal(messages.length,1);
  await telemetry.event('journey_started');
  await telemetry.event('journey_started');
  await telemetry.event('task_done');
  await telemetry.event('task_done');
  await telemetry.event('stuck');
  await telemetry.event('upcoming_interest','gaming');
  await telemetry.event('upcoming_interest','gaming');
  assert.equal(messages.filter(m=>m.data.event==='journey_started').length,1);
  assert.equal(messages.filter(m=>m.data.event==='first_task_done').length,1);
  assert.equal(messages.filter(m=>m.data.event==='task_done').length,2);
  assert.equal(messages.filter(m=>m.data.event==='upcoming_interest').length,1);
  assert.ok(messages.every(m=>Object.keys(m.data).sort().join(',')===
    (m.data.event==='upcoming_interest'?'area,cohort,event':'cohort,event')));
  const n=messages.length;
  assert.equal(await telemetry.setConsent(false),false);
  assert.equal(telemetry.getConsent(),'disabled');
  assert.equal(telemetry.isCollecting(),false);
  assert.match(storage.dump().join(''),/"cohort":null/);
  await telemetry.event('task_done');await telemetry.checkReturn();
  assert.equal(messages.length,n);
});

test('cohort retention across refresh is deduped by UTC day, including day 1 and within 7',async()=>{
  const prior=browser();
  await prior.telemetry.setConsent(true);
  await prior.telemetry.checkReturn();
  prior.setDay('2026-12-31');
  await Promise.all([prior.telemetry.checkReturn(),prior.telemetry.checkReturn()]);
  assert.equal(prior.messages.filter(m=>m.data.event==='returned_d1').length,1);
  assert.equal(prior.messages.filter(m=>m.data.event==='returned_within7').length,1);
  const again=browser('2027-01-01',{storage:prior.storage});
  await again.telemetry.checkReturn();
  assert.equal(again.telemetry.getConsent(),'enabled');
  assert.equal(again.messages.length,0);
  const day2=browser('2026-12-30');await day2.telemetry.setConsent(true);
  day2.setDay('2027-01-01');await day2.telemetry.checkReturn();
  assert.equal(day2.messages.filter(m=>m.data.event==='returned_d1').length,0);
  assert.equal(day2.messages.filter(m=>m.data.event==='returned_within7').length,1);
  const late=browser('2026-12-30');await late.telemetry.setConsent(true);
  late.setDay('2027-01-07');await late.telemetry.checkReturn();
  assert.equal(late.messages.length,1);
});

test('global privacy control and blocked browser persistence always prevent transmission',async()=>{
  const g=browser('2026-12-30',{navigator:{globalPrivacyControl:true}});
  assert.equal(await g.telemetry.setConsent(true),false);
  await g.telemetry.event('task_done');assert.equal(g.messages.length,0);
  const changing=browser();await changing.telemetry.setConsent(true);
  changing.nav.globalPrivacyControl=true;
  await changing.telemetry.event('stuck');assert.equal(changing.messages.length,1);
  assert.equal(changing.telemetry.getConsent(),'disabled');
  const blocked=browser('2026-12-30',{storage:{getItem(){throw Error()},setItem(){throw Error()}}});
  assert.equal(await blocked.telemetry.setConsent(true),false);
  await blocked.telemetry.event('task_done');assert.equal(blocked.messages.length,0);
});

test('unacknowledged cohort never retries or emits numerator events',async()=>{
  const failed=browser('2026-12-30',{status:503});
  await failed.telemetry.setConsent(true);
  await failed.telemetry.setConsent(true);await failed.telemetry.event('task_done');
  failed.setDay('2026-12-31');await failed.telemetry.checkReturn();
  assert.equal(failed.telemetry.isCollecting(),false);
  assert.equal(failed.messages.length,1);
});

function dbFixture(){
 const db=new DatabaseSync(':memory:');
 for(const file of ['0000_analytics_counts.sql','0001_analytics_budget.sql'])db.exec(fs.readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8'));
 const DB={prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {
   run(){stmt.run(...args);return {success:true}},
   all(){return {results:stmt.all(...args).map(r=>({...r}))}}
 }}}}};
 return {db,DB};
}
const ORIGIN='https://thenwhat.test';
function request(body,override={}){
 const headers={'Origin':ORIGIN,'Content-Type':'application/json',...override.headers};
 return new Request(ORIGIN+(override.path??'/api/telemetry'),{
   method:override.method??'POST',headers,
   ...(override.method==='GET'?{}:{body:typeof body==='string'?body:JSON.stringify(body)})
 });
}
const now=()=>date('2026-12-31');

test('server inserts and increments only validated SQL aggregate rows',async()=>{
 const {db,DB}=dbFixture(),env={DB};
 const first={event:'cohort_start',cohort:'2026-12-31'};
 const task={event:'task_done',cohort:'2026-12-30'};
 assert.equal((await handleTelemetry(request(first),env,{now})).status,204);
 assert.equal((await handleTelemetry(request(task),env,{now})).status,204);
 assert.equal((await handleTelemetry(request(task),env,{now})).status,204);
 assert.equal((await handleTelemetry(request({event:'returned_d1',cohort:'2026-12-30'}),env,{now})).status,204);
 assert.equal((await handleTelemetry(request({event:'returned_within7',cohort:'2026-12-30'}),env,{now})).status,204);
 assert.equal((await handleTelemetry(request({event:'upcoming_interest',cohort:'2026-12-30',area:'gaming'}),env,{now})).status,204);
 const rows=db.prepare('SELECT * FROM analytics_counts ORDER BY event').all().map(r=>({...r}));
 assert.equal(rows.length,5);
 assert.deepEqual(rows.find(r=>r.event==='task_done'),{cohort_date:'2026-12-30',event:'task_done',area:'',count:2});
 assert.deepEqual(rows.find(r=>r.event==='upcoming_interest'),{cohort_date:'2026-12-30',event:'upcoming_interest',area:'gaming',count:1});
 db.close();
});

test('server rejects cross-origin, missing origin, malformed, oversize, GPC and unapproved fields/dates',async()=>{
 const {DB,db}=dbFixture(),env={DB};
 const good={event:'task_done',cohort:'2026-12-30'};
 const cases=[
   [request(good,{headers:{Origin:'https://third-party.test'}}),403],
   [new Request(ORIGIN+'/api/telemetry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(good)}),403],
   [request(good,{headers:{'Sec-Fetch-Site':'cross-site'}}),403],
   [request(good,{headers:{'Sec-GPC':'1'}}),403],
   [request(good,{headers:{'Content-Type':'text/plain'}}),415],
   [request(good,{path:'/api/telemetry?goal=private'}),400],
   [request({...good,goal:'private content'}),400],
   [request({...good,event:'a private goal'}),400],
   [request({...good,area:'gaming'}),400],
   [request({event:'upcoming_interest',cohort:'2026-12-30',area:'ai'}),400],
   [request({...good,cohort:'2026-13-01'}),400],
   [request({...good,cohort:'2027-01-01'}),400],
   [request({...good,cohort:'2026-01-01'}),400],
   [request({event:'cohort_start',cohort:'2026-12-30'}),400],
   [request({event:'returned_d1',cohort:'2026-12-29'}),400],
   [request({event:'returned_within7',cohort:'2026-12-23'}),400],
   [request('{broken'),400],
   [request('x'.repeat(385)),413],
   [request(good,{headers:{'Content-Length':'10000'}}),413],
 ];
 for(const [req,status] of cases) assert.equal((await handleTelemetry(req,env,{now})).status,status,req.url);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM analytics_counts').get().n,0);
 db.close();
});

test('report is absent by default, requires owner secret and exposes only aggregate rows',async()=>{
 const {DB,db}=dbFixture();
 const token='a-test-only-long-owner-secret-42';
 const endpoint=ORIGIN+'/api/telemetry/report';
 assert.equal((await handleTelemetry(new Request(endpoint),{DB},{now})).status,404);
 assert.equal((await handleTelemetry(new Request(endpoint),{DB,ANALYTICS_ADMIN_TOKEN:token},{now})).status,401);
 assert.equal((await handleTelemetry(new Request(endpoint,{headers:{'Authorization':'Bearer incorrect'}}),{DB,ANALYTICS_ADMIN_TOKEN:token},{now})).status,401);
 await handleTelemetry(request({event:'cohort_start',cohort:'2026-12-31'}),{DB},{now});
 const response=await handleTelemetry(new Request(endpoint,{headers:{'Authorization':'Bearer '+token}}),{DB,ANALYTICS_ADMIN_TOKEN:token},{now});
 assert.equal(response.status,200);assert.equal(response.headers.get('Cache-Control'),'no-store');
 const report=await response.json();assert.deepEqual(report.rows,[{cohort_date:'2026-12-31',event:'cohort_start',area:'',count:1}]);
 assert.equal(await handleTelemetry(new Request(ORIGIN+'/'),{DB},{now}),null);
 db.close();
});

test('opt-out stops outgoing events even if local persistence fails mid-session',async()=>{
  const data=memoryStorage();let blocked=false;
  const storage={getItem:key=>data.getItem(key),setItem(key,val){if(blocked)throw Error();data.setItem(key,val)},removeItem(){throw Error()}};
  const v=browser('2026-12-30',{storage});
  await v.telemetry.setConsent(true);
  blocked=true;
  await v.telemetry.setConsent(false);
  await v.telemetry.event('stuck');await v.telemetry.event('task_done');
  assert.equal(v.telemetry.getConsent(),'disabled');
  assert.equal(v.telemetry.isCollecting(),false);
  assert.equal(v.messages.length,1);
});

test('client cannot accidentally be configured to send to another origin',()=>{
  const storage=memoryStorage();
  for(const endpoint of ['//other.example/a','https://other.example/a','api/telemetry','/api/telemetry?q=private'])
    assert.throws(()=>createTelemetry({storage,endpoint}),/same-origin/);
});

// Sites dispatch reserves Authorization; app-specific authentication must also work.
test('owner report accepts separately named bearer header, still fails without secret',async()=>{
 const token='test-only-secret-that-is-long-enough';
 const env={ANALYTICS_ADMIN_TOKEN:token,ANALYTICS_STORE:{report:async()=>[]}};
 const good=await handleTelemetry(new Request('https://test.example/api/telemetry/report',{headers:{'X-Thenwhat-Report-Authorization':'Bearer '+token}}),env);assert.equal(good.status,200);
 const bad=await handleTelemetry(new Request('https://test.example/api/telemetry/report',{headers:{'X-Thenwhat-Report-Authorization':'Bearer wrong'}}),env);assert.equal(bad.status,401);
});

test('visitor analytics is separate, fail-closed, opt-in only and redacts the page URL',()=>{
  const storage=memoryStorage(),nav={},scripts=[],win={};
  const loc={origin:'https://thenwhat-five.vercel.app',protocol:'https:',hostname:'thenwhat-five.vercel.app'};
  const doc={createElement:()=>({remove(){}}),head:{appendChild:s=>scripts.push(s)}};
  const traffic=createTrafficAnalytics({storage,navigator:nav,window:win,document:doc,location:loc});
  storage.setItem('thenwhat.analytics.v1',JSON.stringify({consent:'enabled',cohort:'2026-12-30',registered:true,flags:{}}));
  traffic.start();assert.equal(scripts.length,0);assert.equal(traffic.getConsent(),'unset');
  assert.equal(traffic.setConsent(true),true);assert.equal(scripts.length,1);
  assert.equal(scripts[0].src,'/_vercel/insights/script.js');assert.equal(win.vaq[0][0],'beforeSend');
  const guard=win.vaq[0][1];
  assert.equal(guard({type:'pageview',url:loc.origin+'/?private=1#x'}).url,loc.origin+'/');
  assert.equal(guard({type:'pageview',url:loc.origin+'/feedback-inbox.html'}),null);
  assert.equal(guard({type:'event',url:loc.origin+'/'}),null);
  assert.equal(guard({type:'pageview',url:'https://example.com/'}),null);
  traffic.start();assert.equal(scripts.length,1);
  storage.setItem('thenwhat.traffic-analytics.v1','disabled');
  assert.equal(guard({type:'pageview',url:loc.origin+'/'}),null);
  traffic.setConsent(true);nav.globalPrivacyControl=true;
  assert.equal(guard({type:'pageview',url:loc.origin+'/'}),null);
  nav.globalPrivacyControl=false;traffic.setConsent(false);
  assert.equal(guard({type:'pageview',url:loc.origin+'/'}),null);
});
test('visitor analytics blocks unavailable storage and non-production hosts',()=>{
  const loc={origin:'https://thenwhat-five.vercel.app',protocol:'https:',hostname:'thenwhat-five.vercel.app'};
  const doc={createElement:()=>{throw Error('Unexpected script load')},head:{}};
  const storage={getItem:()=>null,setItem:()=>{throw Error('blocked')}};
  const traffic=createTrafficAnalytics({storage,window:{},document:doc,location:loc});
  assert.equal(traffic.setConsent(true),false);assert.equal(traffic.start(),false);
  const preview=createTrafficAnalytics({storage:memoryStorage(),window:{},document:doc,
    location:{origin:'https://preview.vercel.app',protocol:'https:',hostname:'preview.vercel.app'}});
  assert.equal(preview.setConsent(true),false);assert.equal(preview.start(),false);
});
