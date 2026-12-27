// node scripts/demo-data.mjs <저장할 파일>
// 시연용 학습 기록 만들기(개발 서버 필요): 앱의 실제 함수로 2주치 기록을 만들어 백업 파일로 저장한다.
import { chromium } from 'playwright'; import { writeFileSync } from 'node:fs';
const b = await chromium.launch(), p = await b.newPage(); await p.goto('http://localhost:5199/'); await p.waitForTimeout(1500);
const o = await p.evaluate(async () => {
  const D = await import('/src/lib/db.ts'), C = await import('/src/lib/content.ts'); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, DAY = 864e5, now = Date.now();
  const ex = new Date(now + 45 * DAY); await D.saveSettings({ setup: true, goal: 900, cur: 720, lc: 385, rc: 335, date: D.dayKey(ex), planStart: D.dayKey(now - 13 * DAY), minutes: 60, daily: 30, weak: ['p5', 'p7'] });
  const V = (await C.getVocab()).slice(0, 320), P5 = await C.getP5(), P6 = await C.getP6(), P7 = await C.getP7(), LC = await C.getLc(), G = await C.getGrammar(); let vi = 0, pi = 0; const W = { prep: .45, rel: .5, vocab: .6, conj: .62, tense: .7 }, GR = D.GRADE, seen = [];
  for (let d = 13; d >= 1; d--) { if (d === 6) continue; const t0 = D.startOfDay(now - d * DAY) + 20 * 36e5, day = D.dayKey(t0), at = [];
    for (let i = 0; i < 18 + Math.floor(R() * 12); i++) { const w = V[vi++]; if (!w) break; seen.push(w.w); await D.gradeCard('w:' + w.w, R() < .72 ? GR.good : GR.again, .9, new Date(t0 + i * 2e4)); await D.gradeCard('w:' + w.w, R() < .85 ? GR.good : GR.hard, .9, new Date(t0 + i * 2e4 + 6e5)); }
    for (const c of (await D.db.cards.toArray()).filter(c => c.due < t0).slice(0, 40)) await D.gradeCard(c.id, R() < .86 ? GR.good : GR.again, .9, new Date(t0 + 12e5));
    const add = (q, part, ms, pr) => { const ok = R() < pr ? 1 : 0; at.push({ qid: q.id, part, type: q.t, g: q.g, ok, sure: R() < .9 ? 1 : 0, ms, at: t0 + at.length * 4e4, mode: 'study', pick: ok ? q.a : (q.a + 1) % q.c.length }); };
    for (let i = 0; i < 12; i++) { const q = P5[(pi += 11) % P5.length]; add(q, 5, 14e3 + R() * 16e3, W[q.t] ?? .8); } if (d % 2) for (const q of P6[d].qs) add(q, 6, 3e4 + R() * 1e4, .72); for (const q of P7[45 + d % 24].qs) add(q, 7, 55e3 + R() * 3e4, .66); for (const x of LC.filter(x => x.part === 2).slice(d * 5, d * 5 + 5)) add(x, 2, 11e3, .82); for (const q of LC.filter(x => x.part === 3)[d].qs) add(q, 3, 24e3, .74);
    await D.db.attempts.bulkAdd(at); for (const a of at) if (!a.ok) await D.db.wrong.put({ qid: a.qid, part: a.part, type: a.type, g: a.g, n: 1, pick: a.pick, at: a.at, due: D.startOfDay(a.at) + DAY * 3, step: 1, kind: 'wrong', done: 0 });
    for (const [k, m] of [['words', 14], ['grammar', 12], ['p5', 9], ['p7', 12], ['lc', 10]]) await D.db.time.put({ key: day + '|' + k, day, area: k, sec: Math.round(m * 60 * (.7 + R() * .6)) }); if (d <= 9) await D.db.done.put({ key: 'g:' + G[9 - d].id, day, at: t0 }).catch(() => {}); }
  return D.exportAll(); });
writeFileSync(process.argv[2], JSON.stringify(o)); console.log(o.cards.length, o.attempts.length, o.wrong.length, o.time.length, o.done.length); await b.close();
