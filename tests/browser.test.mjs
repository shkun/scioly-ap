// Opens the real site in Chromium at phone and desktop sizes.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { backend } from './fake-sheet.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', json: 'application/json' };
let server, browser, url;
before(async () => {
  server = createServer(async (q, r) => {
    const p = q.url === '/' ? '/index.html' : q.url.split('?')[0];
    try { const b = await readFile(new URL(`../site${p}`, import.meta.url)); r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'text/plain' }); r.end(b); } catch { r.writeHead(404); r.end(); }
  }).listen(0);
  await new Promise(r => server.once('listening', r));
  url = `http://localhost:${server.address().port}/`;
  browser = await chromium.launch();
});
after(async () => { await browser.close(); server.close(); });

async function open(t, { day = '2027-01-05', width = 390, who = 'Atharva', hash = '', sheet = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, timezoneId: 'America/Los_Angeles' });
  t.after(() => ctx.close());
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  t.after(() => assert.deepEqual(errors, []));
  await page.route(/fonts\./, r => r.abort());
  // Send the site's calls to the real script running on a pretend Sheet.
  // Tests never touch the real Sheet: its address is replaced here, and blocked as a backstop.
  await page.route('https://script.google.com/**', r => { errors.push('A test tried to reach the real Sheet'); return r.abort(); });
  await page.route('**/data/settings.json', async r => { const j = await (await r.fetch()).json(); await r.fulfill({ json: { ...j, sample: !sheet, api: sheet ? 'https://sheet.test/exec' : null } }); });
  if (sheet) await page.route('https://sheet.test/**', r => sheet.down ? r.abort() : r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: r.request().method() === 'POST' ? sheet.post(r.request().postData()) : sheet.get() }));
  await page.clock.setFixedTime(new Date(`${day}T17:00:00-08:00`));
  await page.goto(url + hash);
  if (who) await page.getByRole('button', { name: who }).click();
  if (who && hash) await page.goto(url + hash);
  return page;
}
const text = (p, s) => p.locator(s).innerText();

