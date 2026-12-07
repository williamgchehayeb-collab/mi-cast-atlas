import {launchBrowser,base,openAtlas,reloadAtlas,selectAtlasSection} from './browser-runtime.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {nodes,journeys} from '../architecture.js';
import {componentGroups} from '../system-layout.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'artifacts');await fs.mkdir(out,{recursive:true});
const browser=await launchBrowser();
const report={started:new Date().toISOString(),checks:[],devices:[],errors:[],externalRequests:[]};
const check=(name)=>report.checks.push(name);
try{
  for(const device of [{name:'desktop',viewport:{width:1600,height:1050}},{name:'phone',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}]){
    const {name,...options}=device;const context=await browser.newContext({...options,acceptDownloads:true});const page=await context.newPage();
    page.on('pageerror',err=>report.errors.push(`${name}: ${err.message}`));
    page.on('console',msg=>{if(msg.type()==='error')report.errors.push(`${name}: ${msg.text()}`);});
    page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:'))report.externalRequests.push(r.url());});
    await openAtlas(page,base+'/#overview');
    await page.locator('[data-node="record"]').waitFor();
    assert.equal(await page.locator('[data-node]').count(),7);
    assert.equal(await page.locator('.flow-ribbon button').count(),6);
    assert.equal(await page.locator('#inspector').isVisible(),false);
    assert.equal(await page.locator('#details-toggle').getAttribute('aria-expanded'),'false');
    assert.equal(await page.locator('.workflow-connectors [marker-end]').count(),5);
    check(`${name}: initial workflow shows six stages, both source options, arrows and approval gate`);
    await page.screenshot({path:path.join(out,`${name}-workflow.png`),fullPage:true});
    await page.locator('[data-node="review"]').click();
    assert(await page.locator('#inspector').isVisible());
    assert.equal(await page.locator('.inspector-technical').getAttribute('open'),null);
    assert.equal(await page.locator('#inspector .technical-content').isVisible(),false);
    await page.locator('.inspector-technical>summary').click();assert(await page.locator('#inspector .technical-content').isVisible());
    await page.locator('.inspector-technical>summary').click();
    await page.locator('#inspector').screenshot({path:path.join(out,`${name}-brief-details.png`)});
    const openWidth=await page.locator('#map-card').evaluate(e=>e.getBoundingClientRect().width);
    await page.locator('[data-action="close-details"]').click();assert.equal(await page.locator('#inspector').isVisible(),false);
    const closedWidth=await page.locator('#map-card').evaluate(e=>e.getBoundingClientRect().width);
    if(name==='desktop')assert(closedWidth>openWidth+200,'Closing details must reclaim diagram width');
    await page.locator('#details-toggle').click();assert(await page.locator('#inspector').isVisible());
    await page.locator('#details-toggle').click();
    check(`${name}: brief component summary, expandable technical detail and reversible panel toggle work`);
    await page.locator('[data-map-mode="system"]').click();
    assert.equal(await page.locator('[data-node]').count(),nodes.length);check(`${name}: all 20 components remain available`);
    assert.equal(await page.locator('.component-section').count(),5);
    assert.equal(await page.locator('.map-edge').count(),0,'Unselected board should have no crossing wires');
    await page.locator('#map-card').screenshot({path:path.join(out,`${name}-organized-components.png`)});
    for(const group of componentGroups){
      await page.locator(`[data-component-group="${group.id}"]`).click();
      assert.equal(await page.locator('[data-node]').count(),4);
      assert.deepEqual((await page.locator('[data-node]').evaluateAll(elements=>elements.map(e=>e.dataset.node))).sort(),[...group.nodes].sort());
    }
    await page.locator('[data-component-group="all"]').click();assert.equal(await page.locator('[data-node]').count(),20);
    const textOverflows=await page.locator('.grouped-node').evaluateAll(elements=>elements.flatMap(e=>{const r=e.querySelector('.node-box').getBBox();return [...e.querySelectorAll('.node-label,.node-sub')].filter(t=>{const b=t.getBBox();return b.x<r.x||b.x+b.width>r.x+r.width-5;}).map(t=>`${e.dataset.node}: ${t.textContent}`);}));
    assert.deepEqual(textOverflows,[],'Component text must fit its card');
    await page.locator('[data-component-group="capture"]').click();await page.locator('[data-node="record"]').click();
    assert((await page.locator('.map-edge').count())>0);
    const currentEdges=await page.locator('.map-edge').evaluateAll(elements=>elements.map(e=>e.dataset.edge));assert(currentEdges.every(e=>e.split(':').includes('record')));
    await page.locator('#inspector [data-select-node="local"]').click();assert.equal(await page.locator('[data-node]').count(),20,'Cross-group inspection should restore all components');
    await page.locator('[data-action="close-details"]').click();assert.equal(await page.locator('.map-edge').count(),0);
    check(`${name}: five purpose groups, four-component filters, unclipped labels and selection-only connections work`);
    const labelSize=await page.locator('.node-label').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize));assert(labelSize>=14);
    await page.screenshot({path:path.join(out,`${name}-complete-system.png`),fullPage:true});
    for(const n of nodes){
      // Horizontally scrollable map on phone; native click ensures usable hit targets.
      await page.locator(`[data-node="${n.id}"]`).click();
      assert.equal(await page.locator('#inspector h2').innerText(),n.label);
    }
    check(`${name}: every map component opens correct details`);
    await page.selectOption('#map-trace','editing');assert((await page.locator('.map-node.traced').count())>5);check(`${name}: journey trace highlights graph`);
    await page.selectOption('#map-trace','');
    await page.locator('[data-action="zoom-in"]').click();assert((await page.locator('#map-world').getAttribute('transform')).includes('scale(1.15)'));
    await page.locator('[data-action="fit"]').click();check(`${name}: zoom and reset work`);
    for(const j of journeys){
      await selectAtlasSection(page,"journeys");await page.locator(`[data-journey="${j.id}"]`).click();
      assert.equal(await page.locator('.step').count(),j.steps.length);
      await page.locator('[data-trace]').click();assert.equal(await page.locator('#map-trace').inputValue(),j.id);
    }
    check(`${name}: all five journeys and map handoffs work`);
    await selectAtlasSection(page,"api");assert.equal(await page.locator('tbody tr').count(),32);
    await page.locator('#api-search').fill('cohost');assert.equal(await page.locator('tbody tr').count(),1);
    await page.locator('#api-method').selectOption('GET');
    await page.locator('#api-search').fill('');assert((await page.locator('tbody tr').count())>3);
    await page.locator('#api-method').selectOption('all');
    await page.locator('#api-search').fill('zzzz-unmatched');assert(await page.locator('.empty').isVisible());
    check(`${name}: API search, method filtering and no-match state work`);
    await selectAtlasSection(page,"data");
    await page.locator('[data-data-tab="schema"]').click();assert.equal(await page.locator('.schema-card').count(),9);
    await page.locator('.schema-card details').first().locator('summary').click();assert(await page.locator('.schema-columns').first().isVisible());
    await page.screenshot({path:path.join(out,`${name}-schema.png`),fullPage:true});
    await page.locator('[data-data-tab="security"]').click();assert.equal(await page.locator('.security-item').count(),6);
    await page.locator('[data-data-tab="config"]').click();await page.locator('#config-search').fill('VOICE_PROVIDER');assert.equal(await page.locator('tbody tr').count(),1);
    assert.equal(await page.locator('tbody td').last().innerText(),'Not collected');
    check(`${name}: schema, RLS labels, security and name-only configuration work`);
    await selectAtlasSection(page,"modules");await page.locator('[data-action="clear-modules"]').click();
    assert.equal(await page.locator('.module-row').count(),24);
    await page.locator('[data-page="1"]').click();assert((await page.locator('.pager').innerText()).includes('Page 2'));
    await page.locator('#module-search').fill('src/lib/google-key-session.ts');assert.equal(await page.locator('.module-row').count(),1);
    if(!await page.locator('.module-row').getAttribute('open').then(v=>v!==null))await page.locator('.module-row summary').click();
    assert(await page.locator('.file-hash').isVisible());
    check(`${name}: inventory filtering, pagination and metadata inspection work`);
    await page.locator('#search-open').click();await page.locator('#global-search').fill('Leandra');assert((await page.locator('[data-search-node]').count())>0);
    await page.locator('[data-search-node="cohost"]').click();assert.equal(await page.locator('#inspector h2').innerText(),'Question & speech APIs');
    await page.locator('.inspector-technical>summary').click();
    await page.locator('#inspector [data-source]').first().click();assert.equal(await page.locator('.module-row[open]').count(),1);
    check(`${name}: global search and source cross-links work`);
    await selectAtlasSection(page,"readiness");assert.equal(await page.locator('.evidence-card').count(),6);
    await page.screenshot({path:path.join(out,`${name}-readiness.png`),fullPage:true});
    const downloadEvent=page.waitForEvent('download');await page.locator('#download').click();const download=await downloadEvent;const downloaded=path.join(out,`${name}-snapshot.json`);await download.saveAs(downloaded);
    const snapshot=JSON.parse(await fs.readFile(downloaded,'utf8'));assert.equal(snapshot.components.length,20);assert.equal(snapshot.inventory.routes.length,32);
    check(`${name}: sanitized snapshot downloads correctly`);
    await selectAtlasSection(page,"providers");await page.locator('[data-backend-tab="workloads"]').click();assert.equal(await page.locator('.provider-card').count(),6);check(`${name}: six AI/speech/voice provider workloads documented`);
    for(const view of ['briefing','overview','journeys','api','providers','data','modules','readiness']){
      await selectAtlasSection(page,view);
      const dims=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));assert(dims.s<=dims.w+1,`${name}/${view} page overflow: ${JSON.stringify(dims)}`);
    }
    check(`${name}: all eight views have no page-level horizontal overflow`);
    await selectAtlasSection(page,"overview");await page.locator('[data-map-mode="workflow"]').click();
    if(await page.locator('#inspector').isVisible())await page.locator('[data-action="close-details"]').click();
    await page.locator('[data-action="fit"]').click();
    await page.locator('#toast').evaluate(el=>el.classList.remove('visible'));
    await page.waitForTimeout(250);
    await page.screenshot({path:path.join(out,`${name}-overview.png`),fullPage:true});
    report.devices.push({name,viewport:device.viewport,physicalDevice:false});await context.close();
  }
  assert.equal(report.errors.length,0,report.errors.join('\n'));assert.equal(report.externalRequests.length,0,'Unexpected external request');
  // The local server must not expose work notes, scripts, private-looking paths or files outside its allowlist.
  for(const p of ['/WORK.md','/scripts/inventory.mjs','/.env','/artifacts/desktop-snapshot.json','/%2e%2e/WORK.md']){
    const response=await fetch(base+p);assert.equal(response.status,404,p);
  }
  check('Local server serves only public allowlisted assets');
  report.ok=true;
}catch(error){report.ok=false;report.failure=String(error);throw error;}
finally{report.finished=new Date().toISOString();await fs.writeFile(path.join(out,'browser-check.json'),JSON.stringify(report,null,2));await browser.close();console.log(JSON.stringify(report));}
