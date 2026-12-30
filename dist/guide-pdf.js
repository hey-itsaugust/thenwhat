// Small browser-local PDF generator. All guide copy is thenwhat's own;
// source URLs are credited and clickable. No third-party guide is copied.
const normalize=s=>String(s??'').normalize('NFKD').replace(/\p{Mark}/gu,'').replace(/₹/g,'INR ').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/…/g,'...').replace(/·/g,' | ').replace(/[^\x20-\x7e]/g,' ');
const literal=s=>'('+normalize(s).replace(/[\\()]/g,'\\$&')+')';
function lines(text,limit){const out=[];let line='';for(let word of normalize(text).split(/\s+/).filter(Boolean)){if(word.length>limit){if(line){out.push(line);line=''}while(word.length>limit){out.push(word.slice(0,limit));word=word.slice(limit)}}if(line.length+word.length+1>limit){out.push(line);line=word}else line+=(line?' ':'')+word}if(line)out.push(line);return out}
export function buildGuidePdf({title,subtitle='',sections=[]}){
 const W=595,H=842,margin=48;let pages=[],page,y;const start=()=>{
  page={ops:['0 g','0 0 0 rg','0 766 595 76 re f','1 1 1 rg','BT /F2 24 Tf 48 793 Td (thenwhat.) Tj ET','BT /F1 10 Tf 48 777 Td (Know what to do next.) Tj ET','0 0 0 rg'],links:[]};pages.push(page);y=739;
 };
 const text=(str,size=11,bold=false,url)=>{if(y<74)start();page.ops.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+margin+' '+y+' Td '+literal(str)+' Tj ET');if(url&&/^https:\/\//.test(url)){page.ops.push('0.5 w '+margin+' '+(y-2)+' m '+Math.min(W-margin,margin+str.length*size*.47)+' '+(y-2)+' l S');page.links.push({url,y,x2:Math.min(W-margin,margin+str.length*size*.53)})}y-=size+5};
 const para=(str,size=11,bold=false,url)=>{for(const line of lines(str,Math.floor((W-2*margin)/(size*.54))))text(line,size,bold,url);y-=5};
 start();para(title,20,true);if(subtitle)para(subtitle,11);y-=5;
 for(const s of sections){if(y<135)start();para(s.heading,13,true);for(const v of s.items||[]){if(typeof v==='string')para(v);else para(v.text,11,false,v.url)}y-=7}
 const total=pages.length;
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'];let refs=[];
 function add(o){objects.push(o);return objects.length}
 for(let i=0;i<total;i++){const p=pages[i],n=i+1;p.ops.push('0.45 g BT /F1 9 Tf 48 36 Td (Made by thenwhat. | Page '+n+' of '+total+') Tj ET');const stream=p.ops.join('\n')+'\n';const streamRef=add('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');const annots=p.links.map(l=>add('<< /Type /Annot /Subtype /Link /Rect ['+margin+' '+(l.y-3)+' '+l.x2+' '+(l.y+11)+'] /Border [0 0 0] /A << /S /URI /URI '+literal(l.url)+' >> >>'));refs.push(add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+streamRef+' 0 R '+(annots.length?'/Annots ['+annots.map(n=>n+' 0 R').join(' ')+']':'')+' >>'))}
 objects[1]='<< /Type /Pages /Count '+total+' /Kids ['+refs.map(n=>n+' 0 R').join(' ')+'] >>';let pdf='%PDF-1.4\n';const offsets=[0];for(let i=0;i<objects.length;i++){offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+objects[i]+'\nendobj\n'}const xref=pdf.length;pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return new TextEncoder().encode(pdf);
}
export function resourceGuide(r){return buildGuidePdf({title:r.title,subtitle:'A practical quick-start guide | Independently written by thenwhat.',sections:[
 {heading:'Start here',items:[{text:'Open '+r.name+' - '+r.url,url:r.url},r.cost,r.caveat]},
 {heading:'Steps',items:(r.steps||[r.action,'Check the source access notes and try one small example before committing to a plan.']).map((s,i)=>(i+1)+'. '+s)},
 ...(r.tutorialLinks?.length?[{heading:'Optional video walkthrough',items:r.tutorialLinks.map(t=>({text:t.title+' ('+t.name+')',url:t.url}))}]:[]),
 {heading:'Verify your result',items:[r.result||'Check that you produced the outcome you intended. Review your work, and continue your thenwhat. roadmap when ready.','Tool interfaces and free limits can change. This is independent guidance, not a product guarantee. Source checked '+r.checked+'.']}
 ]})}
export function roadmapGuide(p,completed=[]){return buildGuidePdf({title:p.goal.label,subtitle:[p.stage.label,p.choice.label,p.context?.label,p.platform?.label].filter(Boolean).join(' / '),sections:[
 {heading:'Your outcome',items:[p.outcome]},
 {heading:'Your step-by-step roadmap',items:p.steps.map((s,i)=>(i+1)+'. '+(completed.includes(i)?'[Done] ':'[ ] ')+s)},
 {heading:'Practical resources',items:(p.tryNow?.length?p.tryNow:p.items.slice(0,4)).slice(0,6).flatMap(r=>[{text:r.name+' - '+r.title,url:r.url},r.action,r.cost])},
 ...(p.videos?.length?[{heading:'Watch a walkthrough',items:p.videos.slice(0,6).map(r=>({text:r.name+' - '+r.title,url:r.url}))}]:[]),
 {heading:'Keep going',items:['Return to thenwhat. to mark your next task and continue your journey. Resource limits and access may change.']}
 ]})}
export function downloadPdf(bytes,name){const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),a=document.createElement('a');a.href=url;a.download='thenwhat-'+String(name).replace(/[^a-z0-9-]/gi,'-')+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)}
