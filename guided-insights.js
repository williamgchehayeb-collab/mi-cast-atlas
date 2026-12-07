import {architectureDecisions,demoSteps,computeLanes,dataScenarios,evidenceGaps,roadmapColumns} from './briefing.js';
import {nodes} from './architecture.js';
import {integrations} from './backend.js';

// Curated explanations of the indexed implementation, never live provider state.
const nodeById=new Map(nodes.map(n=>[n.id,n]));
const refs=ids=>[...new Set(ids.flatMap(id=>nodeById.get(id)?.sources||[]))];
const names=ids=>ids.map(id=>integrations.find(s=>s.id===id)?.name||id).join(' · ');
const sentence=text=>text.match(/^.*?[.!?](?:\s|$)/)?.[0].trim()||text;
const flowFacts={
  browser:[
    ['Capture on your device','The browser records the camera and microphone. Co-host question audio can be mixed into the recording.','Receives','Camera, microphone and returned question audio','Produces','A source recording; capture needs an active browser'],
    ['Plan through the API','The hosted API checks access and routes the selected task. Relevant speech or visual evidence can cross this boundary.','Receives','Task text, audio or sampled frames, as required','Produces','A question, transcript or structured editing plan'],
    ['Compose the final clip','Native browser composition combines the chosen source, captions and visual plan into a separate export.','Runs on','The user’s device, subject to codec and memory support','Produces','Portrait or landscape MP4; the original stays separate']
  ],
  originals:[
    ['Keep the source independent','The original has its own private media identity. A verified online copy can be reopened without the originating PC.','Stored with','Owner and content identity, plus file receipts','Boundary','Online availability depends on a completed, verified save'],
    ['Create lighter derived copies','Previews, thumbnails and visual assets have their own references instead of becoming the original.','Purpose','Faster playback and a reviewable visual plan','Boundary','A missing preview is distinct from a missing source'],
    ['Save a separate finished clip','The edited output has its own export identity. It can combine the source voice, captions and approved visuals.','Produces','A finished clip and a separate export receipt','Preserves','The canonical source recording']
  ],
  routing:[
    ['Send context for the task','Co-host questions use answer context; clip planning uses transcript evidence and sampled frames when needed.','Input varies by','Question, transcription, voice or editing workload','Boundary','External routes can receive the relevant task data'],
    ['Choose the provider route','Workloads have separate settings. A model reached through OpenRouter is still an OpenRouter request.','Examples','Language, speech and media adapters','Boundary','A configured model name is not proof of successful inference'],
    ['Return a useful result','The route returns text, timed words, speech audio or a structured plan for the next application step.','Returns','The selected workload’s output','Next step','The app validates and uses that output within its workflow']
  ],
  approval:[
    ['Find possible moments','The scan rates candidate passages so the creator can compare them before visual work starts.','Produces','Suggested passages with recommendation scores','Boundary','Confidence does not predict views or audience performance'],
    ['The creator makes the choice','Approve or reject the proposed moments. Changing a confidence filter reuses already rated moments.','Input','The creator’s clip decisions','Output','The moments approved for editing'],
    ['Edit the approved moments','The chosen style supplies the plan for captions, framing and visuals, then the creator reviews the result.','Starts after','Moment approval','Produces','A reviewable edit; the source remains independent']
  ],
  recovery:[
    ['Identify the interrupted work','Owner and input identity distinguish the saved job from another user’s work or a different source.','Identifies','The owner, input and processing attempt','Protects','Against confusing an old attempt with the current job'],
    ['Keep a recovery checkpoint','Job state, a lease and checkpoints record progress so a retry can distinguish active, interrupted and completed work.','Retains','Processing identity and completed progress','Boundary','Saved state is separate from execution capacity'],
    ['Retry unfinished work','Recovery can resume unfinished steps while retaining completed results, subject to a running execution path.','Reuses','The recorded work identity and checkpoints','Boundary','A free host or suspended browser can still interrupt execution']
  ],
  experimental:[
    ['See the cost before generation','The selected background request gets a quote before generation is authorized. The Google key belongs to the user.','Receives','The selected prompt and clip parameters','Key boundary','Held in the current tab; not saved in the editing profile'],
    ['Confirm the quoted work','The user explicitly approves generation. This keeps potentially paid background work separate from native editing.','Requires','An explicit cost confirmation','Starts','Only the confirmed generation request'],
    ['Create a separate background','Generated segments form a new derivative. Composition restores the original audio while keeping the source recording separate.','Produces','A generated background, assembled as needed','Experimental','Face identity, segment seams and output quality need review']
  ]
};

