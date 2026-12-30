import {nodeGuide} from '../worker/node-guides.js';
// Vercel rewrites the public /guides/:kind/:filename route to this function.
// Reconstruct only a validated catalog path; arbitrary URLs are never fetched.
export default {fetch(request){
  const url=new URL(request.url);
  const kind=url.searchParams.get('kind'), filename=url.searchParams.get('filename');
  if(!/^(tool|roadmap)$/i.test(kind??'')||!(/^[a-z0-9_~-]+\.pdf$/i.test(filename??''))||filename.length>224)
    return new Response('Guide not found',{status:404});
  const target=new URL('/guides/'+kind.toLowerCase()+'/'+filename,url.origin);
  if(url.searchParams.get('download')==='1')target.searchParams.set('download','1');
  return nodeGuide(new Request(target,{method:request.method,headers:request.headers}));
}};
