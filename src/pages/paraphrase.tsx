import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getPP, getVocab, shuffle } from '../lib/content';
import { GRADE, gradeCard } from '../lib/db';
import { useLiveQuery } from 'dexie-react-hooks';
import { useLoad, useSettings, useStudyTime, useTitle } from '../lib/hooks';
import { chime } from '../lib/speech';
import type { PP } from '../lib/types';
import { Choices } from '../components/question';
import { En } from '../components/text';
import { Fav, Icon, Loading, Page, Seg } from '../components/ui';
const CAT: Record<string, string> = { verb: '동사', noun: '명사', adj: '형용사', adv: '부사', phrase: '구·숙어', sentence: '문장' };
type M = 'list' | 'match' | 'same' | 'swap' | 'poly';
export function PPPage() {
  useTitle('패러프레이징'); useStudyTime('pp'); const [v, err] = useLoad(getPP), [voc] = useLoad(getVocab), [p] = useSearchParams(), [m, setM] = useState<M>('list'), [cat, setCat] = useState(''), [q, setQ] = useState(p.get('q') ?? ''), [n, setN] = useState(30); if (!v) return <Loading err={err} />;
  const l = v.filter(x => (!cat || x.cat === cat) && (!q || [x.a, x.b, x.ko].some(t => t.toLowerCase().includes(q.toLowerCase())))), poly = (voc ?? []).filter(w => w.d?.mix || w.m.some(x => x[1].includes(';')) && w.lv > 1);
  return <Page title="패러프레이징" sub="지문의 표현과 선택지의 표현을 잇는 연습입니다. Part 7과 LC 정답은 대부분 다른 말로 바뀌어 있습니다." wide><Seg label="학습 방식" v={m} set={setM} opts={[['list', '표현 모음'], ['match', '짝 맞추기'], ['same', '같은 뜻 찾기'], ['swap', '바꿔 쓰기'], ['poly', '다의어·혼동 어휘']]} />
    {m !== 'poly' && <div className="chips"><button className="chip" aria-pressed={!cat} onClick={() => setCat('')}>전체 {v.length}</button>{Object.entries(CAT).map(([k, t]) => <button key={k} className="chip" aria-pressed={cat === k} onClick={() => setCat(k)}>{t}</button>)}</div>}
    {m === 'list' && <><label className="search card"><Icon n="search" s={18} /><input type="search" value={q} placeholder="표현 검색" onChange={e => setQ(e.target.value)} /></label><ul className="ppl">{l.slice(0, n).map(x => <li key={x.id} className="card"><details><summary><b className="en">{x.a}</b><span aria-label="바꿔 쓰기">↔</span><b className="en">{x.b}</b><span className="muted">{x.ko}</span><Fav k={'pp:' + x.id} /></summary><div className="two"><p><En t={x.ea} /></p><p><En t={x.eb} /></p></div><p className="ko">{x.eko}</p><p><b>쓰임의 차이</b> {x.note}</p>{x.no && <p className="tip"><b>바꿀 수 없는 경우</b> {x.no}</p>}</details></li>)}</ul>{l.length > n && <button className="btn ghost full" onClick={() => setN(n + 60)}>더 보기</button>}</>}
    {m === 'match' && <Match key={cat} l={l} />}{(m === 'same' || m === 'swap') && <Pick key={m + cat} l={l} all={v} m={m} />}
    {m === 'poly' && <ul className="ppl">{poly.slice(0, n).map(w => <li key={w.w} className="card"><details><summary><b className="en">{w.w}</b><span className="muted">{w.m.map(x => x[1]).join(' / ')}</span></summary>{w.ex.slice(0, 3).map((e, i) => <div key={i}><p><En t={e[0]} /></p><p className="ko">{e[1]}</p></div>)}{w.d?.note && <p><b>의미 차이</b> {w.d.note}</p>}{w.d?.mix?.map((c, i) => <p key={i}><b className="en">{c[0]}</b> {c[1]}</p>)}</details></li>)}{poly.length > n && <button className="btn ghost full" onClick={() => setN(n + 60)}>더 보기</button>}</ul>}</Page>;
}
function Match({ l }: { l: PP[] }) {
  const s = useSettings(), [r, setR] = useState(0), set = useMemo(() => shuffle(l.filter(x => x.cat !== 'sentence')).slice(0, 6), [r, l.length]), right = useMemo(() => shuffle(set), [set]), [a, setA] = useState(''), [ok, setOk] = useState<string[]>([]), [bad, setBad] = useState('');
  const hit = (id: string) => { if (!a || ok.includes(id)) return; const good = a === id; chime(good, s.sound); gradeCard('pp:' + a, good ? GRADE.good : GRADE.again, s.retention); if (good) { setOk([...ok, id]); setA(''); } else { setBad(id); setTimeout(() => setBad(''), 500); } };
  return <section className="card"><p className="muted">왼쪽 표현을 고른 뒤 같은 뜻의 오른쪽 표현을 고르세요.</p><div className="match"><div>{set.map(x => <button key={x.id} disabled={ok.includes(x.id)} aria-pressed={a === x.id} onClick={() => setA(x.id)} className="en">{x.a}</button>)}</div><div>{right.map(x => <button key={x.id} disabled={ok.includes(x.id)} className={'en' + (bad === x.id ? ' bad' : '')} onClick={() => hit(x.id)}>{x.b}</button>)}</div></div>{ok.length === set.length && <><p className="verdict">모두 맞췄습니다.</p><button className="btn" onClick={() => { setR(r + 1); setOk([]); }}>다음 묶음</button></>}</section>;
}
function Pick({ l, all, m }: { l: PP[]; all: PP[]; m: 'same' | 'swap' }) {
  const s = useSettings(), [i, setI] = useState(0), [p, setP] = useState(-1), order = useMemo(() => shuffle(l), [l.length]), x = order[i % Math.max(1, order.length)];
  const q = useMemo(() => { if (!x) return null; const o = shuffle(all.filter(y => y.id !== x.id && y.cat === x.cat && !y.ko.split(/[, ]/).some(k => k.length > 1 && x.ko.includes(k)))); const ans = m === 'same' ? x.eb : x.b, c = shuffle([ans, ...o.slice(0, 3).map(y => m === 'same' ? y.eb : y.b)]); return { q: '', c, a: c.indexOf(ans), why: x.note }; }, [x, m]); // eslint-disable-line
  if (!x || !q) return <p className="empty">표현이 없습니다.</p>;
  return <section className="card quiz"><p className="muted sm">{m === 'same' ? '다음 문장과 같은 뜻의 문장은?' : '굵은 표현과 바꿔 쓸 수 있는 말은?'}</p><p className="stem">{m === 'swap' ? <Hi t={x.ea} k={x.a} /> : <En t={x.ea} />}</p><Choices q={q} pick={p} reveal={p >= 0} onPick={k => { setP(k); const ok = k === q.a; chime(ok, s.sound); gradeCard('pp:' + x.id, ok ? GRADE.good : GRADE.again, s.retention); }} />{p >= 0 && <div className={'explain ' + (p === q.a ? 'ok' : 'no')}><p className="verdict"><span className="en">{x.a} ↔ {x.b}</span></p><p className="ko">{x.eko}</p><p>{x.note}</p><button className="btn" onClick={() => { setP(-1); setI(i + 1); }}>다음</button></div>}</section>;
}
function Hi({ t, k }: { t: string; k: string }) { const w = k.split(' ').filter(x => !/^(be|~|to|of|for|a|an|the)$/i.test(x))[0] ?? k, i = t.toLowerCase().indexOf(k.toLowerCase()), j = i >= 0 ? i : t.toLowerCase().indexOf(w.toLowerCase().slice(0, Math.max(3, w.length - 2))); if (j < 0) return <><span className="en">{t}</span> <b className="en">({k})</b></>; const e = i >= 0 ? i + k.length : j + (t.slice(j).match(/^[A-Za-z'-]+/)?.[0].length ?? w.length); return <span className="en">{t.slice(0, j)}<b className="hl">{t.slice(j, e)}</b>{t.slice(e)}{i < 0 && <small className="muted"> ({k})</small>}</span>; }
