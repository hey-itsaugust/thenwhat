import {resources} from './resources.js';
import {localPublisherVisuals} from './preview-policy.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const videoIdFor=r=>typeof r?.videoId==='string'&&/^[\w-]{11}$/.test(r.videoId)?r.videoId:null;
export function videoPreviewHtml(r){
 const id=videoIdFor(r);if(!id)return '';
 const shot=localPublisherVisuals&&typeof r.previewLocal==='string'&&/^previews\/[a-z0-9_-]+\.(jpg|png|webp)$/i.test(r.previewLocal)?r.previewLocal:'';
 const cover=shot?'<img loading="lazy" src="'+esc(shot)+'" alt="">':'<span class="video-cover-label">YouTube tutorial</span>';
 return '<div class="video-preview" data-video-shell="'+esc(id)+'">'+(r.embed!==false?'<button type="button" class="video-cover" data-play-video="'+esc(id)+'" aria-label="Play '+esc(r.title)+' (loads YouTube)">'+cover+'<span class="play-circle" aria-hidden="true">▶</span></button>':'<a class="video-cover" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">'+cover+'<span class="play-circle" aria-hidden="true">▶</span></a>')+'<div class="video-caption"><span>'+esc(r.name)+(r.duration?' · '+esc(r.duration):'')+'</span><a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">Watch on YouTube</a></div>'+ (r.embed!==false?'<small class="video-privacy">Play loads YouTube. External provider terms apply.</small>':'<small class="video-privacy">Watch on the publisher’s page.</small>')+'</div>';
}
export function playerSrc(id){return /^[\w-]{11}$/.test(id)?'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&playsinline=1&rel=0':null}
export function websitePreviewHtml(r){
 const s=r?.sitePreview;
 if(!s||!/^previews\/site-[a-z0-9_-]+\.webp$/i.test(s.file)||!/^https:\/\//.test(s.pageUrl))return '';
 if(!localPublisherVisuals){
  const steps=Array.isArray(r.steps)?r.steps.slice(0,2):[r.action||'Open the publisher page to explore this resource.'];
  return '<figure class="website-preview"><a class="website-shot-link" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer" aria-label="Open '+esc(r.title)+'"><div class="publisher-quick-preview"><small>thenwhat. · resource overview</small><strong>'+esc(r.name)+'</strong><span>'+esc(r.cost)+'</span><ol>'+steps.map(step=>'<li>'+esc(step)+'</li>').join('')+'</ol><span>Open actual website ↗</span></div></a><figcaption><span>Publisher website · preview image not licensed</span><a href="'+esc(s.pageUrl)+'" target="_blank" rel="noopener noreferrer">Original visual source</a></figcaption></figure>';
 }
 const label=s.type==='Public page snapshot'?(s.related?'Publisher site example':'Website snapshot'):s.type==='Official interface screenshot'?'Official interface screenshot':s.related?'Publisher product example':'Publisher product visual';
 return '<figure class="website-preview"><a class="website-shot-link" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer" aria-label="Open '+esc(r.title)+'"><img class="resource-preview-image website-shot" loading="lazy" src="'+esc(s.file)+'" alt="'+esc(label)+' of '+esc(r.name)+'"></a><figcaption><span>'+esc(label)+' · '+esc(s.imageDate||s.checked)+'</span><a href="'+esc(s.pageUrl)+'" target="_blank" rel="noopener noreferrer">Visual source</a></figcaption></figure>';
}
export function resourcePreviewHtml(id,action='',compact=false){
 const r=resources[id];if(!r)return '';
 const image=localPublisherVisuals&&typeof r.previewLocal==='string'&&/^previews\/[a-z0-9_-]+\.(jpg|png|webp)$/i.test(r.previewLocal)?r.previewLocal:null;
 const walkthrough=compact&&(r.tutorialIds||[]).map(id=>resources[id]).find(v=>videoIdFor(v));
 const site=websitePreviewHtml(r),media=videoIdFor(r)?videoPreviewHtml(r):site?(
   walkthrough?'<div class="preview-switcher"><div class="preview-switch-actions" role="group" aria-label="Preview type"><button type="button" data-preview-tab="website" aria-pressed="true">Website</button><button type="button" data-preview-tab="tutorial" aria-pressed="false">Video tutorial</button></div><div data-preview-panel="website">'+site+'</div><div data-preview-panel="tutorial" hidden>'+videoPreviewHtml(walkthrough)+'</div></div>':site
 ):walkthrough?'<p class="preview-type">Tutorial for '+esc(r.name)+'</p>'+videoPreviewHtml(walkthrough):image?'<img class="resource-preview-image" loading="lazy" src="'+esc(image)+'" alt="Publisher-provided preview of '+esc(r.title)+'">':'<div class="preview-source"><span class="preview-source-symbol" aria-hidden="true">↗</span><div><span>'+esc(r.name)+'</span><small>'+esc(r.domain)+'</small><small>'+(localPublisherVisuals?'No verified visual yet':'Open publisher page to preview')+'</small></div></div>';
 return '<div class="resource-preview-content">'+media+'<div class="preview-copy"><span class="preview-type">'+esc(r.type)+(r.duration?' · '+esc(r.duration):'')+'</span><strong>'+esc(r.title)+'</strong><p>'+esc(r.cost)+'</p>'+(action&&!videoIdFor(r)?'<p>'+esc(action)+'</p>':'')+(!compact?'<p class="preview-verification">Checked '+esc(r.checked)+' · '+esc(r.verification)+'</p>':'')+'</div></div>';
}
export function installPreviews(resolveAction){
 const pop=document.getElementById('resource-hover');if(!pop)return;
 let current=null,timer=null,playing=false;
 function hide(){clearTimeout(timer);pop.hidden=true;pop.classList.remove('playing');pop.innerHTML='';current=null;playing=false}
 function schedule(){clearTimeout(timer);if(!playing)timer=setTimeout(()=>{if(!pop.matches(':hover')&&!pop.contains(document.activeElement))hide()},360)}
 function position(target){
  const rect=target.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight,pad=12;
  let x=rect.right+8,y=rect.top;
  if(x+w>innerWidth-pad)x=rect.left-w-8;
  if(x<pad)x=Math.max(pad,Math.min(innerWidth-w-pad,rect.left));
  y=Math.max(pad,Math.min(innerHeight-h-pad,y));pop.style.left=x+'px';pop.style.top=y+'px';
 }
 function show(target){
  clearTimeout(timer);const id=target.dataset.preview;if(!resources[id]||playing)return;
  const r=resources[id],content=resourcePreviewHtml(id,resolveAction?.(id)||r.action||'',true);if(!content)return;
  current=target;pop.innerHTML='<button type="button" class="preview-dismiss" data-preview-dismiss aria-label="Close preview">×</button>'+content+(videoIdFor(r)?'':'<a class="preview-open" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">Open resource</a>');pop.hidden=false;position(target);
 }
 // A lazy thumbnail or video tab can change card height after placement.
 // Reposition against the viewport when the actual dimensions settle.
 const reposition=()=>{if(!pop.hidden&&current?.isConnected)position(current)};
 pop.addEventListener('load',reposition,true);
 if(typeof ResizeObserver==='function')new ResizeObserver(reposition).observe(pop);
 document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const t=e.target.closest('[data-preview]');if(t&&t!==current)show(t);else if(t===current)clearTimeout(timer)});
 document.addEventListener('pointerout',e=>{if(current&&current.contains(e.target)&&!current.contains(e.relatedTarget)&&!pop.contains(e.relatedTarget))schedule()});
 pop.addEventListener('pointerenter',()=>clearTimeout(timer));pop.addEventListener('pointerleave',schedule);
 document.addEventListener('focusin',e=>{const t=e.target.closest('[data-preview]');if(t&&e.target.matches(':focus-visible'))show(t);if(pop.contains(e.target))clearTimeout(timer)});
 document.addEventListener('focusout',e=>{if(current&&current.contains(e.target)&&!current.contains(e.relatedTarget)&&!pop.contains(e.relatedTarget))schedule()});
 document.addEventListener('pointerdown',e=>{if(!pop.contains(e.target)&&(!current||!current.contains(e.target)))hide()},{capture:true});
 window.addEventListener('resize',hide);document.addEventListener('scroll',e=>{if(!pop.contains(e.target))hide()},{capture:true,passive:true});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden)hide()});
 pop.addEventListener('click',e=>{if(e.target.closest('[data-preview-dismiss]'))hide()});
 document.addEventListener('click',e=>{
   const b=e.target.closest('[data-preview-tab]');if(!b)return;const wrap=b.closest('.preview-switcher');if(!wrap)return;
   const mode=b.dataset.previewTab;if(!['website','tutorial'].includes(mode))return;
   for(const el of wrap.querySelectorAll('[data-preview-tab]'))el.setAttribute('aria-pressed',String(el===b));
   for(const el of wrap.querySelectorAll('[data-preview-panel]')){
     const show=el.dataset.previewPanel===mode;el.hidden=!show;
     if(!show){for(const iframe of el.querySelectorAll('iframe.video-player')){const shell=iframe.closest('[data-video-shell]'),id=shell?.dataset.videoShell;const video=Object.values(resources).find(r=>videoIdFor(r)===id);if(video){const host=document.createElement('div');host.innerHTML=videoPreviewHtml(video);shell.replaceWith(host.firstElementChild)}else iframe.remove()}}
   }
   if(pop.contains(wrap)){playing=false;pop.classList.remove('playing');if(current)position(current);}
 });
 // Video iframe is created only after a visitor chooses to load YouTube.
 // Closing the popover or detail destroys its player; never autoplay on hover.
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-play-video]');if(!b)return;
  const id=b.dataset.playVideo,src=playerSrc(id);if(!src)return;
  const shell=b.closest('[data-video-shell]');if(!shell||shell.dataset.videoShell!==id)return;
  const frame=document.createElement('iframe');frame.className='video-player';frame.src=src;frame.title=b.getAttribute('aria-label')||'Video tutorial';frame.referrerPolicy='strict-origin-when-cross-origin';frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;b.replaceWith(frame);
  if(pop.contains(shell)){playing=true;pop.classList.add('playing');position(current)}
 });
 return {hide:()=>{hide();pop.classList.remove('playing')}};
}
