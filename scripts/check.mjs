import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {nodes,edges,journeys,boundaries,routeNotes,providers} from '../architecture.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const inventory=JSON.parse(await fs.readFile(path.join(root,'data/inventory.json'),'utf8'));
const paths=new Set(inventory.modules.map(m=>m.path));
const ids=new Set(nodes.map(n=>n.id));
assert.equal(ids.size,nodes.length,'Duplicate graph IDs');
assert.equal(paths.size,inventory.modules.length,'Duplicate inventory paths');
assert.equal(inventory.meta.files,paths.size);
assert.equal(inventory.meta.routes,inventory.routes.length);
for(const n of nodes){
  assert(n.label&&n.summary&&n.storage&&n.cost&&n.failure,`Incomplete component ${n.id}`);
  for(const s of n.sources)assert(paths.has(s),`Missing reference ${s} in ${n.id}`);
}
for(const [a,b] of edges){assert(ids.has(a),a);assert(ids.has(b),b);}
for(const j of journeys){for(const n of j.nodes)assert(ids.has(n));for(const step of j.steps)assert(ids.has(step[2]));}
for(const b of [...boundaries,...providers])for(const p of b.sources)assert(paths.has(p),p);
for(const r of inventory.routes){assert(r.methods.length,`No parsed method: ${r.path}`);assert(routeNotes[r.path],`Undocumented API: ${r.path}`);assert(paths.has(r.source));}
for(const s of [...inventory.tables,...inventory.sqlFunctions,...inventory.policies])assert(paths.has(s.source));
for(const m of inventory.modules){
  assert(/^[a-f0-9]{64}$/.test(m.sha256));assert(m.bytes>0);assert(m.lines>0);
  assert(!/(^|\/)\.env|\.local-|\.codex|\.git\//.test(m.path),`Private path ${m.path}`);
  assert(!m.imports.some(i=>/^([A-Za-z]:[\\/]|file:)/.test(i)),`Absolute import in ${m.path}`);
}
for(const c of inventory.config){assert(/^[A-Z][A-Z0-9_]+$/.test(c.name));assert.deepEqual(Object.keys(c).sort(),['name','sources']);}
for(const file of ['app.js','architecture.js','backend.js','system-layout.js','styles.css','index.html','data/inventory.json','data/backend-audit.json','data/public-status.json']){
  const text=await fs.readFile(path.join(root,file),'utf8');
  assert(!/(?:sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{25,}|eyJ[A-Za-z0-9_-]{40,}\.[A-Za-z0-9_-]+)/.test(text),`Possible secret in ${file}`);
  assert(!/C:[\\/](?:Users|AI[\\/]Keys)/i.test(text),`Personal/credential path in ${file}`);
}
const app=await fs.readFile(path.join(root,'app.js'),'utf8');
for(const m of app.matchAll(/sourceLinks\(\[([\s\S]*?)\]\)/g))for(const p of m[1].matchAll(/['"]([^'"]+)['"]/g))assert(paths.has(p[1]),`Missing UI reference ${p[1]}`);
console.log(JSON.stringify({ok:true,components:nodes.length,connections:edges.length,journeys:journeys.length,routes:inventory.routes.length,sourceFiles:paths.size,tables:inventory.tables.length,checks:'References, graph integrity, route documentation, metadata consistency, scoped paths and credential-pattern scan'}));
