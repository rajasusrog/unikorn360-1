const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
for(const [width,height,touch] of [[1920,1080,false],[1024,768,true],[390,844,true]]){
const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
await page.goto(process.argv[2]||'http://127.0.0.1:4173',{waitUntil:'domcontentloaded'});await page.waitForTimeout(1000);
if(touch) await page.getByRole('button',{name:'Toggle Navigation Menu'}).tap();
for(const name of ['services','products','solutions']){
const prefix=touch?'mobile':'desktop';
const trigger=page.locator('button[aria-controls="'+prefix+'-'+name+'-dropdown"]');
const panel=page.locator('#'+prefix+'-'+name+'-dropdown');
const visible=async()=>assert(await panel.isVisible(),name+' visible');
const hidden=async()=>assert(!(await panel.isVisible()),name+' hidden');
if(!touch){
await page.evaluate(()=>document.activeElement?.blur());
const parent=trigger.locator('..');await parent.hover();await visible();
const b=await parent.boundingBox();const q=await panel.boundingBox();
await page.mouse.move(b.x+b.width-4,b.y+b.height-2);
for(let i=1;i<=12;i++){await page.mouse.move(b.x+b.width-4+(q.width/2)*i/12,b.y+b.height-2+22*i/12);await page.waitForTimeout(30);}
await visible();await panel.locator('a').first().hover();await panel.locator('a').nth(1).hover();
await page.mouse.move(10,height-10);await page.waitForTimeout(100);await visible();await page.waitForTimeout(220);await hidden();
await parent.hover();await panel.locator('a').first().hover();await visible();await page.mouse.move(10,height-10);await page.waitForTimeout(300);await hidden();
}else{await trigger.tap();await visible();await trigger.tap();await hidden();}
await trigger.focus();await page.keyboard.press('Enter');await visible();await page.keyboard.press('Tab');assert(await panel.evaluate(e=>e.contains(document.activeElement)));await page.keyboard.press('Escape');await hidden();assert(await trigger.evaluate(e=>e===document.activeElement));await page.keyboard.press('Tab');
console.log('PASS',width,name);
}await page.close();
}
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