export function insightAttributes(key){
  if(!/^[a-z0-9:/-]+$/i.test(key))throw Error('Invalid insight key');
  return `data-guide-insight="${key}" aria-haspopup="dialog" aria-controls="guide-insight" aria-expanded="false"`;
}
export function insightFor(key){
  const [kind,id,index]=String(key).split('/');
  if(kind==='flow'){
    const f=flowFacts[id]?.[Number(index)],d=architectureDecisions.find(d=>d.id===id);if(!f||!d)return;
    return {title:f[0],body:f[1],facts:[[f[2],f[3]],[f[4],f[5]]],sources:d.sources,tag:id==='experimental'?'Experimental path':'Architecture snapshot'};
  }
  if(kind==='choice'){
    const d=architectureDecisions.find(d=>d.id===id);if(!d)return;
    return {title:d.title,body:sentence(d.why),facts:[['The choice',d.choice],['Tradeoff',sentence(d.tradeoff)]],sources:d.sources};
  }
  if(kind==='stage'){
    const s=demoSteps[Number(id)];if(!s)return;
    return {title:s.title,body:s.description,facts:[['APIs / engines',names(s.services)],['Test scope','Retained synthetic QA; inspect the reference for the exact boundary']],sources:refs(s.components)};
  }
  if(kind==='lane'){
    const l=computeLanes.find(l=>l.id===id);if(!l)return;
    return {title:l.title,body:l.items[0]+'.',facts:[['Also handles',l.items.slice(1).join(' · ')],['APIs / engines',names(l.services)]],sources:refs(l.components)};
  }
  if(kind==='transfer'){
    const s=dataScenarios.find(s=>s.id===id),t=s?.transfers[Number(index)];if(!t)return;
    return {title:t[0],body:t[2],facts:[['Data crossing here',t[1]],['Workload',s.title]],sources:s.sources};
  }
  if(kind==='scenario'){
    const s=dataScenarios.find(s=>s.id===id);if(!s)return;
    return {title:s.title,body:s.summary,facts:[['Explore','Select a boundary, then follow the numbered data handoffs']],sources:s.sources};
  }
  if(kind==='gap'){
    const g=evidenceGaps[Number(id)];if(!g)return;
    return {title:g.title,body:g.detail,facts:[['Status',g.status]],sources:[],tag:'Validation still required'};
  }
  if(kind==='phase'){
    const c=roadmapColumns.find(c=>c.id===id);if(!c)return;
    return {title:c.title,body:c.status,facts:c.items.map((item,i)=>[String(i+1).padStart(2,'0'),item.title]),sources:[],tag:c.id==='current'?'Current scope':'Proposed · not completed'};
  }
  if(kind==='gate'){
    const c=roadmapColumns.find(c=>c.id===id),item=c?.items[Number(index)];if(!item)return;
    return {title:item.title,body:item.description,facts:[['Completion gate',item.gate],['Proposed role',item.owner]],sources:item.component?refs([item.component]):[],tag:c.id==='current'?'Current scope':'Proposed work'};
  }
  if(kind==='proof'){
    const values={formats:['Both output formats','Retained native export checks cover desktop and phone emulation in portrait and landscape.','Scope','1080p H.264/AAC outputs; not a physical iPhone benchmark'],originals:['Independent source identity','Originals, previews and exports are separate assets. The retained checks compare source identity across export.','Scope','Retained synthetic QA, not a production storage certification'],gaps:['Open validation questions','The roadmap keeps latency, cost, capacity, physical iPhone and cloud-lifecycle checks explicit.','Status','Proposed validation, not completed production evidence']};
    const p=values[id];if(!p)return;return {title:p[0],body:p[1],facts:[[p[2],p[3]]],sources:[]};
  }
}

