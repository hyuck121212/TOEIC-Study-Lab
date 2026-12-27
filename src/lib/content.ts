import type { Block, Exam, LcItem, PP, PSet, Q, Unit, Word } from './types';
const cache = new Map<string, Promise<any>>();
export function get<T>(name: string): Promise<T> {
  if (!cache.has(name)) cache.set(name, fetch(`data/${name}.json`).then(r => { if (!r.ok) throw new Error(`${name} 데이터를 불러오지 못했습니다.`); return r.json(); }).catch(e => { cache.delete(name); throw e; }));
  return cache.get(name)!;
}
export const getVocab = () => get<Word[]>('vocab'), getGrammar = () => get<Unit[]>('grammar'), getP5 = () => get<Q[]>('p5'), getP6 = () => get<PSet[]>('p6'), getP7 = () => get<PSet[]>('p7');
export const getLc = () => get<LcItem[]>('lc'), getPP = () => get<PP[]>('paraphrase'), getExams = () => get<Exam[]>('exams'), getTimes = () => get<Record<string, [number, number][]>>('lc_time'), getMeta = () => get<any>('meta');

let dict: Promise<Map<string, Word>> | null = null;
/** 활용형까지 포함한 사전. 지문에서 단어를 눌렀을 때 쓴다. */
export function getDict() {
  return dict ??= getVocab().then(v => {
    const m = new Map<string, Word>();
    for (const w of v) m.set(w.w.toLowerCase(), w);
    for (const w of v) for (const f of w.f) if (!m.has(f.toLowerCase())) m.set(f.toLowerCase(), w);
    return m;
  });
}
export function lookup(d: Map<string, Word>, raw: string): Word | undefined {
  const s = raw.toLowerCase().replace(/[’]/g, "'").replace(/'s$|s'$/, '');
  const tries = [s, s.replace(/ies$/, 'y'), s.replace(/es$/, ''), s.replace(/s$/, ''), s.replace(/ied$/, 'y'), s.replace(/ed$/, ''), s.replace(/d$/, ''), s.replace(/ing$/, ''), s.replace(/ing$/, 'e'), s.replace(/(.)\1(ed|ing)$/, '$1')];
  for (const t of tries) { const w = d.get(t); if (w) return w; }
}
export const block5 = (q: Q): Block => ({ id: q.id, part: q.id.startsWith('g') ? 0 : 5, qs: [q] });
export const block67 = (s: PSet): Block => ({ id: s.id, part: s.docs ? 7 : 6, set: s, qs: s.qs });
export const blockLc = (l: LcItem): Block => ({ id: l.id, part: l.part, lc: l, qs: l.qs ?? [l as unknown as Q] });
/** 문항 id 하나로 그 문항이 든 블록을 찾는다. */
export async function findBlocks(ids: string[]): Promise<Block[]> {
  const base = [...new Set(ids.map(i => i.split('#')[0]))], out: Block[] = [];
  const need = (p: string) => base.some(b => b.startsWith(p));
  const [p5, gr, p6, p7, lc] = await Promise.all([need('p5') ? getP5() : [], need('g') ? getGrammar() : [], need('p6') ? getP6() : [], need('p7') ? getP7() : [], ['p1', 'p2', 'p3', 'p4'].some(need) ? getLc() : []]);
  const all = new Map<string, Block>();
  p5.forEach(q => all.set(q.id, block5(q))); gr.forEach(u => u.qs.forEach(q => all.set(q.id, block5(q))));
  p6.forEach(s => all.set(s.id, block67(s))); p7.forEach(s => all.set(s.id, block67(s))); lc.forEach(l => all.set(l.id, blockLc(l)));
  for (const b of base) { const x = all.get(b); if (x) out.push(x); }
  return out;
}
export const shuffle = <T,>(a: T[]): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
/** 음성 파일 이름. con 같은 Windows 예약어는 파일 이름으로 쓸 수 없어 밑줄을 붙인다. */
export const slug = (w: string) => w.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^(con|prn|aux|nul|com\d|lpt\d)$/, '$1_');
export const gloss = (w: Word) => w.m.map(m => m[1]).join(', ');
export const short = (w: Word) => w.m[0]?.[1].split(/[;,]/)[0].trim() ?? '';
