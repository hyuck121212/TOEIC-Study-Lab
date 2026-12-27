import { getExams, getGrammar, getP6, getP7, getVocab } from './content';
import { dayKey, db, startOfDay } from './db';
import type { Remain } from './plan';
import type { Settings } from './db';
export interface Progress { remain: Remain; total: Remain; today: Record<string, number>; streak: number; known: number; studied: number; days: Record<string, number> }
export async function progress(s: Settings): Promise<Progress> {
  const [v, g, p6, p7, ex, cards, at, wrong, done, time, exams] = await Promise.all([getVocab(), getGrammar(), getP6(), getP7(), getExams(), db.cards.where('id').startsWith('w:').toArray(), db.attempts.toArray(), db.wrong.toArray(), db.done.toArray(), db.time.toArray(), db.exams.toArray()]);
  const t0 = startOfDay(), now = Date.now(), dk = dayKey(), at0 = at.filter(a => a.at >= t0), sets = new Set(at.map(a => a.qid.split('#')[0])), set0 = (p: (n: number) => boolean) => new Set(at0.filter(a => p(a.part)).map(a => a.qid.split('#')[0])).size;
  const inGoal = v.filter(w => !w.lo && (s.goal >= 800 || w.lv <= (s.goal >= 650 ? 3 : 2))), have = new Set(cards.map(c => c.id.slice(2))), words = inGoal.length;
  const days: Record<string, number> = {}; for (const r of time) days[r.day] = (days[r.day] ?? 0) + r.sec; let streak = 0; for (let d = t0; ; d -= 86400000) { if ((days[dayKey(d + 3600000)] ?? 0) >= 60) streak++; else if (d !== t0) break; }
  const dg = done.filter(d => d.key.startsWith('g:')), left = { words: inGoal.filter(w => !have.has(w.w)).length, units: g.length - dg.length, p5: 0, p6: p6.filter(x => !x.ex && !sets.has(x.id)).length, p7: p7.filter(x => !x.ex && !sets.has(x.id)).length, lc: 0, exams: ex.length - new Set(exams.map(e => e.exam.split('-')[0])).size, due: cards.filter(c => c.due <= now).length, wrong: wrong.filter(w => !w.done && w.due <= now).length };
  const newW = cards.filter(c => !c.known && (c.first ?? 0) >= t0).length, revW = cards.filter(c => c.last >= t0 && (c.first ?? 0) < t0).length;
  return { remain: left, total: { words, units: g.length, p5: 0, p6: p6.filter(x => !x.ex).length, p7: p7.filter(x => !x.ex).length, lc: 0, exams: ex.length, due: 0, wrong: 0 }, streak, known: cards.filter(c => c.known).length, studied: days[dk] ?? 0, days,
    today: { due: revW, words: newW, grammar: dg.filter(d => d.day === dk).length, p5: at0.filter(a => a.part === 5 && a.mode !== 'review').length, p6: set0(n => n === 6), p7: set0(n => n === 7), lc: at0.filter(a => a.part >= 1 && a.part <= 4 && a.mode !== 'review').length, wrong: at0.filter(a => a.mode === 'review').length, exam: exams.filter(e => e.at >= t0 && e.exam.endsWith('full')).length } };
}
