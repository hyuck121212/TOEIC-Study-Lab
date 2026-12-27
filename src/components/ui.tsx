import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, toggleFav } from '../lib/db';
const P: Record<string, string> = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', book: 'M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11', grammar: 'M4 6h16M4 12h10M4 18h13', p5: 'M4 8h5m6 0h5M4 16h16M10 10h4', p6: 'M6 3h12v18H6zM9 8h6M9 12h2m4 0h0M9 16h6', p7: 'M4 4h10v16H4zM17 7h3v13H9M7 8h4M7 12h4', lc: 'M4 14v-2a8 8 0 0116 0v2M4 14h3v6H5a1 1 0 01-1-1zM20 14h-3v6h2a1 1 0 001-1z', exam: 'M5 3h14v18H5zM9 8h0M9 12h0M9 16h0M12.5 8H16M12.5 12H16M12.5 16H16', swap: 'M4 8h14l-3-3M20 16H6l3 3', wrong: 'M6 6l12 12M18 6L6 18', review: 'M20 12a8 8 0 11-2.5-5.8M20 3v5h-5', stats: 'M5 20V11M12 20V4M19 20v-6', plan: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', gear: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1', search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5', star: 'M12 4l2.5 5.2 5.7.8-4.1 4 1 5.7L12 17l-5.1 2.7 1-5.7-4.1-4 5.7-.8z', sound: 'M4 9.5v5h4l5 4v-13l-5 4zM16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11', next: 'M9 5l7 7-7 7', back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l4.5 4.5L19 7.5', print: 'M7 9V4h10v5M7 17H4v-8h16v8h-3M7 14h10v6H7z', mic: 'M12 4a3 3 0 00-3 3v5a3 3 0 006 0V7a3 3 0 00-3-3zM6 11v1a6 6 0 0012 0v-1M12 18v3', more: 'M5 12h.01M12 12h.01M19 12h.01', play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', flag: 'M6 21V4h11l-2 4 2 4H6', note: 'M5 4h14v11l-5 5H5zM14 20v-5h5', clock: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2', repeat: 'M4 10V8a2 2 0 012-2h12l-3-3M20 14v2a2 2 0 01-2 2H6l3 3' };
export const Icon = ({ n, s = 20 }: { n: string; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n] ?? ''} /></svg>;
export const Page = ({ title, sub, right, children, wide }: { title: string; sub?: ReactNode; right?: ReactNode; children: ReactNode; wide?: boolean }) => <main className={'page' + (wide ? ' wide' : '')}><header className="page-h"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{right && <div className="row">{right}</div>}</header>{children}</main>;
export const Loading = ({ err }: { err?: string }) => <main className="page"><p className={err ? 'err' : 'muted'}>{err ? `${err} 인터넷 연결을 확인하고 새로고침해 주세요.` : '불러오는 중'}</p></main>;
export const Empty = ({ children, to, label }: { children: ReactNode; to?: string; label?: string }) => <div className="empty"><p>{children}</p>{to && <Link className="btn" to={to}>{label}</Link>}</div>;
export const Seg = <T extends string | number>({ v, set, opts, label }: { v: T; set: (v: T) => void; opts: readonly (readonly [T, string])[]; label: string }) => <div className="seg" role="group" aria-label={label}>{opts.map(([k, l]) => <button key={String(k)} aria-pressed={v === k} onClick={() => set(k)}>{l}</button>)}</div>;
export const Bar = ({ v, tone }: { v: number; tone?: string }) => <span className={'bar ' + (tone ?? '')}><i style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%` }} /></span>;
export const pct = (v: number) => `${Math.round(v * 100)}%`;
export const dur = (s: number) => { const m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : m ? `${m}분` : `${Math.round(s)}초`; };
export const clock = (s: number) => `${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(Math.floor(s) % 60).padStart(2, '0')}`;
export function Fav({ k, label = '즐겨찾기' }: { k: string; label?: string }) { const on = useLiveQuery(() => db.favs.get(k), [k]); return <button className={'ib' + (on ? ' on' : '')} aria-pressed={!!on} aria-label={label} title={label} onClick={e => { e.stopPropagation(); e.preventDefault(); toggleFav(k); }}><Icon n="star" /></button>; }
export function Note({ k }: { k: string }) {
  const n = useLiveQuery(() => db.notes.get(k).then(x => x ?? null), [k]); const [t, set] = useState<string | null>(null); const [open, setOpen] = useState(false);
  useEffect(() => { set(null); setOpen(false); }, [k]);
  const save = () => { if (t === null) return; t.trim() ? db.notes.put({ key: k, text: t, at: Date.now() }) : db.notes.delete(k); };
  return <div className="note">{open || n ? <><label htmlFor={'n' + k}>내 노트</label><textarea id={'n' + k} rows={2} value={t ?? n?.text ?? ''} placeholder="헷갈린 점이나 기억할 내용을 적어 두세요." onChange={e => set(e.target.value)} onBlur={save} /></> : <button className="link" onClick={() => setOpen(true)}><Icon n="note" s={16} /> 노트 쓰기</button>}</div>;
}
export function Report({ k }: { k: string }) {
  const [o, set] = useState(false); const [t, st] = useState(''); const [d, done] = useState(false);
  if (d) return <p className="muted sm">신고를 이 기기에 저장했습니다. 설정에서 모아 보고 전달할 수 있습니다.</p>;
  return o ? <form className="report" onSubmit={async e => { e.preventDefault(); if (!t.trim()) return; await db.reports.add({ key: k, text: t.trim(), at: Date.now() }); done(true); }}><label htmlFor={'r' + k}>어떤 점이 이상한가요?</label><textarea id={'r' + k} rows={2} value={t} onChange={e => st(e.target.value)} /><div className="row"><button className="btn sm">신고 저장</button><button type="button" className="link" onClick={() => set(false)}>취소</button></div></form> : <button className="link" onClick={() => set(true)}><Icon n="flag" s={16} /> 오류 신고</button>;
}
const ROLE: Record<string, string> = { S: '주어', V: '동사', O: '목적어', C: '보어', M: '수식어', J: '연결어' };
export function Structure({ st, hide }: { st: string; hide?: string }) {
  const seg = [...st.matchAll(/\[([SVOCMJ]) ([^\]]*)\]([^[]*)/g)];
  return <div className="struct" lang="en">{seg.map((m, i) => <span key={i} className={'r-' + m[1]}><b>{hide ? m[2].replace(hide, '____') : m[2]}{m[3].trim()}</b><small lang="ko">{ROLE[m[1]]}</small></span>)}</div>;
}
