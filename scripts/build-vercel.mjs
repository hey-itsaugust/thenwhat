// Public web output: only our application source, no bundled publisher images,
// generated Site manifest, private worker bundle or credentials.
import {mkdir,readdir,copyFile,writeFile,rm} from 'node:fs/promises';
import {exportPublic} from './export-public.mjs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const src=new URL('../dist/',import.meta.url),out=new URL('../vercel-output/',import.meta.url);
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
for(const e of await readdir(src,{withFileTypes:true})){
 if(e.isFile()&&/\.(?:js|css|html|svg)$/.test(e.name))await copyFile(new URL(e.name,src),new URL(e.name,out));
}
await writeFile(new URL('preview-policy.js',out),'export const localPublisherVisuals = false;\n');
console.log('Built Vercel static frontend; protected third-party image bytes excluded. PDF and feedback functions live in api/.');

const sourceDir=await exportPublic(fileURLToPath(new URL('../public-source/',import.meta.url)));
execFileSync('tar',['-czf',fileURLToPath(new URL('source-code.tar.gz',out)),'-C',sourceDir,'.']);
console.log('Corresponding-source tarball added to public output.');
