import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
if(!process.argv[2])throw Error('Provide the Mi-Cast source checkout path explicitly. This optional generator is not needed for npm run check.');
const source=path.resolve(process.argv[2]);
const inventory=JSON.parse(await fs.readFile(path.join(root,'data/inventory.json'),'utf8'));
const require=createRequire(import.meta.url),ts=require(path.join(source,'node_modules/typescript'));
// Strip comments without altering quoted URLs or line numbers. This is an index, not a call-graph parser.
function withoutComments(body){
  let output='',quote='',comment='';
  for(let i=0;i<body.length;i++){
    const c=body[i],n=body[i+1];
    if(comment==='line'){if(c==='\n'){comment='';output+='\n';}else output+=' ';continue;}
    if(comment==='block'){if(c==='*'&&n==='/'){comment='';output+='  ';i++;}else output+=c==='\n'?'\n':' ';continue;}
    if(quote){output+=c;if(c==='\\'&&n){output+=n;i++;}else if(c===quote)quote='';continue;}
    if(c==='"'||c==="'"||c==='`'){quote=c;output+=c;continue;}
    if(c==='/'&&n==='/'){comment='line';output+='  ';i++;continue;}
    if(c==='/'&&n==='*'){comment='block';output+='  ';i++;continue;}
    output+=c;
  }
  return output;
}
const hosts=new Map(),modelDefaults=[];
for(const entry of inventory.modules){
  if(!/\.(?:[cm]?[jt]sx?|html|py|ps1)$/.test(entry.path))continue;
  const body=await fs.readFile(path.join(source,entry.path),'utf8'),code=withoutComments(body),literals=[];
  if(/\.(?:[cm]?[jt]sx?)$/.test(entry.path)){
    const ast=ts.createSourceFile(entry.path,body,ts.ScriptTarget.Latest,true,entry.path.endsWith('x')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
    const visit=node=>{if(ts.isStringLiteralLike(node)||ts.isTemplateHead(node)||ts.isTemplateMiddle(node)||ts.isTemplateTail(node))literals.push({text:node.text,line:ast.getLineAndCharacterOfPosition(node.getStart(ast)).line+1});ts.forEachChild(node,visit);};visit(ast);
  }else literals.push({text:code,line:1});
  for(const literal of literals)for(const m of literal.text.matchAll(/https?:\/\/([a-zA-Z0-9.-]+)(?::\d+)?/g)){
    let host=m[1].toLowerCase().replace(/\.$/,'');if(!host.includes('.')&&!['localhost'].includes(host))continue;
    if(host.endsWith('.supabase.co')&&!['supabase.co'].includes(host))host='*.supabase.co';
    if(host.endsWith('.onrender.com'))host='*.onrender.com';
    const line=literal.line+literal.text.slice(0,m.index).split('\n').length-1,scope=entry.path.startsWith('scripts/')?'Operations / QA reference':'Application source reference';
    if(!hosts.has(host))hosts.set(host,{host,references:[]});
    hosts.get(host).references.push({source:entry.path,line,scope});
  }
  if(!entry.path.startsWith('src/'))continue;
  for(const m of code.matchAll(/process\.env\.([A-Z][A-Z0-9_]*MODEL[A-Z0-9_]*)\s*\|\|\s*["']([^"'\r\n]{2,140})["']/g))modelDefaults.push({setting:m[1],value:m[2],source:entry.path,kind:'Literal fallback in source'});
  if(/^src\/lib\/(?:ai|stt|omni-background|voice-consistency)\./.test(entry.path))for(const m of code.matchAll(/(?:export\s+)?const\s+(MODEL|[A-Z][A-Z0-9_]*(?:MODEL|FREE))\s*=\s*["']([^"'\r\n]{2,140})["']/g)){
    if(!m[2].startsWith('http'))modelDefaults.push({setting:m[1],value:m[2],source:entry.path,kind:'Constant in source'});
  }
}
const uniqueModels=[...new Map(modelDefaults.map(m=>[[m.setting,m.value,m.source].join('|'),m])).values()];
const data={meta:{generatedAt:new Date().toISOString(),revision:inventory.meta.revision,filesScanned:inventory.modules.length,scope:'TypeScript AST string/template host references; HTML/Python/PowerShell references indexed separately. No environment files, resolved configuration, request payloads, URL query strings or credentials collected.',limits:'A source reference is not proof of a live request or deployed integration. Computed domains and SDK endpoints can be absent; operation/QA references are separate. Project-specific Supabase/Render hosts are masked.'},hosts:[...hosts.values()].sort((a,b)=>a.host.localeCompare(b.host)),modelDefaults:uniqueModels};
await fs.writeFile(path.join(root,'data/backend-audit.json'),JSON.stringify(data,null,2)+'\n');
console.log(JSON.stringify({hosts:data.hosts.length,models:uniqueModels.length,applicationHosts:data.hosts.filter(h=>h.references.some(r=>r.scope==='Application source reference')).map(h=>h.host)}));
