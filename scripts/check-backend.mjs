import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {integrations,serviceGroups,backendFlows,hostClassification} from '../backend.js';
import {nodes} from '../architecture.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const inventory=JSON.parse(await fs.readFile(path.join(root,'data/inventory.json'),'utf8'));
const audit=JSON.parse(await fs.readFile(path.join(root,'data/backend-audit.json'),'utf8'));
const publicStatus=JSON.parse(await fs.readFile(path.join(root,'data/public-status.json'),'utf8'));
const sources=new Set(inventory.modules.map(m=>m.path)),routes=new Set(inventory.routes.map(r=>r.path)),components=new Set(nodes.map(n=>n.id)),ids=new Set(integrations.map(s=>s.id)),groups=new Set(serviceGroups.map(g=>g[0]));
assert.equal(ids.size,integrations.length);
for(const s of integrations){assert(groups.has(s.group));assert(s.auth&&s.input&&s.output&&s.cost&&s.fallback&&s.endpoints.length);for(const p of s.sources)assert(sources.has(p),`${s.id}: missing source ${p}`);for(const r of s.routes)assert(routes.has(r),`${s.id}: unknown route ${r}`);for(const c of s.components)assert(components.has(c));}
for(const flow of backendFlows)for(const step of flow.steps){for(const id of step.services)assert(ids.has(id));for(const id of step.components||[])assert(components.has(id));for(const r of step.routes||[])assert(routes.has(r));}
for(const host of audit.hosts){assert(hostClassification(host.host).kind!=='Review source reference',`Unclassified host ${host.host}`);for(const r of host.references)assert(sources.has(r.source));}
for(const row of audit.modelDefaults)assert(sources.has(row.source));
for(const result of publicStatus.results)assert(result.url.startsWith('https://mi-cast-alpha.onrender.com/api/'));
for(const file of ['backend.js','data/backend-audit.json','data/public-status.json']){
  const body=await fs.readFile(path.join(root,file),'utf8');assert(!/(?:sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{25,}|eyJ[A-Za-z0-9_-]{40,}\.[A-Za-z0-9_-]+)/.test(body),`Possible credential in ${file}`);assert(!/C:[\\/](?:Users|AI[\\/]Keys)/i.test(body));
}
console.log(JSON.stringify({ok:true,integrations:integrations.length,internalRoutes:routes.size,hostReferences:audit.hosts.length,modelDefaults:audit.modelDefaults.length,flows:backendFlows.length,checks:'Source/route/component contracts, complete host classification, public-only status and credential-pattern scan'}));
