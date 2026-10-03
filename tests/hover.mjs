import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('output/screenshots',{recursive:true});
const browser=await chromium.launch({headless:true,channel:'msedge'});
try{
 for(const reducedMotion of ['no-preference','reduce']){
  const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion});
  await page.goto('http://127.0.0.1:5173',{waitUntil:'networkidle'});
  await page.evaluate(()=>document.fonts.ready);
  for(const selector of ['.header .button','.header nav a[href="#work"]','.project-wide .circle-link','.banknote-project']){
   const target=page.locator(selector);
   await target.scrollIntoViewIfNeeded();
   await page.mouse.move(0,0);await page.waitForTimeout(900);
   await target.hover();
   const animated=selector==='.banknote-project'?target.locator('img'):target;
   await page.waitForTimeout(40);
   const transitions=await animated.evaluate(el=>el.getAnimations().filter(a=>a.constructor.name==='CSSTransition').map(a=>({duration:a.effect.getTiming().duration,state:a.playState})));
   assert.ok(transitions.some(t=>t.duration>=300&&t.state==='running'),`${selector}: expected active smooth transition with ${reducedMotion}`);
  }
  if(reducedMotion==='reduce')assert.equal(await page.locator('.float').first().evaluate(el=>getComputedStyle(el).animationName),'none');
  assert.match(await page.title(),/Loudy Miguel Torrejas - Entrepreneur and Founder of GenXYZ/);
  assert.match(await page.locator('.banknote-project').textContent(),/manually entered/);
  await page.locator('.banknote-project img').evaluate(img=>img.decode());
  await page.locator('.banknote-project').screenshot({path:`output/screenshots/banknote-${reducedMotion}.png`});
  await page.close();
 }
 console.log('Hover transitions verified in normal and reduced-motion modes; founder title and banknote card verified.');
}finally{await browser.close();}
