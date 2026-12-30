import {categories} from './goals.js';
import {blueprints,platforms} from './depth.js';
import {resources} from './resources.js';
import {isPublishingGoal,isAvailableMarket,goalGroup} from './market-status.js';
import {planFor,journeyKey,sanitizeState} from './deep-engine.js';

// Plain-language aliases are curated, not an external search or a model.
const aliases={
 automate:['automate','repetitive work','automation','without coding','low code','no code','workflow','zapier','n8n','automate tasks','app automation'],
 'learn-ai':['learn ai','artificial intelligence','machine learning','llm','language model','ai from scratch','understand ai','train model','prompting'],
 shorts:['faceless','without showing my face','earn online','short form','shorts','reels','youtube','video ideas','content creator','tiktok','make videos'],
 design:['social graphics','thumbnails','post designs','design posts','graphics','social posts','carousel','poster'],
 'fashion-creator':['fashion creator','fashion content','outfit videos','styling','wardrobe','fashion influencer','grwm','thrift'],
 'first-game':['make a game','game development','game engine','godot','gdevelop','first game','video game','no code game'],
 'virtual-world':['virtual world','roblox studio','3d world','blender scene','metaverse','3d environment'],
 movement:['exercise','fitness','get active','walking','physical activity','move more','workout'],
 sleep:['sleep','insomnia','sleep better','bedtime','rest','sleep habits'],
 budget:['budget','save money','spending','expenses','personal finance','manage money','5000','5,000','financial planning'],
 invest:['invest','stocks','investing risk','investment','mutual funds','securities','financial scam'],
 code:['build an app','build a website','website','learn coding','programming','learn to code','javascript','python','computer science','web app'],
 math:['math','mathematics','algebra','calculus','arithmetic','fractions'],
 electronics:['electronics','arduino','circuits','led','breadboard','raspberry pi'],
 simulation:['robotics','robot simulation','simulate a robot','virtual robot','robot sensors'],
 accounts:['account security','password','2fa','two factor','secure account','hacked','phishing','authenticator'],
 'privacy-basics':['privacy','digital footprint','digital exposure','personal data','google privacy','data exposure'],
 connection:['meet people','make friends','lonely','social connection','reconnect','meet new people','community'],
 'safe-dating':['dating','dating app','first date','romance scam','online dating','safe date'],
 fashion:['digital fashion','avatar clothes','virtual clothing','3d clothing','roblox clothes','design outfit','avatar garment'],
 brand:['logo','visual identity','avatar design','personal brand','brand identity','icon','illustration']
};
const norms=s=>String(s??'').toLowerCase().replace(/[^a-z0-9₹\s,]/g,' ').replace(/\s+/g,' ').trim();
const stop=new Set('i want to do a an the with how can my me for from of in and on it this start get help need like would be some what trying achieve your own'.split(' '));
const words=s=>norms(s).split(' ').filter(w=>w.length>1&&!stop.has(w));
export const defaults={country:'other',device:'any',time:'30',budget:'free',experience:'new',format:'any'};
const allowed={country:['india','us','other'],device:['any','phone','desktop'],time:['15','30','60'],budget:['free','flexible'],experience:['new','existing'],format:['any','watch','read','practice']};
export function sanitizePrefs(p={}){return Object.fromEntries(Object.entries(allowed).map(([k,values])=>[k,values.includes(p?.[k])?p[k]:defaults[k]]))}
export function searchIntent(query){
 const q=norms(query),tokens=words(q);if(!tokens.length)return [];
 return categories.filter(c=>c.available).flatMap(category=>category.goals.map(goal=>{
  const phrases=[...new Set([...(aliases[goal.id]||[]),...(goal.keywords||[]).map(norms).filter(Boolean),...(goal.id==='ed6-career-direction'?['career shift','career switch','career change','change career','switch career']:[]),...(goal.id==='fr-graphic-designer'?['graphic designer','graphic design freelancer','freelance graphic designer']:[])])],matched=phrases.filter(a=>q.includes(a));
  const corpus=norms([goal.label,goal.detail,category.label,...goal.choices.map(x=>x.label+' '+x.detail),...phrases].join(' '));
  const overlap=tokens.filter(t=>corpus.split(' ').some(w=>w===t||t.length>=4&&w.startsWith(t)));
  const labelWords=words(goal.label);const labelMatches=tokens.filter(t=>labelWords.some(w=>w===t||t.length>=4&&w.startsWith(t)));
  const score=matched.reduce((n,m)=>n+(m.includes(' ')?8:4),0)+overlap.length+labelMatches.length;
  return {category,goal,score,matched:matched.slice(0,3),overlap,labelMatches};
 })).filter(x=>x.matched.length>0||x.labelMatches.length>=2&&x.labelMatches.length/tokens.length>=.5||x.score>=3&&x.overlap.length>=2&&x.overlap.length/tokens.length>=.66||tokens.length===1&&x.score>=1).sort((a,b)=>b.score-a.score).slice(0,4);
}
const chooseRules={
 automate:[['code',/\b(code|developer|git|script|ci)\b/]],'learn-ai':[['models',/\b(model|models|llm|python|training|evaluate|evaluation)\b/]],
 shorts:[['camera',/\b(on camera|show my face|talking head)\b/]],design:[['photo',/\b(photo|photos|image|thumbnail|collage)\b/]],
 'fashion-creator':[['analysis',/\b(analysis|commentary|faceless|trend research)\b/],['thrift',/\b(thrift|budget|cheap|rewear)\b/]],
 'first-game':[['code',/\b(godot|coding|engine|programming)\b/]],'virtual-world':[['scene',/\b(blender|scene|render|3d environment)\b/]],
 movement:[['understand',/\b(guidelines|understand|health condition)\b/]],sleep:[['problems',/\b(insomnia|persistent|doctor|problem|problems)\b/]],
 code:[['cs',/\b(computer science|algorithms|python|cs50)\b/]],math:[['higher',/\b(algebra|calculus|higher)\b/]],
 electronics:[['board',/\b(own|already have|arduino board|have an arduino)\b/]],simulation:[['logic',/\b(sensor|sensors|logic)\b/]],
 accounts:[['2fa',/\b(2fa|two factor|authenticator)\b/]],'privacy-basics':[['google',/\bgoogle\b/]],
 connection:[['existing',/\b(reconnect|old friends|existing)\b/]],'safe-dating':[['inperson',/\b(in person|first date|meeting)\b/]],
 fashion:[['3d',/\b(3d|blender|garment)\b/]],brand:[['illustrated',/\b(illustration|drawing|illustrated)\b/]]
};
const focusRules={shorts:[['workflow',/\b(already have ideas|workflow|production|edit)\b/]],design:[['assets',/\b(asset|assets|template|templates)\b/]],'fashion-creator':[['resources',/\b(workflow|already have ideas|production)\b/]],automate:[['test',/\b(test|reliable|safe)\b/]],'learn-ai':[['evaluate',/\b(evaluation|evaluate|benchmark)\b/]],'first-game':[['practice',/\b(practice|learn by example)\b/]],'virtual-world':[['release',/\b(publish|earn|release)\b/]],sleep:[['help',/\b(doctor|persistent|help)\b/]],budget:[['track',/\b(track|tracking|spending|expenses)\b/]],invest:[['fraud',/\b(scam|fraud)\b/]],code:[['projects',/\b(build|project|projects|app|website)\b/]],math:[['textbook',/\b(textbook|reading)\b/]],electronics:[['hardware',/\b(own|already have|have an arduino)\b/]],simulation:[['learn',/\b(building blocks|concepts)\b/]],accounts:[['recovery',/\b(recover|recovery|2fa)\b/]],'privacy-basics':[['fraud',/\b(fraud|scam)\b/]],connection:[['existing',/\b(reconnect|old friends)\b/]],'safe-dating':[['meeting',/\b(first date|in person|meeting)\b/]],fashion:[['preview',/\b(publish|preview|release)\b/]],brand:[['licensed',/\b(asset|assets|licensed)\b/]]};
function optionBy(rules,query,options,fallback){
 const id=(rules||[]).find(([_,re])=>re.test(query))?.[0];if(options.some(o=>o.id===id))return id;if(rules)return fallback||options[0].id;
 const q=words(query),ranked=options.map((o,i)=>({id:o.id,score:q.filter(w=>words([o.label,o.detail,...(o.keywords||[])].join(' ')).includes(w)).length+(norms(query).includes(norms(o.label))?8:0),i})).sort((a,b)=>b.score-a.score||a.i-b.i);
 return ranked[0]?.score>0?ranked[0].id:fallback||options[0].id;
}
function platformFor(goal,choice,q){if(/\byoutube\b/.test(q))return 'youtube';if(/\binstagram|reels\b/.test(q))return 'instagram';if(/\bpinterest|pins\b/.test(q))return 'pinterest';if(/\b(twitter|on x)\b/.test(q))return 'x';if(/\bshorts\b/.test(q))return 'youtube';if(goal==='shorts')return 'youtube';if(goal==='fashion-creator'&&choice==='analysis')return 'x';if(goal==='fashion-creator')return 'instagram';return 'pinterest'}
export function suggestRoute(categoryId,goalId,query='',preferences={}){
 const category=categories.find(c=>c.id===categoryId),goal=category?.goals.find(g=>g.id===goalId);if(!goal||!category.available)return null;
 const p=sanitizePrefs(preferences),q=norms(query),b=blueprints[goal.id];
 const country=/\b(india|indian)\b/.test(q)?'india':/\b(united states|usa|us)\b/.test(q)?'us':p.country;
 const phone=/\b(phone|mobile|android|iphone)\b/.test(q)||p.device==='phone'&&!/\b(desktop|computer|laptop)\b/.test(q);
 const experience=/\b(beginner|from scratch|starting out)\b/.test(q)?'new':p.experience;
 let choice=optionBy(chooseRules[goal.id],q,goal.choices,goal.id==='privacy-basics'?'general':null);
 if(goal.id==='shorts'&&/faceless|without showing|no face/.test(q))choice='faceless';
 if(category.id==='finance')choice=country;
 const regional=goal.choices.some(o=>o.id==='india')&&goal.choices.some(o=>o.id==='us')?(country==='other'?(goal.choices.find(o=>['other','general','practice'].includes(o.id))?.id||null):country):null;if(regional)choice=regional;
 if(goal.id==='electronics'&&p.budget==='free'&&!/\b(own|already have|have an arduino)\b/.test(q))choice='none';
 if(goal.id==='movement'&&p.time==='15')choice='start';
 let focus=optionBy(focusRules[goal.id],q,b.options);
 if(goal.id==='shorts'&&!/\b(already have ideas|workflow|production|edit)\b/.test(q))focus='ideas';
 if(goal.id==='math'&&p.format==='read')focus='textbook';
 if(goal.id==='code'&&p.format==='practice')focus='projects';
 if(goal.id==='electronics'&&choice==='none')focus='sim';
 if(!chooseRules[goal.id]&&p.budget==='free'&&!regional){
  const explicit=words(q),scores=goal.choices.map(o=>({id:o.id,score:explicit.filter(w=>words(o.label+' '+o.detail).includes(w)).length,free:o.items?.filter(x=>isFree(resources[x.id]||{})).length||0})).sort((a,b)=>b.score-a.score||b.free-a.free);
  if(scores[0]&&scores[0].free>0)choice=scores[0].id;
 }
 const state=sanitizeState({category:category.id,group:goalGroup(goal),goal:goal.id,stage:experience,ready:'yes',choice,context:goal.context?(phone?'phone':'desktop'):null,region:isPublishingGoal(goal)?country:null,platform:isPublishingGoal(goal)?platformFor(goal.id,choice,q):null,focus,completed:[]});
 const plan=planFor(state);if(!plan)return null;
 const reasons=[b.compare[choice]?.best,plan.platform?.best,plan.context?('Workflow for '+plan.context.label.toLowerCase()+'.'):null,category.id==='finance'?('Education matched to '+plan.choice.label+'.'):null].filter(Boolean);
 const warnings=[b.compare[choice]?.tradeoff,plan.platform?.tradeoff];
 if(phone&&(['first-game','virtual-world','simulation','automate','electronics','code'].includes(goal.id)||category.id==='identity'||goal.id.startsWith('ai6-')||goal.id.startsWith('ed6-')&&/website|python|git|sql|spreadsheet|data/i.test(goal.id)||goal.id.startsWith('fr-')&&/graphic|ux|web|video|photo/i.test(goal.id)))warnings.push('Some recommended desktop tools may require a computer. Review access notes before committing; start with the free reading or planning task.');
 if(/without coding|no code|low code/.test(q)&&goal.id==='code')warnings.push('This is a coding learning route, not a general no-code app builder. If you want no-code only, the closest available route is visual automation; no general no-code app-building journey has been curated yet.');
 if(p.budget==='free')warnings.push('Start without paying; actual hardware, account features or future costs may vary.');
 return {state,plan,reasons,warnings:warnings.filter(Boolean)};
}
const isFree=r=>/\bfree\b|\$0\+|zero/i.test(r.cost||'');
const formatRank=(r,f)=>f==='watch'&&/video|youtube/i.test(r.type+' '+r.url)?11:f==='read'&&/guide|doc|pdf|course|education|help|article/i.test(r.type+' '+r.title)?3:f==='practice'&&/tutorial|example|practice|simulat|exercise|course|template|editor/i.test(r.type+' '+r.title)?3:0;
export function resourceKind(r){
 if(r.kind)return r.kind;
 const type=String(r.type||''),title=String(r.title||''),caveat=String(r.caveat||''),url=String(r.url||'');
 if(r.videoId||/youtube\.com\/watch|youtu\.be\//i.test(url)||/video tutorial|video lesson|video course|video series/i.test(type))return 'video';
 if(/browser tool|browser accessibility tool|interactive exercise|interactive learning|interactive lesson|exercises|browser coding|official account tool|official listings tool|official career portal|official course platform|web course|web tool|web learning|self-assessment|browser exercise|practice tool|diagnostic|online practice|web app|account security|online editor/i.test(type))return 'browser';
 if(/install|requires local setup|run locally|self-host|desktop|source repository|open-source|(^| )local model/i.test(type+' '+caveat)||/github\.com\/[^/]+\/[^/]+$/i.test(url)&&!/guide|exercise/i.test(type))return 'install';
 if(/template|asset/i.test(type+' '+title))return 'template';
 return 'guide';
}
export function rankResources(items,prefs={}){
 const p=sanitizePrefs(prefs),score=r=>(p.experience==='new'?(resourceKind(r)==='browser'?8:resourceKind(r)==='template'?5:resourceKind(r)==='install'?-8:0):0)+(p.device==='phone'&&r.device==='desktop'?-14:0)+(p.budget==='free'&&isFree(r)?4:0)+formatRank(r,p.format)+(p.country==='india'&&/rbi\.org\.in|sebi\.gov\.in|india/i.test(r.url+' '+r.caveat)?2:0)+(p.country==='us'&&/investor\.gov|consumerfinance\.gov|united states/i.test(r.url+' '+r.caveat)?2:0)+(p.device==='phone'&&/phone|mobile|browser|web guide/i.test(r.type+' '+r.caveat)?2:0);
 return [...items].sort((a,b)=>score(b)-score(a));
}
export function nextTask(plan,completed=[],preferences={}){
 const p=sanitizePrefs(preferences),done=new Set(completed);
 // Start with a practical, no-purchase planning move for creators, rather than
 // demanding two full lessons before delivering value.
 const order=['creator','ai','education'].includes(plan.category.id)&&plan.stage.id==='new'?[1,0,...plan.steps.slice(2).map((_,i)=>i+2)]:plan.steps.map((_,i)=>i);
 const index=order.find(i=>!done.has(i));if(index===undefined)return null;
 const group=plan.stepPhases?.[index]?.resources||[];
 const ranked=rankResources(group,p);
 return {index,text:plan.steps[index],minutes:Number(p.time),resource:ranked[0]||null,alternative:ranked[1]||null,shortSession:p.time==='15',milestone:milestoneFor(plan,index),done:done.size,total:plan.steps.length};
}
export function milestoneFor(plan,i){return plan.stepPhases?.[i]?.label||'Put it into practice'}
export function alternateRoute(plan,prefs={}){
 const focus=blueprints[plan.goal.id].options.find(o=>o.id!==plan.focus.id);
 if(focus){const s={category:plan.category.id,goal:plan.goal.id,stage:'existing',ready:'yes',choice:plan.choice.id,context:plan.context?.id,group:goalGroup(plan.goal),region:plan.region?.id,platform:plan.platform?.id,focus:focus.id,completed:[]};if(planFor(s))return {state:sanitizeState(s),label:focus.label}}
 return null;
}
export function safeHistory(raw){
 return Array.isArray(raw)?raw.filter(x=>x&&['started','completed','reopened','finished'].includes(x.kind)&&typeof x.goal==='string'&&typeof x.text==='string'&&typeof x.at==='string'&&Number.isFinite(Date.parse(x.at))).slice(0,250).map(x=>({kind:x.kind,goal:x.goal.slice(0,120),text:x.text.slice(0,600),at:x.at})):[]}

const continuation={
 'fr-graphic-designer':'fr-find-clients','fr-ux-designer':'fr-find-clients','fr-copywriter':'fr-find-clients','fr-video-editor':'fr-find-clients','fr-web-developer':'fr-find-clients','fr-marketer':'fr-find-clients','fr-virtual-assistant':'fr-find-clients','fr-photographer-illustrator':'fr-find-clients','fr-portfolio':'fr-find-clients','fr-find-clients':'fr-pricing-scope','fr-pricing-scope':'fr-delivery','fr-delivery':'fr-portfolio',
 'cr-strategy':'cr-creator-workflow','cr-youtube-long':'cr-creator-measure','cr-instagram':'cr-creator-measure','cr-pinterest-x':'cr-creator-measure','cr-ugc':'cr-creator-money','cr-newsletter':'cr-creator-measure','cr-podcast':'cr-creator-measure','cr-creator-measure':'cr-creator-money','cr-creator-workflow':'cr-creator-measure','cr-live-creator':'cr-creator-measure',
 'ai6-literacy':'ai6-prompt-work','ai6-prompt-work':'ai6-office-automation','ai6-no-code-app':'ai6-demo','ai6-office-automation':'ai6-small-business-workflow','ai6-small-business-workflow':'ai6-dev-ci','ai6-dev-ci':'ai6-demo','ai6-local-models':'ai6-rag','ai6-rag':'ai6-evaluation','ai6-dataset':'ai6-evaluation','ai6-evaluation':'ai6-demo','ai6-agents':'ai6-evaluation','ai6-privacy-ai':'ai6-evaluation',
 'sec6-account-recovery':'sec6-passwords-passkeys','sec6-passwords-passkeys':'sec6-scam-safety','sec6-scam-safety':'sec6-personal-footprint','sec6-mobile-security':'sec6-computer-hardening','sec6-computer-hardening':'sec6-backup-recovery','sec6-safe-sharing':'sec6-personal-footprint','sec6-networks':'sec6-backup-recovery','sec6-backup-recovery':'sec6-small-team','sec6-small-team':'sec6-secure-projects','sec6-career-foundations':'sec6-secure-projects',
 'ed6-study-plan':'ed6-career-direction','ed6-english':'ed6-interview','ed6-website':'ed6-git','ed6-python':'ed6-data-analysis','ed6-git':'ed6-resume','ed6-spreadsheets':'ed6-sql','ed6-sql':'ed6-data-analysis','ed6-data-analysis':'ed6-resume','ed6-career-direction':'ed6-resume','ed6-resume':'ed6-interview','ed6-interview':'ed6-internship','ed6-internship':'ed6-certification'
};
export function nextRelated(plan,prefs={}){
 let next=continuation[plan.goal.id];
 if(plan.goal.id.startsWith('fr-')&&!['fr-portfolio','fr-find-clients','fr-pricing-scope','fr-delivery'].includes(plan.goal.id)&&plan.focus.id!=='portfolio')next='fr-portfolio';
 const goal=categories.find(c=>c.id===plan.category.id)?.goals.find(g=>g.id===next);
 if(goal){
  const route=suggestRoute(plan.category.id,goal.id,goal.label,{...prefs,experience:'existing'});
  if(route)return {state:route.state,label:goal.label};
 }
 return alternateRoute(plan,prefs);
}

export function upcomingSearch(query){
 const q=norms(query),tokens=words(q);
 return categories.filter(c=>!c.available).filter(c=>c.goals.some(g=>(aliases[g.id]||[]).some(a=>q.includes(a)))||tokens.some(t=>words(c.label).includes(t)));
}
