import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {guideData} from '../scripts/guide-data.mjs';
import {guidePathForPlan,resourceGuidePath} from '../dist/guide-links.js';
import {suggestRoute} from '../dist/dashboard-engine.js';
import {categories} from '../dist/goals.js';
import {localPublisherVisuals} from '../dist/preview-policy.js';
test('bundle Worker serves every declared browser asset and protects analytics report',async()=>{
 execFileSync(process.execPath,['scripts/build-worker.mjs'],{stdio:'pipe'});
 const worker=(await import('../dist/server/index.js')).default;
 const root=await worker.fetch(new Request('https://test.example/'),{});assert.equal(root.status,200);assert.match(await root.text(),/thenwhat\./);
 for(const p of ['app.js','styles.css','goals.js','launch-catalog.js','preview.js','telemetry-client.js',...(localPublisherVisuals?['previews/fashionfilm.jpg','previews/site-try-0.webp']:[]),'guide-links.js']){
 const r=await worker.fetch(new Request('https://test.example/'+p),{});assert.equal(r.status,200,p);assert.ok((await r.arrayBuffer()).byteLength>0,p);
 }
 const info=guideData();assert.equal(Object.keys(info.tool).length,42);assert.equal(Object.keys(info.roadmap).length,1100);
 for(const id of Object.keys(info.tool)){
  const r=await worker.fetch(new Request('https://test.example'+resourceGuidePath(id,true)),{});assert.equal(r.status,200,id);assert.equal(r.headers.get('content-type'),'application/pdf');assert.match(r.headers.get('content-disposition'),/^attachment; filename="thenwhat-/);const pdf=await r.text();assert.ok(pdf.startsWith('%PDF-'));assert.match(pdf,/thenwhat\./);
 }
 for(const key of Object.keys(info.roadmap)){
  const r=await worker.fetch(new Request('https://test.example/guides/roadmap/'+encodeURIComponent(key)+'.pdf',{method:'HEAD'}),{});assert.equal(r.status,200,key);assert.match(r.headers.get('content-disposition'),/^inline/);assert.ok(Number(r.headers.get('content-length'))>1000);
 }
 for(const c of categories.filter(c=>c.available))for(const g of c.goals){
  const p=suggestRoute(c.id,g.id,g.label,{}).plan;const r=await worker.fetch(new Request('https://test.example'+guidePathForPlan(p),{method:'HEAD'}),{});assert.equal(r.status,200,g.id);
 }
 assert.equal((await worker.fetch(new Request('https://test.example/guides/roadmap/private-goal-text.pdf'),{})).status,404);
 assert.equal((await worker.fetch(new Request('https://test.example/guides/tool/try-0.pdf',{method:'POST'}),{})).status,405);
 assert.equal((await worker.fetch(new Request('https://test.example/guides/Tool/try-0.pdf'),{})).status,200);
 assert.equal((await worker.fetch(new Request('https://test.example/guides/tool/%ZZ.pdf'),{})).status,404);
 assert.equal((await worker.fetch(new Request('https://test.example/guides/Tool/unknown.pdf'),{})).status,404);
 assert.equal((await worker.fetch(new Request('https://test.example/feedback-inbox.html'),{})).status,200);
 assert.equal((await worker.fetch(new Request('https://test.example/api/feedback/report'),{})).status,404);
 assert.equal((await worker.fetch(new Request('https://test.example/api/feedback',{method:'POST',headers:{Origin:'https://test.example','Content-Type':'application/json'},body:JSON.stringify({answer:'yes',comment:''})}),{})).status,503);
 const protectedReport=await worker.fetch(new Request('https://test.example/api/telemetry/report'),{});
 assert.equal(protectedReport.status,404);assert.equal((await worker.fetch(new Request('https://test.example/worker/telemetry-handler.js'),{})).status,404);
});
