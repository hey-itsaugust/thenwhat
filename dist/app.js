import {localPublisherVisuals} from './preview-policy.js';
import {feedbackHtml,submitFeedback} from './feedback-ui.js';
import {categories,stage,launchGoalCount} from './goals.js';
import {findGoal,findChoice} from './engine.js';
import {fields,empty,sanitizeState,planFor,journeyKey,sanitizeSaved,legacySaved,formatPlan,learningFor,comparisonFor,catalogForGoal} from './deep-engine.js';
import {blueprints,platforms,regionOptions} from './depth.js';
import {buildMap,mapEdges} from './map-layout.js';
import {isAvailableMarket,goalGroup,marketDescriptions} from './market-status.js';
import {resourcePreviewHtml,installPreviews,videoPreviewHtml,videoIdFor} from './preview.js';
import {guidePathForPlan,resourceGuidePath} from './guide-links.js';
import {resourceKind} from './dashboard-engine.js';
import {createTelemetry,createTrafficAnalytics} from './telemetry-client.js';
import {resources} from './resources.js';
import {sanitizePrefs,searchIntent,suggestRoute,rankResources,nextTask,nextRelated,alternateRoute,safeHistory} from './dashboard-engine.js';
import {dashboardHtml,taskView,stuckView,telemetrySettings} from './dashboard-ui.js';

