// Generate a standalone source tree suitable for a fresh public repository.
// Never export this private Site's Git history, identity, media or credentials.
import {mkdir,readdir,cp,copyFile,writeFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(fileURLToPath(new URL('../',import.meta.url)));
export async function exportPublic(target){
  target=path.resolve(target);
  if(target!==path.join(root,'public-source'))throw new Error('Export must be a dedicated directory beneath the source root');
  await rm(target,{recursive:true,force:true});await mkdir(target,{recursive:true});
  for(const name of ['README.md','LICENSE','NOTICE.md','SECURITY.md','CONTRIBUTING.md','package.json','vercel.json','.env.example','.gitignore'])
    await copyFile(path.join(root,name),path.join(target,name));
  for(const folder of ['worker','api','curation','scripts','tests','docs','drizzle'])
    await cp(path.join(root,folder),path.join(target,folder),{recursive:true,filter:p=>!/(?:^|\/)(?:__pycache__|\.env|\.git|node_modules)(?:\/|$)/.test(p)});
  await mkdir(path.join(target,'dist'));
  for(const f of await readdir(path.join(root,'dist'),{withFileTypes:true})){
    if(f.isFile()&&/\.(?:js|css|html|svg)$/.test(f.name))await copyFile(path.join(root,'dist',f.name),path.join(target,'dist',f.name));
  }
  await writeFile(path.join(target,'dist','preview-policy.js'),'export const localPublisherVisuals = false;\n');
  // The generic manifest enables local Worker test builds but contains no Site project identity.
  await mkdir(path.join(target,'.openai'));
  await writeFile(path.join(target,'.openai','hosting.json'),JSON.stringify({d1:'DB'},null,2)+'\n');
  return target;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const out=await exportPublic(process.argv[2]??'public-source');console.log('Prepared rights-safe public source tree:',out);
}
