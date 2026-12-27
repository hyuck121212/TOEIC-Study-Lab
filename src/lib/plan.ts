import type { Settings } from './db';
import { DAY, dayKey, startOfDay } from './db';
export interface Remain { words: number; units: number; p5: number; p6: number; p7: number; lc: number; exams: number; due: number; wrong: number }
export interface Task { key: string; area: string; title: string; n: number; unit: string; min: number; to: string }
export const COST = { due: 0.13, word: 0.55, unit: 14, p5: 0.7, p6: 6, p7: 7, lc: 1.2, wrong: 1.1, exam: 120 };
export const PERIODS = [7, 14, 30, 60, 90];
export function planEnd(s: Settings) { return s.date ? startOfDay(+new Date(s.date + 'T00:00')) : startOfDay(s.planStart ? +new Date(s.planStart + 'T00:00') : Date.now()) + s.period * DAY; }
export const daysLeft = (s: Settings, now = Date.now()) => Math.max(1, Math.round((planEnd(s) - startOfDay(now)) / DAY));
export type Phase = '기초 다지기' | '유형 훈련' | '실전 연습';
export function phaseOf(s: Settings, now = Date.now()): Phase { const total = Math.max(1, Math.round((planEnd(s) - (s.planStart ? +new Date(s.planStart + 'T00:00') : startOfDay(now))) / DAY)); const f = 1 - daysLeft(s, now) / total; return daysLeft(s, now) <= 5 || f > 0.75 ? '실전 연습' : f > 0.35 ? '유형 훈련' : '기초 다지기'; }
const W: Record<Phase, Record<string, number>> = {
  '기초 다지기': { words: 0.3, grammar: 0.24, p5: 0.14, p6: 0.05, p7: 0.12, lc: 0.15 },
  '유형 훈련': { words: 0.22, grammar: 0.13, p5: 0.18, p6: 0.1, p7: 0.2, lc: 0.17 },
  '실전 연습': { words: 0.17, grammar: 0.05, p5: 0.18, p6: 0.12, p7: 0.28, lc: 0.2 },
};
/**
 * 오늘 할 일. 고정 시간표가 아니라 '남은 분량 ÷ 남은 날'을 매일 다시 계산하므로, 하루를 빠지면 다음 날부터 저절로 재분배된다.
 * 복습(예정된 단어·오답)을 먼저 채우고, 남은 시간을 단계·약점 비중에 따라 나눈다.
 */
export function todayTasks(s: Settings, r: Remain, now = Date.now()): Task[] {
  const d = daysLeft(s, now), ph = phaseOf(s, now), out: Task[] = []; let m = s.minutes;
  const start = s.planStart ? +new Date(s.planStart + 'T00:00') : startOfDay(now), k = Math.round((startOfDay(now) - start) / DAY);
  if (r.exams && ph !== '기초 다지기' && k % 7 === 6 || r.exams && d === 3) out.push({ key: 'exam', area: 'exam', title: '모의고사', n: 1, unit: '회', min: COST.exam, to: '/exam' });
  const due = Math.min(r.due, Math.floor(m * 0.45 / COST.due)); if (due) { out.push({ key: 'due', area: 'words', title: '외운 단어 복습', n: due, unit: '개', min: due * COST.due, to: '/review?go=1' }); m -= due * COST.due; }
  const wr = Math.min(r.wrong, Math.floor(s.minutes * 0.15 / COST.wrong)); if (wr) { out.push({ key: 'wrong', area: 'wrong', title: '오답 다시 풀기', n: wr, unit: '문제', min: wr * COST.wrong, to: '/wrong?go=1' }); m -= wr * COST.wrong; }
  const w = { ...W[ph] }; for (const x of s.weak) if (w[x]) w[x] *= 1.6;
  if (s.lc && s.rc) w.lc *= s.lc < s.rc ? 1.3 : 0.85;
  if (!r.words) w.words = 0; if (!r.units) w.grammar = 0; if (!r.p6) w.p6 *= 0.4; if (!r.p7) w.p7 *= 0.6;
  const t = Object.values(w).reduce((a, b) => a + b, 0) || 1, b = (x: string) => Math.max(0, m) * w[x] / t;
  const words = Math.min(r.words, s.daily, Math.max(5, Math.floor(b('words') / COST.word))); if (words && w.words) out.push({ key: 'words', area: 'words', title: '새 단어 외우기', n: words, unit: '개', min: words * COST.word, to: `/vocab/study?new=1&n=${words}` });
  // 짧은 날에 문법·Part 6·7이 1개도 안 들어가면 이틀에 한 번으로 돌린다
  const cnt = (a: string, c: number, odd: number) => { const n = b(a) / c; return n >= 0.75 ? Math.round(n) : w[a] && k % 2 === odd ? 1 : 0; };
  const u = Math.min(r.units, cnt('grammar', COST.unit, 0)); if (u) out.push({ key: 'grammar', area: 'grammar', title: '문법 단원', n: u, unit: '단원', min: u * COST.unit, to: '/grammar?next=1' });
  const p5 = Math.max(5, Math.round(b('p5') / COST.p5 / 5) * 5); if (w.p5) out.push({ key: 'p5', area: 'p5', title: 'Part 5', n: p5, unit: '문제', min: p5 * COST.p5, to: `/p5/run?mode=adaptive&n=${p5}&day=1` });
  const p6 = cnt('p6', COST.p6, 1); if (p6) out.push({ key: 'p6', area: 'p6', title: 'Part 6', n: p6, unit: '세트', min: p6 * COST.p6, to: `/next/6?n=${p6}` });
  const p7 = cnt('p7', COST.p7, 0); if (p7) out.push({ key: 'p7', area: 'p7', title: 'Part 7', n: p7, unit: '세트', min: p7 * COST.p7, to: `/next/7?n=${p7}` });
  const lc = Math.max(4, Math.round(b('lc') / COST.lc)); if (w.lc) out.push({ key: 'lc', area: 'lc', title: 'LC 듣기', n: lc, unit: '문제', min: lc * COST.lc, to: `/lc/run?p=0&n=${lc}&day=1` });
  return out;
}
/** 하루 분량으로 시험까지 볼 수 있는 단어 수. 처음부터 불가능한 양을 목표로 잡아 '밀렸다'고 하지 않기 위함. */
export function wordTarget(s: Settings, total: number, known: number) { const st = s.planStart ? +new Date(s.planStart + 'T00:00') : startOfDay(); return Math.min(total, known + s.daily * Math.max(1, Math.round((planEnd(s) - st) / DAY))); }
/** 남은 날에 맞춘 하루 평균 분량과 뒤처짐 판단 */
export function pace(s: Settings, total: number, left: number, now = Date.now()) {
  const st = s.planStart ? +new Date(s.planStart + 'T00:00') : startOfDay(now), all = Math.max(1, (planEnd(s) - st) / DAY), el = Math.min(all, Math.max(0, (startOfDay(now) - st) / DAY));
  const should = total * el / all, did = total - left; return { perDay: Math.ceil(left / daysLeft(s, now)), lag: Math.max(0, Math.round(should - did)) };
}
export function calendar(s: Settings, now = Date.now()) { const n = Math.min(daysLeft(s, now), 120); return Array.from({ length: n }, (_, i) => { const t = startOfDay(now) + i * DAY + 3600000; return { t, day: dayKey(t), phase: phaseOf(s, t) }; }); }
