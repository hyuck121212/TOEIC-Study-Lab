import { shuffle, short } from './content';
import { POS } from './labels';
import type { Word } from './types';
export type Mode = 'card' | 'en2ko' | 'ko2en' | 'spell' | 'blank' | 'listen' | 'pos' | 'syn' | 'colloc' | 'speak' | 'mix';
export const MODES: [Mode, string, string][] = [['card', '플래시카드', '뜻을 떠올리고 기억 정도를 고릅니다'], ['en2ko', '뜻 맞히기', '영어를 보고 한국어 뜻 고르기'], ['ko2en', '영어 맞히기', '한국어를 보고 영어 고르기'], ['spell', '철자 쓰기', '뜻과 발음을 듣고 직접 입력'], ['blank', '예문 빈칸', '문장에 알맞은 단어 고르기'], ['listen', '듣고 맞히기', '발음만 듣고 뜻 고르기'], ['pos', '품사 구별', '어미와 뜻으로 품사 고르기'], ['syn', '유의어·반의어', '비슷하거나 반대인 말 고르기'], ['colloc', '숙어 완성', '연어의 빈칸 채우기'], ['speak', '따라 읽기', '듣고 따라 말하며 녹음'], ['mix', '랜덤 시험', '여러 유형을 섞어 풀기']];
export interface VQ { mode: Exclude<Mode, 'mix' | 'card' | 'speak'>; w: Word; prompt: string; sub?: string; opts: string[]; a: number; answer: string; form?: string }
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function findForm(w: Word, en: string) { for (const f of [w.w, ...w.f].sort((a, b) => b.length - a.length)) { const m = en.match(new RegExp(`(?<![A-Za-z])${esc(f)}(?![A-Za-z])`, 'i')); if (m) return m[0]; } }
const koSet = (w: Word) => new Set(w.m.flatMap(m => m[1].split(/[;,]/)).map(s => s.replace(/\(.*?\)/g, '').trim()).filter(Boolean));
/** 뜻이 겹치거나 유의어인 낱말은 오답으로 쓰지 않는다(복수 정답 방지). */
export function clash(a: Word, b: Word) { if (a.w === b.w || a.syn?.includes(b.w) || b.syn?.includes(a.w) || a.fam?.some(f => f[0] === b.w)) return true; const A = koSet(a); for (const k of koSet(b)) { if (A.has(k)) return true; for (const x of A) if (x.length > 1 && k.length > 1 && (x.includes(k) || k.includes(x))) return true; } return false; }
export function distract(w: Word, all: Word[], n = 3): Word[] {
  const pos = w.m[0][0], pool = shuffle(all.filter(x => x.m[0][0] === pos && Math.abs(x.lv - w.lv) <= 1)), out: Word[] = [];
  for (const x of [...pool, ...shuffle(all)]) { if (out.length >= n) break; if (!clash(w, x) && !out.some(o => o.w === x.w || clash(o, x))) out.push(x); } return out;
}
const mk = (o: Omit<VQ, 'opts' | 'a'>, wrong: string[]): VQ => { const opts = shuffle([o.answer, ...wrong]); return { ...o, opts, a: opts.indexOf(o.answer) }; };
export function makeQ(mode: Mode, w: Word, all: Word[]): VQ {
  const can: VQ['mode'][] = ['en2ko', 'ko2en', 'spell', 'blank', 'listen']; if (w.m.length === 1 && 'n v adj adv'.split(' ').includes(w.m[0][0])) can.push('pos'); if (w.syn?.length || w.ant?.length) can.push('syn'); if (w.co.some(c => findForm(w, c[0]))) can.push('colloc');
  let m = mode as VQ['mode']; if (mode === 'mix' || !can.includes(m)) m = mode === 'mix' ? shuffle(can)[0] : 'en2ko';
  const d = distract(w, all), ko = (x: Word) => x.m.slice(0, 2).map(y => y[1].split(';')[0]).join(' / ');
  if (m === 'ko2en') return mk({ mode: m, w, prompt: ko(w), sub: w.m.map(x => POS[x[0]]).join('·'), answer: w.w }, d.map(x => x.w));
  if (m === 'spell') return { mode: m, w, prompt: ko(w), sub: `${w.w[0]}${'·'.repeat(w.w.length - 1)} (${w.w.length}글자)`, opts: [], a: 0, answer: w.w };
  if (m === 'blank') { const ex = w.ex[0], f = findForm(w, ex[0]); if (f) { const k = w.f.indexOf(f.toLowerCase()); const wr = d.map(x => (k >= 0 && x.f[k]) || x.w); if (!wr.some(x => x.toLowerCase() === f.toLowerCase())) return mk({ mode: m, w, prompt: ex[0].replace(f, '____'), sub: ex[1], answer: f.toLowerCase(), form: f }, wr); } m = 'ko2en'; return mk({ mode: m, w, prompt: ko(w), answer: w.w }, d.map(x => x.w)); }
  if (m === 'pos') return { mode: m, w, prompt: w.w, sub: '이 단어의 품사는?', opts: ['명사', '동사', '형용사', '부사'], a: ['n', 'v', 'adj', 'adv'].indexOf(w.m[0][0]), answer: POS[w.m[0][0]] };
  if (m === 'syn') { const anti = !w.syn?.length || (!!w.ant?.length && Math.random() < 0.5), ans = (anti ? w.ant : w.syn)![0]; const bad = new Set([...(w.syn ?? []), ...(w.ant ?? [])]); return mk({ mode: m, w, prompt: w.w, sub: anti ? '뜻이 반대인 말은?' : '뜻이 비슷한 말은?', answer: ans }, distract(w, all.filter(x => !bad.has(x.w) && x.w !== ans)).map(x => x.w)); }
  if (m === 'colloc') { const c = w.co.find(c => findForm(w, c[0]))!, f = findForm(w, c[0])!; return mk({ mode: m, w, prompt: c[0].replace(f, '____'), sub: c[1], answer: f }, d.map(x => x.w)); }
  return mk({ mode: m, w, prompt: w.w, sub: m === 'listen' ? '들리는 단어의 뜻은?' : undefined, answer: ko(w) }, d.map(ko));
}
export { short };