const viewport=document.getElementById('viewport'),world=document.getElementById('world'),detail=document.getElementById('detail'),detailContent=document.getElementById('detail-content'),modal=document.getElementById('modal'),toast=document.getElementById('toast');
const SAVED='nextmove.saved.v3',SESSION='nextmove.map.session.v3',OLD_SESSION='nextmove.map.session.v2',PREFS='thenwhat.prefs.v1',HISTORY='thenwhat.history.v1',BOOKMARKS='thenwhat.bookmarks.v1';
const analytics=createTelemetry(),traffic=createTrafficAnalytics();
const dashboard=document.getElementById('dashboard'),main=document.getElementById('main'),dashboardBtn=document.getElementById('dashboard-btn');
const read=(storage,key,fallback)=>{try{return JSON.parse(storage.getItem(key))??fallback}catch{return fallback}};
const write=(storage,key,value)=>{try{storage.setItem(key,JSON.stringify(value));return true}catch{return false}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let saved=sanitizeSaved(read(localStorage,SAVED,[]));
let legacy=legacySaved(read(localStorage,'nextmove.saved.v1',[]));
let state=empty(),layout,visibleNodes=new Set(),camera={x:0,y:0,scale:1},openDetail=null,toastTimer;
const old=read(sessionStorage,OLD_SESSION,read(sessionStorage,'nextmove.session.v1',null));
const previous=read(sessionStorage,SESSION,old?{...old,ready:old.stage?'yes':null,completed:[]}:null);
state=sanitizeState(previous);let expanded=!!(previous?.expanded||state.category);
function persist(){write(sessionStorage,SESSION,{...state,expanded})}
function syncSaved(){}
function message(text){toast.textContent=text;toast.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('visible'),3000)}
function transform(){
 if(!layout)return;
 const w=viewport.clientWidth,h=viewport.clientHeight;
 camera.x=Math.min(w-50,Math.max(50-layout.width*camera.scale,camera.x));
 camera.y=Math.min(h-50,Math.max(50-layout.height*camera.scale,camera.y));
 world.style.transform='translate('+camera.x+'px,'+camera.y+'px) scale('+camera.scale+')';
 document.getElementById('zoom-value').textContent=Math.round(camera.scale*100)+'%';
 const root=layout.nodes[0],rx=camera.x+root.x*camera.scale,ry=camera.y+root.y*camera.scale;
 document.getElementById('explore-anchor').hidden=!layout.expanded||(rx-80*camera.scale>=0&&rx<=w-10&&ry>=24&&ry<=h-24);
}
function focusActive(){
 const w=viewport.clientWidth,h=viewport.clientHeight,baseWidth=layout.nodes[0].x+(layout.compact?layout.labelWidth+80:layout.labelWidth+135);
 // Do not shrink the entire route just because it grows wider. Keep text
 // readable and pan to the newest decision, leaving earlier branches reachable.
 camera.scale=Math.min(1,(w-10)/baseWidth,(h-24)/Math.min(layout.height,400));
 const activeRight=(layout.activeX+layout.labelWidth+25)*camera.scale;
 camera.x=Math.min(10,w-activeRight-10);
 if(!layout.expanded)camera.x=10;
 const target=h*.47-layout.activeY*camera.scale;
 camera.y=layout.height*camera.scale<=h-18?Math.max(8,(h-layout.height*camera.scale)*.5):Math.min(15,target);
 transform();
}
function fit(){
 const w=viewport.clientWidth,h=viewport.clientHeight;
 camera.scale=Math.max(.08,Math.min(1,(w-16)/layout.width,(h-30)/layout.height));
 camera.x=9;camera.y=(h-layout.height*camera.scale)/2;transform();
}
function zoomAt(factor,x=viewport.clientWidth/2,y=viewport.clientHeight/2){
 const target=Math.max(.08,Math.min(2.4,camera.scale*factor)),ratio=target/camera.scale;
 camera.x=x-(x-camera.x)*ratio;camera.y=y-(y-camera.y)*ratio;camera.scale=target;transform()
}
function routeText(){
 const {category,goal,choice}=findChoice(state.category,state.goal,state.choice);
 const ctx=goal?.context?.options.find(o=>o.id===state.context);
 const st=stage.options.find(o=>o.id===state.stage);
 const parts=[category?.label,state.group,goal?.label,st?.label,choice?.label,ctx?.label,regionOptions.find(r=>r.id===state.region)?.label,platforms.find(r=>r.id===state.platform)?.label,blueprints[state.goal]?.options.find(r=>r.id===state.focus)?.label].filter(Boolean);
 document.getElementById('breadcrumb').innerHTML=parts.length?parts.slice(0,-1).map(esc).join('  /  ')+(parts.length>1?'  /  ':'')+'<strong>'+esc(parts.at(-1))+'</strong>':'';
 document.getElementById('back-btn').disabled=!expanded;
 document.getElementById('hint').textContent=planFor(state)?'Open a resource or action roadmap. Drag to pan.':state.category?'Select a branch to continue. Click an earlier branch to change it.':expanded?'Select one of the ten branches.':'Tap Explore to begin.';
}
function render({recenter=true}={}){
 previewController?.hide();
 if(!dashboard.hidden){persist();return}
 const compact=viewport.clientWidth<720;layout=buildMap({...state,expanded},compact,viewport.clientWidth);
 world.style.width=layout.width+'px';world.style.height=layout.height+'px';world.style.setProperty('--node-label-width',layout.labelWidth+'px');
 const edges=mapEdges(layout).map(e=>'<path pathLength="1" data-edge="'+esc(e.id)+'" d="'+esc(e.d)+'" class="edge '+(e.selected?'active ':e.dim?'dim ':'')+(layout.nodes.find(n=>n.id===e.id)?.end?'end ':'')+(!visibleNodes.has(e.id)?'fresh-edge':'')+'"/>').join('');
 const qs=layout.questions.map(q=>'<div class="question-label" style="left:'+q.x+'px;top:'+q.y+'px">'+esc(q.text)+(q.compare?' <button class="compare-trigger" data-compare="'+esc(q.compare)+'">Compare options</button>':'')+'</div>').join('');
 const nodes=layout.nodes.map(n=>'<button type="button" class="node '+esc(n.align)+' '+(n.kind==='root'?'root ':'')+(n.selected?'selected ':'')+(n.dim?'dim ':'')+(n.end?'end ':'')+(n.upcoming?'upcoming ':'')+(!visibleNodes.has(n.id)?'fresh-node':'')+'" data-node="'+esc(n.id)+'" '+(['learning','resource'].includes(n.kind)?'data-preview="'+esc(n.value)+'" ':'')+'style="left:'+n.x+'px;top:'+n.y+'px" aria-label="'+esc(n.label)+(n.upcoming?', coming soon':'')+'" '+(n.kind==='root'?'aria-expanded="'+expanded+'"':!n.end?'aria-pressed="'+n.selected+'"':'')+' title="'+esc(n.detail)+'"><span class="dot" aria-hidden="true"></span><span class="label">'+esc(n.label)+(n.upcoming?'<span class="coming-label">Coming soon</span>':'')+'</span></button>').join('');
 world.innerHTML='<svg class="edges" aria-hidden="true" viewBox="0 0 '+layout.width+' '+layout.height+'">'+edges+'</svg>'+qs+nodes;
 visibleNodes=new Set(layout.nodes.map(n=>n.id));routeText();syncSaved();persist();
 if(recenter)focusActive();else transform();
}
function removeAfter(key){const i=fields.indexOf(key);for(const f of fields.slice(i+1))state[f]=null;state.completed=[]}
function select(node){
 if(node.kind==='root'){toggleExplore();return}
 if(node.kind==='category'&&!isAvailableMarket(node.value)){openComingSoon(node.value);return}
 if(['resource','roadmap','library','learning'].includes(node.kind)){openDrawer(node.value);return}
 closeDetail();
 if(state[node.kind]===node.value){state[node.kind]=null;removeAfter(node.kind)}
 else{state[node.kind]=node.value;removeAfter(node.kind)}
 state=sanitizeState(state);
 const existing=saved.find(x=>journeyKey(x.state)===journeyKey(state));if(existing)state.completed=[...existing.completed];
 taskStarted=false;stuck=false;render();
}
function toggleExplore(){closeDetail();state=empty();expanded=!expanded;taskStarted=false;stuck=false;render()}
function collapse(){
 const f=[...fields].reverse().find(k=>state[k]!=null);
 if(!f){if(expanded)toggleExplore();return}closeDetail();state[f]=null;removeAfter(f);render();
}
function closeDetail(){detail.hidden=true;detailContent.innerHTML='';openDetail=null;previewController?.hide()}
function openComingSoon(categoryId){
 const c=categories.find(c=>c.id===categoryId);if(!c||c.available)return;
 void analytics.event('upcoming_interest',categoryId);
 showDetail('coming:'+categoryId,'<p class="eyebrow">In development</p><h2>'+esc(c.label)+'</h2><p>'+esc(marketDescriptions[categoryId]||c.description)+'</p><p>We’re taking extra time to research useful, reliable journeys for this area. It’s coming soon.</p><p class="source-text">Explore one of our four developed markets in the meantime.</p>');
}

