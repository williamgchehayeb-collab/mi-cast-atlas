import {contributionMarkup,productDemoMarkup,operatingProofMarkup,pilotMarkup} from './cto-review.js';
import {briefingSections,demoSteps,architectureDecisions,computeLanes,dataScenarios,evidenceGaps,roadmapColumns} from './briefing.js';
import {insightAttributes} from './guided-insights.js';

// A visual reading path over the same evidence. No provider calls or live telemetry.
const chapters={
  product:{short:'The product',title:'Turn a conversation into clips.',intro:'An AI co-host, shared transcript context and an editor that waits for your approval.',hint:'Choose a stage to see it in the product.'},
  decisions:{short:'The architecture',title:'Built around a few deliberate choices.',intro:'Choose a design decision. Explore how it works.',hint:'Hover over a step for details. Click to keep them open.'},
  compute:{short:'The data flow',title:'See where the work happens.',intro:'Choose a workload. Follow the data across four boundaries.',hint:'Select a boundary or a handoff.'},
  evidence:{short:'The evidence',title:'Show the result. Keep the limits visible.',intro:'Retained QA results, with the original evidence behind them.',hint:'Explore outputs, source integrity or the remaining gaps.'},
  roadmap:{short:'What comes next',title:'An alpha today. Clear gates ahead.',intro:'Explore what exists, what needs validation and what could scale.',hint:'Choose a phase to inspect its completion gates.'}
};
const stepIcons=['mic','wave','check','spark','play','film'];
const stepCopy=['Capture with your co-host, or upload an existing recording.','Keep timed words and speaker turns as shared context.','You choose the moments before visual editing begins.','Apply a visual style to an approved moment.','Review the footage, captions, trim and sound.','Export portrait and landscape clips. Keep the original.'];
const screenMap=[0,0,1,2,2,3];
const decisionVisuals={
  browser:{short:'On the device',icon:'window',nodes:[['mic','Capture','Your device'],['server','Plan & route','Hosted API'],['film','Build the clip','Your device']],takeaway:'Record and export on your device.',limit:'The work still depends on your browser and device capabilities.'},
  originals:{short:'Separate originals',icon:'shield',nodes:[['drive','Original','Kept independently'],['layers','Working copies','Previews & visual assets'],['film','Finished clips','Separate exports']],takeaway:'Keep the original. Create separate clips.',limit:'Previews and exports have their own storage and recovery paths.'},
  routing:{short:'Routes by task',icon:'route',nodes:[['wave','Task context','Audio, text or frames'],['route','Selected route','AI / speech / media'],['spark','Task output','Words, plans or voice']],takeaway:'Use the right provider for each task.',limit:'Each configured route still needs a successful test.'},
  approval:{short:'Human approval',icon:'check',nodes:[['search','Find moments','Suggested passages'],['check','Your approval','Choose or reject'],['spark','Automatic edit','Approved clips only']],takeaway:'Choose the moments before AI edits.',limit:'Scores suggest strong moments; they do not predict views.'},
  recovery:{short:'Recoverable work',icon:'drive',nodes:[['server','Interrupted job','Owner & source identity'],['database','Saved progress','State & checkpoints'],['route','Safe retry','Resume unfinished work']],takeaway:'Save progress. Retry unfinished work.',limit:'A saved checkpoint still needs a running browser or server.'},
  experimental:{short:'Optional generation',icon:'spark',nodes:[['receipt','Cost quote','Your API key'],['check','Confirm','You approve first'],['image','New background','Original kept separately']],takeaway:'You choose the background. You approve the cost.',limit:'Experimental: faces and joins between generated segments need review.'}
};
const laneIcons={device:'window',server:'server',cloud:'database',providers:'spark'};
const laneCopy={device:'Capture, local recovery, preview and native export.',server:'Verify access, route workloads and coordinate jobs.',cloud:'Store private originals, metadata and derived media.',providers:'Process the selected AI, speech or media task.'};

