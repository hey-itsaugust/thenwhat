import {categories,stage,groupsFor} from './goals.js';
import {resources} from './resources.js';
import {startupByGoal} from './starter-catalog.js';
import {blueprints,regionOptions,platforms} from './depth.js';
import {isPublishingGoal,goalGroup,isAvailableMarket} from './market-status.js';
import {findGoal,planFor as basePlan,sanitizeSaved as oldSaved} from './engine.js';
export const fields=['category','group','goal','stage','ready','choice','context','region','platform','focus'];
export const empty=()=>Object.fromEntries([...fields.map(k=>[k,null]),['completed',[]]]);
const resolve=items=>(items||[]).map(x=>({...resources[x.id],...x})).filter(x=>x.name);
const unique=items=>[...new Map(items.map(x=>[x.id,x])).values()];
// Curated per-goal browser products and videos. Keep all original material
// as alternatives instead of discarding tools that experienced users need.
export function starterItemsFor(s,includeAll=false){
 const group=startupByGoal[s.goal]||{tools:[],videos:[]};
 const compatible=r=>includeAll||!r.platform||!s.platform||s.platform===r.platform;
 const tools=group.tools.map(id=>({...resources[id],id})).filter(r=>includeAll||!(s.context==='phone'&&r.device==='desktop')&&!(s.platform&&s.platform!=='youtube'&&['try-29','try-35'].includes(r.id)));
 if(!includeAll&&s.focus==='portfolio')tools.sort((a,b)=>(['try-0','try-9'].includes(b.id)?1:0)-(['try-0','try-9'].includes(a.id)?1:0));
 const videos=group.videos.map(id=>({...resources[id],id})).filter(compatible);
 // YouTube-only creator lessons cannot be assumed before platform choice.
 return {tools,videos};
}
export const learningFor=s=>{
 const original=resolve(blueprints[s.goal]?.learn);
 if(s.stage==='existing'||!original.length)return original;
 const video=starterItemsFor(s).videos.find(r=>!r.platform||r.platform===s.platform);
 return video?[video,original[0]]:original;
};
function groupForState(s){const {goal}=findGoal(s.category,s.goal);return goal?goalGroup(goal):null}
export function sequenceFor(s){
 const {category,goal}=findGoal(s.category,s.goal);if(!category)return [];
 const rows=[];let proceed=true;
 const row=(key,prompt,options,compare=false)=>{if(!proceed)return;rows.push({key,prompt,options,compare});proceed=options.some(o=>o.id===(key==='group'?(s.group||groupForState(s)):s[key])&&!o.kind)};
 const group=category.available?(s.group||goalGroup(goal)):null;
 if(category.available){
  row('group','Choose an area',groupsFor(category));
  // Infer the group when opening a pre-v6 saved goal.
  if(!s.group&&goal)proceed=true;
 }
 row('goal','Choose your goal',category.available?category.goals.filter(g=>goalGroup(g)===group):category.goals);
 if(!goal)return rows;
 const b=blueprints[goal.id];
 row('stage',stage.question,stage.options);
 row('ready',s.stage==='existing'?'Refresh or skip these lessons':'Learn the essentials first',[
  ...learningFor(s).map((r,i)=>({id:r.id,kind:'learning',label:(i+1)+'. '+r.name,detail:r.title})),
  {id:'yes',label:'Continue to options',detail:'Open the next decision; lessons are optional.'}
 ]);
 row('choice',goal.question,goal.choices,true);
 if(goal.context)row('context',goal.context.question,goal.context.options);
 if(isPublishingGoal(goal)){
  row('region','Where are you based?',regionOptions);
  row('platform','Where will you publish?',platforms,true);
 }
 row('focus',b.question,b.options,true);
 return rows;
}
export function sanitizeState(raw){
 const s=empty();if(!raw||!categories.some(c=>c.id===raw.category))return s;s.category=raw.category;const {category,goal}=findGoal(raw.category,raw.goal);if(category.available&&goal&&!raw.group)raw={...raw,group:goalGroup(goal)};
 for(const f of fields.slice(1)){
  const row=sequenceFor(s).find(r=>r.key===f);
  if(!row){if(f==='group'&&!category.available||f==='context'&&!findGoal(s.category,s.goal).goal?.context||['region','platform'].includes(f)&&!isPublishingGoal(findGoal(s.category,s.goal).goal))continue;break;}
  if(row.options.some(o=>!o.kind&&o.id===raw[f]))s[f]=raw[f];else break;
 }
 const p=planFor(s);if(p&&Array.isArray(raw.completed))s.completed=[...new Set(raw.completed.filter(n=>Number.isInteger(n)&&n>=0&&n<p.steps.length))];return s;
}
export function planFor(s){
 const p=basePlan(s),b=blueprints[s.goal];if(!p||!b||s.ready!=='yes')return null;
 const focus=b.options.find(o=>o.id===s.focus);if(!focus)return null;
 const region=isPublishingGoal(p.goal)?regionOptions.find(o=>o.id===s.region):null,platform=isPublishingGoal(p.goal)?platforms.find(o=>o.id===s.platform):null;
 if(isPublishingGoal(p.goal)&&(!region||!platform))return null;
 const learn=learningFor(s),next=resolve(focus.byChoice?.[s.choice]||focus.items);
 const {tools:tryNow,videos}=starterItemsFor(s),allLessons=unique([...learn,...resolve(b.learn)]);
 const workflowItems=s.stage==='new'?unique([...tryNow,...p.items]):unique([...p.items,...tryNow]);
 const groups=[{label:'Learn first',items:allLessons},{label:'Your chosen workflow',items:workflowItems},...(videos.length?[{label:'Watch a walkthrough',items:videos}]:[]),...(platform?[{label:'Publishing and earning',items:resolve(platform.items)}]:[]),{label:focus.label,items:next}];
 const first=s.stage==='new'?'Review the two learning resources and write one thing you can apply.':'Review or skip the two lessons; identify the one skill you need to improve.';
 const finish='Check your result: '+b.outcome;
 // Preserve old checklist indices; new deep journeys build before portfolio,
 // client-work, or other finishing milestones rather than reversing the order.
 const modern=/^(fr-|cr-|ai6-|ed6-|sec6-)/.test(p.goal.id);
 const workflow=modern?(p.choice.variants?.[s.context]?.steps||p.choice.steps):p.steps;
 const phases=[{label:'Learn the essentials',steps:[first],resources:allLessons}];
 const build={label:'Build a first result',steps:workflow,resources:workflowItems};
 const focusPhase={label:focus.label,steps:focus.steps,resources:next};
 if(modern)phases.push(build,focusPhase);else phases.push({...focusPhase,label:'Prepare a first result'},{...build,label:'Put it into practice'});
 if(platform)phases.push({label:'Publish and review',steps:platform.steps||[],resources:resolve(platform.items)});
 phases.push({label:'Review your outcome',steps:[finish],resources:[]});
 const steps=phases.flatMap(g=>g.steps),stepPhases=phases.flatMap(g=>g.steps.map(()=>({label:g.label,resources:g.resources})));
 return {...p,learn,tryNow,videos,focus,region,platform,groups,items:unique(groups.flatMap(g=>g.items)),steps,stepPhases,outcome:b.outcome};
}
export function comparisonFor(s,key){
 const {goal}=findGoal(s.category,s.goal),b=blueprints[s.goal];if(!b)return null;
 if(key==='platform')return {title:'Compare publishing platforms',intro:'Choose based on your content and audience, not hypothetical earnings. '+(regionOptions.find(r=>r.id===s.region)?.label||'')+' · Check live eligibility before relying on any payout.',rows:platforms.map(p=>({...p,items:resolve(p.items)}))};
 if(key==='choice')return {title:'Compare your options',intro:goal.question,rows:goal.choices.map(o=>({...o,...b.compare[o.id],items:resolve(o.items?.length?o.items:o.variants?.[s.context]?.items||Object.values(o.variants||{}).flatMap(v=>v.items||[]))}))};
 if(key==='focus')return {title:'Compare next steps',intro:b.question,rows:b.options.map(o=>({...o,best:o.detail,access:'See exact linked resources and their access notes.',tradeoff:o.steps[0],items:resolve(o.byChoice?.[s.choice]||o.items)}))};
 return null;
}
export const journeyKey=s=>fields.map(f=>f==='group'?(s.group||((findGoal(s.category,s.goal).category?.available&&findGoal(s.category,s.goal).goal)?goalGroup(findGoal(s.category,s.goal).goal):'')):s[f]||'').join('/');
export function sanitizeSaved(raw){return Array.isArray(raw)?raw.flatMap(v=>{const state=sanitizeState(v?.state),p=planFor(state);if(!p)return [];const completed=Array.isArray(v.completed)?[...new Set(v.completed.filter(n=>Number.isInteger(n)&&n>=0&&n<p.steps.length))]:[];return [{state,completed,savedAt:typeof v.savedAt==='string'?v.savedAt:''}]}).slice(0,50):[]}
export const legacySaved=oldSaved;
export function formatPlan(p,completed=[]){
 const lines=['THENWHAT. — '+p.goal.label,[p.category.label,p.stage.label,p.choice.label,p.context?.label,p.region?.label,p.platform?.label,p.focus.label].filter(Boolean).join(' / '),'',p.why,'Outcome: '+p.outcome,'','YOUR ROADMAP',...p.steps.map((x,i)=>(completed.includes(i)?'[x] ':'[ ] ')+x),''];
 if(p.platform)lines.push('EARNING: '+p.platform.who,p.platform.requirements,p.platform.regions,'');
 for(const g of p.groups){lines.push(g.label.toUpperCase());for(const r of g.items)lines.push(r.name+' — '+r.title,r.url,'Next: '+r.action,'Access: '+r.cost,'Note: '+r.caveat,'Source checked: '+r.checked+' ('+r.verification+')','')}
 if(p.notice)lines.push(p.notice);return lines.join('\n');
}

// A separate library lets a visitor compare all relevant resources without
// pushing every link into the next-task view. Matching still stays local.
export function catalogForGoal(s){
 const {goal}=findGoal(s.category,s.goal),b=blueprints[s.goal];if(!goal||!b)return [];
 const starter=starterItemsFor(s,true);return unique([...starter.tools,...starter.videos,...resolve([...b.learn,...goal.choices.flatMap(c=>[...(c.items||[]),...Object.values(c.variants||{}).flatMap(v=>v.items||[])]),...b.options.flatMap(o=>[...(o.items||[]),...Object.values(o.byChoice||{}).flat()]),...(isPublishingGoal(goal)?platforms.find(p=>p.id===s.platform)?.items||[]:[])])]);
}
