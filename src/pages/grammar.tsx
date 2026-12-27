import { useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { block5, getGrammar, getP5 } from '../lib/content';
import { dayKey, db } from '../lib/db';
import { useLoad, useStudyTime, useTitle } from '../lib/hooks';
import { StudyRun } from '../components/runner';
import { En } from '../components/text';
import { Bar, Fav, Icon, Loading, Note, Page, pct, Structure } from '../components/ui';
export function GrammarPage() {
  useTitle('문법'); const [g, err] = useLoad(getGrammar), [p] = useSearchParams(), done = useLiveQuery(() => db.done.toArray()), at = useLiveQuery(() => db.attempts.filter(a => !!a.g).toArray()), [q, setQ] = useState(''); if (!g || !done || !at) return <Loading err={err} />;
  const D = new Set(done.map(d => d.key)); if (p.get('next')) { const n = g.find(u => !D.has('g:' + u.id)) ?? g[0]; return <Navigate to={`/grammar/${n.id}?day=1`} replace />; }
  const acc = (id: string) => { const l = at.filter(a => a.g === id); return l.length ? [l.filter(a => a.ok).length / l.length, l.length] : null; }; const cats = [...new Set(g.map(u => u.cat))]; const hit = (u: typeof g[0]) => !q || [u.title, u.def, u.easy, ...u.formula].join(' ').toLowerCase().includes(q.toLowerCase());
  return <Page title="문법" sub={`${g.length}개 단원 중 ${g.filter(u => D.has('g:' + u.id)).length}개를 마쳤습니다.`} wide right={<Link className="btn ghost" to="/print?doc=grammar">PDF로 내보내기</Link>}><label className="search card"><Icon n="search" s={18} /><input type="search" placeholder="문법 이름이나 예: despite, 수동태" value={q} onChange={e => setQ(e.target.value)} /></label>
    <div className="gcats">{cats.map(c => { const us = g.filter(u => u.cat === c && hit(u)); return us.length ? <section key={c}><h2>{c}</h2><ul>{us.map(u => { const a = acc(u.id), d = D.has('g:' + u.id); return <li key={u.id}><Link to={`/grammar/${u.id}`}><i className={'omr' + (d ? ' on' : '')}>{d ? '✓' : +u.id.slice(1)}</i><span>{u.title}</span>{a && <small className={'num ' + (a[0] < 0.7 ? 'low' : 'muted')}>{pct(a[0])}</small>}</Link></li>; })}</ul></section> : null; })}</div></Page>;
}
function Look({ u }: { u: { q: string; dir: string; key: string[]; why: string } }) {
  const re = new RegExp(`(____|${u.key.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|')})`), dir = u.dir;
  return <div className="look"><p className="en">{u.q.split(re).map((x, i) => x === '____' ? <span key={i} className="gap">{dir !== 'after' && <i>←</i>}<b>빈칸</b>{dir !== 'before' && <i>→</i>}</span> : u.key.includes(x) ? <mark key={i}>{x}</mark> : <span key={i}>{x}</span>)}</p><p><b>{dir === 'before' ? '빈칸 앞을 먼저 봅니다.' : dir === 'after' ? '빈칸 뒤를 먼저 봅니다.' : '빈칸 앞뒤를 함께 봅니다.'}</b> {u.why}</p></div>;
}
export function UnitPage() {
  const { id = '' } = useParams(), [sp] = useSearchParams(), [g, err] = useLoad(getGrammar), [p5] = useLoad(getP5), [run, setRun] = useState(false), [flip, setFlip] = useState<Record<number, boolean>>({}), done = useLiveQuery(() => db.done.get('g:' + id), [id]); const u = g?.find(x => x.id === id); useTitle(u?.title ?? '문법'); useStudyTime('grammar'); if (!g) return <Loading err={err} />; if (!u) return <Navigate to="/grammar" />;
  const n = g.indexOf(u), more = p5?.filter(q => q.g === id) ?? []; const finish = () => db.done.put({ key: 'g:' + id, day: dayKey(), at: Date.now() });
  if (run) return <main className="page run"><StudyRun blocks={u.qs.map(block5)} area="grammar" back={sp.get('day') ? '/' : `/grammar/${id}`} onFinish={finish} /><button className="link" onClick={() => setRun(false)}>설명으로 돌아가기</button></main>;
  const S = ({ t, children, k }: { t: string; children: any; k?: string }) => <section className={'gsec ' + (k ?? '')}><h2>{t}</h2>{children}</section>;
  const Ex = ({ l }: { l: [string, string][] }) => <>{l.map((e, i) => <div className="exl" key={i}><div><p><En t={e[0]} /></p><p className="ko">{e[1]}</p></div></div>)}</>;
  return <main className="page unit"><header className="page-h"><div><p className="muted sm"><Link to="/grammar">문법</Link> · {u.cat}</p><h1>{u.title}</h1></div><Fav k={'g:' + id} /></header>
    <div className="ucols"><div>
      <S t="쉬운 설명"><p className="lead">{u.easy}</p><p className="def">{u.def}</p></S>
      <S t="암기 공식"><ul className="formula">{u.formula.map((f, i) => <li key={i}>{f}</li>)}</ul></S>
      <S t="어디를 먼저 볼까"><Look u={u.look} /></S>
      <S t="빠른 풀이 순서"><ol className="steps">{u.steps.map((s, i) => <li key={i}>{s}</li>)}</ol></S>
      <S t="문장 구조 분석">{u.st.map((s, i) => <div key={i} className="stw"><Structure st={s.st} /><p className="ko">{s.ko}</p>{s.note && <p className="sm">{s.note}</p>}</div>)}</S>
      <S t="기본 예문"><Ex l={u.basic} /></S><S t="실전형 예문"><Ex l={u.real} /></S>
      <S t="비슷한 문법 비교"><div className="cmp">{u.cmp.map((c, i) => <div key={i}><p><b>{c[0]}</b><span>vs</span><b>{c[1]}</b></p><p>{c[2]}</p></div>)}</div></S>
      <S t="자주 틀리는 문법"><ul className="miss">{u.miss.map((m, i) => <li key={i}><p className="en no"><s>{m[0]}</s></p><p className="en yes">{m[1]}</p><p className="sm">{m[2]}</p></li>)}</ul></S>
      <S t="출제 방식"><ul>{u.asked.map((a, i) => <li key={i}>{a}</li>)}</ul></S>
    </div><aside>
      <section className="card stick"><h2>단원 문제</h2><p className="muted sm">기본, 중급, 고난도, 변형 {u.qs.length}문제를 풀면 단원을 마친 것으로 표시합니다.{done && ' 이미 마친 단원입니다.'}</p><button className="btn full" onClick={() => { setRun(true); window.scrollTo(0, 0); }}>문제 풀기</button>{!!more.length && <Link className="btn ghost full" to={`/p5/run?g=${id}`}>Part 5 관련 문제 {more.length}개</Link>}
        <h3>핵심 암기 카드</h3><div className="mini">{u.cards.map((c, i) => <button key={i} className={flip[i] ? 'on' : ''} onClick={() => setFlip({ ...flip, [i]: !flip[i] })}>{flip[i] ? c[1] : c[0]}</button>)}</div>
        <h3>시험 직전 요약</h3><ul className="sm">{u.sum.map((s, i) => <li key={i}>{s}</li>)}</ul>
        <h3>함께 볼 단원</h3><div className="chips">{u.rel.map(r => { const x = g.find(y => y.id === r); return x && <Link key={r} className="chip" to={`/grammar/${r}`}>{x.title}</Link>; })}</div><Note k={'g:' + id} /></section>
    </aside></div>
    <nav className="runnav">{n > 0 ? <Link className="btn ghost" to={`/grammar/${g[n - 1].id}`}>이전 단원</Link> : <span />}{n < g.length - 1 && <Link className="btn ghost" to={`/grammar/${g[n + 1].id}`}>다음 단원: {g[n + 1].title}</Link>}</nav></main>;
}
export { Bar };
