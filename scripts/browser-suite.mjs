import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
const root=path.resolve(import.meta.dirname,'..'),execute=promisify(execFile);let server;
const base=process.env.ATLAS_BASE||'http://127.0.0.1:43994';
const suites=[['check-product-map-ui.mjs','product-map-20261207/product-map-ui-check.json'],['check-tour-ui.mjs','product-map-20261207/tour-ui-check.json'],['browser-check.mjs','browser-check.json'],['check-briefing-ui.mjs','briefing-browser-check.json'],['check-backend-ui.mjs','backend-ui-check.json'],['check-handover-ui.mjs','handover-ui-check.json'],['check-guided-ui.mjs','guided-ui-check.json'],['check-guided-polish-ui.mjs','guided-polish-ui-check.json'],['check-cto-review-ui.mjs','cto-upgrade-20261207/cto-ui-check.json']];
const onlyIndex=process.argv.indexOf('--only'),only=onlyIndex>=0?process.argv[onlyIndex+1]:null;
if(only&&!suites.some(([name])=>name===only))throw Error('Unknown browser suite: '+only);
// The listening suite explicitly needs operator-supplied local QA media.
// A portable default run must not require private fixtures.
const selectedSuites=only?suites.filter(([name])=>name===only):suites.filter(([name])=>name!=='check-cto-review-ui.mjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),results=[];
async function closeOwnedTree(child){
  if(child.exitCode!==null||child.signalCode!==null)return;
  // The PID comes from the child spawned below, never from a process search.
  if(process.platform==='win32'){
    try{await execute(path.join(process.env.SystemRoot||'C:/Windows','System32/taskkill.exe'),['/PID',String(child.pid),'/T','/F'],{windowsHide:true});}
    catch(error){
      // taskkill can return nonzero when a descendant exits during tree cleanup,
      // even though the owned runner was terminated successfully.
      for(let i=0;i<20&&child.exitCode===null&&child.signalCode===null;i++)await sleep(100);
      if(child.exitCode===null&&child.signalCode===null){
        try{process.kill(child.pid,0);}catch(probe){if(probe.code==='ESRCH')return;throw probe;}
        throw error;
      }
    }
  }else process.kill(-child.pid,'SIGKILL');
}
async function run(name,receipt){
  const started=Date.now(),child=spawn(process.execPath,[`scripts/${name}`],{cwd:root,env:{...process.env,ATLAS_BASE:base},stdio:['ignore','pipe','pipe'],windowsHide:true,detached:process.platform!=='win32'});
  let failure='',ended=false,exitCode,launchError;
  child.stdout.on('data',()=>{});child.stderr.on('data',b=>failure+=b);
  child.on('error',e=>{launchError=e;ended=true;});child.on('exit',code=>{exitCode=code;ended=true;});
  let report,completedAt,forcedCleanup=false;
  try{
    for(;;){
      try{const file=path.join(root,'artifacts',receipt),stat=await fs.stat(file);if(stat.mtimeMs>=started){report=JSON.parse(await fs.readFile(file,'utf8'));completedAt??=Date.now();}}catch{}
      if(launchError)throw launchError;
      if(ended)break;
      // Each receipt is written in finally, after all product assertions.
      if(report&&Date.now()-completedAt>8000){await closeOwnedTree(child);forcedCleanup=true;break;}
      if(Date.now()-started>240000)throw Error(`${name}: timed out before a completed receipt`);
      await sleep(200);
    }
    if(!report||report.ok!==true)throw Error(`${name}: ${report?.failure||failure||'No fresh passing receipt'}`);
    if(!forcedCleanup&&exitCode!==0)throw Error(`${name}: exited ${exitCode}: ${failure}`);
    const result={suite:name,receipt,ok:true,groups:report.checks.length,forcedBrowserCleanup:forcedCleanup};results.push(result);console.log(JSON.stringify(result));
  }finally{if(!ended)await closeOwnedTree(child);}
}
try{
  if(!process.env.ATLAS_BASE){server=spawn(process.execPath,['scripts/serve.mjs'],{cwd:root,env:{...process.env,ATLAS_PORT:'43994'},stdio:['ignore','pipe','pipe'],windowsHide:true});let ready=false;for(let i=0;i<60;i++){try{ready=(await fetch(base)).ok;}catch{}if(ready)break;await new Promise(r=>setTimeout(r,100));}if(!ready)throw Error('Local browser-test server did not start.');}
  for(const [name,receipt] of selectedSuites)await run(name,receipt);
  await fs.writeFile(path.join(root,'artifacts/browser-suite.json'),JSON.stringify({ok:true,at:new Date().toISOString(),scope:'Fresh assertion receipts for the selected suites; bounded cleanup only of owned test child trees',groups:results.reduce((n,r)=>n+r.groups,0),results},null,2));
}finally{if(server)server.kill();}
