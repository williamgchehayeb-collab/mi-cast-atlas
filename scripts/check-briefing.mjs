import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {briefingSections,demoSteps,architectureDecisions,computeLanes,dataScenarios,evidenceGaps,roadmapColumns} from '../briefing.js';
import {nodes} from '../architecture.js';
import {integrations} from '../backend.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=file=>fs.readFile(path.join(root,file),'utf8');
const inventory=JSON.parse(await read('data/inventory.json'));
const evidence=JSON.parse(await read('data/briefing-evidence.json'));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const paths=new Set(inventory.modules.map(m=>m.path));
const componentIds=new Set(nodes.map(n=>n.id)),services=new Set(integrations.map(s=>s.id));
assert.equal(briefingSections.length,5);assert.equal(demoSteps.length,6);assert.equal(architectureDecisions.length,6);
assert.equal(computeLanes.length,4);assert.equal(dataScenarios.length,4);assert.equal(evidenceGaps.length,5);assert.equal(roadmapColumns.length,3);
for(const entry of [...demoSteps,...architectureDecisions,...computeLanes,...dataScenarios]){
  for(const id of entry.components||[])assert(componentIds.has(id),`Missing component ${id}`);
  for(const id of entry.services||[])assert(services.has(id),`Missing service ${id}`);
  for(const ref of entry.sources||[])assert(paths.has(ref),`Missing source ${ref}`);
}
for(const s of dataScenarios){for(const id of s.active)assert(computeLanes.some(l=>l.id===id));assert(s.transfers.length);}
for(const column of roadmapColumns)for(const item of column.items){
  assert(item.gate&&item.title&&item.description);
  if(item.view)assert(briefingSections.some(s=>s[0]===item.view));
  if(item.component)assert(componentIds.has(item.component));
  if(item.service)assert(services.has(item.service));
}
assert.equal(evidence.testedRelease,inventory.meta.revision);
assert.equal(evidence.release.passed,true);assert.equal(evidence.release.sourceHashUnchanged,true);
assert.equal(evidence.release.nonzeroCostRequests,0);
assert.equal(evidence.journeys.length,2);
for(const journey of evidence.journeys){for(const step of demoSteps)assert(journey.steps.includes(step.recordedStep),`Missing ${step.id}`);}
for(const provenance of evidence.provenance){
  assert(/^[a-f0-9]{64}$/.test(provenance.sha256));assert(provenance.bytes>0);
  assert(!provenance.report.includes('..')&&!path.isAbsolute(provenance.report));
}
const timings={
  'recording-to-final-transcript':['recording finished and saved','final transcription complete'],
  'transcript-to-scan':['final transcription complete','real free-model scan complete'],
  'approval-to-edit':['candidate decisions saved','automatic edit ready'],
  'preview-to-downloads':['native edited preview ready','both native UI exports downloaded']
};
for(const run of evidence.observations){for(const interval of run.intervals){
  const [a,b]=timings[interval.id];const time=name=>Date.parse(run.steps.find(s=>s.name===name).at);
  assert.equal(interval.seconds,Number(((time(b)-time(a))/1000).toFixed(3)));
}}
for(const group of Object.values(evidence.exportChecks)){
  assert.equal(group.length,4);
  for(const r of group){assert(r.sourceHashUnchanged);assert(r.audioCorrelation>.999);assert.deepEqual(r.dimensions,r.format==='9:16'?[1080,1920]:[1920,1080]);}
}
const demoBytes=await fs.readFile(path.join(root,evidence.demo.path));
assert.equal(digest(demoBytes),evidence.demo.sha256);assert.equal(demoBytes.length,evidence.demo.bytes);
assert.equal(evidence.demo.hasAudio,false);assert.equal(evidence.demo.derivation.originalUnchanged,true);assert.equal(evidence.demo.derivation.videoPacketSha256,evidence.demo.derivation.sourceVideoPacketSha256);
// Inspect actual MP4 track handlers, not just the descriptive JSON.
function handlers(bytes,start=0,end=bytes.length){
  const result=[];for(let at=start;at+8<=end;){let size=bytes.readUInt32BE(at),header=8;const type=bytes.toString('ascii',at+4,at+8);if(size===1){size=Number(bytes.readBigUInt64BE(at+8));header=16;}if(size===0)size=end-at;assert(Number.isSafeInteger(size)&&size>=header&&at+size<=end,'Invalid MP4 box');if(['moov','trak','mdia'].includes(type))result.push(...handlers(bytes,at+header,at+size));if(type==='hdlr'){assert(size>=header+12);result.push(bytes.toString('ascii',at+header+8,at+header+12));}at+=size;}return result;
}
assert.deepEqual(handlers(demoBytes),['vide'],'Shareable MP4 must contain video only');
assert.equal(evidence.naming.product,'Gemini Omni Flash');assert.equal(evidence.naming.model,'gemini-omni-1.2-flash');
assert.equal(evidence.naming.source,'https://aistudio.google.com/docs/models/gemini-omni-flash');
for(const file of ['app.js','briefing.js','backend.js','architecture.js','README.md'])assert(!(await read(file)).includes('Google Omni'),`Outdated display name ${file}`);
for(const file of ['briefing.js','briefing.css','data/briefing-evidence.json']){
  const text=await read(file);
  assert(!/(?:sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{25,}|eyJ[A-Za-z0-9_-]{40,}\.[A-Za-z0-9_-]+)/.test(text),`Potential credential ${file}`);
  assert(!/C:[\\/]|https?:\/\/[^\s"]*[?&](?:token|key|signature)=/i.test(text),`Private path or credential URL ${file}`);
}
const fields=JSON.stringify(evidence);
assert(!/"(?:ownerId|owner_id|userId|user_id|transcript|requests|authorization|apiKey)"/i.test(fields),'Private evidence fields');
assert(evidence.limitations.some(s=>s.includes('not physical iPhone')));
assert(evidence.limitations.some(s=>s.includes('not isolated provider latency')));
console.log(JSON.stringify({ok:true,briefingSections:5,decisions:6,computeScenarios:4,evidenceGaps:5,roadmapStages:3,sourceReferences:'valid',provenance:'bundled references structurally valid; originals require optional private verifier',qaMedia:'bundled hash matched',privacy:'sanitized fields only',name:evidence.naming.product}));
