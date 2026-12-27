import Dexie, { type Table } from 'dexie';
import { createEmptyCard, fsrs, Rating, type Card, type Grade } from 'ts-fsrs';
export interface CardRow { id: string; due: number; card: Card; n: number; ok: number; last: number; first?: number; known?: 1 }
export interface Attempt { id?: number; qid: string; part: number; type: string; g?: string; ok: 0 | 1; sure: 0 | 1; ms: number; at: number; mode: 'study' | 'exam' | 'review'; pick: number }
export interface Wrong { qid: string; part: number; type: string; g?: string; n: number; pick: number; at: number; due: number; step: number; kind: 'wrong' | 'guess'; done: 0 | 1 }
export interface TimeRow { key: string; day: string; area: string; sec: number }
export interface ExamRow { id?: number; exam: string; title: string; at: number; sec: number; ans: Record<string, number>; ms: Record<string, number>; score: Record<string, [number, number]> }
export interface Settings { cur: number; lc: number; rc: number; goal: number; date: string; minutes: number; weak: string[]; period: number; planStart: string; daily: number; retention: number; accent: string; rate: number; sound: boolean; theme: string; size: number; remind: string; setup: boolean; showIpa: boolean }
export const DEFAULTS: Settings = { cur: 0, lc: 0, rc: 0, goal: 900, date: '', minutes: 60, weak: [], period: 60, planStart: '', daily: 30, retention: 0.9, accent: 'en-US', rate: 0.95, sound: true, theme: '', size: 16, remind: '', setup: false, showIpa: true };
class DB extends Dexie {
  cards!: Table<CardRow, string>; attempts!: Table<Attempt, number>; wrong!: Table<Wrong, string>; favs!: Table<{ key: string; at: number }, string>; notes!: Table<{ key: string; text: string; at: number }, string>;
  books!: Table<{ id?: number; name: string; words: string[]; at: number }, number>; time!: Table<TimeRow, string>; exams!: Table<ExamRow, number>; kv!: Table<{ k: string; v: any }, string>; reports!: Table<{ id?: number; key: string; text: string; at: number }, number>; done!: Table<{ key: string; day: string; at: number }, string>;
  constructor() { super('toeic-study-lab'); this.version(1).stores({ cards: 'id,due,last', attempts: '++id,qid,part,type,at,[part+type]', wrong: 'qid,due,part,done', favs: 'key,at', notes: 'key,at', books: '++id,name', time: 'key,day,area', exams: '++id,at', kv: 'k', reports: '++id,at', done: 'key,day' }); }
}
export const db = new DB();
export const TABLES = ['cards', 'attempts', 'wrong', 'favs', 'notes', 'books', 'time', 'exams', 'kv', 'reports', 'done'] as const;
export const DAY = 86400000;
export const dayKey = (t: number | Date = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const startOfDay = (t = Date.now()) => new Date(t).setHours(0, 0, 0, 0);
export async function loadSettings(): Promise<Settings> { return { ...DEFAULTS, ...((await db.kv.get('settings'))?.v ?? {}) }; }
export async function saveSettings(p: Partial<Settings>) { const s = { ...(await loadSettings()), ...p }; await db.kv.put({ k: 'settings', v: s }); return s; }

/** 단어 간격 반복: FSRS-6 (ts-fsrs). 카드 id는 w:단어, c:문법카드, pp:패러프레이징 */
export const GRADE = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good, easy: Rating.Easy } as const;
export function schedule(card: Card | undefined, grade: Grade, now: Date, retention = 0.9): Card { return fsrs({ request_retention: retention, enable_fuzz: true }).next(card ?? createEmptyCard(now), now, grade).card; }
export async function gradeCard(id: string, grade: Grade, retention = 0.9, now = new Date()) {
  const row = await db.cards.get(id); const card = schedule(row?.card, grade, now, retention);
  const next: CardRow = { id, card, due: +new Date(card.due), n: (row?.n ?? 0) + 1, ok: (row?.ok ?? 0) + (grade > 1 ? 1 : 0), last: +now, first: row?.first ?? +now };
  await db.cards.put(next); return next;
}
/** 이미 아는 단어로 확인된 카드: 한 달쯤 뒤에 한 번만 다시 묻는다. 그날 외운 새 단어로는 세지 않는다. */
export async function markKnown(ids: string[], now = new Date()) {
  await db.cards.bulkPut(ids.map((id, i) => { const c = schedule(undefined, GRADE.easy, now), days = 25 + (i * 7) % 20, due = new Date(+now + days * DAY); return { id, card: { ...c, stability: 30, scheduled_days: days, due }, due: +due, n: 1, ok: 1, last: +now, first: +now, known: 1 as const }; }));
}
export const isMastered = (c?: CardRow) => !!c && c.card.stability >= 21;
export function until(due: number, now = Date.now()) { const m = Math.max(1, Math.round((due - now) / 60000)); return m < 60 ? `${m}분` : m < 1440 ? `${Math.round(m / 60)}시간` : `${Math.round(m / 1440)}일`; }

const STEPS = [1, 3, 7, 16, 35];
/** 풀이 결과 기록 + 오답노트 갱신. 맞혔더라도 확신이 없었으면(sure=0) '찍은 문제'로 남긴다. */
export async function record(a: Omit<Attempt, 'id' | 'at'>) {
  const at = Date.now(); await db.attempts.add({ ...a, at }); const w = await db.wrong.get(a.qid);
  if (!a.ok || !a.sure) await db.wrong.put({ qid: a.qid, part: a.part, type: a.type, g: a.g, n: (w?.n ?? 0) + (a.ok ? 0 : 1), pick: a.pick, at, due: startOfDay() + DAY, step: 0, kind: a.ok ? (w?.kind ?? 'guess') : 'wrong', done: 0 });
  else if (w && !w.done) { const step = w.step + 1; await db.wrong.put({ ...w, step, due: startOfDay() + DAY * (STEPS[step] ?? 60), done: step >= 3 ? 1 : 0 }); }
}
export async function toggleFav(key: string) { (await db.favs.get(key)) ? await db.favs.delete(key) : await db.favs.put({ key, at: Date.now() }); }
export async function addTime(area: string, sec: number) { const day = dayKey(), key = `${day}|${area}`; await db.transaction('rw', db.time, async () => { const r = await db.time.get(key); await db.time.put({ key, day, area, sec: (r?.sec ?? 0) + sec }); }); }
export async function exportAll() { const o: any = { app: 'toeic-study-lab', version: 1, at: new Date().toISOString() }; for (const t of TABLES) o[t] = await (db as any)[t].toArray(); return o; }
export async function importAll(o: any) {
  if (o?.app !== 'toeic-study-lab') throw new Error('TOEIC Study Lab 백업 파일이 아닙니다.');
  await db.transaction('rw', TABLES.map(t => (db as any)[t]), async () => { for (const t of TABLES) if (Array.isArray(o[t])) { await (db as any)[t].clear(); await (db as any)[t].bulkPut(o[t]); } });
}
