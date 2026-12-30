import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {DatabaseSync} from 'node:sqlite';
import {createD1Feedback} from '../worker/d1-feedback.js';
import {handleFeedback} from '../worker/feedback-handler.js';
import {createRedisFeedback} from '../worker/redis-feedback.js';
import {vercelFeedback} from '../worker/vercel-feedback.js';
import {feedbackHtml,submitFeedback} from '../dist/feedback-ui.js';
const base='https://thenwhat.test',now=()=>Date.parse('2026-12-30T12:00:00Z'),key='test-only-owner-secret-1234567890';
const good={answer:'yes',comment:'A helpful first step.'};
function post(data=good,override={}){
 const headers={Origin:base,'Sec-Fetch-Site':'same-origin','Content-Type':'application/json',...override.headers};
 return new Request(base+(override.path??'/api/feedback'),{method:'POST',headers,body:typeof data==='string'?data:JSON.stringify(data)});
}
function dbFixture(){
 const db=new DatabaseSync(':memory:');
 for(const f of ['0000_analytics_counts.sql','0001_analytics_budget.sql','0002_feedback.sql'])db.exec(readFileSync(new URL('../drizzle/'+f,import.meta.url),'utf8'));
 const DB={prepare(sql){return {bind(...args){return {run:async()=>db.prepare(sql).run(...args),all:async()=>({results:db.prepare(sql).all(...args)})}}}}};
 return {db,DB};
}
test('feedback form two questions no email; explicit submission and truthful status',async()=>{
 const html=feedbackHtml();assert.match(html,/Did you find what you needed/);assert.match(html,/What could we improve/);assert.doesNotMatch(html,/name="email"|type="email"/);
 let sent=0;
 const ok=await submitFeedback('yes',' A helpful step. ',{fetcher:async(url,init)=>{sent++;assert.equal(url,'/api/feedback');assert.deepEqual(JSON.parse(init.body),{answer:'yes',comment:'A helpful step.'});return {status:201}}});
 assert.equal(sent,1);assert.equal(ok.ok,true);assert.equal((await submitFeedback('yes','',{fetcher:async()=>({status:503})})).ok,false);
 assert.equal((await submitFeedback('partly','x'.repeat(301),{fetcher:async()=>{throw Error('should not send')}})).ok,false);
});
test('D1 persists feedback separately, private report only, no personal fields',async()=>{
 const {db,DB}=dbFixture(),env={DB,ANALYTICS_ADMIN_TOKEN:key};
 assert.equal((await handleFeedback(post(),env,{now})).status,201);
 assert.equal((await handleFeedback(post({answer:'partly',comment:''}),env,{now})).status,201);
 assert.equal(db.prepare('SELECT count(*) as n FROM analytics_counts').get().n,0);
 const endpoint=base+'/api/feedback/report?day=2026-12-30';
 assert.equal((await handleFeedback(new Request(endpoint),env,{now})).status,401);
 assert.equal((await handleFeedback(new Request(endpoint),{DB},{now})).status,404);
 const r=await handleFeedback(new Request(endpoint,{headers:{'X-Thenwhat-Report-Authorization':'Bearer '+key}}),env,{now});assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');
 assert.deepEqual(await r.json(),{day:'2026-12-30',totals:{yes:1,partly:1,no:0},submissions:[{answer:'partly',comment:''},good]});
 db.close();
});
test('feedback rejects malformed, oversized, unapproved fields and cross-origin',async()=>{
 const {db,DB}=dbFixture(),env={DB};
 const invalid=[
  [post({...good,email:'someone@example.test'}),400],[post({...good,goal:'should not transmit'}),400],
  [post({answer:'maybe',comment:''}),400],[post({answer:'yes',comment:'x'.repeat(301)}),400],
  [post('invalid json'),400],[post('x'.repeat(1801)),413],[post(good,{headers:{'Content-Length':'10000'}}),413],
  [post(good,{headers:{Origin:'https://other.test'}}),403],[post(good,{headers:{'Sec-Fetch-Site':'cross-site'}}),403],
  [post(good,{headers:{'Content-Type':'text/plain'}}),415],[post(good,{path:'/api/feedback?email=a'}),400]
 ];
 for(const [req,status] of invalid)assert.equal((await handleFeedback(req,env,{now})).status,status);
 assert.equal(db.prepare('SELECT count(*) n FROM visitor_feedback').get().n,0);
 assert.equal((await handleFeedback(post(),{},{now})).status,503);db.close();
});
test('feedback quotas isolated from analytics and retention prunes expired submissions',async()=>{
 const {db,DB}=dbFixture(),store=createD1Feedback(DB,{limits:{minute:2,day:3}}),env={FEEDBACK_STORE:store};
 db.prepare('INSERT INTO visitor_feedback(day,answer,comment) VALUES (?,?,?)').run('2026-01-01','no','expired');
 const statuses=(await Promise.all(Array.from({length:6},()=>handleFeedback(post(),env,{now})))).map(r=>r.status);
 assert.equal(statuses.filter(x=>x===201).length,2);assert.equal(statuses.filter(x=>x===429).length,4);
 assert.equal((await handleFeedback(post(),env,{now:()=>now()+60000})).status,201);
 assert.equal((await handleFeedback(post(),env,{now:()=>now()+120000})).status,429);
 assert.equal(db.prepare('SELECT count(*) n FROM visitor_feedback').get().n,3);
 assert.equal(db.prepare("SELECT count(*) n FROM analytics_budget WHERE bucket NOT LIKE 'feedback-%'").get().n,0);
 const r=await store.report('2026-12-30',now()+91*86400000);assert.deepEqual(r,[]);db.close();
});
test('report date cannot be arbitrary or expired; no credentials in URL',async()=>{
 const {DB,db}=dbFixture(),env={DB,ANALYTICS_ADMIN_TOKEN:key};
 for(const q of ['?day=2026-01-01','?day=2027-01-01','?day=2026-02-30','?day=2026-12-30&day=2026-12-29','?token=secret'])
  assert.equal((await handleFeedback(new Request(base+'/api/feedback/report'+q,{headers:{'X-Thenwhat-Report-Authorization':'Bearer '+key}}),env,{now})).status,400);
 db.close();
});
test('Redis feedback stores limited separate expiring lists, Vercel fails closed without storage',async()=>{
 let calls=[],count=0;const fetcher=async(url,init)=>{
  const b=JSON.parse(init.body);calls.push(b);
  if(b[0]==='LRANGE')return Response.json({result:[JSON.stringify(good)]});
  assert.equal(b[0],'EVAL');assert.match(b[1],/LPUSH/);assert.match(b[1],/EXPIREAT/);
  return Response.json({result:count++<1?1:0});
 };
 const store=createRedisFeedback({url:'https://redis.example',token:'test-only',fetcher,limits:{minute:1,day:2}});
 assert.equal(await store.record(good,now()),true);assert.equal(await store.record(good,now()),false);
 assert.deepEqual(await store.report('2026-12-30'),[good]);assert.match(calls[0][5],/^thenwhat:feedback:v1:responses:/);
 assert.equal(calls[0][11],Date.parse('2027-03-31T00:00:00Z')/1000);
 const api=vercelFeedback('/api/feedback',{env:{}});assert.equal((await api(post())).status,503);
 const report=vercelFeedback('/api/feedback/report',{env:{}});assert.equal((await report(new Request(base+'/api/feedback/report'))).status,404);
});
