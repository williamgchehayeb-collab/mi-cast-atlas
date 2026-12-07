import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
if(!process.argv[2])throw Error('Provide the Mi-Cast source checkout path explicitly. This optional generator is not needed for npm run check.');
const source=path.resolve(process.argv[2]);
const hash=s=>createHash('sha256').update(s).digest('hex');
const slash=s=>s.split(path.sep).join('/');
function sqlDeclarations(body){
  let depth=0,quoted=false,start=0;const parts=[];
  for(let i=0;i<body.length;i++){
    const c=body[i];
    if(c==="'"){if(quoted&&body[i+1]==="'"){i++;continue;}quoted=!quoted;}
    if(quoted)continue;
    if(c==='(')depth++;if(c===')')depth--;
    if(c===','&&depth===0){parts.push(body.slice(start,i).trim());start=i+1;}
  }
  parts.push(body.slice(start).trim());return parts;
}
const category=file=>{
  if(file.startsWith('src/app/api/auth/')||/\/(accounts|auth-token|guard|guest-access|account-work|episode-work|browser-media-owner|browser-work-lock|media-permission|request-body|api-request|trusted-media-url|public-source-network|google-key-session|gpu-outbound-auth|usage-budget|provider-cooldowns|free-model-routes|email-health)\./.test(file))return 'Identity & security';
  if(file.startsWith('supabase/'))return 'Database & policies';
  if(file.startsWith('src/bridge/')||/\.dc\.html$/.test(file)||file==='public/app.html')return 'App & browser bridge';
  if(file.startsWith('scripts/')||/^(Dockerfile|package\.json|next\.config|tsconfig)/.test(file))return 'Build & operations';
  if(/omni|clip-background|background-gpu|gpu-outbound/.test(file))return 'Experimental backgrounds';
  if(/camera-|background-effects/.test(file))return 'Camera processing';
  if(/render|export|file-download/.test(file))return 'Preview & export';
  if(/cloud-|local-media|local-project|server-storage|media-store|media-chunks|atomic-json|thumbnail|profile-photo|indexed-recording/.test(file))return 'Storage & recovery';
  if(/job|recovery|resilient|processing-failure|progress/.test(file))return 'Jobs & reliability';
  if(/record|live-speech|native-speech|pcm-|ogg-|speech-level|voice-command/.test(file))return 'Recording & live speech';
  if(/photo-video|footage|nasa-|mixkit/.test(file))return 'Photos & footage';
  if(/caption|subtitle|transcript|editing-profile|profile-client/.test(file))return 'Captions & transcript';
  if(/clip-find|clip-select|clip-request|clip-review|clip-decision|clip-confidence|clip-evidence|clip-source|merge-clips|clip-opening|clip-title|episode-workflow/.test(file))return 'Clip discovery & approval';
  if(/motion|visual|story|narration|argument|concept|payoff|automatic-media|opening-title|clip-editing|edit-frame|quality-metrics/.test(file))return 'Automatic editing';
  if(/cohost|preparation|question|talking-point|\/ai\.|tts|\/stt\.|gemini|openrouter|speaker|voice|transcription|\/source/.test(file))return 'AI & conversation';
  if(file.startsWith('src/app/api/'))return 'API infrastructure';
  return 'Shared utilities';
};
const files=[];
async function walk(dir){
  for(const entry of await fs.readdir(path.join(source,dir),{withFileTypes:true})){
    if(entry.isSymbolicLink())continue;
    const rel=slash(path.join(dir,entry.name));
    if(entry.isDirectory())await walk(rel);
    else if(/\.(?:[cm]?[jt]sx?|py|sql|ps1|css)$/.test(entry.name))files.push(rel);
  }
}
for(const dir of ['src','supabase','scripts'])await walk(dir);
for(const name of await fs.readdir(path.join(source,'public')))if(/\.dc\.html$/.test(name)||name==='app.html')files.push('public/'+name);
for(const file of ['Dockerfile','package.json','tsconfig.json','next.config.ts','next.config.js','next.config.mjs','public/cc-controls.js','public/cc-controls.css','public/cc-dark.css']){
  try{const stat=await fs.lstat(path.join(source,file));if(stat.isFile()&&!stat.isSymbolicLink())files.push(file);}catch{}
}
const modules=[],routes=[],tables=[],sqlFunctions=[],policies=[],configNames=new Map();
for(const file of [...new Set(files)].sort()){
  const body=await fs.readFile(path.join(source,file),'utf8');
  const imports=[...body.matchAll(/(?:from\s*|import\s*)['"]([^'"]+)['"]/g)].map(m=>m[1]);
  const exports=[...body.matchAll(/export\s+(?:async\s+)?(?:function|class|const|interface|type)\s+(\w+)/g)].map(m=>m[1]);
  modules.push({path:file,category:category(file),lines:body.split('\n').length,bytes:Buffer.byteLength(body),sha256:hash(body),imports:[...new Set(imports)],exports:[...new Set(exports)]});
  if(/^src\/app\/api\/.*\/route\.ts$/.test(file)){
    const methods=[...body.matchAll(/export\s+(?:async\s+)?(?:function|const)\s+(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/g)].map(m=>m[1]);
    routes.push({path:'/api/'+file.slice('src/app/api/'.length).replace('/route.ts',''),methods:[...new Set(methods)],source:file,category:category(file)});
  }
  if(file.endsWith('.sql')){
    for(const m of body.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?public\.(\w+)\s*\(([\s\S]*?)\n\);/gi)){
      const columns=sqlDeclarations(m[2]).filter(l=>/^\w+\s+(?:uuid|text|bigint|integer|jsonb|boolean|timestamptz|real)\b/i.test(l)).map(l=>({name:l.split(/\s+/)[0],type:l.split(/\s+/)[1],required:/not null|primary key/i.test(l)}));
      tables.push({name:m[1],source:file,columns,rls:new RegExp('alter\\s+table\\s+public\\.'+m[1]+'\\s+enable\\s+row\\s+level\\s+security','i').test(body)});
    }
    for(const m of body.matchAll(/create\s+(?:or\s+replace\s+)?function\s+public\.(\w+)/gi))sqlFunctions.push({name:m[1],source:file});
    for(const m of body.matchAll(/create\s+policy\s+(\w+)\s+on\s+([\w.]+)/gi))policies.push({name:m[1],table:m[2],source:file});
  }
  // Names only; no assignments, strings, environment files or resolved values are exported.
  for(const m of body.matchAll(/(?:process\.env\.|\be\.)([A-Z][A-Z0-9_]{2,})/g)){
    if(!configNames.has(m[1]))configNames.set(m[1],new Set());configNames.get(m[1]).add(file);
  }
}
const pkg=JSON.parse(await fs.readFile(path.join(source,'package.json'),'utf8'));
const revision=execFileSync('git',['rev-parse','HEAD'],{cwd:source,encoding:'utf8'}).trim();
const data={meta:{generatedAt:new Date().toISOString(),revision,scope:'Source files in src/** and scripts/**; supabase/*.sql; public/*.dc.html and app.html; shared controls/theme; package, Docker and Next/TypeScript configuration. Metadata only.',kind:'Static source snapshot. Not runtime telemetry.',files:modules.length,routes:routes.length,inventoryHash:hash(JSON.stringify(modules))},dependencies:pkg.dependencies,buildScripts:pkg.scripts,modules,routes,tables,sqlFunctions,policies,config:[...configNames].sort(([a],[b])=>a.localeCompare(b)).map(([name,paths])=>({name,sources:[...paths]}))};
await fs.mkdir(path.join(root,'data'),{recursive:true});
await fs.writeFile(path.join(root,'data/inventory.json'),JSON.stringify(data,null,2)+'\n');
console.log(JSON.stringify({files:modules.length,routes:routes.length,tables:tables.length,functions:sqlFunctions.length,configNames:configNames.size,revision}));