const link=r=>'<a data-preview="'+esc(r.id)+'" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">'+esc(r.name)+' — '+esc(r.title)+'</a>';
const pdfLink=(url,label,style='res-secondary')=>'<a class="'+style+'" href="'+esc(url)+'"'+(url.endsWith('?download=1')?' download':' target="_blank" rel="noopener noreferrer"')+'>'+esc(label)+'</a>';
const pdfNote='<p class="res-meta">View opens the PDF in your browser. Download saves it to Downloads (Ctrl + J on Windows). If blocked in an embedded view, use View PDF and its download button.</p>';
const resourceButton=(r,label='Open tool',style='res-primary')=>'<a class="'+style+'" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';
function resourceRow(r){
 const kind=resourceKind(r),open=kind==='video'?'Watch source':kind==='browser'?'Try now':kind==='template'?'Open template':kind==='install'?'Open technical resource':'Read guide';
 const title=r.kind==='browser'?r.title:r.name+' — '+r.title;
 const meta=r.cost+(r.duration?' · '+r.duration:'')+(r.device==='desktop'?' · Computer recommended':'');
 const controls=kind==='video'?'<button type="button" class="res-primary" data-resource="'+esc(r.id)+'">Preview video</button>'+resourceButton(r,open,'res-secondary'):resourceButton(r,open)+'<button type="button" class="res-secondary" data-resource="'+esc(r.id)+'">How to use</button>';
 return '<li class="resource-row"><div class="resource-row-head"><a class="resource-row-title" data-preview="'+esc(r.id)+'" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+'</a></div><p class="res-meta">'+esc(meta)+'</p>'+(kind==='video'?'':'<p>'+esc(r.action)+'</p>')+'<div class="resource-actions">'+controls+(r.steps?pdfLink(resourceGuidePath(r.id),'View PDF'):'')+'</div></li>';
}

