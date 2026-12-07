import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
export const base=(process.env.ATLAS_BASE||'http://127.0.0.1:43990').replace(/\/$/,'');
async function atlasReady(page){
  await page.locator('#search-open:not([disabled])').waitFor({state:'attached'});
  await page.locator('#main > .initial-loading').waitFor({state:'hidden'});
  // Let a same-document hash change finish rendering before inspecting it.
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
}
export async function openAtlas(page,url){await page.goto(url,{waitUntil:'domcontentloaded'});await atlasReady(page);}
export async function reloadAtlas(page){await page.reload({waitUntil:'domcontentloaded'});await atlasReady(page);}
export async function selectAtlasSection(page,id){
  if(await page.locator('body.tour-mode').count())await page.locator('[data-tour-explore]').first().click();
  const toggle=page.locator('#nav-toggle');
  if(await toggle.isVisible()&&await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
  await page.locator(`#nav [data-nav="${id}"]`).click();
}
export async function launchBrowser(options={}){
  let chromium;
  for(const moduleName of [process.env.ATLAS_PLAYWRIGHT,'playwright','playwright-core'].filter(Boolean)){
    try{({chromium}=require(moduleName));break;}catch{}
  }
  if(!chromium)throw Error('Browser checks need optional Playwright tooling. Install playwright or set ATLAS_PLAYWRIGHT to an existing installation; see CONTRIBUTING.md.');
  const executablePath=process.env.ATLAS_CHROME;
  return chromium.launch({headless:true,...options,...(executablePath?{executablePath}:{})});
}
