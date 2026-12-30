import {analyticsLimits} from './d1-analytics.js';
// Upstash-compatible Redis REST. Only anonymous UTC cohort counters and global
// budgets. TTLs delete expired cohorts and budgets even when no one visits.
const DAY_MS=86400000;
const RECORD=`
local m=tonumber(redis.call('GET',KEYS[1]) or '0')
local d=tonumber(redis.call('GET',KEYS[2]) or '0')
if m>=tonumber(ARGV[1]) or d>=tonumber(ARGV[2]) then return 0 end
redis.call('INCR',KEYS[1]); redis.call('EXPIREAT',KEYS[1],ARGV[3])
redis.call('INCR',KEYS[2]); redis.call('EXPIREAT',KEYS[2],ARGV[4])
redis.call('HINCRBY',KEYS[3],ARGV[5],1)
redis.call('EXPIREAT',KEYS[3],ARGV[6])
return 1
`;
const date=ms=>new Date(ms).toISOString().slice(0,10);
const key=(kind,value)=>'thenwhat:v1:'+kind+':'+value;
const allowedEvents=new Set(['cohort_start','journey_started','task_done','first_task_done','stuck','returned_d1','returned_within7','upcoming_interest']);
const areas=new Set(['gaming','health','finance','robotics','social','identity']);
export function createRedisAnalytics({url,token,fetcher=fetch,limits=analyticsLimits}={}){
  if(!url||!token)return null;
  const parsed=new URL(url);
  if(parsed.protocol!=='https:'||parsed.username||parsed.password||parsed.search||parsed.hash)throw new Error('Invalid Redis REST configuration');
  const base=parsed.href.replace(/\/$/,'');
  async function call(path,body){
    const response=await fetcher(base+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(6000)});
    if(!response.ok)throw new Error('Analytics storage unavailable');
    return response.json();
  }
  return {
    async record(entry,ms){
      const min=Math.floor(ms/60000),day=Math.floor(ms/DAY_MS),cohort=Math.floor(Date.parse(entry.cohort+'T00:00:00Z')/DAY_MS);
      const result=await call('', ['EVAL',RECORD,3,key('minute',min),key('day',day),key('cohort',entry.cohort),limits.minute,limits.day,(min+1)*60,(day+1)*86400,entry.event+'|'+entry.area,(cohort+91)*86400]);
      if(result.error||![0,1].includes(Number(result.result)))throw new Error('Analytics storage error');
      return Number(result.result)===1;
    },
    async report(ms){
      // Separate expiring hashes per UTC cohort avoid scanning keys or retaining
      // expired rows. Pipeline returns a bounded 91 hashes.
      const dates=Array.from({length:91},(_,i)=>date(ms-(90-i)*DAY_MS));
      const results=await call('/pipeline',dates.map(d=>['HGETALL',key('cohort',d)]));
      if(!Array.isArray(results)||results.length!==dates.length)throw new Error('Invalid analytics storage response');
      const rows=[];
      for(const [i,reply] of results.entries()){
        if(reply.error)throw new Error('Analytics storage error');
        const values=Array.isArray(reply.result)?reply.result:Object.entries(reply.result??{}).flat();
        if(values.length%2)throw new Error('Invalid analytics hash');
        for(let j=0;j<values.length;j+=2){
          const [event,area,...extra]=String(values[j]).split('|'),count=Number(values[j+1]);
          if(extra.length||!allowedEvents.has(event)||(event==='upcoming_interest'?!areas.has(area):area!=='')||!Number.isSafeInteger(count)||count<0)continue;
          rows.push({cohort_date:dates[i],event,area,count});
        }
      }
      return rows.sort((a,b)=>a.cohort_date.localeCompare(b.cohort_date)||a.event.localeCompare(b.event)||a.area.localeCompare(b.area));
    }
  };
}
