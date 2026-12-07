// Optional local assembly. Only explicit, retained QA inputs are read; no providers are invoked.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const [retained,source,recordingCapture]=process.argv.slice(2);
if(!retained||!source||!recordingCapture)throw Error('Provide the retained release directory, indexed source checkout and fictional-bakery QA recording screenshot.');
const root=path.resolve(import.meta.dirname,'..'),digest=b=>createHash('sha256').update(b).digest('hex');
const inventory=JSON.parse(await fs.readFile(path.join(root,'data/inventory.json'),'utf8'));
const release=JSON.parse(await fs.readFile(path.join(retained,'RELEASE.json'),'utf8'));
assert.equal(release.commit,inventory.meta.revision);assert.equal(release.passed,true);
const logBytes=await fs.readFile(path.join(retained,'tests-final.log')),log=logBytes.toString('utf8');
const tests=log.split(/\r?\n/).filter(s=>s.startsWith('✔ ')).map(s=>s.replace(/^✔ /,'').replace(/ \([\d.]+ms\)$/,''));
assert.equal(tests.length,release.regressions);assert(/ℹ fail 0/.test(log));
const categories=[['Recording & conversation',/co-host|follow.?up|question|voice|pause|record|audio|transcript|speech|speaker|ASR|loudness/i],['Media, identity & recovery',/owner|account|auth|session|cloud|source|recover|upload|storage|lease|receipt|signed|hash|chunk/i],['Clips, visuals & delivery',/clip|caption|edit|render|export|preview|visual|footage|frame|thumbnail|motion|image|video/i]];
const cases=tests.map((title,i)=>({id:`APP-${String(i+1).padStart(3,'0')}`,title,result:'passed',category:categories.find(([,re])=>re.test(title))?.[0]||'Other application checks'}));
const screenshots=[];
for(const [id,title,file,description,scope] of [
  ['record','Record & converse',recordingCapture,'Actual recording UI: grouped answer transcript, co-host question and selected pause timing.','A separate retained fictional-bakery QA conversation, 6 Dec 2026.'],
  ['approve','Approved clip ready',path.join(retained,'local-journey/desktop-edited-preview.jpg'),'The completed approval/edit journey exposes its selected clip for inline preview and adjustment.','Retained alpha journey, release '+release.commit.slice(0,7)+'. This image shows the finished stage after approval, not the candidate-selection screen.'],
  ['editor','Review in the editor',path.join(retained,'local-journey/desktop-editor.jpg'),'Actual captioned preview, aspect controls and editing panel around the synthetic QA source.','Same retained alpha journey; historical UI text, including the older Google background label, is left unchanged.'],
  ['export','Export both formats',path.join(retained,'local-journey/desktop-export-ready.jpg'),'Separate portrait and landscape MP4 outputs are ready after native composition.','Same retained alpha journey; the on-screen save refers to its isolated QA runtime, not a new production cloud save.']
]){
  const bytes=await fs.readFile(file),asset=`assets/walkthrough-${id}.jpg`;
  await fs.writeFile(path.join(root,asset),bytes);
  screenshots.push({id,title,path:asset,description,scope,sha256:digest(bytes),bytes:bytes.length,origin:'Retained synthetic QA screenshot; no customer account or source footage.'});
}
const excerpts=[];
for(const [file,from,to,title] of [
  ['src/lib/guard.ts',18,41,'Same-site, expected-owner and per-instance rate guard'],
  ['src/lib/request-body.ts',1,15,'Bound streamed request bytes before full parsing'],
  ['src/app/api/editing/jobs/route.ts',15,35,'Owner-scoped saved editing job and guarded execution'],
  ['src/app/api/voice/route.ts',24,40,'Voice authorization and text handling boundary']
]){
  const bytes=await fs.readFile(path.join(source,file));const metadata=inventory.modules.find(m=>m.path===file);assert.equal(digest(bytes),metadata.sha256,`Changed indexed source ${file}`);
  const content=bytes.toString('utf8').split(/\r?\n/).slice(from-1,to).join('\n');
  excerpts.push({title,source:file,from,to,sourceSha256:metadata.sha256,content,sha256:digest(content)});
}
const bundle={assembledDate:'2026-12-07',receipt:{kind:'Retained application results, separate from current atlas checks',sourceRevision:release.commit,date:'2026-12-06',commands:['npm test (node tests/run.cjs)','npm run build (screen/bridge/Next build, trace sanitization and privacy audit)'],result:{tests:tests.length,passed:tests.length,failed:0,skipped:0},fixture:'Application regressions use controlled fixtures/mocks. Separate browser journeys use synthetic camera/fictional narration, local ASR/offline Zira and verified zero-price model calls. No fresh paid-provider validation is implied.',groups:[...new Set(cases.map(t=>t.category))].map(category=>({category,count:cases.filter(t=>t.category===category).length})),grouping:'Display categories inferred from test titles; not code coverage or exhaustive feature certification.',logProvenance:{file:'tests-final.log',sha256:digest(logBytes),bytes:logBytes.length},reproduction:'The atlas contains this sanitized receipt and selected excerpts. Re-running these application tests requires the corresponding Mi-Cast source/dependencies and fixtures; it is not performed by the atlas check command.',cases},screenshots,excerpts,rights:'Evaluation only. Mi-Cast UI and authored fictional QA material are retained for local review. No stock media, customer footage or reuse licence is granted by inclusion. The offline synthesized voice sample is described separately in ASSET-PROVENANCE.md.'};
const output=JSON.stringify(bundle,null,2);
assert(!/(?:sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{25,}|C:[\\/]|@[a-z0-9.-]+\.[a-z]{2,})/i.test(JSON.stringify({tests,screenshots})),'Unexpected sensitive receipt/screenshot metadata');
await fs.writeFile(path.join(root,'data/review-bundle.json'),output+'\n');
console.log(JSON.stringify({tests:tests.length,screenshots:screenshots.length,excerpts:excerpts.length,sourceRevision:release.commit}));
