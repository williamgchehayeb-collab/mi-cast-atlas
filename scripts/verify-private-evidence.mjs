import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const retained=process.argv[2];
if(!retained)throw Error('Provide a retained report directory explicitly: npm run verify:private -- /path/to/reports. This optional command is not needed to browse or check the public atlas.');
const root=path.resolve(import.meta.dirname,'..'),digest=b=>createHash('sha256').update(b).digest('hex');
const e=JSON.parse(await fs.readFile(path.join(root,'data/briefing-evidence.json'),'utf8'));
for(const p of e.provenance){const bytes=await fs.readFile(path.join(retained,p.report));assert.equal(digest(bytes),p.sha256);assert.equal(bytes.length,p.bytes);assert.equal(JSON.parse(bytes).passed,true);}
assert.equal(digest(await fs.readFile(path.join(retained,'local-journey/desktop-clip-01-16x9.mp4'))),(e.retainedDemo||e.demo).sha256);
console.log(JSON.stringify({ok:true,scope:'Optional local-only private provenance verification',reports:e.provenance.length,retainedSample:'hash matched'}));
