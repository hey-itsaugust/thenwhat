import {handleTelemetry} from './telemetry-handler.js';
import {createRedisAnalytics} from './redis-analytics.js';
export function vercelTelemetry(path,{env=process.env,fetcher=fetch}={}){
  return async request=>{
    const src=new URL(request.url);
    // Vercel route already determines the intended handler. Preserve and reject
    // any actual query string as the shared validator does.
    const target=new URL(path+src.search,src.origin);
    try{
      const storage=createRedisAnalytics({url:env.UPSTASH_REDIS_REST_URL||env.KV_REST_API_URL,token:env.UPSTASH_REDIS_REST_TOKEN||env.KV_REST_API_TOKEN,fetcher});
      const options={method:request.method,headers:request.headers};
      if(request.body&&request.method!=='GET'&&request.method!=='HEAD'){options.body=request.body;options.duplex='half';}
      return await handleTelemetry(new Request(target,options),{ANALYTICS_STORE:storage,ANALYTICS_ADMIN_TOKEN:env.ANALYTICS_ADMIN_TOKEN});
    }catch{return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}});}
  };
}
