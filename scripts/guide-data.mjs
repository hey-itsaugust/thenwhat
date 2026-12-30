import {categories,stage} from '../dist/goals.js';
import {blueprints,regionOptions,platforms} from '../dist/depth.js';
import {planFor} from '../dist/deep-engine.js';
import {isPublishingGoal,goalGroup} from '../dist/market-status.js';
import {guideRouteKey} from '../dist/guide-links.js';
import {resources} from '../dist/resources.js';
// The downloadable PDF is generated from published catalog values only.
// A visitor's text or completed-task history is never passed to this handler.
function ref(r){return {name:r.name,title:r.title,url:r.url,action:r.action,cost:r.cost}}
export function guideData(){
 const tool={},roadmap={};
 for(const [id,r] of Object.entries(resources))if(Array.isArray(r.steps)){
  tool[id]={name:r.name,title:r.title,url:r.url,cost:r.cost,caveat:r.caveat,steps:r.steps,checked:r.checked,action:r.action,tutorialLinks:(r.tutorialIds||[]).map(id=>resources[id]).filter(Boolean).map(ref)};
 }
 for(const c of categories)for(const g of c.goals)for(const ch of g.choices)for(const cx of g.context?.options||[{id:null}])for(const st of stage.options)for(const region of isPublishingGoal(g)?regionOptions:[{id:null}])for(const platform of isPublishingGoal(g)?platforms:[{id:null}])for(const focus of blueprints[g.id].options){
  const s={category:c.id,group:goalGroup(g),goal:g.id,stage:st.id,ready:'yes',choice:ch.id,context:cx.id,region:region.id,platform:platform.id,focus:focus.id},p=planFor(s);if(!p)continue;
  roadmap[guideRouteKey(s)]={goal:{id:g.id,label:g.label},stage:{label:st.label},choice:{label:ch.label},context:p.context?{label:p.context.label}:null,platform:p.platform?{label:p.platform.label}:null,outcome:p.outcome,steps:p.steps,tryNow:p.tryNow.map(ref).slice(0,6),items:p.items.slice(0,4).map(ref),videos:p.videos.slice(0,6).map(ref)};
 }
 return {tool,roadmap};
}
