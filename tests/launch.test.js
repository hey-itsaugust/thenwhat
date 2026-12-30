import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {createD1Analytics} from '../worker/d1-analytics.js';
import {createRedisAnalytics} from '../worker/redis-analytics.js';
import {handleTelemetry} from '../worker/telemetry-handler.js';
import {vercelTelemetry} from '../worker/vercel-telemetry.js';
import guide from '../api/guide.js';
import {guideData} from '../scripts/guide-data.mjs';
import {localPublisherVisuals} from '../dist/preview-policy.js';
const date=s=>Date.parse(s+'T12:00:00Z');
const base='https://thenwhat.test';
const entry={cohort:'2026-12-30',event:'task_done',area:''};
const headers={Origin:base,'Sec-Fetch-Site':'same-origin','Content-Type':'application/json'};
const req=()=>new Request(base+'/api/telemetry',{method:'POST',headers,body:JSON.stringify({event:entry.event,cohort:entry.cohort})});
test('D1 persistent budgets reject floods atomically and prune old cohorts without identity data',async()=>{
 const db=new DatabaseSync(':memory:');
 for(const f of ['0000_analytics_counts.sql','0001_analytics_budget.sql'])db.exec(readFileSync(new URL('../drizzle/'+f,import.meta.url),'utf8'));
 const adapter={prepare(sql){return{bind(...args){return{run:async()=>db.prepare(sql).run(...args),all:async()=>({results:db.prepare(sql).all(...args)})}}}}};
 const store=createD1Analytics(adapter,{limits:{minute:3,day:4}}),env={ANALYTICS_STORE:store};
 db.prepare('INSERT INTO analytics_counts VALUES (?,?,?,?)').run('2026-01-01','cohort_start','',55);
 const t=date('2026-12-30');
 const statuses=(await Promise.all(Array.from({length:8},()=>handleTelemetry(req(),env,{now:()=>t})))).map(x=>x.status);
 assert.equal(statuses.filter(x=>x===204).length,3);assert.equal(statuses.filter(x=>x===429).length,5);
 assert.equal((await handleTelemetry(req(),env,{now:()=>t+60000})).status,204);
 assert.equal((await handleTelemetry(req(),env,{now:()=>t+120000})).status,429);
 assert.deepEqual((await store.report(t)).map(x=>({...x})),[{cohort_date:entry.cohort,event:'task_done',area:'',count:4}]);
 assert.equal(db.prepare("SELECT count(*) n FROM analytics_counts WHERE cohort_date='2026-01-01'").get().n,0);
 assert.ok(db.prepare('SELECT bucket FROM analytics_budget').all().every(r=>/^(minute|day):\d+$/.test(r.bucket)));
 await store.report(t+91*86400000);assert.equal(db.prepare('SELECT count(*) n FROM analytics_counts').get().n,0);
 db.close();
});
test('Vercel PDF route accepts all curated URLs, inline/attachment and malformed paths',async()=>{
 const data=guideData(),keys=Object.keys(data.roadmap);
 for(const kind of ['tool','roadmap'])for(const id of Object.keys(data[kind])){
   const r=await guide.fetch(new Request(base+'/api/guide?kind='+kind+'&filename='+encodeURIComponent(id)+'.pdf',{method:'HEAD'}));
   assert.equal(r.status,200,id);assert.equal(r.headers.get('content-type'),'application/pdf');
 }
 const r=await guide.fetch(new Request(base+'/api/guide?kind=Tool&filename=try-0.pdf&download=1'));
 assert.equal(r.status,200);assert.match(r.headers.get('content-disposition'),/^attachment/);assert.match(await r.text(),/^%PDF-/);
 for(const url of ['?kind=unknown&filename=try-0.pdf','?kind=tool&filename=..%2Fprivate.pdf','?kind=tool&filename=not-found.pdf'])assert.equal((await guide.fetch(new Request(base+'/api/guide'+url))).status,404);
 assert.equal((await guide.fetch(new Request(base+'/api/guide?kind=tool&filename=try-0.pdf',{method:'POST'}))).status,405);
 assert.ok(keys.length===1100);
});
test('Vercel analytics unavailable without configured store and report remains protected',async()=>{
 const handler=vercelTelemetry('/api/telemetry',{env:{}});const today=new Date().toISOString().slice(0,10);assert.equal((await handler(new Request(base+'/api/telemetry',{method:'POST',headers,body:JSON.stringify({event:'cohort_start',cohort:today})}))).status,503);
 const report=vercelTelemetry('/api/telemetry/report',{env:{}});assert.equal((await report(new Request(base+'/api/telemetry/report'))).status,404);
 const guarded=vercelTelemetry('/api/telemetry/report',{env:{ANALYTICS_ADMIN_TOKEN:'long-test-token-only-12345678'}});assert.equal((await guarded(new Request(base+'/api/telemetry/report'))).status,401);
});
test('Redis adapter uses atomic capped counter, expirations and bounded cohort reporting',async()=>{
 const t=date('2026-12-30'),calls=[];let count=0;
 const fetcher=async(url,init)=>{
   let body=JSON.parse(init.body);calls.push({url,body,headers:init.headers});
   if(url.endsWith('/pipeline'))return Response.json(body.map(a=>({result:a[1].endsWith(entry.cohort)?['task_done|','2','bad|goal','4']:[]})));
   assert.equal(body[0],'EVAL');assert.match(body[1],/EXPIREAT/);assert.match(body[1],/HINCRBY/);assert.match(body[1],/if m>=/);
   return Response.json({result:count++<2?1:0});
 };
 const store=createRedisAnalytics({url:'https://redis.example',token:'test-only',fetcher,limits:{minute:2,day:4}});
 assert.equal(await store.record(entry,t),true);assert.equal(await store.record(entry,t),true);assert.equal(await store.record(entry,t),false);
 const v=calls[0].body;assert.deepEqual(v.slice(6,8),[2,4]);assert.equal(v[10],'task_done|');assert.equal(v[11],Date.parse('2027-03-31T00:00:00Z')/1000);
 assert.deepEqual(await store.report(t),[{cohort_date:entry.cohort,event:'task_done',area:'',count:2}]);assert.equal(calls.at(-1).body.length,91);
 assert.equal(createRedisAnalytics({}),null);
});
test('public source policy never redistributes third-party files',()=>{
 if(localPublisherVisuals)return;
 assert.equal(existsSync(new URL('../dist/previews/',import.meta.url)),false);
 const manifest=JSON.parse(readFileSync(new URL('../.openai/hosting.json',import.meta.url),'utf8'));
 assert.equal(manifest.project_id,undefined);
});
