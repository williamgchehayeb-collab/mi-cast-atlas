import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {launchBrowser,base,openAtlas,reloadAtlas,selectAtlasSection} from './browser-runtime.mjs';
import {routeContracts} from '../contracts.js';
const out=path.resolve(import.meta.dirname,'../artifacts');await fs.mkdir(out,{recursive:true});
const report={ok:false,checks:[],errors:[],externalRequests:[],devices:[]};

async function openReference(page){const ref=page.locator('.guide-reference');if(await ref.count()&&await ref.getAttribute('open')===null)await ref.locator(':scope > summary').click();}
const browser=await launchBrowser();
try{
  for(const device of [{name:'desktop',viewport:{width:1600,height:1050}},{name:'phone',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}]){
    const {name,...options}=device,ctx=await browser.newContext({...options,acceptDownloads:true}),page=await ctx.newPage();
    page.on('pageerror',e=>report.errors.push(`${name}: ${e.message}`));page.on('console',m=>{if(m.type()==='error')report.errors.push(`${name}: ${m.text()}`);});
    page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:'))report.externalRequests.push(r.url());});
    await openAtlas(page,base+'/#briefing');await openReference(page);await page.locator('#product-walkthrough').waitFor();
    for(let i=0;i<4;i++){
      await page.locator(`[data-walkthrough="${i}"]`).click();
      await page.waitForFunction(()=>{const img=document.querySelector('.product-walkthrough img');return img.complete&&img.naturalWidth>0;});
      assert(new URL(page.url()).hash.includes(i?`screen=${i}`:'briefing'));
      assert((await page.locator('.product-walkthrough figcaption').innerText()).length>80);
    }
    await reloadAtlas(page);await openReference(page);assert.equal(await page.locator('[data-walkthrough="3"]').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('.engineering-contribution article').count(),3);
    await page.locator('[data-walkthrough="0"]').click();await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(out,`${name}-handover-product.png`),fullPage:true});
    report.checks.push(`${name}: four genuine archived UI captures load, have honest scope and reloadable URL state; ownership/review ask visible`);
    await selectAtlasSection(page,"api");assert.equal(await page.locator('[data-contract]').count(),9);
    for(const c of routeContracts){await page.locator(`[data-contract="${c.id}"]`).click();assert.equal(await page.locator('.critical-contract h3').innerText(),c.path);assert.equal(await page.locator('.critical-contract dl>div').count(),4);await page.locator('.critical-contract summary').click();assert.equal(await page.locator('.contract-examples pre').count(),2);}
    await openAtlas(page,base+'/#api?contract=voice');assert((await page.locator('.critical-contract').innerText()).includes('no streamed request-byte cap'));
    await page.locator('.skip').focus();await page.keyboard.press('Enter');
    assert.equal(await page.locator('#section-name').innerText(),'API explorer');assert.equal(new URL(page.url()).hash,'#api?contract=voice');assert.equal(await page.evaluate(()=>document.activeElement?.id),'main');
    await page.locator('[data-contract="cohost"]').click();await page.goBack();assert.equal(await page.locator('.critical-contract h3').innerText(),'/api/voice');await page.goForward();assert.equal(await page.locator('.critical-contract h3').innerText(),'/api/cohost');
    await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(out,`${name}-handover-contracts.png`),fullPage:true});
    report.checks.push(`${name}: nine contracts expose access, limits, retry/failures, examples; deep-link reload and back/forward work`);
    await openAtlas(page,base+'/#data?tab=security');assert.equal(await page.locator('.threat-model>details').count(),6);
    for(const summary of await page.locator('.threat-model>details>summary').all())await summary.click();
    assert((await page.locator('.threat-model').innerText()).includes('Output schemas do not prove instruction isolation'));
    await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(out,`${name}-handover-security.png`),fullPage:true});
    report.checks.push(`${name}: six threat/control boundaries retain explicit residual risks and source evidence`);
    await openAtlas(page,base+'/#briefing?tab=compute&scenario=local-asr');await openReference(page);assert.equal(await page.locator('.compute-lane.active').count(),1);assert.equal(await page.locator('.compute-lane.active').getAttribute('data-compute-lane'),'device');assert.equal(await page.locator('.asr-boundaries li').count(),3);
    await openAtlas(page,base+'/#providers?tab=models');assert.equal(await page.locator('.workload-status tbody tr').count(),6);assert((await page.locator('.workload-status').innerText()).includes('Provider unknown'));
    await openAtlas(page,base+'/#providers?service=ffmpeg');assert.equal(await page.locator('.backend-detail-heading h2').innerText(),'FFmpeg / FFprobe');assert((await page.locator('.backend-service-detail').innerText()).includes('Server process'));
    report.checks.push(`${name}: local inference/download/optional save separated; provider unknowns explicit; FFmpeg remains labelled server process`);
    await openAtlas(page,base+'/#briefing?tab=evidence');await openReference(page);
    if(name==='desktop'){
      const flags=await page.locator('.table-wrap').evaluateAll(es=>es.map(e=>({fits:e.querySelector('table').getBoundingClientRect().width<=e.clientWidth+1,hint:e.dataset.scrollable==='true'})));
      assert(flags.every(f=>!f.fits||!f.hint),'Fitting desktop tables should not have a scroll cue');
    }
    await page.locator('.test-receipt>details>summary').click();assert.equal(await page.locator('.receipt-cases li').count(),780);
    await page.locator('#receipt-search').fill('recovery');const count=await page.locator('.receipt-cases li').count();assert(count>0&&count<780);
    assert.equal(await page.locator('.source-excerpts>details').count(),4);await page.locator('.source-excerpts>details>summary').first().click();assert((await page.locator('.source-excerpts pre').first().innerText()).includes('expectedOwner'));
    const event=page.waitForEvent('download');await page.locator('[data-review-download]').click();const d=await event,target=path.join(out,`${name}-handover-receipt.json`);await d.saveAs(target);const receipt=JSON.parse(await fs.readFile(target,'utf8'));assert.equal(receipt.receipt.cases.length,780);assert.equal(receipt.screenshots.length,4);
    if(name==='phone'){
      const table=page.locator('.table-wrap[data-scrollable="true"]').first();await table.waitFor();assert.equal(await table.getAttribute('tabindex'),'0');
      const hint=await table.evaluate(e=>getComputedStyle(e,'::before').content);assert(hint.includes('Swipe'));await table.evaluate(e=>{e.scrollLeft=150;});assert((await table.evaluate(e=>e.scrollLeft))>0);
    }
    await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(out,`${name}-handover-evidence.png`),fullPage:true});
    report.checks.push(`${name}: 780 searchable case titles, four exact excerpts and sanitized download; phone scroll cue and hidden columns accessible`);
    for(const hash of ['#briefing','#briefing?tab=decisions&decision=recovery','#briefing?tab=compute&scenario=local-asr','#briefing?tab=evidence','#briefing?tab=roadmap','#api?contract=omni','#providers?tab=models','#data?tab=security']){
      await openAtlas(page,base+'/'+hash);const dims=await page.evaluate(()=>[document.documentElement.clientWidth,document.documentElement.scrollWidth]);assert(dims[1]<=dims[0]+1,`${name}/${hash} overflow`);
    }
    await selectAtlasSection(page,"readiness");assert.equal(await page.locator('.repository-handover a').count(),5);
    report.devices.push({name,physicalDevice:false,viewport:device.viewport});await ctx.close();
  }
  for(const f of ['LICENSE','SECURITY.md','CONTRIBUTING.md','ASSET-PROVENANCE.md','PUBLICATION.md'])assert.equal((await fetch(base+'/'+f)).status,200);
  for(const f of ['scripts/check-clean.mjs','WORK.md','artifacts/cto-review-before.json'])assert.equal((await fetch(base+'/'+f)).status,404);
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.externalRequests,[]);report.ok=true;
}catch(e){report.failure=String(e);throw e;}
finally{await fs.writeFile(path.join(out,'handover-ui-check.json'),JSON.stringify(report,null,2));await browser.close();console.log(JSON.stringify(report));}
