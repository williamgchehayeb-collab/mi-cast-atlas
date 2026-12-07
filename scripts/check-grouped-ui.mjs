import {launchBrowser,base} from './browser-runtime.mjs';
import path from 'node:path';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const out=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../artifacts');
const browser=await launchBrowser();
const report={ok:false,checks:[],errors:[],externalRequests:[]};
try{
  const context=await browser.newContext({viewport:{width:1600,height:1050},reducedMotion:'reduce'}),page=await context.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('request',r=>{if(!r.url().startsWith(base))report.externalRequests.push(r.url());});
  await page.goto(base+'/#overview',{waitUntil:'networkidle'});
  await page.locator('[data-map-mode="system"]').click();
  await page.locator('[data-node="app"]').focus();await page.keyboard.press('Enter');
  assert.equal(await page.locator('#inspector h2').innerText(),'Mi-Cast app');
  const lines=await page.locator('.map-edge').evaluateAll(es=>es.map(e=>e.dataset.edge));
  assert.deepEqual(lines.sort(),['app:auth','app:bridge']);
  await page.locator('#map-card').screenshot({path:path.join(out,'desktop-selected-connections.png')});
  await page.locator('[data-action="close-details"]').click();
  assert.equal(await page.locator('.map-edge').count(),0);report.checks.push('Keyboard selection reveals exactly the selected component connections; close clears them');
  await page.locator('#map-card').screenshot({path:path.join(out,'desktop-organized-components.png')});
  await page.locator('[data-component-group="media"]').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('[data-node]').count(),4);report.checks.push('Keyboard group filter retains the expected four components');
  await page.locator('[data-component-group="all"]').click();
  await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>document.querySelector('#system-map').getAttribute('viewBox')==='0 0 360 2484');
  const skip=await page.locator('.skip').evaluate(e=>({clipped:getComputedStyle(e).clipPath,focused:e===document.activeElement}));assert(skip.clipped==='inset(50%)'&&!skip.focused);
  await page.locator('#map-card').screenshot({path:path.join(out,'phone-organized-components.png')});
  await page.setViewportSize({width:1600,height:1050});await page.waitForFunction(()=>document.querySelector('#system-map').getAttribute('viewBox')==='0 0 1200 894');
  await page.locator('[data-action="fullscreen"]').click();assert(await page.evaluate(()=>!!document.fullscreenElement));await page.evaluate(()=>document.exitFullscreen());
  report.checks.push('Grouped map adapts to phone and desktop resize and expands full-screen');
  assert.equal(report.errors.length,0);assert.equal(report.externalRequests.length,0);report.ok=true;
}finally{
  await fs.writeFile(path.join(out,'grouped-ui-check.json'),JSON.stringify(report,null,2));
  await Promise.all(browser.contexts().map(c=>c.close()));await browser.close();console.log(JSON.stringify(report));
}
