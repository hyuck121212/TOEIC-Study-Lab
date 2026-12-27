import { createContext, Fragment, useContext, useEffect, useState, type ReactNode } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { getDict, lookup } from '../lib/content';
import { db } from '../lib/db';
import { useSettings } from '../lib/hooks';
import { KIND, POS } from '../lib/labels';
import { sayWord } from '../lib/speech';
import type { Doc, PSet, Word } from '../lib/types';
import { Fav, Icon } from './ui';

const Ctx = createContext<(raw: string, hints?: string[]) => void>(() => {});
/** 지문에서 누른 단어의 뜻·발음·예문을 보여 주고 단어장에 담는 창 */
export function WordProvider({ children }: { children: ReactNode }) {
  const [v, set] = useState<{ raw: string; w?: Word; hint?: string } | null>(null); const s = useSettings();
  const open = async (raw: string, hints?: string[]) => {
    const clean = raw.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, ''); if (!clean) return;
    const w = lookup(await getDict(), clean); const hint = hints?.find(h => h.toLowerCase().split('=')[0].split(/\s+/).some(t => t.length > 3 && clean.toLowerCase().startsWith(t.slice(0, Math.max(4, t.length - 2)))));
    set({ raw: clean, w, hint });
  };
  const { pathname } = useLocation(); useEffect(() => set(null), [pathname]);
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === 'Escape' && set(null); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, []);
  return <Ctx.Provider value={open}>{children}{v && <aside className="wordpop" role="dialog" aria-label={`${v.raw} 뜻`}>
    <button className="ib x" aria-label="닫기" onClick={() => set(null)}><Icon n="close" /></button>
    <div className="row"><strong className="en big">{v.w?.w ?? v.raw}</strong><button className="ib" aria-label="발음 듣기" onClick={() => sayWord(v.w?.w ?? v.raw, s.accent)}><Icon n="sound" /></button>{v.w && <Fav k={'w:' + v.w.w} label="단어장에 저장" />}</div>
    {v.w ? <><p className="ipa">/{v.w.ipa}/</p>{v.w.m.map((m, i) => <p key={i}><span className="pos">{POS[m[0]]}</span> {m[1]}</p>)}<p className="en ex">{v.w.ex[0][0]}</p><p className="muted sm">{v.w.ex[0][1]}</p><div className="row"><AddToBook w={v.w.w} /><Link className="link" to={`/vocab/w/${encodeURIComponent(v.w.w)}`} onClick={() => set(null)}>자세히 보기</Link></div></>
      : <p className="muted">이 단어는 단어장에 없습니다. 고유명사이거나 드문 낱말일 수 있습니다.</p>}
    {v.hint && <p className="hint"><b>이 지문에서</b> {v.hint.replace('=', ': ')}</p>}
  </aside>}</Ctx.Provider>;
}
export const useWord = () => useContext(Ctx);
export function AddToBook({ w }: { w: string }) {
  const books = useLiveQuery(() => db.books.toArray()) ?? []; const [msg, setMsg] = useState('');
  const add = async (id: number) => { const b = await db.books.get(id); if (b && !b.words.includes(w)) await db.books.update(id, { words: [...b.words, w] }); setMsg(`${b?.name}에 담았습니다.`); setTimeout(() => setMsg(''), 1800); };
  return msg ? <span className="muted sm">{msg}</span> : <select aria-label="나만의 단어장에 담기" value="" onChange={async e => { const v = e.target.value; if (v === 'new') { const name = prompt('새 단어장 이름')?.trim(); if (name) { const id = await db.books.add({ name, words: [w], at: Date.now() }); setMsg(`${name}에 담았습니다.`); void id; } } else if (v) add(+v); }}><option value="">단어장에 담기</option>{books.map(b => <option key={b.id} value={b.id}>{b.name}{b.words.includes(w) ? ' (담음)' : ''}</option>)}<option value="new">새 단어장 만들기</option></select>;
}
export function En({ t, hints, blanks, on }: { t: string; hints?: string[]; blanks?: (n: number) => ReactNode; on?: string }) {
  const open = useWord();
  return <span lang="en" className="en">{t.split(/(\[\[\d\]\]|\[\d\]|____)/).map((p, i) => {
    if (/^\[\[\d\]\]$/.test(p)) return <Fragment key={i}>{blanks ? blanks(+p[2]) : <b className="blank">{p[2]}</b>}</Fragment>;
    if (/^\[\d\]$/.test(p)) return <b key={i} className="mark">{p}</b>;
    if (p === '____') return <span key={i} className="blank">{on ?? '      '}</span>;
    return p.split(/([A-Za-z][A-Za-z’'-]*)/).map((w, j) => j % 2 ? <span key={i + '-' + j} className="tok" onClick={() => open(w, hints)}>{w}</span> : <Fragment key={i + '-' + j}>{w}</Fragment>);
  })}</span>;
}
type Ev = Set<string>;
function Body({ d, i, ko, ev, hints, blanks }: { d: { kind?: string; head?: [string, string][]; s?: string[][]; table?: Doc['table'] }; i: number; ko: boolean; ev: Ev; hints?: string[]; blanks?: (n: number) => ReactNode }) {
  const paras: { x: string[]; k: number }[][] = [[]]; (d.s ?? []).forEach((x, k) => x[0] === '¶' ? paras.push([]) : paras.at(-1)!.push({ x, k }));
  const chat = d.kind === 'chat';
  return <article className={'doc k-' + d.kind}><div className="doc-k">{KIND[d.kind ?? ''] ?? '지문'}</div>
    {d.head?.length ? <dl>{d.head.map(([k, v], n) => <div key={n}><dt>{k}</dt><dd><En t={v} /></dd></div>)}</dl> : null}
    {paras.filter(p => p.length).map((p, n) => <div key={n} className="para">{p.map(({ x, k }) => { const hit = ev.has(`${i},${k}`); return <span key={k} className={(chat ? 'msg ' : '') + (ko ? 'pair' : '')}>{x[2] && <b className="who">{x[2]}</b>}<span className={hit ? 'hl' : ''}><En t={x[0]} hints={hints} blanks={blanks} /></span>{ko ? <span className="ko" lang="ko">{x[1]}</span> : ' '}</span>; })}</div>)}
    {d.table && <Table t={d.table} ev={ev} i={i} />}
  </article>;
}
export const Table = ({ t, ev, i = 0 }: { t: { cols: string[]; rows: string[][] }; ev?: Ev; i?: number }) => <div className="tw"><table><thead><tr>{t.cols.map((c, n) => <th key={n}><En t={c} /></th>)}</tr></thead><tbody>{t.rows.map((r, n) => <tr key={n} className={ev?.has(`${i},r${n}`) ? 'hl' : ''}>{r.map((c, m) => <td key={m}><En t={c} /></td>)}</tr>)}</tbody></table></div>;
export function Passage({ set, ko, ev, blanks }: { set: PSet; ko: boolean; ev: Ev; blanks?: (n: number) => ReactNode }) {
  const docs = set.docs ?? [{ kind: set.kind!, head: set.head, s: set.s! }];
  return <div className="docs">{docs.map((d, i) => <Body key={i} d={d as any} i={i} ko={ko} ev={ev} hints={set.w} blanks={blanks} />)}</div>;
}
