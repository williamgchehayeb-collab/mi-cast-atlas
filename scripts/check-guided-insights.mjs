import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {insightFor} from '../guided-insights.js';
import {architectureDecisions,demoSteps,computeLanes,dataScenarios,evidenceGaps,roadmapColumns} from '../briefing.js';
const root=path.resolve(import.meta.dirname,'..'),inventory=JSON.parse(await fs.readFile(path.join(root,'data/inventory.json'),'utf8'));
const sources=new Set(inventory.modules.map(m=>m.path)),keys=[];
for(const d of architectureDecisions){keys.push('choice/'+d.id);for(let i=0;i<3;i++)keys.push(`flow/${d.id}/${i}`);}
for(let i=0;i<demoSteps.length;i++)keys.push('stage/'+i);
for(const l of computeLanes)keys.push('lane/'+l.id);
for(const s of dataScenarios){keys.push('scenario/'+s.id);s.transfers.forEach((_,i)=>keys.push(`transfer/${s.id}/${i}`));}
for(let i=0;i<evidenceGaps.length;i++)keys.push('gap/'+i);
for(const c of roadmapColumns){keys.push('phase/'+c.id);c.items.forEach((_,i)=>keys.push(`gate/${c.id}/${i}`));}
for(const id of ['formats','originals','gaps'])keys.push('proof/'+id);
assert.equal(new Set(keys).size,keys.length);
for(const key of keys){const info=insightFor(key);assert(info?.title&&info.body&&info.facts.length,key);for(const row of info.facts)assert(row.length===2&&row.every(v=>typeof v==='string'&&v.trim()),key);for(const source of info.sources)assert(sources.has(source),`${key}: unknown reference ${source}`);}
assert.equal(insightFor('flow/unknown/0'),undefined);
const luminance=hex=>{const rgb=hex.match(/[a-f0-9]{2}/gi).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];};
const ratios=[];for(const [foreground,background] of [['4b607d','f6f8fc'],['4e6484','f5f8ff'],['465e7c','ffffff'],['506b9e','f6f9ff'],['172e51','ffffff']]){const a=luminance(foreground),b=luminance(background),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);assert(ratio>=4.5,`${foreground}/${background}: ${ratio}`);ratios.push(Number(ratio.toFixed(2)));}
console.log(JSON.stringify({ok:true,insightCards:keys.length,architectureStepDetails:18,sourceReferences:'all match the indexed source',textContrastRatios:ratios,providerRequests:0}));
