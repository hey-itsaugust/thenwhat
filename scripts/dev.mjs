// Managed Sites preview runs this command; all counter writes remain in memory.
// No deployment credentials, production database, or report token are used.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['scripts/build-worker.mjs'],{stdio:'inherit'});
const {default:worker}=await import('../dist/server/index.js');
const db=new DatabaseSync(':memory:');for(const file of ['0000_analytics_counts.sql','0001_analytics_budget.sql','0002_feedback.sql'])db.exec(await readFile(new URL('../drizzle/'+file,import.meta.url),'utf8'));
const env={DB:{prepare(sql){return {bind(...args){return {run:async()=>db.prepare(sql).run(...args),all:async()=>({results:db.prepare(sql).all(...args)})}}}}}};
const server=createServer(async (req,res)=>{
 try{
 const url='http://'+req.headers.host+req.url,init={method:req.method,headers:req.headers};
 if(req.method!=='GET'&&req.method!=='HEAD'){init.body=req;init.duplex='half'}
 const result=await worker.fetch(new Request(url,init),env);res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()));
 }catch{res.writeHead(500);res.end('Preview error')}
});
const args=process.argv.slice(2);const arg=name=>args.includes(name)?args[args.indexOf(name)+1]:null;const port=Number(arg('--port')||process.env.PORT||4173);const host=arg('--host')||'127.0.0.1';server.listen(port,host,()=>console.log('Local preview listening on '+host+':'+port));
