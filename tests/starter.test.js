import test from 'node:test';import assert from 'node:assert/strict';import {readFile,access} from 'node:fs/promises';
import {resources} from '../dist/resources.js';
import {localPublisherVisuals} from '../dist/preview-policy.js';import {starterResources,startupByGoal} from '../dist/starter-catalog.js';
import {categories} from '../dist/goals.js';import {starterItemsFor,planFor} from '../dist/deep-engine.js';import {suggestRoute,rankResources,resourceKind} from '../dist/dashboard-engine.js';
import {resourcePreviewHtml,playerSrc} from '../dist/preview.js';import {resourceGuide,roadmapGuide} from '../dist/guide-pdf.js';
test('ready-to-use browser resources are mapped explicitly and technical alternatives sort later for beginners',()=>{
 const active=categories.filter(c=>c.available).flatMap(c=>c.goals);assert.equal(Object.keys(startupByGoal).length,active.length);
 const rows=Object.values(starterResources),tools=rows.filter(r=>r.kind==='browser');assert.equal(tools.length,42);
 for(const r of tools){assert.ok(r.url.startsWith('https://'));assert.equal(r.steps.length,3);assert.ok(r.caveat&&r.source)}
 const route=suggestRoute('creator','fr-graphic-designer','freelance graphic designer portfolio',{experience:'new',device:'phone'});assert.ok(route.plan.tryNow.some(r=>r.id==='try-0'));assert.ok(route.plan.tryNow.some(r=>r.id==='try-1'));assert.notEqual(rankResources(route.plan.tryNow,{device:'phone'})[0].device,'desktop');
 const ranked=rankResources([resources.krita,resources['try-0']],{experience:'new'});assert.equal(ranked[0].title,resources['try-0'].title);
 assert.ok(route.plan.items.some(r=>resourceKind(r)==='install'),'technical alternatives intentionally retained');
 const f=suggestRoute('creator','shorts','faceless shorts on instagram',{device:'phone'}).plan;assert.ok(!f.tryNow.some(r=>r.id==='try-35'));assert.ok(!f.videos.some(r=>r.platform==='youtube'));
});
test('all exact added video previews have actual local thumbnails and no iframe before a deliberate click',async()=>{
 const videos=Object.entries(starterResources).filter(([_,r])=>r.kind==='video');assert.equal(videos.length,43);
 for(const [id,r] of videos){assert.equal(r.embed,true);assert.match(r.videoId,/^[\w-]{11}$/);const html=resourcePreviewHtml(id);assert.match(html,/data-play-video/);if(localPublisherVisuals)assert.match(html,/src="previews\/yt-/);else assert.doesNotMatch(html,/src="previews\//);assert.doesNotMatch(html,/<iframe/);assert.equal(playerSrc(r.videoId).startsWith('https://www.youtube-nocookie.com/embed/'),true);if(localPublisherVisuals)await access(new URL('../dist/'+r.previewLocal,import.meta.url))}
 const toolHover=resourcePreviewHtml('try-0','',true);assert.match(toolHover,/data-play-video="tmeOOL58KLM"/);assert.match(toolHover,/data-preview-tab="website"/);assert.match(toolHover,/data-preview-tab="tutorial"/);if(localPublisherVisuals)assert.match(toolHover,/previews\/site-try-0.webp/);else assert.match(toolHover,/resource overview/);assert.equal(playerSrc('bad<script>'),null);assert.match(await readFile(new URL('../dist/index.html',import.meta.url),'utf8'),/frame-src https:\/\/www.youtube-nocookie.com;/);
});
test('locally generated thenwhat PDF contains actionable text, source links and valid xref',()=>{
 const r=resources['try-0'];const pdf=new TextDecoder().decode(resourceGuide({...r,tutorialLinks:r.tutorialIds.map(id=>resources[id])}));assert.match(pdf,/^%PDF-1.4/);assert.match(pdf,/thenwhat\./);assert.match(pdf,/Choose a one-page portfolio template/);assert.match(pdf,/\/URI \(https:\/\/www.canva.com\/create\/portfolios\//);assert.match(pdf,/\/URI \(https:\/\/www.youtube.com\/watch\?v=/);assert.match(pdf,/Made by thenwhat/);const x=Number(pdf.match(/startxref\n(\d+)/)[1]);assert.equal(pdf.slice(x,x+4),'xref');
 for(const c of categories.filter(c=>c.available))for(const g of c.goals){const p=suggestRoute(c.id,g.id,g.label,{}).plan;const bytes=roadmapGuide(p);assert.ok(bytes.length>1000)}
});
