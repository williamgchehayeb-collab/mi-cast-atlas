import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {launchBrowser,base,openAtlas,reloadAtlas} from './browser-runtime.mjs';
import {architectureDecisions,dataScenarios,evidenceGaps,roadmapColumns,demoSteps} from '../briefing.js';
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'artifacts');await fs.mkdir(out,{recursive:true});
const review=JSON.parse(await fs.readFile(path.join(root,'data/review-bundle.json'),'utf8'));
const report={ok:false,checks:[],errors:[],externalRequests:[],devices:[],visibleWords:{}};
async function dismissInsight(page){const close=page.locator('#guide-insight:not([hidden]) [data-insight-close]');if(await close.count())await close.click();}
const browser=await launchBrowser();
try{
  for(const device of [{name:'desktop',viewport:{width:1600,height:1050}},{name:'phone',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}]){
    const {name,...options}=device,ctx=await browser.newContext(options),page=await ctx.newPage();
    page.on('pageerror',e=>report.errors.push(`${name}: ${e.message}`));page.on('console',m=>{if(m.type()==='error')report.errors.push(`${name}: ${m.text()}`);});
    page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:'))report.externalRequests.push(r.url());});
    const overflow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${name}: page overflow`);
    const compact=async(id)=>{const count=await page.locator('#brief-content').evaluate(e=>e.innerText.trim().split(/\s+/).length);report.visibleWords[`${name}/${id}`]=count;assert(count<350,`${id}: ${count} visible words`);assert.equal(await page.locator('.guide-reference').getAttribute('open'),null);await overflow();};
    await openAtlas(page,base+'/#briefing');await page.locator('#guide-title').waitFor();if(await page.locator('[data-guide-motion]').getAttribute('aria-pressed')==='true')await page.locator('[data-guide-motion]').click();await dismissInsight(page);
    assert.equal(await page.locator('#briefing-tabs button').count(),5);assert(await page.locator('[data-guide-chapter="-1"]').isDisabled());
    assert.equal(await page.locator('.guide-position [role=progressbar]').getAttribute('aria-valuenow'),'1');await compact('product');
    await page.screenshot({path:path.join(out,`${name}-guided-product.png`),fullPage:true});
    for(let i=0;i<6;i++){
      await page.locator(`[data-guide-step="${i}"]`).click();await dismissInsight(page);assert.equal(await page.locator('.guide-stage-story h2').innerText(),demoSteps[i].title);
      const src=await page.locator('.guide-product-screen img').getAttribute('src');assert(src.endsWith(review.screenshots[[0,0,1,2,2,3][i]].path));
      await page.waitForFunction(()=>{const i=document.querySelector('.guide-product-screen img');return i.complete&&i.naturalWidth>0;});
      assert.equal(await page.locator('[data-guide-step][aria-pressed=true]').count(),1);await overflow();
    }
    await reloadAtlas(page);assert.equal(await page.locator('[data-guide-step="5"]').getAttribute('aria-pressed'),'true');
    report.checks.push(`${name}: six visual stages use the correct archived screenshots, preserve selection on reload and keep references closed`);
    await page.locator('[data-guide-chapter="1"]').click();await dismissInsight(page);assert.equal(new URL(page.url()).hash,'#briefing?tab=decisions');assert.equal(await page.evaluate(()=>document.activeElement.id),'guide-title');
    await compact('decisions');
    for(const d of architectureDecisions){await page.locator(`[data-guide-decision="${d.id}"]`).click();await dismissInsight(page);assert.equal(await page.locator('.guide-diagram-node').count(),3);assert.equal(await page.locator('[data-guide-decision][aria-pressed=true]').getAttribute('data-guide-decision'),d.id);await overflow();}
    await page.locator('[data-guide-decision="browser"]').click();await dismissInsight(page);
    if(await page.locator('[data-guide-motion]').getAttribute('aria-pressed')==='true')await page.locator('[data-guide-motion]').click();
    await page.locator('[data-guide-motion]').click();await dismissInsight(page);assert.equal(await page.locator('[data-guide-motion]').getAttribute('aria-pressed'),'true');
    assert.notEqual(await page.locator('.guide-flow-energy').first().evaluate(e=>getComputedStyle(e).animationName),'none');
    await page.locator('[data-guide-motion]').click();await dismissInsight(page);assert.equal(await page.locator('[data-guide-motion]').getAttribute('aria-pressed'),'false');
    assert.equal(await page.locator('.guide-flow-energy').first().evaluate(e=>getComputedStyle(e).animationName),'none');
    await page.screenshot({path:path.join(out,`${name}-guided-architecture.png`),fullPage:true});
    report.checks.push(`${name}: six architecture choices redraw their flow; motion can be started and stopped; Next focuses the new chapter`);
    await page.locator('[data-guide-chapter="2"]').click();await dismissInsight(page);await compact('compute');
    for(const s of dataScenarios){
      await page.locator(`[data-guide-scenario="${s.id}"]`).click();await dismissInsight(page);assert.equal(await page.locator('.guide-boundary.in-path').count(),s.active.length);
      for(let i=0;i<s.transfers.length;i++){await page.locator(`[data-guide-transfer="${i}"]`).click();await dismissInsight(page);assert.equal(await page.locator('.guide-handoff h3').innerText(),s.transfers[i][1]);}
      for(const id of ['device','server','cloud','providers']){await page.locator(`[data-guide-lane="${id}"]`).click();await dismissInsight(page);assert.equal(await page.locator('.guide-boundary[aria-pressed=true]').getAttribute('data-guide-lane'),id);}
      await overflow();
    }
    await page.locator('[data-guide-scenario="local-asr"]').click();await dismissInsight(page);assert.equal(await page.locator('.guide-boundary.in-path').count(),1);assert((await page.locator('.guide-boundary-note').innerText()).includes('Model downloads'));
    await reloadAtlas(page);assert.equal(await page.locator('[data-guide-scenario="local-asr"]').getAttribute('aria-pressed'),'true');
    await page.screenshot({path:path.join(out,`${name}-guided-data-flow.png`),fullPage:true});
    report.checks.push(`${name}: all four workloads show their actual boundaries, each handoff and named service links; local inference is distinct from downloads`);
    await page.locator('[data-guide-chapter="3"]').click();await dismissInsight(page);await compact('evidence');assert.equal(await page.locator('.guide-output').count(),2);
    await page.locator('[data-guide-play]').click();await dismissInsight(page);assert(await page.locator('#guide-media-dialog').evaluate(d=>d.open));
    await page.waitForFunction(()=>document.querySelector('#guide-qa-video').currentTime>.15);
    await page.keyboard.press('Escape');assert.equal(await page.locator('#guide-media-dialog').evaluate(d=>d.open),false);assert(await page.locator('#guide-qa-video').evaluate(v=>v.paused));
    await page.locator('[data-guide-play]').click();await dismissInsight(page);await page.locator('[data-guide-close-media]').click();await dismissInsight(page);assert.equal(await page.locator('#guide-media-dialog').evaluate(d=>d.open),false);
    await page.locator('[data-guide-proof="originals"]').click();await dismissInsight(page);assert((await page.locator('.guide-proof-copy h2').innerText()).includes('4 of 4'));
    await page.locator('[data-guide-proof="gaps"]').click();await dismissInsight(page);
    for(let i=0;i<evidenceGaps.length;i++){await page.locator(`[data-guide-gap="${i}"]`).click();await dismissInsight(page);assert.equal(await page.locator('.guide-proof-copy h2').innerText(),evidenceGaps[i].title);await overflow();}
    await page.locator('[data-guide-proof="formats"]').click();await dismissInsight(page);await page.screenshot({path:path.join(out,`${name}-guided-evidence.png`),fullPage:true});
    report.checks.push(`${name}: outputs, unchanged originals and five validation gaps are interactive; local silent video plays, closes and pauses on Escape`);
    await page.locator('[data-guide-chapter="4"]').click();await dismissInsight(page);await compact('roadmap');
    for(const c of roadmapColumns){await page.locator(`[data-guide-phase="${c.id}"]`).click();await dismissInsight(page);assert.equal(await page.locator('.guide-phase-heading h2').innerText(),c.title);assert.equal(await page.locator('.guide-gates article').count(),c.items.length);await page.locator('.guide-gates summary').first().click();await dismissInsight(page);assert((await page.locator('.guide-gates').innerText()).includes(c.items[0].gate));await overflow();}
    await page.screenshot({path:path.join(out,`${name}-guided-roadmap.png`),fullPage:true});
    await page.locator('.guide-next [data-nav="overview"]').click();await dismissInsight(page);assert(await page.locator('#system-map').isVisible());await page.goBack();await page.locator('#guide-title').waitFor();
    report.checks.push(`${name}: three roadmap phases expose their actual gates; final button opens the complete system without dropping the atlas`);
    await page.locator('#briefing-tabs [data-brief-tab="evidence"]').focus();await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.id),'guide-title');
    await page.locator('.guide-reference>summary').click();await dismissInsight(page);assert(await page.locator('.test-receipt').isVisible());await page.locator('.test-receipt>details>summary').click();await dismissInsight(page);assert.equal(await page.locator('.receipt-cases li').count(),780);
    await page.locator('.guide-reference>summary').click();await dismissInsight(page);assert.equal(await page.locator('.guide-reference').getAttribute('open'),null);
    for(const width of [320,390,844,1600]){await page.setViewportSize({width,height:900});await overflow();}
    report.checks.push(`${name}: keyboard section changes work, all 780 case titles remain available on demand and 320–1600px widths fit`);
    report.devices.push({name,viewport:device.viewport,physicalDevice:false});await ctx.close();
  }
  const reduced=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),p=await reduced.newPage();
  await openAtlas(p,base+'/#briefing?tab=decisions');await p.locator('[data-guide-motion]').click();
  assert.equal(await p.locator('.guide-flow-energy').first().evaluate(e=>getComputedStyle(e).animationName),'none');
  assert.equal(await p.locator('#guide-visual').evaluate(e=>getComputedStyle(e).animationName),'none');await reduced.close();
  report.checks.push('Reduced-motion preference suppresses diagram and entrance animation, including after opting into motion');
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.externalRequests,[]);report.ok=true;
}catch(e){report.failure=String(e);throw e;}
finally{await fs.writeFile(path.join(out,'guided-ui-check.json'),JSON.stringify(report,null,2));await browser.close();console.log(JSON.stringify(report));}
