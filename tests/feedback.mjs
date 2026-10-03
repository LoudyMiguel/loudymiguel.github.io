import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';

const browser = await chromium.launch({headless:true,channel:'msedge'});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    window.tones = [];
    window.AudioContext = class {
      state = 'running'; currentTime = 0; destination = {};
      createOscillator() {
        const tone = {frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){},start(){this.started=true;},stop(time){this.end=time;}};
        window.tones.push(tone); return tone;
      }
      createGain() {return {gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}
    };
  });
  await page.goto('http://127.0.0.1:5173');
  await page.locator('#sound-toggle').click();
  await page.evaluate(() => {for(let i=0;i<5;i++)document.querySelector('#theme-toggle').click();});
  assert.equal(await page.evaluate(() => tones.length),6,'Rapid interactions each get sound');
  assert.ok(await page.evaluate(() => tones.every(t => t.started && t.end === .03)));
  await page.locator('#sound-toggle').click();
  assert.ok(await page.evaluate(() => tones.every(t => t.end === undefined)),'Mute stops active voices');
  await page.locator('#theme-toggle').click();
  assert.equal(await page.evaluate(() => tones.length),6);
  await page.locator('.toast-close').first().click();
  await page.waitForTimeout(4700);
  const form = page.locator('#contact-form');
  await form.locator('[name=name]').fill('Test Visitor');
  await form.locator('[name=email]').fill('test@example.com');
  await form.locator('[name=subject]').fill('Website project');
  await form.locator('[name=message]').fill('I would like a new website for my business.');
  let succeed = false;
  await page.route('https://api.emailjs.com/**',route => route.fulfill({status:succeed?200:500,body:succeed?'OK':'Error'}));
  await form.locator('button[type=submit]').click();
  await page.waitForFunction(() => document.querySelector('#contact-status').textContent.includes('Unable'));
  assert.equal(await page.locator('.toast').count(),0,'Failure must not announce success');
  succeed = true;
  // Isolate the success case from the prior attempt's 45-second rate limit.
  await page.evaluate(() => localStorage.removeItem('loudy-contact-limit'));
  await form.locator('button[type=submit]').click();
  await page.waitForFunction(() => document.querySelector('.toast [role=status]')?.textContent.includes('Message sent'));
  assert.equal(await form.locator('[name=message]').inputValue(),'');
  await page.setViewportSize({width:320,height:700});
  assert.ok(await page.locator('.toast').evaluate(el => {const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;}));
  await page.locator('.toast-close').click();
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.toast').count(),0);
  assert.deepEqual(errors,[]);
  console.log('Feedback checks passed: rapid sound, immediate mute, failure/success notifications, dismissal and mobile fit.');
} finally { await browser.close(); }
