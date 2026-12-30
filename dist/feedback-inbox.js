const form=document.getElementById('inbox-form'),key=document.getElementById('inbox-key'),day=document.getElementById('inbox-day'),status=document.getElementById('inbox-status'),results=document.getElementById('inbox-results'),heading=document.getElementById('inbox-heading'),totals=document.getElementById('inbox-totals'),list=document.getElementById('inbox-list');
const label={yes:'Yes',partly:'Partly',no:'No'};
const today=new Date().toISOString().slice(0,10);day.value=today;day.max=today;day.min=new Date(Date.now()-90*86400000).toISOString().slice(0,10);
let active;
function clear(){results.hidden=true;heading.textContent='';totals.replaceChildren();list.replaceChildren();}
document.getElementById('inbox-lock').addEventListener('click',()=>{active?.abort();active=null;key.value='';clear();status.textContent='Locked.';form.querySelector('button[type="submit"]').disabled=false;});
form.addEventListener('submit',async e=>{
 e.preventDefault();active?.abort();const request=new AbortController();active=request;clear();
 const button=form.querySelector('button[type="submit"]');button.disabled=true;status.textContent='Loading…';
 try{
  const r=await fetch('/api/feedback/report?day='+encodeURIComponent(day.value),{headers:{'X-Thenwhat-Report-Authorization':'Bearer '+key.value},signal:request.signal,cache:'no-store',credentials:'same-origin',referrerPolicy:'no-referrer'});
  if(request!==active)return;
  if(!r.ok){status.textContent=r.status===401?'The owner report key was not accepted.':r.status===404?'The private report is not enabled.':'Feedback is not available right now.';return;}
  const data=await r.json();if(request!==active)return;
  heading.textContent='Responses for '+data.day;
  for(const [name,display] of Object.entries(label)){const span=document.createElement('span');span.textContent=display+': '+(data.totals?.[name]??0);totals.append(span);}
  for(const entry of data.submissions??[]){if(!Object.hasOwn(label,entry.answer))continue;const item=document.createElement('article'),title=document.createElement('strong'),text=document.createElement('p');item.className='inbox-entry';title.textContent=label[entry.answer];text.textContent=entry.comment||'No written note.';item.append(title,text);list.append(item);}
  status.textContent=data.submissions?.length?'Private feedback loaded.':'No feedback for this date.';
  results.hidden=false;
 }catch{if(request===active)status.textContent='Could not load feedback.';}finally{if(request===active){button.disabled=false;active=null;}}
});
// Keep the owner secret only in the password input during this view. Never persist it.
window.addEventListener('pagehide',()=>{key.value='';active?.abort();clear();});
