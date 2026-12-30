import {categories} from './goals.js';
import {goalGroup} from './market-status.js';
import {sequenceFor,planFor} from './deep-engine.js';

// Horizontal, fixed-column layout. All children fan from their actual parent;
// expanding a branch never changes the existing nodes' world coordinates.
export function buildMap(state,compact=false,compactWidth=390){
 const gap=compact?35:31, firstY=44, rootY=firstY+4.5*gap;
 const rootX=compact?87:124, categoryX=compact?137:235;
 const labelWidth=compact?Math.min(183,Math.max(145,compactWidth-categoryX-20)):207;
 const columnStep=compact?labelWidth+52:265;
 const root={id:'root',kind:'root',label:'Explore',detail:'Show or collapse all ten areas.',x:rootX,y:rootY,align:'left',parent:null,selected:!!(state.expanded||state.category)};
 const nodes=[root],questions=[];
 const expanded=!!(state.expanded||state.category);
 const chosen=categories.find(c=>c.id===state.category);
 let parent=root,activeX=root.x,activeY=root.y,lastX=root.x,maxY=firstY+9*gap;
 if(expanded){
  for(const [i,c] of categories.entries()){
   const selected=c.id===chosen?.id,node={id:'category:'+c.id,kind:'category',value:c.id,label:c.label,detail:c.available?c.description:'In development · '+c.description,upcoming:!c.available,x:categoryX,y:firstY+i*gap,align:'right',parent:'root',selected,dim:!!chosen&&!selected};
   nodes.push(node);if(selected)parent=node;
  }
  activeX=lastX=categoryX;activeY=rootY;
 }
 function layoutRow(key,prompt,options,compare=false,end=false){
  const x=parent.x+columnStep,n=options.length,rowGap=compact?55:49;
  const rowStart=Math.max(93,parent.y-(n-1)*rowGap/2),rowParent=parent.id;
  questions.push({text:prompt,x:x+15,y:rowStart-19,compare:compare?key:null});
  options.forEach((o,i)=>{
   const kind=o.kind||key,selected=!o.kind&&(key==='group'?(state.group||(state.goal?goalGroup(chosen?.goals.find(g=>g.id===state.goal)):null)):state[key])===o.id;
   const nd={id:kind+':'+o.id,kind,value:o.id,label:o.label,detail:o.detail,x,y:rowStart+i*rowGap,align:'right',parent:rowParent,selected,dim:!end&&!o.kind&&!!(key==='group'?(state.group||state.goal):state[key])&&!selected,end:end||kind==='learning'};
   nodes.push(nd);if(selected)parent=nd;
  });
  maxY=Math.max(maxY,rowStart+(n-1)*rowGap);
  activeX=lastX=x;activeY=rowStart+(n-1)*rowGap/2;
 }
 if(chosen&&expanded){
  for(const row of sequenceFor(state))layoutRow(row.key,row.prompt,row.options,row.compare);
  const p=planFor(state);if(p)layoutRow('result','Your next moves',[
   ...p.groups[1].items.slice(0,2).map(r=>({id:r.id,kind:'resource',label:r.name,detail:r.title})),
   {id:'library',kind:'library',label:'Resource library',detail:'All curated links, costs and notes'},
   {id:'roadmap',kind:'roadmap',label:'Action roadmap',detail:'Open the complete action checklist'}
  ],false,true);
 }
 const width=Math.max(categoryX+labelWidth+26,lastX+labelWidth+26),height=maxY+44;
 return {width,height,nodes,questions,activeX,activeY,compact,labelWidth,expanded};
}
export function mapEdges(layout){
 const byId=new Map(layout.nodes.map(n=>[n.id,n]));
 return layout.nodes.flatMap(n=>{
  const p=byId.get(n.parent);if(!p)return [];
  const sx=p.x,sy=p.y,ex=n.x,ey=n.y;
  // Leave each label horizontally before fanning, so outgoing paths never
  // pass through nearby sibling labels. The root already ends at its dot.
  const fanX=p.kind==='root'?sx:Math.min(ex-35,sx+layout.labelWidth+17),dx=ex-fanX;
  return [{id:n.id,d:'M '+sx+' '+sy+' H '+fanX+' C '+(fanX+dx*.52)+' '+sy+', '+(ex-dx*.42)+' '+ey+', '+ex+' '+ey,selected:n.selected,dim:n.dim,from:p.id,to:n.id}];
 });
}
