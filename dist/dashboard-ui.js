import {categories} from './goals.js';
import {planFor,journeyKey} from './deep-engine.js';
import {resources} from './resources.js';
import {guidePathForPlan} from './guide-links.js';
import {searchIntent,suggestRoute,nextTask,rankResources,milestoneFor,nextRelated,alternateRoute,upcomingSearch} from './dashboard-engine.js';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=r=>'<a '+(r.id?'data-preview="'+esc(r.id)+'" ':'')+'href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">'+esc(r.name)+' — '+esc(r.title)+'</a>';
const btn=(act,text,attrs='',primary=false)=>'<button class="'+(primary?'dash-button primary':'dash-button')+'" data-dash="'+act+'" '+attrs+'>'+esc(text)+'</button>';
const select=(name,label,values,p)=>'<label class="pref-field"><span>'+label+'</span><select name="'+name+'">'+values.map(([v,t])=>'<option value="'+v+'" '+(p[name]===v?'selected':'')+'>'+t+'</option>').join('')+'</select></label>';
export function preferenceForm(p){
 return '<form id="prefs-form" class="prefs-form"><div class="pref-grid">'+[
 select('country','Country',[['other','Other / not specified'],['india','India'],['us','United States']],p),
 select('device','Device',[['any','Any device'],['phone','Phone only'],['desktop','Computer']],p),
 select('time','Time per session',[['15','15 min'],['30','30 min'],['60','60 min']],p),
 select('budget','Budget',[['free','Free to start'],['flexible','Flexible']],p),
 select('experience','Experience',[['new','Starting from scratch'],['existing','Already tried']],p),
 select('format','Learn by',[['any','Any format'],['watch','Watching'],['read','Reading'],['practice','Practising']],p)
 ].join('')+'</div><button type="submit" class="dash-button">Save preferences</button><p class="small-muted">Used for new recommendations and your next-task resource ordering. Already saved journeys will not be changed.</p></form>';
}
export function taskView(plan,completed,prefs,started=false,bookmarks=[]){
 const t=nextTask(plan,completed,prefs),pct=plan.steps.length?Math.round(completed.length/plan.steps.length*100):0;
 if(!t){
  const related=nextRelated(plan,prefs);
  return '<div class="today-kicker"><span>Journey completed</span><span>'+completed.length+' / '+plan.steps.length+' steps</span></div><h2>'+esc(plan.goal.label)+'</h2><p class="task-large">'+esc(plan.outcome)+'</p><p class="small-muted">You marked each step complete. Take a moment to check the real outcome before starting another stage.</p><div class="dash-actions">'+(related?btn('related','Done. Then what?', '',true):'')+btn('full','See full roadmap')+btn('map','Explore alternatives')+'</div>';
 }
 const desc=[plan.choice.label,plan.context?.label,plan.platform?.label,plan.region?.label].filter(Boolean).join(' · ');
 const goalHeading=plan.goal.id==='shorts'&&plan.choice.id==='faceless'&&plan.context?.id==='phone'&&plan.platform?.id==='youtube'?'Create your first faceless YouTube Short on your phone':plan.goal.label;
 return '<div class="today-kicker"><span>'+esc(t.milestone)+'</span><span>'+t.done+' / '+t.total+' steps</span></div><h2>'+esc(goalHeading)+'</h2><p class="small-muted">'+esc(desc)+'</p><div class="task-meta"><span>'+t.minutes+' min session</span><span>'+esc(plan.stage.label)+'</span><span>'+esc(prefs.budget==='free'?'Free to start':'Flexible budget')+'</span></div><div class="progress-track" aria-label="'+pct+'% of checklist complete"><div style="width:'+pct+'%"></div></div><p class="eyebrow task-label">Your next move</p><p class="task-large">'+esc(t.text)+'</p>'+(t.shortSession?'<p class="small-muted">Spend the first 15 minutes on a small part. Mark done only when this task is finished.</p>':'<p class="small-muted">A '+t.minutes+'-minute working session, not a guaranteed completion time.</p>')+
 (started&&t.resource?'<div class="task-source"><strong>Useful starting resource</strong><p>'+link(t.resource)+'</p><p>'+esc(t.resource.action)+'</p><p class="small-muted">'+esc(t.resource.cost)+'</p>'+'<button class="dash-button" data-resource="'+esc(t.resource.id)+'">How to use / preview</button> '+btn('bookmark',bookmarks.includes(t.resource.id)?'Remove saved resource':'Save resource','data-id="'+esc(t.resource.id)+'"')+'</div>':'')+
 '<div class="dash-actions">'+(started?btn('done','Done. Then what?','data-step="'+t.index+'"',true):btn('start','Start now','',true))+btn('resources','Resources')+btn('full','See full roadmap')+'<a class="dash-button" href="'+esc(guidePathForPlan(plan))+'" target="_blank" rel="noopener noreferrer">View PDF guide</a>'+btn('stuck',"I'm stuck")+'</div>';
}
export function stuckView(plan,completed,prefs){
 const t=nextTask(plan,completed,prefs);if(!t)return '';
 const related=alternateRoute(plan,prefs);
 return '<section class="stuck-panel"><h3>Let’s make this easier.</h3><p>Try a small part of the current task for five minutes, without buying anything. Identify the exact thing blocking you.</p>'+(t.alternative?'<p><strong>Try a different resource:</strong> '+link(t.alternative)+'</p><p class="small-muted">'+esc(t.alternative.action)+'</p>':'<p>Reopen the full resource library and try a different learning format.</p>')+(related?'<p>Or try the alternate focus: <strong>'+esc(related.label)+'</strong>. Your original progress stays saved.</p>'+btn('related','Start an alternate path'):'')+'<div class="dash-actions">'+btn('full','Review all steps')+btn('map','Change the path')+btn('unstuck','Back to my task')+'</div></section>';
}
const examples=['Earn online without showing my face','Build an app without coding','Learn AI from scratch','Build a freelance portfolio','I don’t know where to begin'];
export function searchView(query,prefs){
 if(!query.trim())return '<p class="small-muted">Try one of these or type your own goal.</p><div class="search-examples">'+examples.map(x=>btn('example',x,'data-query="'+esc(x)+'"')).join('')+'</div>';
 if(/don.?t know where|not sure|no idea|where to begin/i.test(query))return '<p class="small-muted">No need to guess. Pick an area that interests you, then explore a goal inside it.</p><div class="search-results">'+categories.map(c=>'<div class="search-row"><div><strong>'+esc(c.label)+'</strong><p>'+esc(c.description)+(c.available?'':' · In development')+'</p></div>'+btn('category',c.available?'Explore':'Coming soon','data-category="'+c.id+'"')+'</div>').join('')+'</div>';
 const matches=searchIntent(query);if(!matches.length){
  const upcoming=upcomingSearch(query);if(upcoming.length)return '<p class="small-muted">This topic is in one of our planned markets. We have intentionally kept new journeys closed until the research is ready.</p>'+upcoming.map(c=>'<div class="search-row"><div><strong>'+esc(c.label)+'</strong><p>Coming soon</p></div>'+btn('category','Coming soon','data-category="'+c.id+'"')+'</div>').join('');
  return '<p class="small-muted">No sufficiently close match in the current curated goals. Try a more specific phrase or explore the map.</p>'+btn('map','Explore the map');
 }
 const caveat='';
 return caveat+'<div class="search-results">'+matches.map((m,i)=>{
 const idea=suggestRoute(m.category.id,m.goal.id,query,prefs);if(!idea)return '';
 const p=idea.plan;return '<article class="search-row suggested"><div><span class="small-muted">'+(i===0?'Closest curated goal · ': 'Alternative · ')+esc(m.category.label)+'</span><h3>'+esc(m.goal.label)+'</h3><p><strong>Suggested path:</strong> '+esc([p.choice.label,p.context?.label,p.platform?.label,p.focus.label].filter(Boolean).join(' / '))+'</p><p>'+esc(idea.reasons.join(' '))+'</p><details><summary>Why this route? What should I consider?</summary><p>'+esc(idea.warnings.join(' '))+'</p><p class="small-muted">Rule-based matching, not a prediction of outcomes or earnings.</p></details></div><div class="result-buttons">'+btn('suggest','Use this path','data-category="'+m.category.id+'" data-goal="'+m.goal.id+'"',i===0)+btn('review','Review on map','data-category="'+m.category.id+'" data-goal="'+m.goal.id+'"')+'</div></article>'
 }).join('')+'</div>';
}
function savedRow(row,i){const p=planFor(row.state);return '<article class="history-row"><div><strong>'+esc(p.goal.label)+'</strong><p>'+esc([p.choice.label,p.platform?.label].filter(Boolean).join(' · '))+' · '+row.completed.length+' / '+p.steps.length+' steps</p></div><div class="result-buttons">'+btn('resume',row.completed.length===p.steps.length?'Review':'Continue','data-index="'+i+'"')+btn('remove','Remove','data-index="'+i+'"')+'</div></article>'}
function milestones(plan,completed){
 const d=new Map();for(let i=0;i<plan.steps.length;i++){const title=milestoneFor(plan,i),row=d.get(title)||{done:0,total:0};row.total++;if(completed.includes(i))row.done++;d.set(title,row)}
 return '<ol class="milestones">'+[...d].map(([title,row])=>'<li><span class="mile-mark">'+(row.done===row.total?'✓':'○')+'</span><div><strong>'+esc(title)+'</strong><p>'+row.done+' / '+row.total+' steps</p></div></li>').join('')+'</ol>'
}
export function dashboardHtml({current,saved,history,bookmarks,prefs,query,started,stuck,partial,legacy,consent='unset',collecting=false,trafficConsent='unset',trafficAvailable=false}){
 const plan=current?planFor(current.state):null,completed=current?.completed||[];
 const complete=saved.filter(r=>r.completed.length===planFor(r.state).steps.length).length;
 const historyHtml=history.slice(0,16).map(r=>'<li><time datetime="'+esc(r.at)+'">'+esc(new Date(r.at).toLocaleDateString(undefined,{month:'short',day:'numeric'}))+'</time><div><strong>'+esc(r.goal)+'</strong><p>'+esc(r.text)+'</p></div></li>').join('');
 const bookmarked=bookmarks.filter(id=>resources[id]).map(id=>'<li>'+link({...resources[id],id})+' '+btn('unbookmark','Remove','data-id="'+esc(id)+'"')+'</li>').join('');
 const currentSaved=plan&&saved.some(r=>journeyKey(r.state)===journeyKey(current.state));
 return '<div class="dash-shell"><header class="dash-heading"><div><p class="eyebrow">Your workspace</p><h1>Dashboard.</h1><p>Pick up where you left off. One meaningful step at a time.</p></div>'+btn('map','Back to map')+'</header>'+
 '<div class="dash-grid"><section class="dash-section today"><h2 class="section-label">Today</h2>'+(plan?taskView(plan,completed,prefs,started,bookmarks)+(stuck?stuckView(plan,completed,prefs):'')+(!currentSaved?'<p class="small-muted">Start now to keep this journey on this device.</p>':''):('<h2>What are you working towards?</h2><p class="task-large">Make your first move.</p><p class="small-muted">Find a goal below, or follow a branch in the map. Your personal next move will appear here.</p><div class="dash-actions">'+btn('find','Find a goal','',true)+btn('map',partial?'Continue your map':'Explore the map')+'</div>'))+'</section>'+
 '<section class="dash-section prefs"><h2 class="section-label">Your preferences</h2>'+preferenceForm(prefs)+'</section></div>'+
 '<section class="dash-section find-section" id="find-section"><h2 class="section-label">Find your next move</h2><h3>What are you trying to achieve?</h3><form id="goal-search" class="goal-search"><input name="goal" id="goal-query" type="search" placeholder="e.g. learn AI from scratch" value="'+esc(query)+'" maxlength="180" aria-label="Describe your goal"><button class="dash-button primary" type="submit">Find a path</button></form><div id="search-results">'+searchView(query,prefs)+'</div></section>'+
 '<div class="dash-grid lower"><section class="dash-section"><h2 class="section-label">Your journeys</h2><p class="small-muted">'+saved.length+' saved · '+complete+' completed</p>'+(partial?'<p>'+btn('map','Continue unfinished map')+'</p>':'')+(saved.length?saved.map(savedRow).join(''):'<p class="small-muted">No saved journeys yet.</p>')+(legacy.length?'<h3>Previous version</h3>'+legacy.map((r,i)=>'<div class="history-row"><div>'+esc(categories.find(c=>c.id===r.state.category)?.goals.find(g=>g.id===r.state.goal)?.label)+'</div>'+btn('legacy','Continue','data-index="'+i+'"')+'</div>').join(''):'')+'</section>'+
 '<section class="dash-section"><h2 class="section-label">Milestones</h2>'+(plan?milestones(plan,completed):'<p class="small-muted">Your milestones appear when you have a journey.</p>')+'<h3>Saved resources</h3>'+(bookmarked?'<ul class="bookmarks">'+bookmarked+'</ul>':'<p class="small-muted">Bookmark a resource from its detail panel to return here.</p>')+'</section></div>'+
 '<section class="dash-section"><h2 class="section-label">Activity history</h2>'+(historyHtml?'<ul class="activity-history">'+historyHtml+'</ul>':'<p class="small-muted">Your real completed steps will appear here. Nothing is tracked until you start or check a task.</p>')+'</section>'+
 '<section class="dash-section">'+telemetrySettings(consent,collecting,trafficConsent,trafficAvailable)+'</section><footer class="dash-footer">Goals, preferences, and history stay on this browser. No account, live AI, or cross-device sync. Resource access and rules may change.</footer></div>';
}

