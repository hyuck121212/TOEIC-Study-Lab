// PDF 실제 생성 점검: node scripts/pdfs.mjs <출력폴더> 문서[:설정] ...
import { chromium } from 'playwright'; import { writeFileSync } from 'node:fs';
const [out, ...docs] = process.argv.slice(2), base = process.env.BASE ?? 'http://localhost:4173/';
const b = await chromium.launch(), p = await (await b.newContext({ locale: 'ko-KR' })).newPage(); p.on('pageerror', e => console.log('PAGEERR', e.message));
await p.goto(base); await p.getByRole('button', { name: '시작하기', exact: true }).click(); await p.locator('.sheet').waitFor();
if (docs.some(d => /wrong|summary|unmem/.test(d))) { for (const r of ['p5/run?n=5', 'lc/run?p=3&n=1']) { await p.goto(base + '#/' + r); for (let i = 0; i < 3; i++) { await p.locator('.choices').first().locator('button').nth(i).click({ timeout: 3000 }).catch(() => {}); await p.getByRole('button', { name: /다음|마치기/ }).last().click({ timeout: 2000 }).catch(() => {}); } }
  await p.goto(base + '#/vocab/study?new=1'); for (let i = 0; i < 6; i++) { await p.locator('.fcard').click(); await p.locator('.g-again').click(); } }
for (const d of docs) { const [k, ...o] = d.split(':'); await p.goto(base + '#/print?doc=' + k); await p.reload(); await p.locator('.docpick').waitFor();
  for (const x of o) { if (x.startsWith('b=')) await p.getByRole('button', { name: x.slice(2) }).click(); else { const [l, v] = x.split('='); const e = p.locator('.fields label').filter({ hasText: new RegExp('^' + l) }).locator('select,input'); (await e.evaluate(n => n.tagName)) === 'SELECT' ? await e.selectOption(v) : await e.fill(v); } }
  const t = Date.now(); await p.getByRole('button', { name: '미리 보기' }).click(); const s = p.locator('[role=status]'); await p.waitForFunction(() => { const s = document.querySelector('[role=status]')?.textContent ?? ''; return s && !s.includes('만들고'); }, null, { timeout: 170000 });
  const txt = await s.textContent(), a = await p.evaluate(async () => { const b = window.__pdf; if (!b) return null; const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); });
  const f = `${out}/${d.replace(/[^a-z0-9가-힣]+/gi, '_')}.pdf`; if (a) writeFileSync(f, Buffer.from(a, 'base64')); console.log(d, txt, ((Date.now() - t) / 1000).toFixed(0) + 's'); }
await b.close();
