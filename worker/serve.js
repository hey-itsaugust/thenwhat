// Build substitutes a map of known, locally curated static assets.
const STATIC_ASSETS = __STATIC_ASSETS__;
function serveAsset(request){
 if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
 const url=new URL(request.url),path=url.pathname==='/'?'/index.html':url.pathname;
 if(!Object.hasOwn(STATIC_ASSETS,path))return new Response('Not found',{status:404,headers:{'Cache-Control':'no-store'}});
 const asset=STATIC_ASSETS[path],headers={'Content-Type':asset.type,'Cache-Control':path.endsWith('.jpg')||path.endsWith('.png')||path.endsWith('.webp')?'public, max-age=3600':'no-cache','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
 let content=asset.text;if(asset.base64){const raw=atob(asset.base64),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));content=bytes}
 return new Response(request.method==='HEAD'?null:content,{headers});
}
export default {
 async fetch(request,env,ctx){
  const guide=handleGuide(request);if(guide!==null)return guide;
  const feedback=await handleFeedback(request,env);if(feedback!==null)return feedback;
  const analytics=await handleTelemetry(request,env);
  if(analytics!==null)return analytics;
  return serveAsset(request);
 }
};
