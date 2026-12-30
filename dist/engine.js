import {categories, stage} from './goals.js';
import {resources} from './resources.js';
export const contextFor = goal => goal.context;
export function findGoal(categoryId,goalId){
 const category=categories.find(x=>x.id===categoryId),goal=category?.goals.find(x=>x.id===goalId);
 return {category,goal};
}
export function findChoice(categoryId,goalId,choiceId){
 const {category,goal}=findGoal(categoryId,goalId);return {category,goal,choice:goal?.choices.find(c=>c.id===choiceId)};
}
export function planFor(s){
 const {category,goal,choice}=findChoice(s.category,s.goal,s.choice);
 if(!category||!goal||!choice||!stage.options.some(x=>x.id===s.stage))return null;
 const context=goal.context?.options.find(x=>x.id===s.context);
 if(goal.context&&!context)return null;
 const variant=choice.variants?.[s.context]; if(choice.variants&&!variant)return null;
 const items=(variant?.items||choice.items).map(x=>({...resources[x.id],id:x.id,action:x.action})).filter(x=>x.name);
 const base=variant?.steps||choice.steps;
 const steps= s.stage==='existing'
   ? ["Identify which part of this workflow you've already completed. Start at the first missing step.",...base,"Compare the new result with your previous attempt; keep what improved."]
   : [...base,"Keep the first result small. Review what worked before making the next move."];
 return {category,goal,choice,context,stage:stage.options.find(x=>x.id===s.stage),items,steps,why:variant?.why||choice.why,notice:goal.notice};
}
export function searchGoals(query){
 const words=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
 return categories.flatMap(c=>c.goals.map(g=>({category:c,goal:g}))).filter(({category:c,goal:g})=>{
   const str=[c.label,c.short,c.description,g.label,g.detail,g.question,...g.choices.map(ch=>ch.label+' '+ch.detail)].join(' ').toLowerCase();
   return words.every(word=>str.includes(word));
 });
}
export function journeyKey(s){return [s.category,s.goal,s.choice,s.context||'',s.stage].join('/')}
export function sanitizeSaved(saved){
 return Array.isArray(saved)?saved.flatMap(v=>{
   if(!v||typeof v!=='object'||!v.state||!planFor(v.state))return [];
   const p=planFor(v.state);
   return [{state:{category:p.category.id,goal:p.goal.id,choice:p.choice.id,context:p.context?.id||null,stage:p.stage.id},completed:Array.isArray(v.completed)?[...new Set(v.completed.filter(n=>Number.isInteger(n)&&n>=0&&n<p.steps.length))]:[],savedAt:typeof v.savedAt==='string'?v.savedAt:''}];
 }).slice(0,50):[];
}
export function formatPlan(p,completed=[]){
 const lines=['NEXT MOVE — '+p.goal.label,p.category.label+' / '+p.choice.label+(p.context?' / '+p.context.label:'')+' / '+p.stage.label,'',p.why,'','YOUR ROADMAP',...p.steps.map((x,i)=>(completed.includes(i)?'[x] ':'[ ] ')+x),'','RESOURCES'];
 for(const r of p.items)lines.push(r.name+' — '+r.title,r.url,'Next: '+r.action,'Access: '+r.cost,'Note: '+r.caveat,'Source checked: '+r.checked+' ('+r.verification+')','');
 if(p.notice)lines.push(p.notice);
 return lines.join('\n');
}
