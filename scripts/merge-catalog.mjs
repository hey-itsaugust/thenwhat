import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url);
const input={ai:'ai',creator:'creator',freelance:'creator',education:'education',security:'privacy'};
const resources={},goals={},blueprints={};
const normalizeSecurity={
 'Account protection':'Account & scam protection','Scam protection':'Account & scam protection','Device protection':'Devices & networks','Network safety':'Devices & networks','Creator and freelancer privacy':'Personal & professional privacy','Personal privacy':'Personal & professional privacy','Data protection':'Backup & business protection','Business security':'Backup & business protection','Developer security':'Developer & career security','Career foundations':'Developer & career security'
};
for(const [file,category] of Object.entries(input)){
 const data=JSON.parse(await readFile(new URL('curation/'+file+'.json',root),'utf8'));
 assert.ok(data.resources&&Array.isArray(data.goals)&&data.blueprints);
 const seen=new Set();
 for(const [id,r] of Object.entries(data.resources)){
  assert.ok(!Object.hasOwn(resources,id),'Resource collision: '+id);
  assert.ok(/^[a-z0-9_-]+$/i.test(id),id);assert.ok(new URL(r.url).protocol==='https:',id);
  for(const field of ['name','title','type','cost','caveat','checked','verification','domain'])assert.ok(typeof r[field]==='string'&&r[field].trim(),id+' '+field);
  resources[id]=r;
 }
 const checkItems=(items,key)=>{assert.ok(Array.isArray(items)&&items.length>0,key);for(const it of items){assert.ok(data.resources[it.id],key+' missing '+it.id);assert.ok(typeof it.action==='string'&&it.action.trim(),key);seen.add(it.id)}};
 for(const g of data.goals){
  assert.ok(!Object.hasOwn(blueprints,g.id),'Goal collision '+g.id);
  assert.ok(g.label&&g.detail&&g.group&&g.question&&Array.isArray(g.keywords),g.id);
  assert.ok(g.choices.length>=2,g.id);
  if(file==='security')g.group=normalizeSecurity[g.group]||g.group;
  const b=data.blueprints[g.id];assert.ok(b&&b.outcome&&b.question,g.id);
  assert.equal(b.learn.length,2,g.id);checkItems(b.learn,g.id+' learning');
  for(const c of g.choices){assert.ok(c.id&&c.label&&c.detail&&c.why&&c.steps.length>=3,g.id+' '+c.id);checkItems(c.items,g.id+' choice '+c.id);assert.ok(b.compare[c.id]?.best&&b.compare[c.id]?.tradeoff&&b.compare[c.id]?.access,g.id+' compare '+c.id)}
  assert.ok(b.options.length>=2,g.id);for(const f of b.options){assert.ok(f.label&&f.detail&&f.steps.length>=3,g.id+' '+f.id);checkItems(f.items,g.id+' follow-up '+f.id)}
  (goals[category]??=[]).push(g);blueprints[g.id]=b;
 }
 assert.equal(seen.size,Object.keys(data.resources).length,file+' has unreferenced resources');
 assert.equal(Object.keys(data.blueprints).length,data.goals.length,file+' blueprint count');
 console.log(file+': '+data.goals.length+' goals, '+seen.size+' referenced resources');
}
const count=Object.values(goals).flat().length;
const urls=new Set(Object.values(resources).map(r=>r.url));
await writeFile(new URL('dist/launch-catalog.js',root),'// Built from verified curation files; do not edit the generated catalog manually.\nexport const launchResources='+JSON.stringify(resources,null,2)+';\nexport const launchGoals='+JSON.stringify(goals,null,2)+';\nexport const launchBlueprints='+JSON.stringify(blueprints,null,2)+';\n');
console.log('Merged: '+count+' new goal journeys, '+Object.keys(resources).length+' resource records, '+urls.size+' distinct exact URLs.');