test('pick a name, no password, and it is remembered', async t => {
  const p = await open(t, { who: null });
  assert.equal(await p.locator('input[type=password]').count(), 0);
  await p.getByRole('button', { name: 'Kridoy' }).click();
  await p.reload();
  assert.equal(await text(p, '#who'), 'Kridoy');
});
test('today shows the right lesson and countdown', async t => {
  const p = await open(t);
  assert.equal(await text(p, 'h1'), 'Enzymes');
  assert.match(await text(p, '#countdown'), /13[\s\S]*days to go[\s\S]*Horace Greeley/);
});
test('before the plan starts, the first day is shown', async t => {
  const p = await open(t, { day: '2026-12-24' });
  assert.equal(await text(p, 'h1'), 'Get set up');
  assert.match(await text(p, '.hero'), /In 2 days/);
});
test('ticks are saved separately for each kid', async t => {
  const p = await open(t);
  await p.locator('#k0').check();
  await p.reload();
  assert.ok(await p.locator('#k0').isChecked());
  await p.locator('#who').click();
  await p.getByRole('button', { name: 'Kridoy' }).click();
  assert.equal(await p.locator('#k0').isChecked(), false);
});
test('calendar highlights the event and opens a day', async t => {
  const p = await open(t, { hash: '#calendar' });
  assert.equal(await p.locator('.cal .key').count(), 7);
  assert.match(await text(p, '.dates'), /January 18 to January 24[\s\S]*February 14[\s\S]*February 27[\s\S]*March 13/);
  await p.locator('#next').click();
  assert.equal(await text(p, '#month'), 'February 2027');
  assert.equal(await p.locator('.cal .key').count(), 2);
  await p.locator('.cal a').first().click();
  await p.getByRole('heading', { name: 'Immune in depth' }).waitFor();
});
test('cards flip, count as known, and can be hidden', async t => {
  const p = await open(t, { hash: '#cards-m' });
  const q = await text(p, '#card span');
  await p.locator('#card').click();
  assert.notEqual(await text(p, '#card span'), q);
  await p.locator('#know').click();
  assert.equal(await text(p, '#known'), '1 of 16 known');
  await p.locator('#hide').click();
  assert.match(await text(p, '#card small >> nth=0'), /1 of 15/);
});
test('a task opens its lesson, and the quick check reveals an answer', async t => {
  const p = await open(t);
  await p.getByRole('link', { name: 'Read', exact: true }).click();
  await p.waitForURL(/#guide-d3$/);
  await p.locator('summary').first().click();
  assert.ok(await p.locator('details p').first().isVisible());
});
test('parent sees both kids and cannot tick their tasks', async t => {
  const p = await open(t, { who: 'Parent' });
  assert.deepEqual(await p.locator('.report h2').allInnerTexts(), ['Atharva', 'Kridoy']);
  assert.equal(await p.locator('.decks-known').count(), 2);
  await p.goto(`${url}#day-2027-01-05`);
  await p.getByRole('heading', { name: 'Enzymes' }).waitFor();
  assert.equal(await p.locator('input').count(), 0);
});
test('switching person always starts at the first page', async t => {
  const p = await open(t, { hash: '#cards-x' });
  await p.goto(`${url}#cards-x`);
  await p.getByRole('heading', { name: 'Flash cards' }).waitFor();
  await p.locator('#who').click();
  await p.getByRole('button', { name: 'Parent', exact: true }).click();
  await p.locator('.report').first().waitFor();
});
test('parent page does not scroll sideways on a phone', async t => {
  const p = await open(t, { who: 'Parent', width: 360 });
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});
const until = async (f, m) => { for (let k = 0; k < 60; k++) { if (await f()) return; await new Promise(r => setTimeout(r, 100)); } assert.fail(m); };
test('with the Sheet: a tick reaches another device and the parent', async t => {
  const sheet = backend(), a = await open(t, { sheet });
  await a.locator('#k0').check();
  await until(() => sheet.get().kids.Atharva.done['2027-01-05:0'] > 0, 'never saved');
  const b = await open(t, { sheet });
  await until(() => b.locator('#k0').isChecked(), 'second device did not get the tick');
  const p = await open(t, { sheet, who: 'Parent' });
  await until(async () => /1 of 3/.test(await text(p, '.report >> nth=0')), 'parent did not see it');
  assert.equal(await p.locator('#sample').count(), 0);
});
test('with the Sheet down: ticks stay on the device and sync later', async t => {
  const sheet = backend(); sheet.down = true;
  const p = await open(t, { sheet });
  await p.locator('#k1').check();
  await until(async () => /on this device/.test(await text(p, '#saved')), 'no offline note');
  sheet.down = false;
  await p.reload();
  await until(() => sheet.get().kids.Atharva.done['2027-01-05:1'] > 0, 'did not sync after coming back');
});
test('a weekly task opens the deeper part of a lesson', async t => {
  const p = await open(t, { day: '2027-01-25' });
  await p.getByRole('link', { name: 'Read', exact: true }).click();
  await p.waitForURL(/#guide-r1-deep$/);
  await p.getByRole('heading', { name: 'Upper airway up close' }).waitFor();
});
for (const width of [360, 1280]) test(`no page scrolls sideways at ${width}px`, async t => {
  const p = await open(t, { width });
  const ids = JSON.parse(await readFile(new URL('../site/data/lessons.json', import.meta.url))).map(l => `guide-${l.id}${l.deep ? '-deep' : ''}`);
  for (const h of ['today', 'calendar', 'guide', 'cards', 'tests', ...ids]) {
    await p.goto(`${url}#${h}`);
    await p.waitForFunction(() => document.querySelector('h1'));
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), h);
    const cut = await p.evaluate(() => [...document.querySelectorAll('figure:not(.label) svg text')].filter(x => { const b = x.getBBox(), v = x.ownerSVGElement.viewBox.baseVal; return b.x < 0 || b.x + b.width > v.width; }).map(x => x.textContent));
    assert.deepEqual(cut, [], `${h}: label cut off`);
  }
});
