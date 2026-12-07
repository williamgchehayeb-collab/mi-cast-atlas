import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
if(!process.argv[2])throw Error('Provide the retained QA directory explicitly.');
const retained=path.resolve(process.argv[2]);
const digest=b=>createHash('sha256').update(b).digest('hex');
const inventory=JSON.parse(await fs.readFile(path.join(root,'data/inventory.json'),'utf8'));
const inputs=[['release','RELEASE.json'],['nativeExports','export-verification.json'],['publicReopen','live-journey-export-verification.json'],['journey','local-journey/proof.json']];
const parsed={},provenance=[];
for(const [id,file] of inputs){const bytes=await fs.readFile(path.join(retained,file));parsed[id]=JSON.parse(bytes);assert.equal(parsed[id].passed,true,`Retained evidence did not pass: ${id}`);provenance.push({id,report:file,sha256:digest(bytes),bytes:bytes.length});}
assert.equal(parsed.release.commit,inventory.meta.revision,'Retained release and indexed source must match');
const intervals=[['recording-to-final-transcript','Recording saved → final transcript','recording finished and saved','final transcription complete'],['transcript-to-scan','Transcript complete → scan complete','final transcription complete','real free-model scan complete'],['approval-to-edit','Decisions saved → edit ready','candidate decisions saved','automatic edit ready'],['preview-to-downloads','Edited preview ready → both exports downloaded','native edited preview ready','both native UI exports downloaded']];
const observations=parsed.journey.runs.map(run=>{
  const time=name=>{const value=run.steps.find(s=>s.name===name)?.at;assert(value,`Missing step ${name}`);return Date.parse(value);};
  return {device:run.device,testStarted:run.steps[0].at,steps:run.steps.map(s=>({name:s.name,at:s.at})),intervals:intervals.map(([id,label,a,b])=>({id,label,seconds:Number(((time(b)-time(a))/1000).toFixed(3))}))};
});
function exportsFor(id){return parsed[id].runs.map(r=>({device:r.device,format:r.format,clipDurationSeconds:r.seconds,dimensions:r.dimensions,audioCorrelation:r.audioCorrelation,sourceHashUnchanged:r.sourceHashUnchanged}));}
// Retain one existing synthetic QA output as a review sample; no user recording is copied.
const demoSource=path.join(retained,'local-journey/desktop-clip-01-16x9.mp4');
const posterSource=path.join(retained,'local-journey/desktop-clip-01-16x9-review.jpg');
await fs.mkdir(path.join(root,'assets'),{recursive:true});
const demoBytes=await fs.readFile(demoSource),posterBytes=await fs.readFile(posterSource);
const demoTarget=path.join(root,'assets/qa-export.mp4'),posterTarget=path.join(root,'assets/qa-export-poster.jpg');
for(const [target,bytes] of [[demoTarget,demoBytes],[posterTarget,posterBytes]]){
  try{await fs.writeFile(target,bytes,{flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;assert.equal(digest(await fs.readFile(target)),digest(bytes),'Existing QA sample must match its retained source');}
}
assert.equal(digest(await fs.readFile(demoSource)),digest(demoBytes),'Retained QA export must stay unchanged');
const data={version:1,assembledAt:new Date().toISOString(),testedRelease:parsed.release.commit,releaseDate:'2026-12-06',scope:'Sanitized facts from retained passing QA reports. No private accounts, keys, transcripts, request payloads, user footage or signed URLs included.',provenance,
  release:{passed:parsed.release.passed,regressions:parsed.release.regressions,productionBuildPassed:parsed.release.productionBuildPassed,publicFixChecks:parsed.release.publicFixChecks,publicReopenedPreviewAndExport:parsed.release.publicReopenedPreviewAndExport,phoneScope:parsed.release.phoneScope,speechTestProviders:parsed.release.speechTestProviders,publicDownloadTest:parsed.release.publicDownloadTest,freeModelRequests:parsed.release.freeModelRequests,nonzeroCostRequests:parsed.release.nonzeroCostRequests,sourceHashUnchanged:parsed.release.freshRecordingThroughExport.every(r=>r.sourceHashUnchanged)},
  journeys:parsed.release.freshRecordingThroughExport.map(r=>({device:r.device,steps:r.steps,formats:r.formats,nativeQuestions:r.nativeQuestions,sourceHashUnchanged:r.sourceHashUnchanged})),
  observations,exportChecks:{native:exportsFor('nativeExports'),publicReopen:exportsFor('publicReopen')},
  demo:{path:'assets/qa-export.mp4',poster:'assets/qa-export-poster.jpg',sha256:digest(demoBytes),bytes:demoBytes.length,format:'16:9',durationSeconds:parsed.nativeExports.runs.find(r=>r.device==='desktop'&&r.format==='16:9').seconds,label:'Retained synthetic QA export',scope:'Moving synthetic camera scene and fictional narration from the isolated test journey. Offline Zira voice/local ASR, not a paid Leandra/Gemini inference test. This is a validation fixture, not a user recording or a product-quality benchmark.'},
  limitations:['Phone results are Chromium 390×844 touch emulation, not physical iPhone Safari.','Recorded speech tests used cached local ASR and offline Zira, not fresh paid Gemini or Leandra calls.','Public reopening/download used supported browser-Blob fallback with isolated QA data; authenticated persistent save/download was checked locally, not in a new production-account/cloud-save test.','Stage intervals include UI actions and waits in single runs. They are not isolated provider latency, p50/p95, throughput, or an SLA.','Zero-price requests belong to this QA exercise. They do not establish a normal per-podcast or monthly production cost.','No load/capacity test, hardware-specific benchmark, retention-policy audit or independent penetration test is established by these reports.'],
  naming:{product:'Gemini Omni Flash',model:'gemini-omni-1.2-flash',source:'https://aistudio.google.com/docs/models/gemini-omni-flash',checkedDate:'2026-12-07',scope:'Official documentation confirms product name and identifier. Mi-Cast integration remains experimental; no new generation, price validation or identity test performed.'}};
await fs.writeFile(path.join(root,'data/briefing-evidence.json'),JSON.stringify(data,null,2)+'\n');
execFileSync(process.execPath,[path.join(root,'scripts/prepare-shareable-demo.mjs')],{cwd:root,stdio:'inherit',windowsHide:true});
console.log(JSON.stringify({release:data.testedRelease,regressions:data.release.regressions,journeys:data.journeys.length,nativeExportChecks:data.exportChecks.native.length,publicReopenChecks:data.exportChecks.publicReopen.length,demoBytes:data.demo.bytes,demoSha256:data.demo.sha256,observations:data.observations.map(o=>({device:o.device,intervals:o.intervals}))}));
