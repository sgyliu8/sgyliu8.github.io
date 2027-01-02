// The public pages in a real browser: every page works, sends one page view and nothing else, and respects
// Do Not Track and Global Privacy Control. Nothing leaves this machine: all requests are answered here.
//   npm ci && npx playwright install chromium && npm run test:browser
// PLAYWRIGHT_MODULE can name another playwright entry file.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url));
const options={headless:true};
if(process.platform==='win32')options.channel='chrome';
const browser=await chromium.launch(options);
const results=[],errors=[];
try{
 const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.p3d':'application/octet-stream'};
 async function publicContext({enabled,gpc=false,dnt=false,fail=false,transient=false,rejected=false}={}){
   const ctx=await browser.newContext({viewport:{width:1440,height:1000}});
   if(gpc||dnt)await ctx.addInitScript(({gpc,dnt})=>{
     Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>gpc});
     Object.defineProperty(navigator,'doNotTrack',{get:()=>dnt?'1':null});
   },{gpc,dnt});
   const events=[];
   await ctx.route('https://yang-portfolio-events.sgyliu.workers.dev/collect',async route=>{
     events.push({body:JSON.parse(route.request().postData()),headers:route.request().headers()});
     if(fail||transient&&events.length===1)return route.abort();
     if(transient&&events.length===2)return route.fulfill({status:503,headers:{'Access-Control-Allow-Origin':'https://sgyliu8.github.io'}});
     if(rejected)return route.fulfill({status:403,headers:{'Access-Control-Allow-Origin':'https://sgyliu8.github.io'}});
     await route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'https://sgyliu8.github.io'}});
   });
   await ctx.route('https://sgyliu8.github.io/**',async route=>{
     const url=new URL(route.request().url());
     if(enabled!==undefined&&url.pathname==='/assets/js/analytics-config.js')return route.fulfill({contentType:'text/javascript',body:'window.YL_ANALYTICS='+JSON.stringify({enabled,endpoint:'https://yang-portfolio-events.sgyliu.workers.dev/collect'})});
     const relative=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname;
     const target=path.join(root,'public',relative);
     try{await route.fulfill({contentType:mime[path.extname(target)]||'application/octet-stream',body:await readFile(target)});}
     catch{await route.fulfill({status:404,body:'Missing test asset'});}
   });
   const p=await ctx.newPage();p.on('pageerror',error=>errors.push(error.message));
   return {ctx,p,events};
 }
 const publicRun=await publicContext();
 for(const url of ['/?token=secret#about','/zh/','/cv/','/zh/cv/']){
   const n=publicRun.events.length;await publicRun.p.goto('https://sgyliu8.github.io'+url);
   await publicRun.p.waitForFunction(()=>document.readyState==='complete');
   await publicRun.p.waitForTimeout(100);
   assert.equal(publicRun.events.length,n+1,'One event per page load');
   assert.equal(publicRun.events.at(-1).body.path,new URL(url,'https://sgyliu8.github.io').pathname,'Exact query-free route');
 }
 assert.equal(new Set(publicRun.events.map(e=>e.body.event_id)).size,4,'Every navigation has a distinct UUID');
 for(const event of publicRun.events){assert.match(event.body.event_id,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);assert.deepEqual(Object.keys(event.body).sort(),['event_id','path']);assert(!event.headers.referer);assert(!event.headers.cookie);}
 await publicRun.p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
 await publicRun.p.waitForTimeout(50);assert.equal(publicRun.events.length,4);
 assert.equal((await publicRun.ctx.cookies()).length,0);
 assert.deepEqual(await publicRun.p.evaluate(()=>({local:localStorage.length,session:sessionStorage.length})),{local:0,session:0});
 assert.equal(await publicRun.p.locator('[role="dialog"]').count(),0);
 await publicRun.p.goto('https://sgyliu8.github.io/');
 await publicRun.p.setViewportSize({width:390,height:844});await publicRun.p.locator('[data-menu-toggle]').click();
 assert.equal(await publicRun.p.locator('[data-menu-toggle]').getAttribute('aria-expanded'),'true');
 await publicRun.p.keyboard.press('Escape');assert.equal(await publicRun.p.locator('[data-menu-toggle]').getAttribute('aria-expanded'),'false');
 await publicRun.ctx.close();results.push('Four public routes: once-per-load events, no queries/referrers/cookies/storage/banner; mobile menu unchanged');
 for(const config of [{enabled:false},{gpc:true},{dnt:true}]){
   const run=await publicContext(config);await run.p.goto('https://sgyliu8.github.io/');await run.p.waitForTimeout(150);
   assert.equal(run.events.length,0);await run.ctx.close();
 }
 results.push('Disabled config, GPC and DNT send no events');
 const failed=await publicContext({fail:true});await failed.p.goto('https://sgyliu8.github.io/');
 await failed.p.waitForTimeout(200);assert.equal(await failed.p.locator('h1').count(),1);await failed.ctx.close();
 const retry=await publicContext({transient:true});await retry.p.goto('https://sgyliu8.github.io/');
 await retry.p.waitForTimeout(3300);assert.equal(retry.events.length,3);assert.equal(new Set(retry.events.map(e=>e.body.event_id)).size,1);await retry.ctx.close();
 const reject=await publicContext({rejected:true});await reject.p.goto('https://sgyliu8.github.io/');await reject.p.waitForTimeout(1200);assert.equal(reject.events.length,1);await reject.ctx.close();
 assert.deepEqual(errors,[]);results.push('Transient network/503 errors retry with one UUID, 403 does not retry, failures leave page usable');
 // The reheat engine belongs to another page of this site, /sgyliu8/. Without it the picture, the words and the rights stay, and no control is offered.
 const engineState=p=>p.waitForFunction(()=>['live','none'].includes(document.querySelector('.engine-card').dataset.state),null,{timeout:15000});
 const bare=await publicContext();
 for(const url of ['/','/zh/']){
   await bare.p.goto('https://sgyliu8.github.io'+url);await bare.p.locator('.engine-stage').scrollIntoViewIfNeeded();await engineState(bare.p);
   assert.equal(await bare.p.locator('.engine-card').getAttribute('data-state'),'none');
   assert.equal(await bare.p.locator('.engine-poster img').evaluate(i=>i.complete&&i.naturalWidth>0&&getComputedStyle(i).opacity==='1'),true);
   assert.match(await bare.p.locator('.engine-rights').innerText(),/^© 2026–2027 刘杨 Yang Liu/);
   assert.equal(await bare.p.locator('.engine-card button:visible').count(),0);
   assert.match(await bare.p.locator('[data-engine-note]').innerText(),/2026/);
 }
 await bare.ctx.close();
 // With a stand-in for that page: what the card asks of the 3D view, and what it says.
 const engine=await publicContext();
 await engine.ctx.route('https://sgyliu8.github.io/sgyliu8/engine.js',route=>route.fulfill({contentType:'text/javascript',body:`window.Engine={casing:[],hub:[],PARTS:[[0],[.05],[.425],[.54],[.605],[.715],[.885]],partAt:()=>'burner1',
   solve:({second})=>({second,work:372+115*second,efficiency:.48-.006*second}),state:(c,x)=>({C:x<.05?15:x<.5?575:x<.58?1250:x<.65?1030:x<.8?1030+220*c.second:435+120*c.second})}`}));
 await engine.ctx.route('https://sgyliu8.github.io/sgyliu8/reheat-data.js',route=>route.fulfill({contentType:'text/javascript',body:''}));
 await engine.ctx.route('https://sgyliu8.github.io/sgyliu8/plant.js',route=>route.fulfill({contentType:'text/javascript',body:`window.Plant={full:()=>200,autopilot:(place,power)=>({vanes:power>80?.6+.4*(power-80)/120:.6,first:1245,second:power>80?1:power>50?(power-50)/30:0}),at:()=>({t:[288,841,1518,1253,1613,889]})}`}));
 await engine.ctx.route('https://sgyliu8.github.io/sgyliu8/view.js',route=>route.fulfill({contentType:'text/javascript',body:`window.calls=[];
   export async function openView({host,on}){const canvas=document.createElement('canvas');host.append(canvas);window.on=on;
     const api={canvas,playing:true,first:async()=>{},play(yes){api.playing=yes}};
     return new Proxy(api,{get:(o,k)=>k==='then'?undefined:k in o?o[k]:(...a)=>{window.calls.push([k,...a.filter(v=>typeof v!=='function')])}})}`}));
 const e=engine.p,lastCall=name=>e.evaluate(name=>window.calls.filter(c=>c[0]===name).at(-1),name);
 await e.goto('https://sgyliu8.github.io/');await e.locator('.engine-stage').scrollIntoViewIfNeeded();await engineState(e);
 assert.equal(await e.locator('.engine-card').getAttribute('data-state'),'live');
 await e.locator('[data-engine-pose="apart"]').click();assert.deepEqual(await lastCall('pose'),['pose','apart']);
 // Follow the air: from part to part, the camera goes along.
 const next=e.locator('[data-engine-next]');await next.focus();for(let i=0;i<5;i++)await e.keyboard.press('Enter');
 assert.deepEqual(await lastCall('pose'),['pose','cut']);assert.equal((await lastCall('look'))[1],.645);
 assert.equal(await e.locator('[data-engine-name]').innerText(),'Reheat burner');assert.match(await e.locator('[data-engine-note]').innerText(),/1250 °C/);
 assert.match(await e.locator('[data-engine-full]').getAttribute('href'),/#lang=en&part=burner2$/);
 await next.click();await next.click();assert.equal((await e.evaluate(()=>window.calls.at(-1)))[0],'home');
 // Every topic has its own control, and only that one.
 const only=async(scene,control)=>{assert.equal(await e.locator('.engine-card').getAttribute('data-scene'),scene);assert.equal(await e.locator('.engine-controls > div:visible').count(),1);assert.equal(await e.locator(control).isVisible(),true);},says=text=>e.locator('[data-engine-note]').innerText().then(t=>assert.match(t,text));
 await e.locator('[data-engine-go="cycle"]').click();await only('cycle','[data-engine-flame]');await says(/31% more work/);
 await e.locator('[data-engine-flame]').click();assert.equal(await e.locator('[data-engine-flame]').getAttribute('aria-checked'),'false');await says(/24% less work/);
 await e.locator('[data-engine-scene="load"]').click();await only('load','[data-engine-load]');await says(/^Full load/);
 const slider=e.locator('[data-engine-load]');await slider.focus();await e.keyboard.press('PageDown');await e.keyboard.press('PageDown');await says(/guide vanes close first/);assert.ok((await lastCall('vanes'))[1]>0);
 await slider.fill('30');await says(/second flame goes down/);assert.ok((await lastCall('flames'))[1].show2<1);
 await e.keyboard.press('Home');await says(/second flame is out/);assert.equal((await lastCall('flames'))[1].show2,0);assert.equal(await e.locator('[data-engine-percent]').innerText(),'21%');
 await e.locator('[data-engine-scene="cooling"]').click();await only('cooling','[data-engine-cooling]');await e.locator('[data-engine-cooling]').click();await says(/^Without cooling air/);
 await e.locator('[data-engine-scene="worn"]').click();await only('worn','[data-engine-worn="lp"]');await e.locator('[data-engine-worn="lp"]').click();assert.equal((await lastCall('look'))[1],.8);await says(/exhaust gets hotter/);
 // A press on the model: here the burner, which has no wear scene of its own.
 await e.evaluate(()=>window.on.pick({s:.5}));await only('look','[data-engine-next]');assert.equal(await e.locator('[data-engine-name]').innerText(),'Main burner');
 await e.locator('[data-engine-home]').click();assert.equal(await e.locator('[data-engine-name]').innerText(),'An engine that burns fuel twice');
 await e.locator('[data-engine-play]').click();assert.equal(await e.locator('[data-engine-play]').getAttribute('aria-label'),'Start the movement');
 // A view that fails on its first picture: back to the picture of the engine, no control left over.
 await engine.ctx.route('https://sgyliu8.github.io/sgyliu8/view.js',route=>route.fulfill({contentType:'text/javascript',body:`export async function openView({host}){const canvas=document.createElement('canvas');host.append(canvas);
   const api={canvas,first:async()=>{throw new Error('no picture')}};return new Proxy(api,{get:(o,k)=>k==='then'?undefined:k in o?o[k]:()=>{}})}`}));
 await e.reload();await e.locator('.engine-stage').scrollIntoViewIfNeeded();await engineState(e);assert.equal(await e.locator('.engine-card').getAttribute('data-state'),'none');
 assert.equal(await e.locator('.engine-canvas canvas').count(),0);assert.equal(await e.locator('.engine-card button:visible').count(),0);
 await engine.ctx.close();
 assert.deepEqual(errors,[]);results.push('Reheat engine: picture, words and rights without the 3D page; parts, poses, four topics with their controls, pause and keyboard with it');
 console.log(JSON.stringify({passed:true,results},null,2));
}finally{await browser.close();}
