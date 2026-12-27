// 화면 점검용: node scripts/shots.mjs <출력폴더> <m|d> [light|dark] 경로...
import { chromium } from 'playwright';
const [out, kind, theme, ...routes] = process.argv.slice(2), base = process.env.BASE ?? 'http://localhost:5199/';
const b = await chromium.launch(), c = await b.newContext({ viewport: kind === 'm' ? { width: 390, height: 844 } : { width: 1360, height: 860 }, deviceScaleFactor: 1, isMobile: kind === 'm', hasTouch: kind === 'm', colorScheme: theme, locale: 'ko-KR' });
await c.addInitScript(() => { window.__noSetup = 1; });
const p = await c.newPage(); const errs = []; p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 300))); p.on('pageerror', e => errs.push('PAGEERR ' + e.message.slice(0, 400)));
let n = 0; for (const r of routes) { const [path, sel] = r.split('@@'); await p.goto(base + '#/' + path); await p.waitForTimeout(900); if (sel) for (const s of sel.split('>>>')) { await p.locator(s).first().click({ timeout: 4000 }).catch(e => errs.push('CLICK ' + s + ' ' + e.message.slice(0, 100))); await p.waitForTimeout(450); }
  const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (ov > 1) errs.push(`가로 넘침 ${path} ${ov}px`); await p.screenshot({ path: `${out}/${kind}${String(n++).padStart(2, '0')}${path.replace(/[^a-z0-9]+/gi, '_').slice(0, 30)}.png` }); }
console.log(errs.length ? [...new Set(errs)].join('\n') : 'no errors'); await b.close();
