import {launchBrowser,base,openAtlas,reloadAtlas,selectAtlasSection} from './browser-runtime.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {integrations,serviceGroups} from '../backend.js';
const out=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../artifacts');
const browser=await launchBrowser();
const report={ok:false,checks:[],errors:[],externalRequests:[],devices:[]};
try{
  for(const options of [{name:'desktop',viewport:{width:1600,height:1050}},{name:'phone',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}]){
    const {name,...device}=options,context=await browser.newContext({...device,reducedMotion:'reduce',acceptDownloads:true}),page=await context.newPage();
    page.on('pageerror',e=>report.errors.push(`${name}: ${e.message}`));page.on('console',m=>{if(m.type()==='error')report.errors.push(`${name}: ${m.text()}`);});
    page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:'))report.externalRequests.push(r.url());});
    await openAtlas(page,base+'/#providers');
    await page.locator('[data-service-card="openrouter"]').waitFor();assert.equal(await page.locator('[data-service-card]').count(),22);
    await page.screenshot({path:path.join(out,`${name}-backend-services.png`),fullPage:true});
    for(const s of integrations){
      await page.locator(`[data-service-card="${s.id}"]`).click();
      assert.equal(await page.locator('.backend-service-detail h2').innerText(),s.name);
      assert.equal(await page.locator('.backend-detail-disclosure').count(),2);
      await page.locator('.backend-detail-disclosure').first().locator('summary').click();assert.equal(await page.locator('.backend-endpoints li').count(),s.endpoints.length);
    }
    report.checks.push(`${name}: every one of 22 service/engine contracts opens with correct endpoint count`);
    await page.locator('[data-backend-close]').click();
    for(const [id] of serviceGroups){await page.locator(`[data-backend-group="${id}"]`).click();assert.equal(await page.locator('[data-service-card]').count(),integrations.filter(s=>s.group===id).length);}
    await page.locator('[data-backend-group="all"]').click();await page.locator('#backend-search').fill('OPENROUTER_API_KEY');assert.equal(await page.locator('[data-service-card]').count(),1);
    await page.locator('#backend-search').fill('zzzz-no-service');assert(await page.locator('#backend-services .empty').isVisible());await page.locator('#backend-search').fill('');
    report.checks.push(`${name}: service category/search filters and empty state work`);
    await page.locator('[data-service-card="openrouter"]').click();await page.screenshot({path:path.join(out,`${name}-openrouter-contract.png`),fullPage:true});
    await page.locator('.backend-tabs [data-backend-tab="flows"]').click();assert.equal(await page.locator('.backend-flow').count(),4);assert.equal(await page.locator('.backend-flow li').count(),16);
    await page.screenshot({path:path.join(out,`${name}-backend-flows.png`),fullPage:true});
    await page.locator('.backend-flow [data-service="openrouter"]').first().click();assert.equal(await page.locator('.backend-service-detail h2').innerText(),'OpenRouter');
    report.checks.push(`${name}: all four request flows and provider cross-links work`);
    await page.locator('.backend-tabs [data-backend-tab="models"]').click();assert.equal(await page.locator('.backend-model-table').count(),2);assert.equal(await page.locator('.backend-model-table').nth(1).locator('tbody tr').count(),15);
    assert((await page.locator('#main').innerText()).includes('provider is not inferred'));
    await page.screenshot({path:path.join(out,`${name}-backend-models.png`),fullPage:true});
    await page.locator('.backend-tabs [data-backend-tab="domains"]').click();assert.equal(await page.locator('.backend-domain-table tbody tr').count(),28);
    await page.locator('#backend-domain-search').fill('www.w3.org');assert.equal(await page.locator('.backend-domain-table tbody tr').count(),1);assert((await page.locator('.backend-domain-table').innerText()).includes('Namespace reference'));
    await page.locator('.backend-domain-table [data-source]').first().click();assert.equal(await page.locator('.module-row[open]').count(),1);
    report.checks.push(`${name}: reported/default model distinction, full host classification and source cross-links work`);
    await page.locator('#search-open').click();await page.locator('#global-search').fill('OpenRouter');await page.locator('[data-search-service="openrouter"]').click();assert.equal(await page.locator('.backend-service-detail h2').innerText(),'OpenRouter');
    await page.locator('.backend-detail-disclosure').nth(1).locator('summary').click();await page.locator('.backend-service-detail [data-search-api="/api/cohost"]').click();assert.equal(await page.locator('.api-table tbody tr').count(),1);
    await selectAtlasSection(page,"overview");await page.locator('.map-modes [data-nav="providers"]').click();assert(await page.locator('#backend-search').isVisible());
    await selectAtlasSection(page,"overview");await page.locator('[data-map-mode="system"]').click();await page.locator('[data-node="ai"]').click();await page.locator('#inspector [data-service="openrouter"]').click();assert.equal(await page.locator('.backend-service-detail h2').innerText(),'OpenRouter');
    report.checks.push(`${name}: global service search, internal API links, overview shortcut and component/API mapping work`);
    const downloadEvent=page.waitForEvent('download');await page.locator('#download').click();const d=await downloadEvent;const file=path.join(out,`${name}-backend-snapshot.json`);await d.saveAs(file);const snapshot=JSON.parse(await fs.readFile(file,'utf8'));assert.equal(snapshot.integrations.length,22);assert.equal(snapshot.backendAudit.hosts.length,28);assert.equal(snapshot.publicStatus.results.length,4);report.checks.push(`${name}: sanitized export includes service contracts, host audit and public snapshot`);
    for(const tab of ['map','flows','models','domains','workloads']){await page.locator(`.backend-tabs [data-backend-tab="${tab}"]`).click();const dimensions=await page.evaluate(()=>[document.documentElement.clientWidth,document.documentElement.scrollWidth]);assert(dimensions[1]<=dimensions[0]+1,`${name}/${tab} overflows page`);}
    assert.equal(await page.locator('.provider-card').count(),6);report.checks.push(`${name}: all five backend views fit the page; original six workloads retained`);
    report.devices.push({name,viewport:device.viewport,physicalDevice:false});await context.close();
  }
  assert.equal(report.errors.length,0,report.errors.join('\n'));assert.equal(report.externalRequests.length,0);report.ok=true;
}catch(e){report.failure=String(e);throw e;}
finally{await fs.writeFile(path.join(out,'backend-ui-check.json'),JSON.stringify(report,null,2));await Promise.all(browser.contexts().map(c=>c.close()));await browser.close();console.log(JSON.stringify(report));}