function resourceHtml(r,why,notice,complete){
 const kind=resourceKind(r),video=videoIdFor(r),steps=r.steps||[],tutorials=(r.tutorialIds||[]).map(id=>resources[id]).filter(Boolean);
 const heading=r.kind==='browser'?r.title:r.name;
 const preview=video?resourcePreviewHtml(r.id):(r.sitePreview||r.previewLocal)?resourcePreviewHtml(r.id):'';
 return '<div class="resource-clean"><p class="eyebrow">'+esc(kind==='browser'?'Ready to use':kind==='video'?'Watch a walkthrough':kind==='install'?'Optional technical resource':r.type)+'</p><h2>'+esc(heading)+'</h2>'+(preview||'<p class="res-meta">'+esc(r.name)+' · '+esc(r.cost)+'</p>')+
 '<div class="resource-actions">'+resourceButton(r,kind==='video'?'Watch on source':kind==='browser'?'Try now':kind==='template'?'Open template':kind==='install'?'Open technical resource':'Read guide')+(steps.length?pdfLink(resourceGuidePath(r.id),'View PDF')+pdfLink(resourceGuidePath(r.id,true),'Download PDF'):'')+'<button class="res-secondary" data-bookmark="'+esc(r.id)+'">'+(bookmarks.includes(r.id)?'Unsave':'Save')+'</button></div>'+(steps.length?pdfNote:'')+
 '<p class="access-note">'+esc(r.caveat)+'</p><h3>'+ (steps.length?'How to use it':'Your next step')+'</h3>'+(steps.length?'<ol class="quick-steps">'+steps.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>':'<p>'+esc(r.action)+'</p>')+
 (tutorials.length?'<div class="res-section"><h3>Watch a walkthrough</h3>'+tutorials.map(v=>'<div class="tutorial-block"><strong>'+esc(v.title)+'</strong>'+videoPreviewHtml(v)+'</div>').join('')+'</div>':'')+
 '<details><summary>Why this fits & source notes</summary><p>'+esc(why)+'</p><p>'+esc(r.cost)+'</p><p class="res-meta">'+esc(r.domain)+' · '+esc(r.verification)+' · '+esc(r.checked)+'</p>'+(notice?'<p class="notice">'+esc(notice)+'</p>':'')+(r.source&&r.source!==r.url?'<a href="'+esc(r.source)+'" target="_blank" rel="noopener noreferrer">Publisher access information</a>':'')+'</details>'+
 (complete?'<div class="resource-actions"><button class="res-secondary" data-action="library">Resource library</button><button class="res-secondary" data-action="roadmap">Action roadmap</button></div>':'')+'</div>';
}
function groupsHtml(p){return '<div class="resource-clean"><h3>Resources for this roadmap</h3><p>Open the resource library for tools, videos and optional technical alternatives.</p><button class="res-secondary" data-action="library">Browse resources</button></div>'}
function roadmapHtml(p){
 const stored=saved.some(x=>journeyKey(x.state)===journeyKey(state));
 const tasks=p.steps.map((t,i)=>'<li><label class="step"><input type="checkbox" data-check="'+i+'" '+(state.completed.includes(i)?'checked':'')+'><span>'+esc(t)+'</span></label></li>').join('');
 const earning=p.platform?'<h3>Who pays and when</h3><p>'+esc(p.platform.who)+'</p><p>'+esc(p.platform.requirements)+'</p><p>'+esc(p.platform.regions)+'</p>':'';
 return '<p class="eyebrow">Action roadmap</p><h2>'+esc(p.goal.label)+'</h2><p>'+esc(p.why)+'</p><h3>Your concrete outcome</h3><p>'+esc(p.outcome)+'</p>'+(p.notice?'<p class="notice">'+esc(p.notice)+'</p>':'')+'<h3 id="task-count">'+state.completed.length+' / '+p.steps.length+' steps complete</h3><ol class="steps">'+tasks+'</ol><div class="detail-actions"><button data-action="save">'+(stored?'Update saved roadmap':'Save roadmap')+'</button><button data-action="copy">Copy text</button>'+pdfLink(guidePathForPlan(p),'View PDF','text-button')+pdfLink(guidePathForPlan(p,true),'Download PDF','text-button')+'<button data-action="download">Text</button></div>'+earning+'<button class="text-button" data-action="library">Open full resource library</button>'+groupsHtml(p);
}
function showDetail(which,html,wide=false){openDetail=which;detailContent.innerHTML=html;detail.classList.toggle('wide',wide);detail.hidden=false;detail.scrollTop=0;const h=detailContent.querySelector('h2');h?.setAttribute('tabindex','-1');h?.focus({preventScroll:true})}
function openDrawer(which){
 const p=planFor(state),learning=learningFor(state),r=p?.items.find(x=>x.id===which)||learning.find(x=>x.id===which)||catalogForGoal(state).find(x=>x.id===which)||(resources[which]?{...resources[which],id:which,action:resources[which].action||'Open the verified resource and review access notes.'}:null);
 if(which==='roadmap'&&p)showDetail(which,'<p class="eyebrow">Your next move</p>'+taskView(p,state.completed,prefs,taskStarted,bookmarks)+(stuck?stuckView(p,state.completed,prefs):''));
 else if(which==='full'&&p)showDetail(which,roadmapHtml(p));
 else if(which==='library'&&p)showDetail(which,libraryHtml(p));
 else if(r)showDetail(which,resourceHtml(r,p?.why||'A practical learning resource for your selected goal.',p?.notice||findGoal(state.category,state.goal).goal?.notice,!!p));
}
function libraryHtml(p){
 return '<div class="resource-clean"><p class="eyebrow">Resources</p><h2>'+esc(p.goal.label)+'</h2><div class="resource-actions">'+pdfLink(guidePathForPlan(p),'View PDF guide')+pdfLink(guidePathForPlan(p,true),'Download PDF')+'</div>'+pdfNote+'<div class="library-controls"><input id="library-query" type="search" aria-label="Find a resource" placeholder="Find tools, tutorials, templates..."><select id="library-type" aria-label="Filter resources"><option value="all">Recommended first</option><option value="browser">Browser tools / practice</option><option value="video">Video walkthroughs</option><option value="template">Templates & assets</option><option value="reading">Guides & courses</option><option value="install">Technical / install options</option><option value="free">Free or free to start</option></select><label><input type="checkbox" id="library-all"> Include alternate paths</label></div><div id="library-list">'+libraryList(p)+'</div><div class="resource-actions"><button class="res-secondary" data-action="roadmap">Back to next move</button></div></div>';
}
function libraryList(p,q='',kind='all',includeAll=false){
 const source=includeAll?catalogForGoal(state):p.items;
 const search=q.toLowerCase().trim();
 const list=rankResources(source,prefs).filter(r=>{
  const text=[r.name,r.title,r.type,r.action,r.cost].join(' ').toLowerCase();
  if(search&&!search.split(/\s+/).every(w=>text.includes(w)))return false;
  const k=resourceKind(r);
  if(kind==='free')return /free|\$0\+|zero/i.test(r.cost);
  if(kind==='reading')return k==='guide';
  return kind==='all'||kind===k;
 });
 const section=(title,items,{fold=false,limit=0}={})=>{
  if(!items.length)return '';
  const head=items.slice(0,limit||items.length),rest=items.slice(head.length);
  const rows='<ul class="resource-list">'+head.map(resourceRow).join('')+'</ul>'+(rest.length?'<details><summary>Show '+rest.length+' more</summary><ul class="resource-list">'+rest.map(resourceRow).join('')+'</ul></details>':'');
  return fold?'<details class="res-section"><summary>'+title+' ('+items.length+')</summary>'+rows+'</details>':'<section class="res-section"><h3>'+title+'</h3>'+rows+'</section>';
 };
 if(!list.length)return '<p>No matching resources. Try a different filter.</p>';
 if(kind!=='all'||search)return '<p class="res-meta">'+list.length+' matching resources</p><ul class="resource-list">'+list.map(resourceRow).join('')+'</ul>';
 const by=k=>list.filter(r=>resourceKind(r)===k);
 const browser=by('browser'),templates=by('template'),videos=by('video'),guides=by('guide'),technical=by('install');
 // Keep actionable and no-install resources first, even when technical
 // tools remain useful as alternatives for a specific chosen path.
 return (browser.length?section('Try now · no installation',browser,{limit:4}):'')+
 section('Watch a walkthrough',videos,{limit:2})+
 section('Ready-made templates',templates,{limit:3})+
 section('Learn or follow instructions',guides,{limit:3})+
 section('Optional technical resources',technical,{fold:true})+
 '<p class="res-meta">'+list.length+' relevant resources · free limits and requirements can change.</p>';
}
function refreshLibrary(){previewController?.hide();const p=planFor(state),el=document.getElementById('library-list');if(!p||!el)return;el.innerHTML=libraryList(p,document.getElementById('library-query')?.value||'',document.getElementById('library-type')?.value||'all',!!document.getElementById('library-all')?.checked)}
detail.addEventListener('input',e=>{if(e.target.id==='library-query')refreshLibrary()});
detail.addEventListener('change',e=>{if(['library-type','library-all'].includes(e.target.id))refreshLibrary()});
function openCompare(key){
 const c=comparisonFor(state,key);if(!c)return;
 const table='<div class="compare-scroll" tabindex="0"><table class="comparison"><thead><tr><th scope="col">Option</th><th scope="col">Best for</th><th scope="col">Trade-off</th><th scope="col">'+(key==='platform'?'Who pays / requirements':'Access')+'</th></tr></thead><tbody>'+c.rows.map(r=>'<tr><th scope="row">'+esc(r.label)+'</th><td>'+esc(r.best)+'</td><td>'+esc(r.tradeoff)+'</td><td>'+esc(r.who||r.access)+(r.requirements?'<p>'+esc(r.requirements)+'</p><p>'+esc(r.regions)+'</p>':'')+'<ul class="resource-list">'+r.items.map(i=>'<li>'+link(i)+'</li>').join('')+'</ul></td></tr>').join('')+'</tbody></table></div>';
 const goal=findGoal(state.category,state.goal).goal;
 const relevant=goal?.choices.find(x=>x.id===state.choice);
 const idea=suggestRoute(state.category,state.goal,[goal?.label,relevant?.label].filter(Boolean).join(' '),{...prefs,device:state.context||prefs.device,country:state.region||prefs.country,experience:state.stage||prefs.experience});
 const selectedId=key==='choice'?idea?.state.choice:key==='platform'?idea?.state.platform:idea?.state.focus;
 const best=c.rows.find(r=>r.id===selectedId);
 const verdict=best?'<div class="decision-verdict"><h3>Suggested starting point: '+esc(best.label)+'</h3><p>'+esc(best.best)+'</p><p>Consider the trade-off: '+esc(best.tradeoff)+'</p></div>':'';
 showDetail('compare:'+key,'<p class="eyebrow">Decision guide</p><h2>'+esc(c.title)+'</h2><p>'+esc(c.intro)+'</p>'+verdict+table+'<p class="source-text">Rules and costs can change. Links go directly to the source. Close to choose a branch.</p>',true)
}
function upsertCurrent(){
 const p=planFor(state);if(!p)return false;
 const entry={state:Object.fromEntries(fields.map(f=>[f,state[f]])),completed:[...state.completed],savedAt:new Date().toISOString()};
 const index=saved.findIndex(x=>journeyKey(x.state)===journeyKey(state));if(index>=0)saved.splice(index,1);
 saved.unshift(entry);saved=saved.slice(0,50);
 if(index<0)recordHistory('started',p.goal.label,'Journey saved.');
 return write(localStorage,SAVED,saved);
}
function savePlan(){const p=planFor(state);if(!p)return;const ok=upsertCurrent();openDrawer('full');if(!dashboard.hidden){dashState={...state};renderDashboard()}message(ok?'Saved on this browser.':'Could not save here. You can download the roadmap instead.')}
function changeProgress(i,done){
 const p=planFor(state);if(!p||!Number.isInteger(i)||i<0||i>=p.steps.length||state.completed.includes(i)===done)return;
 state.completed=done?[...new Set([...state.completed,i])]:state.completed.filter(x=>x!==i);
 if(done){void analytics.event('journey_started');void analytics.event('task_done')}
 upsertCurrent();recordHistory(done?'completed':'reopened',p.goal.label,(done?'Completed: ':'Reopened: ')+p.steps[i]);
 if(done&&state.completed.length===p.steps.length)recordHistory('finished',p.goal.label,'Journey checklist completed. Review: '+p.outcome);
 persist();if(!dashboard.hidden){dashState={...state};renderDashboard()}
}
function download(){
 const p=planFor(state);if(!p)return;
 const blob=new Blob([formatPlan(p,state.completed)],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download='thenwhat-'+p.goal.id+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);message('Roadmap download started.');
}
async function copy(){
 const p=planFor(state);if(!p)return;
 try{await navigator.clipboard.writeText(formatPlan(p,state.completed));message('Copied.')}
 catch{showModal('Copy roadmap','<p>Clipboard access is unavailable. Select and copy the text below.</p><textarea readonly style="width:100%;height:220px;background:#000;color:#eee;border:1px solid #555;font:14px system-ui;padding:10px">'+esc(formatPlan(p,state.completed))+'</textarea>')}
}
function showModal(title,body){document.getElementById('modal-content').innerHTML='<h2 id="modal-title">'+esc(title)+'</h2>'+body;try{modal.showModal()}catch{modal.setAttribute('open','')}}
function showSaved(){
 saved=sanitizeSaved(read(localStorage,SAVED,saved));
 const current=saved.map((item,i)=>{const p=planFor(item.state);return '<div class="saved-entry"><strong>'+esc(p.goal.label)+'</strong><p>'+esc(p.category.label)+' · '+esc(p.choice.label)+' · '+item.completed.length+'/'+p.steps.length+' complete</p><div class="entry-actions"><button class="text-button" data-saved-action="resume" data-index="'+i+'">Open</button><button class="text-button" data-saved-action="remove" data-index="'+i+'">Remove</button></div></div>'}).join('');
 const previous=legacy.map((v,i)=>'<div class="saved-entry"><strong>'+esc(findGoal(v.state.category,v.state.goal).goal?.label)+'</strong><p>Previous version: original checklist stays saved separately.</p><button class="text-button" data-saved-action="legacy" data-index="'+i+'">Continue in expanded map</button></div>').join('');
 showModal('Saved roadmaps',current+(previous?'<h3>Previous roadmaps</h3>'+previous:'')||'<p>No saved roadmaps yet. Follow a branch to the action roadmap and save it there.</p>');
}
function showAbout(privacyOpen=false){
 const privacy='<p>Goals, preferences, roadmaps and progress stay in this browser. PDF requests use public catalog choices, not your typed goal or history. External links and video playback have their own privacy terms; YouTube loads only when you press play. '+(localPublisherVisuals?'Private preview images are publisher references.':'Public previews are original resource overviews; uncleared publisher images are not redistributed.')+'</p><p>Written feedback is optional and stored separately for the project owner. Please do not include personal details. Feedback and aggregate counters have a 90-day retention window; the private beta prunes old records on activity.</p>'+telemetrySettings(analytics.getConsent(),analytics.isCollecting(),traffic.getConsent(),traffic.available);
 const license='<p>Original application source: GNU AGPL-3.0-only. Third-party content and brands retain their respective rights. '+(localPublisherVisuals?'The private beta is for review only.':'<a href="/source-code.tar.gz" download>Download corresponding source.</a>')+'</p>';
 showModal('About thenwhat.','<div class="about-short"><p>You have a goal. thenwhat. helps you figure out what to do next.</p><p>Explore '+launchGoalCount+' guided journeys, find curated resources, and take one practical step at a time. Free to use, no paid rankings.</p><p class="about-credit">Made by August with the assistance of AI.</p><details id="about-privacy" class="about-section"'+(privacyOpen===true?' open':'')+'><summary>Privacy &amp; settings</summary>'+privacy+'</details><details class="about-section"><summary>License</summary>'+license+'</details></div>');
}
function showFeedback(){
 showModal('Feedback',feedbackHtml());
}
modal.addEventListener('submit',async e=>{
 if(e.target.id!=='visitor-feedback')return;
 e.preventDefault();
 const form=e.target,button=form.querySelector('button[type="submit"]'),status=form.querySelector('.feedback-status');
 if(button.disabled)return;
 const data=new FormData(form);button.disabled=true;status.textContent='Sending…';
 const r=await submitFeedback(data.get('answer'),String(data.get('comment')??''));
 // If the visitor closed the dialog while submission was in flight, never
 // reopen it or overwrite a different modal.
 if(!form.isConnected)return;
 status.textContent=r.message;
 if(r.ok){
   for(const el of form.querySelectorAll('input,textarea,button'))el.disabled=true;
   button.textContent='Sent';message('Thank you for the feedback.');
 }else button.disabled=false;
});
// Private dashboard: no account, tracking service, or network requests.
let prefs=sanitizePrefs(read(localStorage,PREFS,{})),history=safeHistory(read(localStorage,HISTORY,[]));
const rawBookmarks=read(localStorage,BOOKMARKS,[]);
let bookmarks=Array.isArray(rawBookmarks)?[...new Set(rawBookmarks.filter(id=>typeof id==='string'&&Object.hasOwn(resources,id)))].slice(0,120):[];
let dashState=null,query='',taskStarted=false,stuck=false;
function recordHistory(kind,goal,text){
 history=safeHistory([{kind,goal,text,at:new Date().toISOString()},...history]);write(localStorage,HISTORY,history);
}
function recordBookmark(id){
 if(!Object.hasOwn(resources,id))return;
 if(bookmarks.includes(id)){bookmarks=bookmarks.filter(x=>x!==id);message('Resource removed.')}
 else {bookmarks=[id,...bookmarks].slice(0,120);message('Resource saved in Dashboard.')}
 write(localStorage,BOOKMARKS,bookmarks);if(!dashboard.hidden)renderDashboard();
}
function currentDash(){
 if(!dashState||!planFor(dashState))return null;
 const entry=saved.find(r=>journeyKey(r.state)===journeyKey(dashState)),completed=entry?.completed||dashState.completed||[];
 return {state:dashState,completed};
}
function renderDashboard(){
 const y=dashboard.scrollTop;
 dashboard.innerHTML=dashboardHtml({current:currentDash(),saved,legacy,history,bookmarks,prefs,query,started:taskStarted,stuck,partial:!!state.category&&!planFor(state),consent:analytics.getConsent(),collecting:analytics.isCollecting(),trafficConsent:traffic.getConsent(),trafficAvailable:traffic.available});
 dashboard.scrollTop=y;
}
function showDashboard(){
 closeDetail();saved=sanitizeSaved(read(localStorage,SAVED,saved));
 if(planFor(state)){const entry=saved.find(x=>journeyKey(x.state)===journeyKey(state));dashState=sanitizeState({...state,completed:entry?.completed||state.completed})}
 else {const entry=saved.find(r=>r.completed.length<planFor(r.state).steps.length)||saved[0];dashState=entry?sanitizeState({...entry.state,completed:entry.completed}):null}
 taskStarted=false;stuck=false;main.hidden=true;dashboard.hidden=false;dashboardBtn.setAttribute('aria-expanded','true');renderDashboard();dashboard.scrollTop=0;
 dashboard.querySelector('h1')?.setAttribute('tabindex','-1');dashboard.querySelector('h1')?.focus({preventScroll:true});
}
function showMap(){
 closeDetail();main.hidden=false;dashboard.hidden=true;dashboardBtn.setAttribute('aria-expanded','false');render();
}
function activateDash(){
 if(!dashboard.hidden){const a=currentDash();if(!a)return false;state=sanitizeState({...a.state,completed:a.completed});expanded=true;persist()}
 return !!planFor(state);
}
function setDashRoute(s){
 state=sanitizeState(s);const stored=saved.find(r=>journeyKey(r.state)===journeyKey(state));if(stored)state.completed=[...stored.completed];
 expanded=true;dashState={...state};taskStarted=false;stuck=false;persist();renderDashboard();dashboard.scrollTop=0;
}
function refreshTask(){
 if(dashboard.hidden)openDrawer('roadmap');else{dashState={...state};renderDashboard();if(!detail.hidden)closeDetail()}
}
function handleDash(b){
 const action=b.dataset.dash,fromDashboard=!dashboard.hidden,idx=Number(b.dataset.index);
 if(action==='map'){if(fromDashboard)showMap();else closeDetail();return}
 if(action==='find'){dashboard.querySelector('#find-section')?.scrollIntoView({behavior:'smooth',block:'start'});dashboard.querySelector('#goal-query')?.focus({preventScroll:true});return}
 if(action==='example'){query=b.dataset.query;renderDashboard();dashboard.querySelector('#goal-query')?.focus();return}
 if(action==='category'){if(!isAvailableMarket(b.dataset.category)){openComingSoon(b.dataset.category);return}state=sanitizeState({category:b.dataset.category});expanded=true;showMap();return}
 if(action==='review'){state=sanitizeState({category:b.dataset.category,goal:b.dataset.goal});expanded=true;showMap();return}
 if(action==='suggest'){const idea=suggestRoute(b.dataset.category,b.dataset.goal,query,prefs);if(idea)setDashRoute(idea.state);return}
 if(action==='resume'){const entry=saved[idx];if(entry)setDashRoute({...entry.state,completed:entry.completed});return}
 if(action==='remove'){const entry=saved[idx];if(!entry)return;saved.splice(idx,1);write(localStorage,SAVED,saved);if(dashState&&journeyKey(dashState)===journeyKey(entry.state))dashState=null;renderDashboard();message('Saved journey removed.');return}
 if(action==='legacy'){const v=legacy[idx];if(v){state=sanitizeState({...v.state,ready:'yes',completed:[]});expanded=true;showMap()}return}
 if(action==='unbookmark'||action==='bookmark'){recordBookmark(b.dataset.id);if(dashboard.hidden&&openDetail==='roadmap')openDrawer('roadmap');return}
 if(!activateDash())return;
 const p=planFor(state),t=nextTask(p,state.completed,prefs);
 if(action==='full'){openDrawer('full');return}
 if(action==='resources'){openDrawer('library');return}
 if(action==='start'){void analytics.event('journey_started');taskStarted=true;upsertCurrent();persist();refreshTask();message('Journey saved on this browser.');return}
 if(action==='done'&&taskStarted&&t&&Number(b.dataset.step)===t.index){
  changeProgress(t.index,true);taskStarted=false;stuck=false;refreshTask();return;
 }
 if(action==='stuck'){if(!stuck)void analytics.event('stuck');stuck=true;refreshTask();return}
 if(action==='unstuck'){stuck=false;refreshTask();return}
 if(action==='related'){
  upsertCurrent();const related=t?alternateRoute(p,prefs):nextRelated(p,prefs);if(!related)return;
  const existing=saved.find(r=>journeyKey(r.state)===journeyKey(related.state));
  if(existing&&existing.completed.length===planFor(existing.state).steps.length){showDashboard();query=p.goal.label;renderDashboard();message('You completed both curated paths. Find a new goal below.');return}
  if(dashboard.hidden)showDashboard();setDashRoute(existing?{...existing.state,completed:existing.completed}:related.state);message('Original journey kept. Review your next path.');return;
 }
}
dashboard.addEventListener('submit',e=>{
 if(e.target.id==='prefs-form'){e.preventDefault();prefs=sanitizePrefs(Object.fromEntries(new FormData(e.target)));write(localStorage,PREFS,prefs);renderDashboard();message('Preferences saved on this browser.')}
 if(e.target.id==='goal-search'){e.preventDefault();query=String(new FormData(e.target).get('goal')||'').slice(0,180);renderDashboard();dashboard.querySelector('#goal-query')?.focus({preventScroll:true})}
});
async function consentClick(b){
 if(b.disabled)return;b.disabled=true;
 const enable=b.dataset.consent==='enable';
 await analytics.setConsent(enable);
 if(!dashboard.hidden)renderDashboard();
 if(modal.open&&modal.querySelector('#about-privacy')){modal.close();showAbout(true)}
 message(enable?(analytics.isCollecting()?'Optional aggregate feedback enabled.':'Feedback preference saved; collector unavailable or blocked.'):'Optional analytics off.');
}
function trafficClick(b){
 const enable=b.dataset.trafficConsent==='enable',ok=traffic.setConsent(enable);
 if(!dashboard.hidden)renderDashboard();
 if(modal.open&&modal.querySelector('#about-privacy')){modal.close();showAbout(true)}
 message(ok?'Visitor analytics preference saved.':enable?'Visitor analytics unavailable or blocked.':'Visitor analytics off.');
}
dashboard.addEventListener('click',e=>{const tb=e.target.closest('button[data-traffic-consent]');if(tb){trafficClick(tb);return}const resource=e.target.closest('button[data-resource]');if(resource){if(activateDash())openDrawer(resource.dataset.resource);return}const consent=e.target.closest('button[data-consent]');if(consent){void consentClick(consent);return}const b=e.target.closest('button[data-dash]');if(b)handleDash(b)});
modal.addEventListener('click',e=>{const tb=e.target.closest('button[data-traffic-consent]');if(tb){trafficClick(tb);return}const consent=e.target.closest('button[data-consent]');if(consent)void consentClick(consent)});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void analytics.checkReturn()});
void analytics.checkReturn();
traffic.start();
world.addEventListener('click',e=>{const compare=e.target.closest('button[data-compare]');if(compare){openCompare(compare.dataset.compare);return}let b=e.target.closest('button[data-node]');if(!b)return;const n=layout.nodes.find(n=>n.id===b.dataset.node);if(n){const keyboard=e.detail===0;select(n);if(keyboard){const target=world.querySelector('button[data-node="'+CSS.escape(n.id)+'"]');target?.focus({preventScroll:true})}}});
world.addEventListener('pointerover',e=>{const b=e.target.closest('button[data-node]');if(b)world.querySelector('path[data-edge="'+CSS.escape(b.dataset.node)+'"]')?.classList.add('highlight')});
world.addEventListener('pointerout',e=>{const b=e.target.closest('button[data-node]');if(b&&!b.contains(e.relatedTarget))world.querySelector('path[data-edge="'+CSS.escape(b.dataset.node)+'"]')?.classList.remove('highlight')});
detail.addEventListener('click',e=>{const dash=e.target.closest('button[data-dash]');if(dash){handleDash(dash);return}const mark=e.target.closest('button[data-bookmark]');if(mark){recordBookmark(mark.dataset.bookmark);openDrawer(mark.dataset.bookmark);return}const resource=e.target.closest('button[data-resource]');if(resource){openDrawer(resource.dataset.resource);return}const action=e.target.closest('button[data-action]')?.dataset.action;if(action==='library')openDrawer('library');else if(action==='roadmap')openDrawer('roadmap');else if(action==='save')savePlan();else if(action==='download')download();else if(action==='copy')copy()});
detail.addEventListener('change',e=>{if(e.target.dataset.check===undefined)return;const i=Number(e.target.dataset.check),p=planFor(state);if(!p)return;changeProgress(i,e.target.checked);const el=document.getElementById('task-count');if(el)el.textContent=state.completed.length+' / '+p.steps.length+' steps complete';});
modal.addEventListener('click',e=>{const b=e.target.closest('button[data-saved-action]');if(!b)return;const i=Number(b.dataset.index);if(b.dataset.savedAction==='legacy'){const v=legacy[i];if(v){state=sanitizeState({...v.state,ready:'yes',completed:[]});expanded=true;modal.close();render()}return}const entry=saved[i];if(!entry)return;
 if(b.dataset.savedAction==='resume'){state=sanitizeState({...entry.state,completed:entry.completed});expanded=true;modal.close();render();openDrawer('roadmap')}
 else if(b.dataset.savedAction==='remove'){saved.splice(i,1);write(localStorage,SAVED,saved);syncSaved();modal.close();showSaved()}
});
document.getElementById('root-btn').addEventListener('click',()=>{if(!dashboard.hidden){showMap();return}closeDetail();state=empty();expanded=false;taskStarted=false;stuck=false;render()});document.getElementById('explore-anchor').addEventListener('click',toggleExplore);dashboardBtn.addEventListener('click',()=>dashboard.hidden?showDashboard():showMap());document.getElementById('about-btn').addEventListener('click',()=>showAbout());document.getElementById('feedback-btn').addEventListener('click',showFeedback);document.getElementById('modal-close').addEventListener('click',()=>modal.close());document.getElementById('detail-close').addEventListener('click',closeDetail);
document.getElementById('back-btn').addEventListener('click',collapse);document.getElementById('fit-btn').addEventListener('click',fit);document.getElementById('zoom-in').addEventListener('click',()=>zoomAt(1.22));document.getElementById('zoom-out').addEventListener('click',()=>zoomAt(1/1.22));
// Pointer panning and pinch zoom are confined to the map canvas.
const pointers=new Map();let dragPinch=null;
const localPoint=e=>{const r=viewport.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
viewport.addEventListener('pointerdown',e=>{
 if(e.target.closest('button')||e.button!==0)return;
 const p=localPoint(e);pointers.set(e.pointerId,p);viewport.setPointerCapture(e.pointerId);viewport.classList.add('dragging');
 if(pointers.size===2){const [a,b]=[...pointers.values()];dragPinch={dist:Math.max(1,distance(a,b)),mid:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}}}
});
viewport.addEventListener('pointermove',e=>{
 const prev=pointers.get(e.pointerId);if(!prev)return;const p=localPoint(e);pointers.set(e.pointerId,p);
 if(pointers.size===2){const [a,b]=[...pointers.values()],mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2},dist=Math.max(1,distance(a,b));
   if(dragPinch){camera.x+=mid.x-dragPinch.mid.x;camera.y+=mid.y-dragPinch.mid.y;zoomAt(dist/dragPinch.dist,mid.x,mid.y)}dragPinch={dist,mid};
 }else if(pointers.size===1){camera.x+=p.x-prev.x;camera.y+=p.y-prev.y;transform()}
});
function endPointer(e){pointers.delete(e.pointerId);dragPinch=null;if(!pointers.size)viewport.classList.remove('dragging')}
viewport.addEventListener('pointerup',endPointer);viewport.addEventListener('pointercancel',endPointer);viewport.addEventListener('lostpointercapture',endPointer);
viewport.addEventListener('wheel',e=>{e.preventDefault();if(e.ctrlKey||e.metaKey){const p=localPoint(e);zoomAt(Math.exp(-e.deltaY*.002),p.x,p.y)}else{const unit=e.deltaMode===1?16:e.deltaMode===2?viewport.clientHeight:1;camera.x-=e.deltaX*unit;camera.y-=e.deltaY*unit;transform()}},{passive:false});
document.addEventListener('keydown',e=>{if(e.target.matches('input,textarea')||modal.open)return;if(e.key==='Escape'){if(!detail.hidden)closeDetail();else if(!dashboard.hidden)showMap();else collapse()}});
const previewController=installPreviews(id=>planFor(state)?.items.find(r=>r.id===id)?.action||catalogForGoal(state).find(r=>r.id===id)?.action||'');
let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>render(),100)});
render();
