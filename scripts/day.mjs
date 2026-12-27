// 첫날 학습자처럼 설정부터 오늘 할 일을 끝까지 해 본다: BASE=... node scripts/day.mjs <출력폴더> [분]
import { chromium } from 'playwright'; import { mkdirSync } from 'node:fs';
const out = process.argv[2], min = process.argv[3] ?? '60', base = process.env.BASE ?? 'http://localhost:5199/'; mkdirSync(out, { recursive: true });
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'ko-KR' }), p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => console.log('오류', e.message));
let n = 0; const shot = async t => { await p.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${t}.png` }); };
await p.goto(base); await shot('setup'); await p.getByLabel('공부 시간(분)').fill(min); await p.getByRole('button', { name: '시작하기', exact: true }).click(); await p.locator('.sheet li').first().waitFor(); await shot('home');
const tasks = await p.locator('.sheet li').allInnerTexts(); console.log(tasks.map(t => t.replace(/\n/g, ' ')).join(' | '));
for (let i = 0; i < tasks.length; i++) {
  await p.goto(base + '#/'); const li = p.locator('.sheet li').nth(i), name = (await li.locator('b').innerText()); await li.locator('a').click(); await p.waitForTimeout(900); const t0 = Date.now(); let k = 0, seen = [];
  await shot(name.replace(/\s/g, '')); if (name.includes('문법')) { await p.getByRole('button', { name: '문제 풀기' }).click(); await p.waitForTimeout(300); }
  for (; k < 400 && Date.now() - t0 < 12000; k++) {
    if (await p.locator('.done.card').count()) break;
    if (await p.locator('.g-open').count()) { seen.push(await p.locator('.fcard h2').innerText()); await p.locator('.g-open').click(); await p.locator('.g-good').click(); continue; }
    const q = p.locator('.choices button:enabled').first(); if (await q.count()) { await q.click(); continue; }
    const nx = p.locator('.runnav .btn').last(); if (await nx.count()) await nx.click(); else break;
  }
  const end = await p.locator('.done.card').count(); console.log(name, end ? '끝' : '안 끝남', k + '번', seen.slice(0, 25).join(' ')); if (end) { await shot(name.replace(/\s/g, '') + '-end'); await p.locator('.done.card .btn').first().click(); await p.waitForTimeout(250); console.log('  돌아간 곳', new URL(p.url()).hash); }
}
await p.goto(base + '#/'); await p.waitForTimeout(500); await shot('after'); console.log((await p.locator('.sheet').innerText()).replace(/\n/g, ' ')); await b.close();
