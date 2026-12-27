import type { Attempt } from './db';
import { DAY } from './db';
import type { Word } from './types';
export interface Skill { part: number; type: string; n: number; ok: number; p: number; avg: number; weak: number; streak: number }
/** 파트별 문항 비중(실제 시험 200문항 기준). 많이 나오는 파트의 약점을 먼저 다룬다. */
export const SHARE: Record<number, number> = { 0: 0.12, 1: 0.03, 2: 0.125, 3: 0.195, 4: 0.15, 5: 0.15, 6: 0.08, 7: 0.27 };
/** 문항당 권장 시간(초) */
export const PACE: Record<number, number> = { 0: 30, 1: 15, 2: 12, 3: 25, 4: 25, 5: 22, 6: 35, 7: 60 };
/**
 * 유형별 숙련도 추정. 최근 풀이일수록 크게 반영하고(반감기 14일), 풀이 수가 적을 때는 평균(0.65) 쪽으로 당긴다.
 * 찍어서 맞힌 문제는 절반만 맞힌 것으로 친다.
 */
export function skills(at: Attempt[], now = Date.now()): Skill[] {
  const m = new Map<string, Attempt[]>();
  for (const a of at) { const k = `${a.part}|${a.type}`; (m.get(k) ?? m.set(k, []).get(k)!).push(a); }
  return [...m].map(([k, l]) => {
    let w = 0, s = 0; for (const a of l) { const x = 0.5 ** ((now - a.at) / DAY / 14); w += x; s += x * (a.ok ? (a.sure ? 1 : 0.5) : 0); }
    const p = (s + 2 * 0.65) / (w + 2), [part, type] = k.split('|'), n = l.length; let streak = 0;
    for (const a of [...l].sort((a, b) => b.at - a.at)) { if (a.ok) break; streak++; }
    return { part: +part, type, n, ok: l.filter(a => a.ok).length, p, avg: l.reduce((t, a) => t + a.ms, 0) / n / 1000, streak, weak: (1 - p) * (0.5 + SHARE[+part] * 2) * Math.min(1, n / 4) };
  }).sort((a, b) => b.weak - a.weak);
}
/** 고칠 필요가 있는 유형: 추정 정답률 75% 미만이고 3문제 이상 푼 것 */
export const weakSkills = (at: Attempt[]) => skills(at).filter(s => s.n >= 3 && s.p < 0.75);
/** 약점 비율에 따라 유형을 뽑고, 안 푼 문제 → 예전에 틀린 문제 순으로 고른다. */
export function pickAdaptive<T extends { t: string; id: string; lv?: number }>(pool: T[], at: Attempt[], part: number, n: number): T[] {
  const sk = new Map(skills(at).filter(s => s.part === part).map(s => [s.type, s])), seen = new Map<string, Attempt>(); for (const a of at) seen.set(a.qid, a);
  const lvOf = (t: string) => { const p = sk.get(t)?.p ?? 0.65; return p < 0.6 ? 1.6 : p < 0.75 ? 2.4 : p < 0.88 ? 3 : 3.6; };
  const score = (q: T) => { const s = sk.get(q.t), l = seen.get(q.id); return (s ? 1 - s.p : 0.4) * 2 + (l ? (l.ok ? -2 : -0.4) : 0) - Math.abs((q.lv ?? 2) - lvOf(q.t)) * 0.25 + Math.random() * 0.7; };
  const r = pool.map(q => [score(q), q] as const).sort((a, b) => b[0] - a[0]).map(x => x[1]), out: T[] = [], cnt: Record<string, number> = {};
  for (const q of r) { if (out.length >= n) break; if ((cnt[q.t] ?? 0) >= Math.max(2, Math.ceil(n * 0.4))) continue; cnt[q.t] = (cnt[q.t] ?? 0) + 1; out.push(q); }
  for (const q of r) { if (out.length >= n) break; if (!out.includes(q)) out.push(q); } // 유형이 적어 상한에 걸리면 약한 순서대로 마저 채운다
  return out;
}
/** 같은 개념의 새 문제: 같은 유형·같은 문법 단원 → 같은 유형, 아직 안 푼 것 먼저 */
export function similar<T extends { t: string; id: string; g?: string; lv?: number }>(q: T, pool: T[], seen: Set<string>, n = 3): T[] {
  return pool.filter(x => x.id !== q.id && x.t === q.t).map(x => [(x.g && x.g === q.g ? 3 : 0) + (seen.has(x.id) ? -4 : 0) - Math.abs((x.lv ?? 2) - (q.lv ?? 2)) * 0.5, x] as const).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
}
/** 새 단어 순서: 심화 해설이 있는 단어, 목표에 맞는 난이도, 업무 주제가 먼저. 업무 지문과 거리가 먼 단어는 맨 끝. */
export const rankNew = (w: Pick<Word, 'lo' | 'lv' | 't' | 'd'>, lv: number[]) => (w.lo ? 40 : 0) + lv.indexOf(w.lv) * 2 + (w.t === 'general' ? 3 : 0) - (w.d ? 20 : 0);
