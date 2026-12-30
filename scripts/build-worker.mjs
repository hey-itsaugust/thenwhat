import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import path from 'node:path';
import {guideData} from './guide-data.mjs';
const root=new URL('../',import.meta.url),web=new URL('dist/',root);
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.json':'application/json; charset=utf-8'};
const assets={};
async function collect(dir,prefix=''){
 for(const e of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
  if(e.name.startsWith('.')||['server','drizzle','node_modules'].includes(e.name))continue;
  const relative=prefix+e.name;
  if(e.isDirectory()){await collect(new URL(e.name+'/',dir),relative+'/');continue}
  const ext=path.extname(e.name);if(!mime[ext])continue;
  const file=await readFile(new URL(e.name,dir));const binary=/^image\/(jpeg|png|webp)/.test(mime[ext]);
  assets['/'+relative]={type:mime[ext],...(binary?{base64:file.toString('base64')}:{text:file.toString('utf8')})};
 }
}
await collect(web);
if(!assets['/index.html']||!assets['/app.js'])throw new Error('Missing browser asset entry point');
const store=await readFile(new URL('worker/d1-analytics.js',root),'utf8');
const handler=await readFile(new URL('worker/telemetry-handler.js',root),'utf8'),serve=await readFile(new URL('worker/serve.js',root),'utf8');
const pdf=(await readFile(new URL('dist/guide-pdf.js',root),'utf8')).replace(/^export /gm,'');
const guides=await readFile(new URL('worker/guide-handler.js',root),'utf8');
const guideBundle='const GUIDE_PDF=(()=>{'+pdf+';return {resourceGuide,roadmapGuide}})();\nconst GUIDE_DATA='+JSON.stringify(guideData())+';\n'+guides+'\nconst handleGuide=createGuideHandler(GUIDE_DATA,GUIDE_PDF);';
const feedbackStore=await readFile(new URL('worker/d1-feedback.js',root),'utf8');
const feedbackHandler=(await readFile(new URL('worker/feedback-handler.js',root),'utf8')).replace(/^import .*d1-feedback.*;\n/m,'');
const entry=feedbackStore+'\n'+feedbackHandler+'\n'+store+'\n'+handler.replace(/^import .*d1-analytics.*;\n/m,'')+'\n'+guideBundle+'\n'+serve.replace('__STATIC_ASSETS__',()=>JSON.stringify(assets));
await mkdir(new URL('server/',web),{recursive:true});await mkdir(new URL('.openai/',web),{recursive:true});
await writeFile(new URL('server/index.js',web),entry);
await writeFile(new URL('.openai/hosting.json',web),await readFile(new URL('.openai/hosting.json',root)));
console.log('Worker built; '+Object.keys(assets).length+' embedded browser assets, '+Buffer.byteLength(entry)+' bytes.');
