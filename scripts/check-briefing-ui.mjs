import {launchBrowser,base,openAtlas,reloadAtlas,selectAtlasSection} from './browser-runtime.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {briefingSections,demoSteps,architectureDecisions,dataScenarios,roadmapColumns} from '../briefing.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'artifacts');await fs.mkdir(out,{recursive:true});
const evidence=JSON.parse(await fs.readFile(path.join(root,'data/briefing-evidence.json'),'utf8'));
const report={started:new Date().toISOString(),checks:[],devices:[],errors:[],externalRequests:[]};
const check=name=>report.checks.push(name);

async function openReference(page){const ref=page.locator('.guide-reference');if(await ref.count()&&await ref.getAttribute('open')===null)await ref.locator(':scope > summary').click();}
const browser=await launchBrowser();
try{
  for(const device of [{name:'desktop',viewport:{width:1600,height:1050}},{name:'phone',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}]){
    const {name,...options}=device;const context=await browser.newContext({...options,acceptDownloads:true});
    const page=await context.newPage();
    page.on('pageerror',err=>report.errors.push(`${name}: ${err.message}`));
    page.on('console',msg=>{if(msg.type()==='error')report.errors.push(`${name}: ${msg.text()}`);});
    page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:'))report.externalRequests.push(r.url());});
    await openAtlas(page,base+'/#briefing');
    await page.locator('#briefing-tabs').waitFor();await openReference(page);
    assert.equal(await page.locator('#nav [data-nav]').count(),8);
    assert.equal(await page.locator('#briefing-tabs button').count(),5);
    assert.equal(await page.locator('#briefing-tabs [aria-pressed="true"]').getAttribute('data-brief-tab'),'product');
    assert.equal(await page.locator('.demo-step-nav button').count(),6);
    await page.screenshot({path:path.join(out,`${name}-cto-product.png`),fullPage:true});
    check(`${name}: default briefing exposes five sections and six demonstrated stages`);
    await page.locator('[data-brief-demo-start]').click();
    for(let i=0;i<demoSteps.length;i++){
      await page.locator(`.demo-step-nav [data-demo-step="${i}"]`).click();
      assert.equal(await page.locator('.demo-detail h3').innerText(),demoSteps[i].title);
      assert((await page.locator('.demo-evidence-note .badge').innerText()).includes('both QA journeys'));
    }
    assert(await page.locator('.demo-controls [data-demo-step="6"]').isDisabled());
    await page.locator('.demo-step-nav [data-demo-step="0"]').click();assert(await page.locator('.demo-controls [data-demo-step="-1"]').isDisabled());
    check(`${name}: every journey step has retained evidence, valid previous/next bounds`);
    await page.locator('#briefing-tabs [data-brief-tab="decisions"]').click();await openReference(page);
    assert.equal(await page.locator('[data-decision]').count(),6);
    for(const d of architectureDecisions){
      await page.locator(`[data-decision="${d.id}"]`).click();
      assert.equal(await page.locator('.decision-detail h2').innerText(),d.title);
      assert.equal(await page.locator('.decision-detail dt').count(),5);
      assert((await page.locator('.decision-detail').innerText()).includes(d.tradeoff));
      await page.locator('.brief-source-disclosure summary').click();
      assert.equal(await page.locator('.brief-source-disclosure [data-source]').count(),d.sources.length);
    }
    await page.locator('[data-decision="browser"]').click();
    await page.screenshot({path:path.join(out,`${name}-cto-decisions.png`),fullPage:true});
    await page.locator('.brief-source-disclosure summary').click();
    await page.locator('.brief-source-disclosure [data-source]').first().click();
    assert.equal(await page.locator('.module-row[open]').count(),1);
    await selectAtlasSection(page,"briefing");await openReference(page);
    check(`${name}: architecture choices, tradeoffs, alternatives and source links work`);
    await page.locator('#briefing-tabs [data-brief-tab="compute"]').click();await openReference(page);
    for(const scenario of dataScenarios){
      await page.locator(`[data-compute-scenario="${scenario.id}"]`).click();
      assert.equal(await page.locator('.compute-lane').count(),4);
      assert.deepEqual((await page.locator('.compute-lane.active').evaluateAll(es=>es.map(e=>e.dataset.computeLane))).sort(),[...scenario.active].sort());
      assert.equal(await page.locator('.compute-transfer-table tbody tr').count(),scenario.transfers.length);
    }
    await page.locator('[data-compute-scenario="recording"]').click();
    await page.screenshot({path:path.join(out,`${name}-cto-compute.png`),fullPage:true});
    check(`${name}: four compute/data scenarios show correct active boundaries and payloads`);
    await page.locator('#briefing-tabs [data-brief-tab="evidence"]').click();await openReference(page);
    assert.equal(await page.locator('.brief-evidence-metrics b').first().innerText(),String(evidence.release.regressions));
    assert.equal(await page.locator('.evidence-export-table tbody tr').count(),4);
    assert.equal(await page.locator('.evidence-interval-table tbody tr').count(),4);
    assert((await page.locator('.brief-evidence-caption').filter({hasText:'Derived from timestamped'}).innerText()).includes('not isolated provider latency'));
    assert.equal(await page.locator('.evidence-gap-list section').count(),5);
    assert.equal(await page.locator('.brief-naming-note a').getAttribute('href'),evidence.naming.source);
    await page.screenshot({path:path.join(out,`${name}-cto-evidence.png`),fullPage:true});
    const downloadEvent=page.waitForEvent('download');await page.locator('[data-evidence-download]').click();
    const download=await downloadEvent;const target=path.join(out,`${name}-sanitized-evidence.json`);await download.saveAs(target);
    assert.deepEqual(JSON.parse(await fs.readFile(target,'utf8')),evidence);
    await page.locator('.evidence-provenance summary').click();assert.equal(await page.locator('.evidence-provenance tbody tr').count(),4);
    check(`${name}: bounded metrics, four provenance hashes and sanitized evidence download match retained data`);
    await page.locator('#qa-video').evaluate(async video=>{video.muted=true;video.load();await video.play();});
    await page.waitForFunction(()=>document.querySelector('#qa-video').currentTime>.3);
    const media=await page.locator('#qa-video').evaluate(v=>({width:v.videoWidth,height:v.videoHeight,duration:v.duration,played:v.currentTime}));
    assert.equal(media.width,1920);assert.equal(media.height,1080);assert(Math.abs(media.duration-evidence.demo.durationSeconds)<.2);
    await page.locator('#qa-video').evaluate(v=>{v.pause();v.currentTime=10;});
    await page.waitForFunction(()=>{const v=document.querySelector('#qa-video');return !v.seeking&&v.currentTime>=9.9;});
    await page.locator('#qa-media').screenshot({path:path.join(out,`${name}-cto-qa-sample.png`)});
    check(`${name}: silent H.264 QA derivative plays and seeks without provider calls`);
    await page.locator('#briefing-tabs [data-brief-tab="roadmap"]').click();await openReference(page);
    assert.equal(await page.locator('.roadmap-column').count(),3);
    assert.equal(await page.locator('.roadmap-column article').count(),roadmapColumns.reduce((n,c)=>n+c.items.length,0));
    assert((await page.locator('.roadmap-column.next').innerText()).includes('not completed'));
    for(const summary of await page.locator('.roadmap-column details summary').all())await summary.click();
    await page.screenshot({path:path.join(out,`${name}-cto-roadmap.png`),fullPage:true});
    check(`${name}: roadmap separates current scope, proposed gates and conditional scale`);
    for(const [id] of briefingSections){
      await page.locator(`#briefing-tabs [data-brief-tab="${id}"]`).click();
      const dims=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));
      assert(dims.s<=dims.w+1,`${name}/${id}: page overflow ${JSON.stringify(dims)}`);
    }
    await page.locator('#search-open').click();await page.locator('#global-search').fill('compute');
    await page.locator('[data-search-brief="compute"]').click();await openReference(page);assert(await page.locator('.compute-lanes').isVisible());
    await page.locator('#search-open').click();await page.keyboard.press('Escape');assert.equal(await page.locator('#search-dialog').evaluate(d=>d.open),false);
    await selectAtlasSection(page,"overview");await page.goBack();await page.locator('#briefing-tabs').waitFor();await openReference(page);
    await page.locator('#search-open').focus();await page.keyboard.press('Enter');assert(await page.locator('#search-dialog').evaluate(d=>d.open));await page.keyboard.press('Escape');
    check(`${name}: all briefing sections fit viewport; search, history and keyboard activation work`);
    const snapshotEvent=page.waitForEvent('download');await page.locator('#download').click();
    const snapshot=await snapshotEvent;const snapshotPath=path.join(out,`${name}-briefing-snapshot.json`);await snapshot.saveAs(snapshotPath);
    const json=JSON.parse(await fs.readFile(snapshotPath,'utf8'));assert.deepEqual(json.briefing.evidence,evidence);
    await selectAtlasSection(page,"providers");
    await page.locator('[data-service="omni"]').first().click();
    assert.equal(await page.locator('.backend-detail-heading h2').innerText(),'Gemini Omni Flash');
    assert((await page.locator('.backend-service-detail').innerText()).toLowerCase().includes('experimental'));
    check(`${name}: corrected provider display name retains experimental integration and internal omni identity`);
    report.devices.push({name,viewport:device.viewport,physicalDevice:false,media});await context.close();
  }
  const range=await fetch(base+'/'+evidence.demo.path,{headers:{Range:'bytes=0-1023'}});
  assert.equal(range.status,206);assert.equal((await range.arrayBuffer()).byteLength,1024);assert.equal(range.headers.get('content-range'),`bytes 0-1023/${evidence.demo.bytes}`);
  const suffix=await fetch(base+'/'+evidence.demo.path,{headers:{Range:'bytes=-32'}});assert.equal(suffix.status,206);assert.equal((await suffix.arrayBuffer()).byteLength,32);
  const invalid=await fetch(base+'/'+evidence.demo.path,{headers:{Range:'bytes=999999999-'}});assert.equal(invalid.status,416);
  for(const route of ['/assets/qa-export.mp4','/WORK.md','/scripts/collect-briefing-evidence.mjs','/artifacts/desktop-briefing-snapshot.json','/data/local-journey/proof.json'])assert.equal((await fetch(base+route)).status,404);
  check('Local server validates video ranges and excludes work notes, generators and raw private evidence');
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.externalRequests,[]);report.ok=true;
}catch(error){report.ok=false;report.failure=String(error);throw error;}
finally{report.finished=new Date().toISOString();await fs.writeFile(path.join(out,'briefing-browser-check.json'),JSON.stringify(report,null,2));await browser.close();console.log(JSON.stringify(report));}
