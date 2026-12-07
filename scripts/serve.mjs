import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.ATLAS_PORT || 43990);
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4','.webm':'video/webm','.patch':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8'};
const publication=JSON.parse(await fs.readFile(path.join(root,'publication.json'),'utf8'));
const allowed = new Set(['/',...publication.siteFiles.map(f=>'/'+f)]);
// Explicit local-only review. These files are never copied into the public manifest.
const privateMedia=new Map();
if(process.env.ATLAS_LOCAL_REVIEW==='1')for(const [kind,value]of [['conversation',process.env.ATLAS_REVIEW_CONVERSATION],['export',process.env.ATLAS_REVIEW_EXPORT],['omni-source',process.env.ATLAS_REVIEW_OMNI_SOURCE],['omni-export',process.env.ATLAS_REVIEW_OMNI_EXPORT]]){
  if(value&&path.isAbsolute(value)){try{const stat=await fs.lstat(value);if(stat.isFile()&&!stat.isSymbolicLink()&&stat.size<=64*1024*1024&&['.webm','.mp4'].includes(path.extname(value)))privateMedia.set('/_local-review/'+kind,value);}catch{}}
}
const localReviewEnabled=privateMedia.has('/_local-review/conversation')&&privateMedia.has('/_local-review/export');
const omniAvailable=privateMedia.has('/_local-review/omni-source')&&privateMedia.has('/_local-review/omni-export');
http.createServer(async (req,res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    if(url.pathname.startsWith('/_local-review/')){
      const host=req.headers.host,origin=req.headers.origin,site=req.headers['sec-fetch-site'];
      if(!['127.0.0.1:'+port,'localhost:'+port].includes(host)||(origin&&origin!=='http://'+host)||(site&&!['same-origin','none'].includes(site))){res.writeHead(403,{'Cache-Control':'no-store'});res.end('Local review only');return;}
    }
    if(url.pathname==='/_local-review/status'&&['GET','HEAD'].includes(req.method)){const body=JSON.stringify({enabled:localReviewEnabled,omniAvailable,scope:'Explicit localhost evaluation only; private media excluded from the shareable package'});res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store','Content-Length':Buffer.byteLength(body)});res.end(req.method==='HEAD'?undefined:body);return;}
    const privateFile=(url.pathname.startsWith('/_local-review/omni-')?omniAvailable:localReviewEnabled)?privateMedia.get(url.pathname):undefined;
    if ((!allowed.has(url.pathname)&&!privateFile) || !['GET','HEAD'].includes(req.method)) {res.writeHead(404);res.end('Not found');return;}
    const file = privateFile||path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
    const body = await fs.readFile(file);
    const headers={'Content-Type':types[path.extname(file)] || 'application/octet-stream','Content-Length':body.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"};
    if(['.mp4','.webm'].includes(path.extname(file))){
      headers['Accept-Ranges']='bytes';
      if(req.headers.range){
        const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
        const suffix=m&&m[1]===''?Number(m[2]):null;
        const start=m?(suffix===null?Number(m[1]):Math.max(0,body.length-suffix)):NaN;
        const end=m?(suffix===null&&m[2]!==''?Math.min(Number(m[2]),body.length-1):body.length-1):NaN;
        if(!m||(!m[1]&&!m[2])||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=body.length||start>end||suffix===0){res.writeHead(416,{'Content-Range':`bytes */${body.length}`});res.end();return;}
        headers['Content-Range']=`bytes ${start}-${end}/${body.length}`;headers['Content-Length']=end-start+1;
        res.writeHead(206,headers);res.end(req.method==='HEAD'?undefined:body.subarray(start,end+1));return;
      }
    }
    res.writeHead(200,headers);res.end(req.method === 'HEAD' ? undefined : body);
  } catch {res.writeHead(500);res.end('Could not open the local page.');}
}).listen(port, '127.0.0.1', () => console.log(`Mi-Cast System Atlas: http://127.0.0.1:${port}`));
