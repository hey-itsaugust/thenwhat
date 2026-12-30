import {feedbackLimits} from './d1-feedback.js';
const FEEDBACK_RECORD=`
local m=tonumber(redis.call('GET',KEYS[1]) or '0')
local d=tonumber(redis.call('GET',KEYS[2]) or '0')
if m>=tonumber(ARGV[1]) or d>=tonumber(ARGV[2]) then return 0 end
redis.call('INCR',KEYS[1]); redis.call('EXPIREAT',KEYS[1],ARGV[3])
redis.call('INCR',KEYS[2]); redis.call('EXPIREAT',KEYS[2],ARGV[4])
redis.call('LPUSH',KEYS[3],ARGV[5]); redis.call('EXPIREAT',KEYS[3],ARGV[6])
return 1
`;
const key=(type,value)=>'thenwhat:feedback:v1:'+type+':'+value;
export function createRedisFeedback({url,token,fetcher=fetch,limits=feedbackLimits}={}){
 if(!url||!token)return null;
 const parsed=new URL(url);if(parsed.protocol!=='https:'||parsed.username||parsed.password||parsed.search||parsed.hash)throw Error('Invalid feedback storage');
 const base=parsed.href.replace(/\/$/,'');
 async function call(args){
  const r=await fetcher(base,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(6000)});
  if(!r.ok)throw Error('Feedback storage unavailable');
  const payload=await r.json();if(payload.error)throw Error('Feedback storage error');return payload.result;
 }
 return {
  async record(entry,ms){
   const minute=Math.floor(ms/60000),day=Math.floor(ms/86400000),date=new Date(ms).toISOString().slice(0,10);
   const result=await call(['EVAL',FEEDBACK_RECORD,3,key('minute',minute),key('day',day),key('responses',date),limits.minute,limits.day,(minute+1)*60,(day+1)*86400,JSON.stringify(entry),(day+91)*86400]);
   if(result!==1&&result!==0&&result!=='1'&&result!=='0')throw Error('Invalid feedback response');
   return Number(result)===1;
  },
  async report(day){
   const result=await call(['LRANGE',key('responses',day),0,249]);if(!Array.isArray(result))throw Error('Invalid feedback report');
   return result.map(x=>JSON.parse(x)).filter(x=>['yes','partly','no'].includes(x.answer)&&typeof x.comment==='string'&&x.comment.length<=300).map(({answer,comment})=>({answer,comment}));
  }
 };
}