export function createGuidedUI({state,esc,icon,badge,evidence,review,legacy,serviceChip,insights}){
  let gate,gateTimer,gateDue,gateRemaining=0;
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  function gatePhase(phase){
    if(!gate?.isConnected)return;
    gate.dataset.flowPhase=phase;
    const control=gate.nextElementSibling,button=control.querySelector('[data-guide-confirm]');
    control.querySelector('[data-guide-gate-message]').textContent=({quote:'Following the request to the approval gate…',awaiting:'Waiting for your confirmation',completing:'Approval received. Following the next step…',done:'Illustration complete. The original stays separate.'})[phase];
    button.textContent=phase==='done'?'Replay illustration':'Confirm in demo';
    button.disabled=phase!=='awaiting'&&phase!=='done';
    if(phase==='quote'||phase==='completing'){
      gateRemaining=phase==='quote'?1500:1700;
      resumeGate();
    }
  }
  function resumeGate(){
    clearTimeout(gateTimer);
    if(!gate?.isConnected)return;
    const paused=!state.guideMotion&&!reduced();gate.dataset.flowPaused=String(paused);
    if(!['quote','completing'].includes(gate.dataset.flowPhase)||paused)return;
    if(reduced()){gatePhase(gate.dataset.flowPhase==='quote'?'awaiting':'done');return;}
    gateDue=performance.now()+gateRemaining;
    gateTimer=setTimeout(()=>gatePhase(gate.dataset.flowPhase==='quote'?'awaiting':'done'),gateRemaining);
  }
  function mount(){
    clearTimeout(gateTimer);gate=document.querySelector('[data-gated-flow]');
    if(gate)gatePhase(state.guideMotion&&!reduced()?'quote':'awaiting');
  }
  function motionChanged(){
    if(!gate?.isConnected)return;
    if(!state.guideMotion){if(gateTimer)gateRemaining=Math.max(0,gateDue-performance.now());clearTimeout(gateTimer);gateTimer=undefined;gate.dataset.flowPaused='true';}
    else resumeGate();
  }
  function confirmFlow(){
    if(!gate?.isConnected)return;
    if(gate.dataset.flowPhase==='done'){gatePhase(state.guideMotion&&!reduced()?'quote':'awaiting');return;}
    if(gate.dataset.flowPhase==='awaiting')gatePhase(reduced()?'done':'completing');
  }
  const selected=(attribute,id,active,label,extra='')=>{
    const kinds={'data-guide-step':'stage','data-guide-decision':'choice','data-guide-scenario':'scenario','data-guide-lane':'lane','data-guide-phase':'phase','data-guide-proof':'proof','data-guide-gap':'gap'};
    const key=attribute==='data-guide-transfer'?`transfer/${state.computeScenario}/${id}`:kinds[attribute]?`${kinds[attribute]}/${id}`:'';
    return `<button ${attribute}="${id}" aria-pressed="${active}" ${extra} ${key?insightAttributes(key):''}>${label}</button>`;
  };
  const flow=(nodes,id)=>{
    const gated=['experimental','approval'].includes(id);
    return `<div class="guide-diagram ${gated?'guide-gated-diagram':''}" ${gated?'data-gated-flow="true" data-flow-phase="quote"':''} aria-label="Illustrative architecture flow"><div class="guide-flow-track" aria-hidden="true"><span class="guide-flow-base"></span>${gated?'<span class="guide-flow-energy guide-flow-incoming"><b></b></span><span class="guide-flow-energy guide-flow-outgoing"><b></b></span>':'<span class="guide-flow-energy"><b></b></span>'}</div>${nodes.map(([ic,title,sub],i)=>`<button type="button" class="guide-diagram-node" ${insightAttributes(`flow/${id}/${i}`)} style="--node-index:${i}"><span class="guide-node-number">0${i+1}</span><span class="guide-node-icon" data-icon-name="${ic}"><span class="guide-icon-orbit" aria-hidden="true"></span>${icon(ic)}</span><b>${esc(title)}</b><small>${esc(sub)}</small><span class="guide-node-hint">Explore this step ${icon('plus')}</span></button>`).join('')}</div>${gated?'<div class="guide-approval-demo"><div><span class="eyebrow">INTERACTIVE ILLUSTRATION · NO SERVICE CALLS</span><p data-guide-gate-message role="status" aria-live="polite">Following the request to the approval gate…</p></div><button type="button" data-guide-confirm="true" disabled>Confirm in demo</button></div>':''}`;
  };
  function product(){
    const index=state.demoStep,s=demoSteps[index],shot=review().screenshots[screenMap[index]];
    return `<div class="guide-product-layout"><div class="guide-stage-story"><div class="guide-stage-symbol">${icon(stepIcons[index])}<span>0${index+1}</span></div><div><div class="eyebrow">THE CREATOR JOURNEY</div><h2>${esc(s.title)}</h2><p>${stepCopy[index]}</p></div><div class="guide-outcome">${icon('shield')}<span>Original kept independently</span></div><details class="guide-mini-detail"><summary>What was actually tested?</summary><p>${esc(s.evidence)}</p></details></div><figure class="guide-product-screen"><div class="guide-window-bar"><span><i></i><i></i><i></i></span><small>Mi-Cast · archived QA screen</small></div><a href="./${esc(shot.path)}" target="_blank" rel="noopener" aria-label="Open full-size ${esc(shot.title)} screenshot"><img src="./${esc(shot.path)}" alt="${esc(shot.description)}" width="1440" height="1000"></a><figcaption>${esc(shot.title)}<span>Synthetic test · 6 Dec 2026</span></figcaption></figure></div><div class="guide-stage-rail" role="group" aria-label="Explore six product stages">${demoSteps.map((s,i)=>selected('data-guide-step',i,index===i,`${icon(stepIcons[i])}<span>${esc(s.title)}</span><small>0${i+1}</small>`)).join('')}</div>`;
  }
  function decisions(){
    const id=state.decisionId,v=decisionVisuals[id]||decisionVisuals.browser,d=architectureDecisions.find(d=>d.id===id)||architectureDecisions[0];
    return `<div class="guide-choice-grid" role="group" aria-label="Architecture choices">${architectureDecisions.map(d=>{const v=decisionVisuals[d.id];return selected('data-guide-decision',d.id,d.id===id,`${icon(v.icon)}<span>${v.short}</span>`);}).join('')}</div><section class="guide-blueprint"><div class="guide-blueprint-label">${badge(id==='experimental'?'Experimental path':'Source-backed design',id==='experimental'?'orange':'blue')}<span>Illustrative flow · not a live request</span></div>${flow(v.nodes,id)}<div class="guide-takeaway"><h2>${v.takeaway}</h2><p>${v.limit}</p></div><details class="guide-mini-detail"><summary>Why this choice?</summary><p>${esc(d.why)}</p><p><b>Tradeoff:</b> ${esc(d.tradeoff)}</p><p><b>Alternative:</b> ${esc(d.alternative)}</p></details></section>`;
  }
  function compute(){
    const s=dataScenarios.find(s=>s.id===state.computeScenario)||dataScenarios[0],lane=computeLanes.find(l=>l.id===state.guideLane)||computeLanes[0];
    const transfer=Math.min(state.guideTransfer||0,s.transfers.length-1),t=s.transfers[transfer];
    return `<div class="guide-scenario-tabs" role="group" aria-label="Choose a workload">${dataScenarios.map(x=>selected('data-guide-scenario',x.id,s.id===x.id,esc(x.title))).join('')}</div><div class="guide-boundaries" role="group" aria-label="Inspect compute boundaries">${computeLanes.map(l=>selected('data-guide-lane',l.id,lane.id===l.id,`<span class="guide-lane-icon">${icon(laneIcons[l.id])}</span><b>${esc(l.title)}</b><small>${s.active.includes(l.id)?'In this path':'Separate boundary'}</small>`,`class="guide-boundary ${s.active.includes(l.id)?'in-path':'outside-path'}"`)).join('')}</div><div class="guide-flow-inspector"><section><span class="eyebrow">${esc(lane.title)}</span><h2>${laneCopy[lane.id]}</h2><div class="guide-services">${lane.services.map(serviceChip).join('')}</div></section><section class="guide-handoff"><div class="guide-handoff-steps" role="group" aria-label="Data handoffs">${s.transfers.map((t,i)=>selected('data-guide-transfer',i,i===transfer,String(i+1),`aria-label="Handoff ${i+1}: ${esc(t[0])}"`)).join('')}</div><small>${esc(t[0])}</small><h3>${esc(t[1])}</h3><p>${esc(t[2])}</p></section></div><p class="guide-boundary-note">${icon('shield')}<span>${s.id==='local-asr'?'Local inference stays on-device. Model downloads, saving and co-host calls are separate.':s.id==='background'?'Experimental generation requires a user key and cost confirmation.':'Relevant task data can leave the device through the selected route.'}</span></p>`;
  }
  function evidenceView(){
    const e=evidence(),proof=state.guideProof||'formats';
    const panel=proof==='formats'?`<div class="guide-export-pair"><div class="guide-output portrait"><div>${icon('film')}<b>9:16</b></div><span>1080 × 1920</span></div><div class="guide-output landscape"><div>${icon('film')}<b>16:9</b></div><span>1920 × 1080</span></div></div><div class="guide-proof-copy"><h2>Two formats. Four retained checks.</h2><p>Desktop + phone emulation · H.264/AAC outputs.</p><button data-guide-play="true">Play the silent QA sample ${icon('play')}</button></div>`:proof==='originals'?`<div class="guide-integrity"><span>${icon('shield')}</span><div class="guide-file-row"><div>${icon('drive')} Original</div><b>Unchanged</b></div><div class="guide-derived">${icon('arrow')}<span>Preview</span><span>Export</span></div></div><div class="guide-proof-copy"><h2>4 of 4 original identities matched.</h2><p>Retained native checks. This does not certify the full production storage lifecycle.</p><details class="guide-mini-detail"><summary>Inspect the preserved sample identity</summary><code>${esc(e.retainedDemo?.sha256||e.demo.derivation.sourceSha256)}</code><p>The full voiced original remains local. This atlas shares a silent derivative.</p></details></div>`:`<div class="guide-gap-visual"><div class="guide-gap-ring"><b>5</b><span>validation gates</span></div>${evidenceGaps.map((g,i)=>selected('data-guide-gap',i,i===(state.guideGap||0),esc(['Latency','Unit cost','Capacity','Real iPhone','Cloud lifecycle'][i]))).join('')}</div><div class="guide-proof-copy"><span class="eyebrow">STILL TO VERIFY</span><h2>${esc(evidenceGaps[state.guideGap||0].title)}</h2><p>${esc(evidenceGaps[state.guideGap||0].detail)}</p>${badge('Proposed validation · not completed','orange')}</div>`;
    return `${operatingProofMarkup(e,esc)}<div class="guide-proof-metrics"><div><b>${e.release.regressions}</b><span>retained checks</span></div><div><b>4</b><span>format / viewport outputs</span></div><div><b>${e.release.freeModelRequests}</b><span>zero-price QA requests</span></div></div><div class="guide-scenario-tabs" role="group" aria-label="Explore evidence">${[['formats','The outputs'],['originals','The original'],['gaps','The open questions']].map(([id,label])=>selected('data-guide-proof',id,proof===id,label)).join('')}</div><section class="guide-evidence-stage">${panel}</section><p class="guide-boundary-note">${icon('code')}<span>Retained QA · 6 Dec 2026. Phone means Chromium emulation; paid voice and real iPhone Safari were not retested.</span></p>`;
  }
  function roadmap(){
    const id=state.guidePhase||'current',column=roadmapColumns.find(c=>c.id===id)||roadmapColumns[0];
    return `<div class="guide-roadmap-rail" role="group" aria-label="Roadmap phases">${roadmapColumns.map((c,i)=>selected('data-guide-phase',c.id,c.id===id,`<span>0${i+1}</span><b>${esc(['Working alpha','Validate next','Scale when ready'][i])}</b><small>${esc(['Retained evidence','Proposed checks','Conditional work'][i])}</small>`)).join('')}</div><div class="guide-phase-heading">${badge(column.id==='current'?'Current scope':'Proposed · not completed',column.id==='current'?'blue':'orange')}<h2>${esc(column.title)}</h2></div><div class="guide-gates">${column.items.map((item,i)=>`<article><span class="guide-gate-icon">${icon(['check','shield','route'][i])}</span><h3><button class="guide-gate-heading" ${insightAttributes(`gate/${column.id}/${i}`)}>${esc(item.title)}</button></h3><details class="guide-mini-detail"><summary>${column.id==='current'?'Evidence & scope':'What unlocks this?'}</summary><p>${esc(item.description)}</p><p>${esc(item.gate)}</p><small>Proposed role: ${esc(item.owner)}</small></details></article>`).join('')}</div>${pilotMarkup()}`;
  }
  function body(){return ({product,decisions,compute,evidence:evidenceView,roadmap})[state.briefTab]();}
  function view(){
    const index=briefingSections.findIndex(([id])=>id===state.briefTab),chapter=chapters[state.briefTab];
    return `<div class="guided-atlas ${state.guideMotion?'motion-on':''}"><header class="guide-header"><div><span class="eyebrow">MI-CAST / VISUAL SYSTEM WALKTHROUGH</span><span class="guide-snapshot">Source-backed · indexed alpha</span></div><button data-guide-motion="true" aria-pressed="${!!state.guideMotion}" aria-label="${state.guideMotion?'Pause diagram animation':'Animate the diagrams'}">${icon(state.guideMotion?'wave':'play')}<span>${state.guideMotion?'Pause motion':'Animate flow'}</span></button></header><nav id="briefing-tabs" class="guide-chapters" aria-label="Walkthrough chapters">${briefingSections.map(([id],i)=>`<button data-brief-tab="${id}" aria-pressed="${state.briefTab===id}" ${state.briefTab===id?'aria-current="step"':''}><span>${i<index?icon('check'):String(i+1).padStart(2,'0')}</span><b><span class="guide-chapter-long">${chapters[id].short}</span><span class="guide-chapter-short">${['Product','Design','Data','Proof','Next'][i]}</span></b></button>`).join('')}</nav><div class="guide-position"><span>SECTION ${index+1} / ${briefingSections.length}</span><div role="progressbar" aria-label="Walkthrough position" aria-valuemin="1" aria-valuemax="5" aria-valuenow="${index+1}"><i style="width:${(index+1)*20}%"></i></div></div><section id="brief-content" class="guide-chapter" aria-labelledby="guide-title"><div class="guide-title-row"><div><h1 id="guide-title" tabindex="-1">${chapter.title}</h1><p>${chapter.intro}</p></div><span class="guide-interaction-hint">${icon('plus')}<span class="guide-hint-desktop">${chapter.hint}</span><span class="guide-hint-touch">Tap a step for a summary. Expand technical details when needed.</span></span></div><div class="guide-reading-layout ${['product','evidence','roadmap'].includes(state.briefTab)?'guide-layout-wide':''}"><div id="guide-visual" class="guide-visual">${body()}</div><div class="guide-insight-rail" aria-label="System detail reader"><div class="guide-insight-empty"><span>${icon('search')}</span><b>Explore a step</b><p>Hover for a summary.<br>Click to keep the details here.</p><small>Source-backed system notes</small></div>${insights()}</div></div>${state.briefTab==='product'?contributionMarkup(icon)+productDemoMarkup():''}<details class="guide-reference"><summary><span>${icon('code')} Technical reference</span><small>Evidence, source links & full explanations</small><span class="guide-disclosure-mark">+</span></summary><div class="guide-reference-content">${legacy()}</div></details></section><div class="guide-next"><button data-guide-chapter="${index-1}" ${index===0?'disabled':''}>← Back</button><span>${chapter.short}<small>${index+1} of ${briefingSections.length}</small></span>${index<briefingSections.length-1?`<button class="primary" data-guide-chapter="${index+1}">Next: ${chapters[briefingSections[index+1][0]].short} ${icon('arrow')}</button>`:`<button class="primary" data-nav="overview">Explore the full system ${icon('arrow')}</button>`}</div></div>`;
  }
  return {view,body,screenMap,mount,motionChanged,confirmFlow};
}
