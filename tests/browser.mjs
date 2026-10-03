import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('output/screenshots',{recursive:true});
const browser=await chromium.launch({headless:true,channel:'msedge'});
const page=await browser.newPage({viewport:{width:1440,height:1000},colorScheme:'light'});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:5173',{waitUntil:'networkidle'});
await page.evaluate(()=>document.fonts.ready);
await page.waitForTimeout(600);
await page.screenshot({path:'output/screenshots/desktop.png',fullPage:true});
await page.evaluate(()=>window.scrollTo({top:1200,behavior:'instant'}));
await page.waitForTimeout(550);
assert.equal(await page.locator('.header').evaluate(el=>el.classList.contains('is-hidden')),true);
await page.evaluate(()=>window.scrollTo({top:950,behavior:'instant'}));
await page.waitForTimeout(550);
assert.equal(await page.locator('.header').evaluate(el=>el.getBoundingClientRect().top>=-1),true);
await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
await page.waitForTimeout(550);
assert.equal(await page.locator('.project').count(),9);
for(const card of await page.locator('.project-added').all()){
  await card.scrollIntoViewIfNeeded();
  await card.locator('img').evaluate(img=>img.decode());
  assert.ok(await card.locator('.tech-tags li').count()>0);
}
await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
assert.equal(await page.locator('.hero-art .float').count(),6);
assert.equal(await page.locator('#chat-form button').isDisabled(),true);
await page.locator('#theme-toggle').click();assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
await page.reload();assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
await page.screenshot({path:'output/screenshots/dark.png'});
await page.locator('#theme-toggle').click();
await page.locator('#performance-open').click();assert.equal(await page.locator('dialog').isVisible(),true);await page.keyboard.press('Escape');assert.equal(await page.locator('dialog').isVisible(),false);
await page.locator('#contact-form [name=name]').fill('Test Visitor');await page.locator('#contact-form [name=email]').fill('test@example.com');await page.locator('#contact-form [name=subject]').fill('Website project');await page.locator('#contact-form [name=message]').fill('skibidi skibidi skibidi');await page.locator('#contact-form button').click();await page.waitForTimeout(100);assert.match(await page.locator('#contact-status').textContent(),/spam/);
let payload;
// The form deliberately rejects submissions within three seconds of page load.
await page.waitForTimeout(3100);
await page.route('https://api.emailjs.com/**',async route=>{payload=route.request().postDataJSON();await route.fulfill({status:200,body:'OK'});});
await page.locator('#contact-form [name=message]').fill('I would like a new website for my business.');await page.locator('#contact-form button').click();await page.waitForFunction(()=>document.querySelector('#contact-status').textContent.includes('Message sent'));assert.equal(payload.template_params.from_name,'Test Visitor');assert.match(payload.template_params.message,/Test Visitor/);
for(const width of [1920,1440,1024,768,390,320]){await page.setViewportSize({width,height:900});await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(200);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Overflow at ${width}`);assert.equal(await page.locator('img').evaluateAll(imgs=>imgs.filter(i=>i.complete&&i.naturalWidth===0).length),0);if(width===390){await page.screenshot({path:'output/screenshots/mobile.png',fullPage:true});await page.locator('.menu-toggle').click();assert.equal(await page.locator('#navigation').isVisible(),true);await page.locator('#navigation a[href="#work"]').click();assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'),'false');}}
assert.deepEqual(errors,[]);await browser.close();console.log('Browser checks passed: 6 viewport widths, themes, navigation, dialog, disabled unconfigured chat, spam rejection and mocked email name delivery.');
