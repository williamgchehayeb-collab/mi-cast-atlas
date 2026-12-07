import {launchBrowser,base,openAtlas,reloadAtlas,selectAtlasSection} from './browser-runtime.mjs';
import {tourStops} from '../tour.js';
import {integrations} from '../backend.js';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'artifacts','product-map-20261207');await fs.mkdir(out,{recursive:true});
const browser=await launchBrowser(),report={at:new Date().toISOString(),base,checks:[],errors:[],externalRequests:[],scope:'Fresh anonymous desktop and Chromium phone touch emulation. No real iPhone or full Mi-Cast application rerun.'};
const check=s=>report.checks.push(s);
async function fits(page){assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal page overflow');}
async function settled(page){await page.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})));await Promise.all([...document.querySelectorAll('.tour-stage img')].map(i=>i.decode()));});assert.equal(await page.locator('.tour-stage').evaluate(e=>getComputedStyle(e).opacity),'1');}
async function step(page,n){if(typeof n==='string')n=tourStops.findIndex(s=>s.id===n);await page.locator('[data-tour-outline]').click();await page.locator(`#tour-outline [data-tour-step="${n}"]`).click();await page.locator(`[data-tour-visual="${tourStops[n].id}"]`).waitFor();}
try{
  for(const device of [{name:'desktop',viewport:{width:1600,height:1000}},{name:'phone',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}]){
    const {name,...opts}=device,context=await browser.newContext(opts),page=await context.newPage();
    page.on('pageerror',e=>report.errors.push(`${name}: ${e.message}`));
    page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:'))report.externalRequests.push(r.url());});
    await openAtlas(page,base+'/');assert.equal(await page.locator('.tour-stage').count(),1);assert.equal(await page.locator('.sidebar').isVisible(),false);assert.equal(await page.locator('.topbar').isVisible(),false);
    assert.equal(await page.locator('.tour-next').innerText(),'Start the guide');assert.equal(await page.locator('.tour-detail[open]').count(),0);assert(await page.locator('.tour-back').isDisabled());await fits(page);
    assert((await page.locator('.tour-presentation').innerText()).split(/\s+/).length<75,'Opening is too text-heavy');
    await settled(page);await page.screenshot({path:path.join(out,`${name}-welcome.png`),fullPage:true,animations:'disabled'});check(`${name}: quiet default, one concept, no competing menus or open details`);
    for(let i=1;i<tourStops.length;i++){
      await page.locator('.tour-next').click();await page.locator(`[data-tour-visual="${tourStops[i].id}"]`).waitFor();assert.equal(await page.locator('.tour-stage').count(),1);await fits(page);
      assert.equal(await page.locator('#tour-title').textContent(),tourStops[i].title);assert.equal(await page.locator('[role="progressbar"]').getAttribute('aria-valuenow'),String(i+1));
      assert.equal(await page.locator('#tour-title').evaluate(e=>e===document.activeElement),true);
      if(tourStops[i].id==='transcript'){const before=await page.locator('.demo-transcript p').textContent();await page.locator('[data-demo-next-passage]').click();assert.notEqual(await page.locator('.demo-transcript p').textContent(),before);await page.waitForFunction(()=>document.querySelector('#demo-video').currentTime>15);}
      if(i===3){await page.locator('[data-tour-action="approve"]').click();assert(await page.locator('[data-tour-action="approve"]').isDisabled());assert((await page.locator('[role=status].demo-quiet-note').textContent()).includes('decision preceded'));await page.waitForFunction(()=>document.querySelector('#demo-video').currentTime>80);}
      await settled(page);if(i===4)await page.screenshot({path:path.join(out,`${name}-editor-stop.png`),fullPage:true,animations:'disabled'});
      if(i===5){await page.locator('#tour-clip').evaluate(v=>v.play());await page.waitForFunction(()=>{const v=document.querySelector('#tour-clip');return v.readyState>=2&&v.currentTime>0;});const video=await page.locator('#tour-clip').elementHandle();await page.locator('.tour-next').click();assert(await video.evaluate(v=>v.paused));await page.locator('.tour-back').click();}
    }
    check(`${name}: all 16 stops, Next/Back, heading focus, progress, real transcript/approval examples and playback cleanup`);
    await step(page,'services');const names=[];for(let i=0;i<integrations.length;i++){names.push(await page.locator('.tour-service h2').textContent());await fits(page);await page.locator('[data-tour-action="service"]').click();}assert.equal(new Set(names).size,integrations.length);
    await page.locator('.tour-service .tour-detail summary').click();await page.locator('.tour-service [data-tour-open]').click();assert((await page.locator('#section-name').textContent()).includes('Backend'));await page.locator('[data-tour-return]').click();assert.equal(await page.locator('.tour-stage').getAttribute('data-tour-visual'),'services');
    check(`${name}: every service remains discoverable individually; full contracts and return-to-guide work`);
    await step(page,'evidence');const observations=[];for(let i=0;i<3;i++){observations.push(await page.locator('.tour-proof h2').textContent());assert(await page.locator('.tour-proof-limit').isVisible());await page.locator('[data-tour-action="evidence"]').click();}assert.equal(new Set(observations).size,3);
    await step(page,'pilot');for(let i=0;i<4;i++){assert(await page.locator('.tour-gate-status').isVisible());await page.locator('.tour-gate summary').click();assert((await page.locator('.tour-gate details').innerText()).includes('Pass:'));await page.locator('[data-tour-action="gate"]').click();}check(`${name}: evidence limitations and all four pilot gates accessible without concurrent cards`);
    await step(page,'server');assert.equal(new URL(page.url()).hash,'#tour?stop=server');await reloadAtlas(page);assert.equal(await page.locator('.tour-stage').getAttribute('data-tour-visual'),'server');
    await page.locator('.tour-next').click();await page.goBack();await page.locator('[data-tour-visual="server"]').waitFor();await page.goForward();await page.locator('[data-tour-visual="cloud"]').waitFor();
    await page.locator('[data-tour-outline]').click();await page.keyboard.press('Escape');assert.equal(await page.locator('#tour-outline').evaluate(d=>d.open),false);assert.equal(await page.locator('[data-tour-outline]').evaluate(e=>e===document.activeElement),true);
    await page.locator('[data-tour-outline]').click();await page.screenshot({path:path.join(out,`${name}-outline.png`)});await page.keyboard.press('Escape');check(`${name}: reload, shared stop link, browser history and keyboard dialog dismissal`);
    await page.locator('[data-tour-explore]').first().click();assert.equal(await page.locator('#nav a').count(),8);for(const section of ['overview','journeys','api','providers','data','modules','readiness','briefing']){await selectAtlasSection(page,section);await fits(page);assert(await page.locator('#main h1').count());}await page.locator('[data-tour-return]').click();
    check(`${name}: all eight full-atlas areas preserved; no horizontal overflow`);
    if(name==='desktop'){
      for(const width of [320,390,760,844,1050,1600]){await page.setViewportSize({width,height:900});for(const n of [0,2,5,9,11,12,14]){await step(page,n);await fits(page);}}
      check('Responsive samples at 320–1600px remain within viewport');
    }
    await context.close();
  }
  const c=await browser.newContext({reducedMotion:'reduce'}),p=await c.newPage();await openAtlas(p,base+'/');await p.waitForTimeout(1000);assert(await p.locator('[data-tour-intro]').evaluate(v=>v.paused&&v.currentTime===0));await step(p,'system');await p.locator('[data-system-flow="scan"]').click();assert(await p.locator('.system-wire.is-active').evaluateAll(nodes=>nodes.every(e=>getComputedStyle(e).animationName==='none')));check('Reduced motion suppresses intro autoplay and map pulses; guide never auto-advances');await c.close();
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.externalRequests,[]);report.ok=true;
}catch(e){report.ok=false;report.failure=e.stack;throw e;}
finally{await fs.writeFile(path.join(out,'tour-ui-check.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({ok:report.ok,groups:report.checks.length,failure:report.failure}));await browser.close();}
