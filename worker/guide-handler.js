// This handler serves only immutable, pre-curated printable guides.
// No D1 writes, no arbitrary content, no visitor completion data.
export function createGuideHandler(GUIDE_DATA,GUIDE_PDF){ return function handleGuide(request){
 const url=new URL(request.url),match=/^\/guides\/(tool|roadmap)\/([a-z0-9_~%-]+)\.pdf$/i.exec(url.pathname);
 if(!url.pathname.startsWith('/guides/'))return null;
 if(!match)return new Response('Guide not found',{status:404});
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
 let key;try{key=decodeURIComponent(match[2])}catch{return new Response('Guide not found',{status:404})}
 if(!/^[a-z0-9_~-]+$/i.test(key)||key.length>220)return new Response('Guide not found',{status:404});
 const kind=match[1].toLowerCase(),data=GUIDE_DATA[kind];if(!Object.hasOwn(data,key))return new Response('Guide not found',{status:404});
 const guide=data[key],bytes=kind==='tool'?GUIDE_PDF.resourceGuide(guide):GUIDE_PDF.roadmapGuide(guide,[]);
 const filename='thenwhat-'+(kind==='tool'?guide.title.toLowerCase():guide.goal.id).replace(/[^a-z0-9_-]+/gi,'-')+'.pdf';
 return new Response(request.method==='HEAD'?null:bytes,{headers:{'Content-Type':'application/pdf','Content-Disposition':(url.searchParams.get('download')==='1'?'attachment':'inline')+'; filename="'+filename+'"','Content-Length':String(bytes.byteLength),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
}
; }
