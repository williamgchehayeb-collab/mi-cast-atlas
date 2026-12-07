import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import http from 'node:http';
import {launchBrowser,openAtlas,base} from './browser-runtime.mjs';
const out=path.resolve(import.meta.dirname,'../artifacts/cto-upgrade-20261207');await fs.mkdir(out,{recursive:true});
const report={ok:false,checks:[],errors:[],externalRequests:[],audio:[]},browser=await launchBrowser();
try{
  for(const device of [{name:'desktop',viewport:{width:1600,height:1050}},{name:'phone',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}]){
    const {name,...options}=device,ctx=await browser.newContext(options),page=await ctx.newPage();
    page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:'))report.externalRequests.push(r.url());});
    await openAtlas(page,base+'/#briefing');await page.waitForFunction(()=>document.querySelector('.guide-product-screen img').naturalWidth>0);
    const picture=await page.locator('.guide-product-screen').boundingBox();assert(picture.y<device.viewport.height*.7,`${name}: product appears too late (${picture.y})`);
    assert.equal(await page.locator('.guide-insight-empty').isVisible(),false);assert((await page.locator('#guide-title').innerText()).includes('conversation into clips'));
    await page.screenshot({path:path.join(out,name+'-opening.png'),fullPage:false});report.checks.push(name+': concrete purpose and actual product imagery appear early; no empty detail column');
    assert(await page.locator('.cto-contribution').isVisible());assert.equal(await page.locator('.cto-contribution-cards details').count(),3);await page.locator('.cto-contribution-cards summary').first().click();assert((await page.locator('.cto-contribution').innerText()).includes('complete-answer context'));assert((await page.locator('.cto-provider-boundary').innerText()).includes('External models'));report.checks.push(name+': owned application logic and external capabilities are visible outside the technical reference');
    const enabled=await page.request.get(base+'/_local-review/status');assert.equal((await enabled.json()).enabled,true);
    for(const kind of ['conversation','export']){
      await page.locator(`[data-local-demo="${kind}"]`).click();await page.waitForFunction(()=>document.querySelector('#local-demo-video').currentTime>.25);
      const observed=await page.locator('#local-demo-video').evaluate(v=>({kind:v.currentSrc.split('/').pop(),muted:v.muted,volume:v.volume,playing:!v.paused,ready:v.readyState,decodedAudioBytes:v.webkitAudioDecodedByteCount||0}));assert(observed.playing&&!observed.muted&&observed.volume>0&&observed.ready>=2);assert(observed.decodedAudioBytes>0,'Audio track did not decode');report.audio.push({device:name,...observed});
      if(kind==='export')await page.screenshot({path:path.join(out,name+'-local-demo.png'),fullPage:false});
      await page.keyboard.press('Escape');assert.equal(await page.locator('#local-demo-dialog').evaluate(d=>d.open),false);assert(await page.locator('#local-demo-video').evaluate(v=>v.paused));
    }
    report.checks.push(name+': both retained local listening clips play with decoded audio; Escape closes and pauses them');
    await page.locator('#briefing-tabs [data-brief-tab="evidence"]').click();
    assert((await page.locator('.cto-operating-proof').innerText()).includes('4.352'));assert((await page.locator('.cto-operating-proof').innerText()).includes('4.170'));assert((await page.locator('.cto-operating-proof').innerText()).includes('Cost per podcast · pending'));
    await page.locator('.cto-operating-proof summary').click();assert((await page.locator('.cto-operating-proof').innerText()).includes('Hardware was not recorded'));await page.screenshot({path:path.join(out,name+'-operating-proof.png'),fullPage:false});report.checks.push(name+': observed stage intervals retain their n=1 scope and unmeasured cost/latency/capacity stay pending');
    await page.locator('#briefing-tabs [data-brief-tab="roadmap"]').click();assert.equal(await page.locator('[data-pilot-gate]').count(),4);
    for(const id of ['isolation','bounded','observability','baseline']){const d=page.locator(`[data-pilot-gate="${id}"]`);await d.locator('summary').click();assert((await d.innerText()).includes('Pass criteria'));await d.locator('summary').click();}
    await page.locator('.cto-dell-ask>details>summary').click();assert((await page.locator('.cto-dell-ask').innerText()).includes('No Dell affiliation'));assert((await page.locator('.cto-dell-ask').innerText()).includes('Two named reference'));await page.screenshot({path:path.join(out,name+'-pilot-brief.png'),fullPage:false});report.checks.push(name+': pilot gates expose responsibility/experiment/pass criteria and a bounded device-benchmark review request');
    if(name==='phone'){await page.locator('#nav-toggle').click();assert.equal(await page.locator('#nav-toggle').getAttribute('aria-expanded'),'true');await page.locator('#nav [data-nav="api"]').click();assert.equal(await page.locator('#section-name').innerText(),'API explorer');assert.equal(await page.locator('#nav-toggle').getAttribute('aria-expanded'),'false');report.checks.push('Phone: compact navigation opens, changes section and closes accessibly');}
    for(const width of [320,390,844,1600]){await page.setViewportSize({width,height:900});await openAtlas(page,base+'/#briefing');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+': overflow at '+width);}
    await ctx.close();
  }
  for(const [suffix,headers,status]of [['status',{},200],['conversation',{Range:'bytes=0-31'},206],['export',{Range:'bytes=0-31'},206],['export',{'sec-fetch-site':'cross-site'},403],['export',{Origin:'https://example.invalid'},403],['export',{Host:'example.invalid'},403]]){const r=await new Promise((resolve,reject)=>{http.get(base+'/_local-review/'+suffix,{headers},res=>{let bytes=0;res.on('data',b=>bytes+=b.length);res.on('end',()=>resolve({status:res.statusCode,bytes}));}).on('error',reject);});assert.equal(r.status,status);if(status===206)assert.equal(r.bytes,32);}
  assert.equal((await fetch(base+'/assets/qa-export.mp4')).status,404);assert.equal((await fetch(base+'/artifacts/voice-cap-fixture/patched.ts')).status,404);report.checks.push('Private listening requires the localhost origin; cross-site/origin/host requests are denied, byte ranges work and private assets remain outside the public file set');
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.externalRequests,[]);report.ok=true;
}catch(e){report.failure=String(e);throw e;}finally{await fs.writeFile(path.join(out,'cto-ui-check.json'),JSON.stringify(report,null,2));await browser.close();console.log(JSON.stringify(report));}