export function telemetrySettings(consent,collecting,trafficConsent='unset',trafficAvailable=false){
 const status=collecting?'Enabled':consent==='enabled'?'Opted in, but not collecting (service unavailable, expired, or blocked)':'Off';
 return '<div class="telemetry-settings"><h2 class="section-label">Optional product feedback</h2><p>Help us understand whether thenwhat. is useful. If you opt in, this browser sends only aggregate events: journey starts, task completions, stuck clicks, return days and interest in the six planned areas. Goal text, searches, task text, preferences and history stay on your device. We do not store visitor IDs or fingerprints in the analytics collector. Host network/security services may process ordinary request metadata. Aggregate cohort counters are retained through their 90-day window; global rate limits reduce spam without tracking identities.</p><p class="small-muted">Counts describe consenting browsers, not people; they are approximate. PDF requests contain only public catalog choices, not typed goals or saved progress. You can turn this off anytime. Status: <strong>'+esc(status)+'</strong>.</p><div class="dash-actions">'+(collecting?'': '<button class="dash-button'+(consent==='enabled'?'':' primary')+'" data-consent="enable">Enable optional feedback</button>')+ (consent==='disabled'?'':'<button class="dash-button" data-consent="disable">'+(consent==='unset'?'No thanks':'Turn analytics off')+'</button>')+'</div>'+trafficSettings(trafficConsent,trafficAvailable)+'</div>';
}

function trafficSettings(consent,available){
 if(!available)return '';
 return '<h3 class="section-label">Optional visitor analytics</h3><p>Separately, if you opt in, Vercel Web Analytics counts visits, referring sites, approximate country, browser and device type. It does not receive your goals, searches or progress from this app. Page URL query strings and fragments are excluded. Vercel uses a daily visitor hash, not cookies, for approximate traffic counts; the Hobby reporting window is 30 days. <a href="https://vercel.com/docs/analytics" target="_blank" rel="noopener noreferrer">How Vercel measures visits</a>.</p><p class="small-muted">Status: <strong>'+esc(consent==='enabled'?'Opted in':'Off')+'</strong>. You can change this at any time.</p><div class="dash-actions">'+(consent==='enabled'?'<button class="dash-button" data-traffic-consent="disable">Turn visitor analytics off</button>':'<button class="dash-button primary" data-traffic-consent="enable">Enable visitor analytics</button>'+(consent==='unset'?'<button class="dash-button" data-traffic-consent="disable">No thanks</button>':''))+'</div>';
}
