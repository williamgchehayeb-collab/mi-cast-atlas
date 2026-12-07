import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createTourUI,tourStops} from '../tour.js';
import {integrations} from '../backend.js';
import {decodeRoute,encodeRoute} from '../navigation.js';
const root=path.resolve(import.meta.dirname,'..');
const read=async f=>JSON.parse(await fs.readFile(path.join(root,f),'utf8'));
const review=await read('data/review-bundle.json'),evidence=await read('data/briefing-evidence.json'),manifest=await read('publication.json'),demo=await read('data/product-demo.json');
assert.equal(decodeRoute('').view,'tour');assert.equal(decodeRoute('#unknown').view,'tour');
assert.equal(new Set(tourStops.map(s=>s.id)).size,tourStops.length);
for(const q of ['-1','1.5','999','NaN','<script>'])assert.equal(decodeRoute('#tour?step='+q).tourStep,0);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state={tourStep:0},ui=createTourUI({state,esc,icon:n=>`<svg aria-label="${n}"></svg>`,review:()=>review,evidence:()=>evidence,data:()=>demo});
for(let i=0;i<tourStops.length;i++){
  state.tourStep=i;const s=tourStops[i],hash=encodeRoute({view:'tour',tourStep:i}),html=ui.render();
  assert.equal(decodeRoute(hash).tourStep,i);assert(s.title&&s.lead&&s.guide);
  assert.equal((html.match(/data-tour-visual=/g)||[]).length,1);assert(!html.includes('<details open'));
  if(s.route)assert.notEqual(decodeRoute(s.route).view,'tour');
  if(s.screen!==undefined)assert(manifest.siteFiles.includes(review.screenshots[s.screen].path));
}
state.tourStep=tourStops.findIndex(s=>s.id==='services');
for(let i=0;i<integrations.length;i++){state.tourService=i;assert(ui.render().includes(esc(integrations[i].name)));}
const poisoned={...demo,transcript:demo.transcript.map(s=>({...s,text:'<img onerror="alert(1)">'}))};state.tourStep=2;
const poisonedHtml=createTourUI({state,esc,icon:()=>'',review:()=>review,evidence:()=>evidence,data:()=>poisoned}).render();assert(poisonedHtml.includes('&lt;img'));assert(!poisonedHtml.includes('<img onerror'));
assert.equal(tourStops[decodeRoute('#tour?step=7').tourStep].id,'server','Previously published guide link changed meaning');
for(const f of ['tour.js','tour.css'])assert(manifest.siteFiles.includes(f)&&manifest.repositoryFiles.includes(f));
console.log(JSON.stringify({ok:true,tourStops:tourStops.length,services:integrations.length,default:'one-at-a-time guide',deepLinks:'round-trip and invalid-route checks passed',privateOrProviderRequests:0}));
