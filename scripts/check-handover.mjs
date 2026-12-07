import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {routeContracts,threatControls} from '../contracts.js';
import {encodeRoute,decodeRoute} from '../navigation.js';
const root=path.resolve(import.meta.dirname,'..'),read=f=>fs.readFile(path.join(root,f),'utf8'),digest=b=>createHash('sha256').update(b).digest('hex');
const inventory=JSON.parse(await read('data/inventory.json')),bundle=JSON.parse(await read('data/review-bundle.json')),manifest=JSON.parse(await read('publication.json'));
const sources=new Map(inventory.modules.map(m=>[m.path,m])),routes=new Set(inventory.routes.map(r=>r.path));
assert.equal(routeContracts.length,9);assert.equal(threatControls.length,6);
for(const c of routeContracts){assert(routes.has(c.path));for(const k of ['auth','limits','retry','errors','request','response'])assert(c[k],`${c.id}/${k}`);for(const s of c.sources)assert(sources.has(s),s);}
for(const t of threatControls){assert(t.control&&t.status&&t.gap);for(const s of t.sources)assert(sources.has(s));}
const receipt=bundle.receipt;assert.equal(receipt.sourceRevision,inventory.meta.revision);assert.equal(receipt.cases.length,780);assert.equal(new Set(receipt.cases.map(t=>t.id)).size,780);assert.equal(receipt.groups.reduce((n,g)=>n+g.count,0),780);assert(receipt.cases.every(c=>c.result==='passed'));assert.equal(receipt.result.failed,0);assert(receipt.commands.length>=2);
for(const s of bundle.screenshots){const b=await fs.readFile(path.join(root,s.path));assert.equal(digest(b),s.sha256);assert.equal(b.length,s.bytes);assert(s.scope&&s.origin);}
for(const s of bundle.excerpts){assert.equal(digest(s.content),s.sha256);assert.equal(s.sourceSha256,sources.get(s.source).sha256);assert(s.from>0&&s.to>=s.from);}
assert.equal(bundle.screenshots.length,4);assert.equal(bundle.excerpts.length,4);
for(const hash of ['#briefing?tab=evidence','#briefing?tab=decisions&decision=routing','#briefing?tab=compute&scenario=local-asr','#briefing?step=4&screen=2','#providers?tab=models','#providers?service=omni','#data?tab=security','#api?contract=voice'])assert.equal(encodeRoute(decodeRoute(hash)),hash);
assert.equal(decodeRoute('#bad?tab=unknown').view,'tour');assert.equal(decodeRoute('#api?contract=bad').apiContract,'cohost');
const all=manifest.repositoryFiles;assert.equal(new Set(all).size,all.length);assert(manifest.siteFiles.every(f=>all.includes(f)));
assert(!all.includes('assets/qa-export.mp4'));assert(!manifest.siteFiles.includes('assets/qa-export.mp4'));assert((await read('.gitignore')).includes('/assets/qa-export.mp4'));assert.equal(bundle.rightsReview.publicVideo.hasAudio,false);
for(const f of all){
  assert(!path.isAbsolute(f)&&!f.includes('..')&&!f.includes('\\')&&!/(^|\/)(?:(?:artifacts|node_modules|\.git|WORK\.md)(?:\/|$)|\.env(?:[./]|$))/i.test(f),`Unsafe publication file ${f}`);
  let p=root;for(const component of f.split('/')){p=path.join(p,component);assert(!(await fs.lstat(p)).isSymbolicLink(),`Symlink/junction ${f}`);}
  const bytes=await fs.readFile(p);
  if(!/\.(?:jpg|png|mp4)$/.test(f)){const text=bytes.toString('utf8');assert(!/(?:sk-(?:proj-|or-v1-)?[A-Za-z0-9_-]{24,}|AIza[0-9A-Za-z_-]{30,}|eyJ[A-Za-z0-9_-]{40,}\.[A-Za-z0-9_-]{30,})/.test(text),`Credential pattern ${f}`);assert(!/C:[\\/](?:Users|AI[\\/]\.micast-local|AI[\\/]Keys)/i.test(text),`Machine/private path ${f}`);}
}
for(const f of ['LICENSE','SECURITY.md','CONTRIBUTING.md','ASSET-PROVENANCE.md','PUBLICATION.md','.github/workflows/checks.yml'])assert(all.includes(f));
assert((await read('.github/workflows/checks.yml')).includes('npm run check'));assert(!(await read('.github/workflows/checks.yml')).includes('secrets.'));
console.log(JSON.stringify({ok:true,criticalRoutes:9,threatBoundaries:6,retainedApplicationCases:780,exactExcerpts:4,archivedUiScreens:4,publicationFiles:all.length,deepLinks:'round-trip passed',privateInputsRequired:false}));
