import {integrations} from './backend.js';
import {routeContracts} from './contracts.js';
import {tourStops} from './tour.js';
const views=['tour','briefing','overview','journeys','api','providers','data','modules','readiness'];
const defaults={briefTab:'product',decisionId:'browser',computeScenario:'recording',demoStep:0,walkthrough:0,backendTab:'map',serviceId:'',dataTab:'storage',apiContract:'cohost'};
// Keep previously published numeric guide links stable as stops are added.
const legacyTour=['welcome','record','transcript','approve','edit','export','device','server','cloud','services','originals','evidence','pilot','benchmark','complete'];
const options={briefTab:['product','decisions','compute','evidence','roadmap'],decisionId:['browser','originals','routing','approval','recovery','experimental'],computeScenario:['recording','editing','local-asr','background'],backendTab:['map','flows','models','domains','workloads'],serviceId:integrations.map(s=>s.id),dataTab:['storage','schema','security','config'],apiContract:routeContracts.map(c=>c.id)};
export function decodeRoute(hash){
  const [name,query='']=hash.replace(/^#/,'').split('?'),view=views.includes(name)?name:'tour',p=new URLSearchParams(query),result={view,...defaults};
  const set=(key,param)=>{const v=p.get(param);if(options[key].includes(v))result[key]=v;};
  if(view==='tour'){const id=p.get('stop'),index=tourStops.findIndex(s=>s.id===id),n=Number(p.get('step'));result.tourStep=index>=0?index:Number.isInteger(n)&&n>=0&&n<legacyTour.length?tourStops.findIndex(s=>s.id===legacyTour[n]):0;}
  if(view==='briefing'){set('briefTab','tab');set('decisionId','decision');set('computeScenario','scenario');for(const [key,param,max] of [['demoStep','step',5],['walkthrough','screen',3]]){const n=Number(p.get(param));if(Number.isInteger(n)&&n>=0&&n<=max)result[key]=n;}}
  if(view==='providers'){set('backendTab','tab');set('serviceId','service');if(result.serviceId)result.backendTab='map';}
  if(view==='data')set('dataTab','tab');if(view==='api')set('apiContract','contract');
  return result;
}
export function encodeRoute(s){
  const p=new URLSearchParams(),add=(key,value)=>p.set(key,String(value));
  if(s.view==='tour'&&s.tourStep)add('stop',tourStops[s.tourStep]?.id||'welcome');
  if(s.view==='briefing'){
    if(s.briefTab!=='product')add('tab',s.briefTab);
    if(s.briefTab==='decisions'&&s.decisionId!=='browser')add('decision',s.decisionId);
    if(s.briefTab==='compute'&&s.computeScenario!=='recording')add('scenario',s.computeScenario);
    if(s.briefTab==='product'){if(s.demoStep)add('step',s.demoStep);if(s.walkthrough)add('screen',s.walkthrough);}
  }
  if(s.view==='providers'){if(s.backendTab!=='map')add('tab',s.backendTab);if(s.backendTab==='map'&&s.serviceId)add('service',s.serviceId);}
  if(s.view==='data'&&s.dataTab!=='storage')add('tab',s.dataTab);
  if(s.view==='api'&&s.apiContract!=='cohost')add('contract',s.apiContract);
  return '#'+s.view+(p.size?'?'+p:'');
}
