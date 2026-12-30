import {createD1Feedback} from './d1-feedback.js';
const FEEDBACK_MAX_BYTES=1800;
const feedbackAnswers=new Set(['yes','partly','no']);
const feedbackDate=ms=>new Date(ms).toISOString().slice(0,10);
function feedbackResponse(status,body=null,headers={}){
 return new Response(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'",...headers}});
}
function feedbackDay(value,now){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const ms=Date.parse(value+'T00:00:00Z'),today=Date.parse(feedbackDate(now)+'T00:00:00Z');
 return Number.isFinite(ms)&&feedbackDate(ms)===value&&ms<=today&&ms>=today-90*86400000;
}
async function feedbackAuthorized(header,secret){
 if(typeof secret!=='string'||secret.length<24||typeof header!=='string'||header.length>512||!header.startsWith('Bearer '))return false;
 const enc=new TextEncoder(),[a,b]=await Promise.all([crypto.subtle.digest('SHA-256',enc.encode(header.slice(7))),crypto.subtle.digest('SHA-256',enc.encode(secret))]);
 const aa=new Uint8Array(a),bb=new Uint8Array(b);let diff=0;for(let i=0;i<aa.length;i++)diff|=aa[i]^bb[i];return diff===0;
}
async function feedbackRead(request){
 const len=request.headers.get('content-length');
 if(len!==null&&(!/^\d+$/.test(len)||Number(len)>FEEDBACK_MAX_BYTES))return {status:413};
 if(!request.body)return {status:400};
 const reader=request.body.getReader(),chunks=[];let count=0;
 try{
  while(true){const {value,done}=await reader.read();if(done)break;count+=value.byteLength;if(count>FEEDBACK_MAX_BYTES){await reader.cancel();return {status:413};}chunks.push(value);}
  const bytes=new Uint8Array(count);let pos=0;for(const chunk of chunks){bytes.set(chunk,pos);pos+=chunk.byteLength;}
  return {data:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))};
 }catch{return {status:400};}finally{try{reader.releaseLock()}catch{}}
}
export async function handleFeedback(request,env,{now=Date.now}={}){
 const url=new URL(request.url),report=url.pathname==='/api/feedback/report';
 if(!report&&url.pathname!=='/api/feedback')return null;
 const store=env?.FEEDBACK_STORE??(env?.DB?createD1Feedback(env.DB):null);
 const ms=now();
 if(report){
  if(!env?.ANALYTICS_ADMIN_TOKEN)return feedbackResponse(404);
  if(request.method!=='GET')return feedbackResponse(405,null,{Allow:'GET'});
  const auth=request.headers.get('x-thenwhat-report-authorization')||request.headers.get('authorization');
  if(!await feedbackAuthorized(auth,env.ANALYTICS_ADMIN_TOKEN))return feedbackResponse(401);
  if([...url.searchParams.keys()].some(k=>k!=='day')||url.searchParams.getAll('day').length>1)return feedbackResponse(400);
  const day=url.searchParams.get('day')??feedbackDate(ms);if(!feedbackDay(day,ms))return feedbackResponse(400);
  if(!store)return feedbackResponse(503);
  try{
   const submissions=await store.report(day,ms);
   const totals={yes:0,partly:0,no:0};
   for(const entry of submissions)if(feedbackAnswers.has(entry.answer))totals[entry.answer]++;
   return feedbackResponse(200,JSON.stringify({day,totals,submissions}),{'Content-Type':'application/json; charset=utf-8'});
  }catch{return feedbackResponse(503);}
 }
 if(url.search)return feedbackResponse(400);
 if(request.method!=='POST')return feedbackResponse(405,null,{Allow:'POST'});
 if(request.headers.get('origin')!==url.origin)return feedbackResponse(403);
 const site=request.headers.get('sec-fetch-site');if(site!==null&&site!=='same-origin')return feedbackResponse(403);
 if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get('content-type')??''))return feedbackResponse(415);
 const parsed=await feedbackRead(request);if(parsed.status)return feedbackResponse(parsed.status);
 const data=parsed.data;
 if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).sort().join(',')!=='answer,comment'||!feedbackAnswers.has(data.answer)||typeof data.comment!=='string'||data.comment.length>300)return feedbackResponse(400);
 // Voluntary written feedback can contain anything typed by the visitor.
 // No name, email, account, IP, goal, or other field is solicited or accepted.
 if(!store)return feedbackResponse(503);
 try{
  const accepted=await store.record({answer:data.answer,comment:data.comment.trim()},ms);
  return accepted?feedbackResponse(201):feedbackResponse(429,null,{'Retry-After':'60'});
 }catch{return feedbackResponse(503)}
}
