import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'..'),manifest=JSON.parse(await fs.readFile(path.join(root,'publication.json'),'utf8'));
const out=path.join(root,'artifacts',`clean-check-${Date.now()}`),seed=path.join(out,'seed'),checkout=path.join(out,'checkout');
await fs.mkdir(seed,{recursive:true});
for(const f of manifest.repositoryFiles){const p=path.join(root,f);assert(!(await fs.lstat(p)).isSymbolicLink());const target=path.join(seed,f);await fs.mkdir(path.dirname(target),{recursive:true});await fs.copyFile(p,target);}
const git=(args,cwd=seed)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe'],windowsHide:true});
git(['init','--initial-branch=review']);git(['add','--all']);
const tracked=git(['ls-files','-z']).split('\0').filter(Boolean).sort();assert.deepEqual(tracked,[...manifest.repositoryFiles].sort());
git(['-c','user.name=Mi-Cast local QA','-c','user.email=qa@example.invalid','-c','commit.gpgsign=false','commit','-m','Local atlas review snapshot']);
git(['clone','--local','--no-hardlinks',seed,checkout],out);
assert.equal(path.resolve(git(['remote','get-url','origin'],checkout).trim()),path.resolve(seed));
const scripts=['check.mjs','check-layout.mjs','check-backend.mjs','check-briefing.mjs','check-handover.mjs','check-guided-insights.mjs','check-cto-review.mjs','check-tour.mjs','check-product-map.mjs','check-style-showcase.mjs'];
const results=[];for(const script of scripts){const output=execFileSync(process.execPath,[`scripts/${script}`],{cwd:checkout,encoding:'utf8',windowsHide:true});results.push({script,result:JSON.parse(output.trim())});}
assert.equal(git(['status','--porcelain'],checkout).trim(),'');
const report={ok:true,at:new Date().toISOString(),scope:'New local Git seed and clone; explicit tracked set; no network or private evidence/source dependencies',files:tracked.length,commit:git(['rev-parse','HEAD'],checkout).trim(),checkout,results};
await fs.writeFile(path.join(root,'artifacts/clean-check.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({ok:true,files:tracked.length,checks:results.length,checkout,commit:report.commit}));
