import {handleFeedback} from './feedback-handler.js';
import {createRedisFeedback} from './redis-feedback.js';
export function vercelFeedback(path,{env=process.env,fetcher=fetch}={}){
 return async request=>{
  const src=new URL(request.url),target=new URL(path+src.search,src.origin);
  try{
   const storage=createRedisFeedback({url:env.UPSTASH_REDIS_REST_URL||env.KV_REST_API_URL,token:env.UPSTASH_REDIS_REST_TOKEN||env.KV_REST_API_TOKEN,fetcher});
   const options={method:request.method,headers:request.headers};
   if(request.body&&request.method!=='GET'&&request.method!=='HEAD'){options.body=request.body;options.duplex='half';}
   return await handleFeedback(new Request(target,options),{FEEDBACK_STORE:storage,ANALYTICS_ADMIN_TOKEN:env.ANALYTICS_ADMIN_TOKEN});
  }catch{return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}})}
 };
}
