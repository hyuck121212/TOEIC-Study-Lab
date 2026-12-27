import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Rating } from 'ts-fsrs';
import { schedule, DEFAULTS, dayKey } from '../src/lib/db';
import { calendar, daysLeft, pace, todayTasks, wordTarget } from '../src/lib/plan';
import { pickAdaptive, rankNew, skills } from '../src/lib/recommend';
import { clash, distract, findForm, makeQ, MODES } from '../src/lib/vocabquiz';
import { slug } from '../src/lib/content';
const rd = (n: string) => JSON.parse(readFileSync(`public/data/${n}.json`, 'utf8')), V = rd('vocab'), T0 = new Date('2027-01-04T09:00:00');
describe('간격 반복', () => {
  it('기억한 단어는 간격이 늘고 잊은 단어는 먼저 나온다', () => { let c = schedule(undefined, Rating.Good, T0), t = T0; const gaps: number[] = []; for (let i = 0; i < 5; i++) { t = c.due; const n = schedule(c, Rating.Good, t); gaps.push(+n.due - +t); c = n; } expect(gaps.at(-1)!).toBeGreaterThan(gaps[0]); const f = schedule(c, Rating.Again, c.due); expect(+f.due - +c.due).toBeLessThan(864e5); });
  it('목표 기억률이 높으면 더 자주 복습한다', () => { const base = schedule(schedule(undefined, Rating.Easy, T0), Rating.Good, new Date(+T0 + 9 * 864e5)); const a = schedule(base, Rating.Good, base.due, 0.85), b = schedule(base, Rating.Good, base.due, 0.95); expect(+b.due).toBeLessThan(+a.due); });
});
describe('학습 계획', () => {
  const R = { words: 5000, units: 60, p5: 300, p6: 28, p7: 24, lc: 90, exams: 3, due: 0, wrong: 0 }, now = +T0;
  it('시험일까지 남은 날을 센다', () => { expect(daysLeft({ ...DEFAULTS, date: '2027-01-18' }, now)).toBe(14); });
  it('밀리면 하루 분량이 늘어난다', () => { const s = { ...DEFAULTS, period: 30, planStart: '2027-01-04' }; expect(pace(s, 60, 60, now + 15 * 864e5).perDay).toBeGreaterThan(pace(s, 60, 60, now).perDay); });
  it('하루 분량으로 볼 수 있는 만큼만 단어 목표로 잡아 첫날부터 밀리지 않는다', () => { const s = { ...DEFAULTS, period: 30, daily: 30, planStart: '2027-01-04' }; expect(wordTarget(s, 5000, 0)).toBe(900); expect(wordTarget(s, 5000, 200)).toBe(1100); expect(wordTarget(s, 500, 0)).toBe(500); });
  it('공부 시간이 길수록 오늘 할 일이 많고, 복습할 단어가 있으면 넣는다', () => { const f = (m: number, due = 0) => todayTasks({ ...DEFAULTS, minutes: m, planStart: '2027-01-04' }, { ...R, due }, now), sum = (l: any[]) => l.reduce((n, t) => n + t.min, 0); expect(sum(f(120))).toBeGreaterThan(sum(f(30))); expect(f(60, 40).some(t => t.key === 'due')).toBe(true); });
  it.each([7, 14, 30, 60, 90, 45])('%i일 달력을 만든다', n => { expect(calendar({ ...DEFAULTS, period: n, planStart: '2027-01-04' }, now)).toHaveLength(n); });
});
describe('추천', () => {
  const at = (t: string, ok: 0 | 1, i: number): any => ({ qid: t + i, part: 5, type: t, ok, sure: 1, ms: 20000, at: Date.now() - i * 1000, mode: 'study', pick: 0 }), L = [...Array.from({ length: 12 }, (_, i) => at('prep', i % 4 ? 0 : 1, i)), ...Array.from({ length: 12 }, (_, i) => at('noun', 1, i))];
  it('많이 틀린 유형을 약점으로 본다', () => { const s = skills(L), p = (t: string) => s.find(x => x.type === t)!.p; expect(p('prep')).toBeLessThan(p('noun')); });
  it('약한 유형을 더 많이 낸다', () => { const pool = Array.from({ length: 200 }, (_, i) => ({ id: 'q' + i, t: i % 2 ? 'prep' : 'noun', lv: 2 })); let a = 0, b = 0; for (let i = 0; i < 20; i++) for (const q of pickAdaptive(pool, L, 5, 10)) q.t === 'prep' ? a++ : b++; expect(a).toBeGreaterThan(b); expect(a + b).toBe(200); });
});
describe('단어 퀴즈', () => {
  it('모든 단어가 오류 없이 문제를 만들고 보기가 겹치지 않는다', () => { const bad: string[] = []; const M = MODES.map(m => m[0]).filter(m => m !== 'card' && m !== 'speak'); V.forEach((w: any, i: number) => { const m = M[i % M.length], q = makeQ(m, w, V); if (q.mode !== 'spell' && (new Set(q.opts).size !== 4 || q.a < 0 || q.a > 3 || (q.mode !== 'pos' && q.opts[q.a] !== q.answer))) bad.push(`${w.w}:${q.mode}:${q.opts}`); }); expect(bad).toEqual([]); }, 60000);
  it('오답에 뜻이 겹치는 단어를 쓰지 않는다', () => { for (let i = 0; i < V.length; i += 23) for (const d of distract(V[i], V)) expect(clash(V[i], d)).toBe(false); }, 60000);
  it('첫 예문에 표제어가 들어 있다', () => { const miss = V.filter((w: any) => !findForm(w, w.ex[0][0])).map((w: any) => w.w); expect(miss).toEqual([]); });
});
describe('콘텐츠 자료', () => {
  const p5 = rd('p5'), p6 = rd('p6'), p7 = rd('p7'), lc = rd('lc'), ex = rd('exams'), g = rd('grammar');
  const all = [...p5, ...g.flatMap((u: any) => u.qs), ...[...p6, ...p7, ...lc.filter((x: any) => x.qs)].flatMap((s: any) => s.qs), ...lc.filter((x: any) => !x.qs)];
  it('모든 문항에 정답과 선택지별 해설이 있다', () => { for (const q of all) { expect(q.c[q.a], q.id).toBeTruthy(); expect(q.why, q.id).toBeTruthy(); q.c.forEach((_: any, i: number) => i !== q.a && expect(q.x[i], q.id + i).toBeTruthy()); } });
  it('문항 id가 겹치지 않는다', () => { expect(new Set(all.map(q => q.id)).size).toBe(all.length); });
  it('모의고사 4회가 공식 문항 수와 같고 서로 겹치지 않는다', () => { const by = new Map([...p6, ...p7, ...lc].map((x: any) => [x.id, x])), n = (l: string[]) => l.reduce((s, i) => s + (by.get(i)?.qs?.length ?? 1), 0), seen: string[] = []; expect(ex).toHaveLength(4); for (const e of ex) { expect([1, 2, 3, 4, 5, 6, 7].map(k => n(e['p' + k]))).toEqual([6, 25, 39, 30, 30, 16, 54]); for (let k = 1; k < 8; k++) seen.push(...e['p' + k]); } expect(new Set(seen).size).toBe(seen.length); });
  it('업무와 거리가 먼 단어는 새 단어에서 맨 끝에 나온다', () => { const lv = [3, 2, 4, 1], r = [...V].sort((a: any, b: any) => rankNew(a, lv) - rankNew(b, lv)); expect(r.slice(0, 5000).some((w: any) => w.lo)).toBe(false); expect(r.slice(0, 300).every((w: any) => w.d)).toBe(true); });
  it('사진과 음성 파일이 있다', () => { for (const x of lc) if (x.img) expect(existsSync('public/' + x.img)).toBe(true); const miss = V.filter((w: any) => !existsSync(`public/audio/w/${slug(w.w)}.mp3`)); expect(miss.map((w: any) => w.w)).toEqual([]); });
  it('날짜 키는 지역 시간 기준이다', () => { expect(dayKey(new Date(2027, 0, 5, 0, 10))).toBe('2027-01-05'); });
});