export function createGuideInsights({esc,icon}){
  let key='',pinned=false,anchor,closeTimer,dismissed='',frame,keyboardMode=true,phoneMode=false;
  const panel=()=>document.querySelector('#guide-insight');
  const trigger=k=>Array.from(document.querySelectorAll('[data-guide-insight]')).find(el=>el.dataset.guideInsight===k);
  function markup(){return `<aside id="guide-insight" class="guide-insight" role="dialog" aria-modal="false" aria-labelledby="guide-insight-title" hidden></aside>`;}
  function position(){
    const box=panel();if(!box||box.hidden||!anchor?.isConnected)return;
    const narrow=innerWidth<=760;
    if(narrow!==phoneMode){phoneMode=narrow;const technical=box.querySelector('details');if(technical)technical.open=!narrow;}
    box.dataset.placement=narrow?'sheet':'dock';
    box.style.width=narrow?Math.min(410,innerWidth-24)+'px':'';
    box.style.left=narrow?'12px':'';box.style.top='';box.style.bottom=narrow?'12px':'';
  }
  function expanded(active){document.querySelectorAll('[data-guide-insight]').forEach(el=>el.setAttribute('aria-expanded',String(active&&el===anchor)));}
  function hide(restore=false){
    clearTimeout(closeTimer);const previous=anchor;dismissed=key;key='';pinned=false;expanded(false);
    const box=panel();if(box){box.hidden=true;box.innerHTML='';}
    document.querySelector('.guide-insight-rail')?.classList.remove('has-insight');
    document.querySelectorAll('.insight-active').forEach(el=>el.classList.remove('insight-active'));
    if(restore&&previous?.isConnected)previous.focus({preventScroll:true});
  }
  function show(next,el,keep=false,keyboard=false){
    if(pinned&&!keep)return;const info=insightFor(next),box=panel();if(!info||!box)return;
    clearTimeout(closeTimer);key=next;pinned=keep;anchor=el;dismissed='';
    document.querySelectorAll('.insight-active').forEach(el=>el.classList.remove('insight-active'));anchor.classList.add('insight-active');
    phoneMode=innerWidth<=760;
    box.innerHTML=`<header><span>${esc(info.tag||'Architecture snapshot')}</span><button data-insight-close="true" aria-label="Close system details">${icon('close')}</button></header><h2 id="guide-insight-title">${esc(info.title)}</h2><p class="guide-insight-summary">${esc(sentence(info.body))}</p><details class="guide-insight-technical" ${phoneMode?'':'open'}><summary>Technical details ${icon('plus')}</summary><div>${info.body!==sentence(info.body)?`<p>${esc(info.body.slice(sentence(info.body).length).trim())}</p>`:''}<dl>${info.facts.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl><footer>${info.sources?.length?`<button data-source="${esc(info.sources[0])}">Inspect implementation ${icon('arrow')}</button>`:'<button data-insight-reference="true">Open technical reference</button>'}</footer></div></details><small class="guide-insight-close-hint">${phoneMode?'Tap × to close':keep?'Pinned · Escape to close':'Click the step to keep these details open'}</small>`;
    box.hidden=false;box.dataset.pinned=String(keep);expanded(true);document.querySelector('.guide-insight-rail')?.classList.add('has-insight');position();
    if(phoneMode)requestAnimationFrame(()=>{
      if(box.hidden||!anchor?.isConnected)return;
      const r=anchor.getBoundingClientRect(),available=box.getBoundingClientRect().top-24;
      const target=Math.max(24,(available-r.height)/2);
      scrollBy({top:r.top-target,behavior:'instant'});
    });
    if(keyboard)box.querySelector('[data-insight-close]').focus({preventScroll:true});
  }
  function scheduleHide(){clearTimeout(closeTimer);if(!pinned)closeTimer=setTimeout(()=>hide(),180);}
  document.addEventListener('pointerover',e=>{
    // A real mouse can be present on a hybrid device even when its primary
    // pointer reports no hover. The event's pointer type is authoritative.
    if(e.pointerType==='touch'||innerWidth<=760)return;
    if(panel()?.contains(e.target)){clearTimeout(closeTimer);return;}
    const el=e.target.closest('[data-guide-insight]');if(el&&!el.contains(e.relatedTarget)){dismissed='';show(el.dataset.guideInsight,el);}
  });
  document.addEventListener('pointerout',e=>{
    const el=e.target.closest('[data-guide-insight]'),box=panel();
    if(el&&!el.contains(e.relatedTarget)){dismissed='';if(!box?.contains(e.relatedTarget))scheduleHide();}
    if(box?.contains(e.target)&&!box.contains(e.relatedTarget)&&!anchor?.contains(e.relatedTarget))scheduleHide();
  });
  // A touch first focuses its button, then synthesizes click. Opening a sheet
  // during that focus can move the click target out from under the finger.
  document.addEventListener('pointerdown',()=>{keyboardMode=false;document.documentElement.dataset.guideInput='pointer';},true);
  document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')document.documentElement.dataset.guideInput='pointer';},{passive:true});
  document.addEventListener('focusin',e=>{if(!keyboardMode)return;const el=e.target.closest('[data-guide-insight]');if(el&&el.dataset.guideInsight!==dismissed)show(el.dataset.guideInsight,el);else if(!panel()?.contains(e.target)&&!el)scheduleHide();});
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-insight-close]')){hide(true);return;}
    if(e.target.closest('[data-insight-reference]')){hide();const reference=document.querySelector('.guide-reference');if(reference){reference.open=true;reference.scrollIntoView({block:'start',behavior:'instant'});reference.querySelector('summary').focus({preventScroll:true});}return;}
    const el=e.target.closest('[data-guide-insight]');
    if(el){const next=el.dataset.guideInsight,wasPinned=pinned&&key===next;
      queueMicrotask(()=>{if(wasPinned){hide();return;}const current=trigger(next);if(current)show(next,current,true,e.detail===0);});return;}
    if(!panel()?.contains(e.target))hide();
  });
  document.addEventListener('keydown',e=>{keyboardMode=true;document.documentElement.dataset.guideInput='keyboard';if(e.key==='Escape'&&panel()&&!panel().hidden&&!document.querySelector('dialog[open]')){e.preventDefault();e.stopPropagation();hide(true);}},true);
  document.addEventListener('pointermove',e=>{
    const el=e.target.closest('.guide-diagram-node,.guide-boundary,.guide-choice-grid button');if(!el||frame||e.pointerType==='touch')return;
    frame=requestAnimationFrame(()=>{frame=0;if(!el.isConnected)return;const r=el.getBoundingClientRect();el.style.setProperty('--spot-x',Math.round((e.clientX-r.left)/r.width*100)+'%');el.style.setProperty('--spot-y',Math.round((e.clientY-r.top)/r.height*100)+'%');});
  },{passive:true});
  addEventListener('resize',position);addEventListener('scroll',position,true);
  function refresh(){if(key){const el=trigger(key);if(el){anchor=el;expanded(true);position();}else hide();}}
  function reset(){hide();dismissed='';anchor=undefined;}
  return {markup,reset,refresh};
}
