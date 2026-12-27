import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { getVocab, gloss, shuffle } from '../lib/content';
import { db, GRADE, gradeCard, isMastered, markKnown, schedule, startOfDay, until, type CardRow } from '../lib/db';
import { useFavs, useKeys, useLoad, useSettings, useStudyTime, useTitle } from '../lib/hooks';
import { LEVELS, POS, TOPICS } from '../lib/labels';
import { rankNew } from '../lib/recommend';
import { chime, recorder, sayWord, speak } from '../lib/speech';
import type { Word } from '../lib/types';
import { findForm, makeQ, MODES, type Mode, type VQ } from '../lib/vocabquiz';
import { AddToBook, En } from '../components/text';
import { Choices } from '../components/question';
import { Bar, Empty, Fav, Icon, Loading, Note, Page, pct, Report, Seg } from '../components/ui';
export const useCards = () => { const l = useLiveQuery(() => db.cards.where('id').startsWith('w:').toArray()); return useMemo(() => l && new Map(l.map(c => [c.id.slice(2), c])), [l]); };
const Mark = ({ t, f }: { t: string; f?: string }) => { if (!f) return <En t={t} />; const i = t.indexOf(f); return <><En t={t.slice(0, i)} /><mark className="en">{f}</mark><En t={t.slice(i + f.length)} /></>; };
type St = 'all' | 'new' | 'learning' | 'hard' | 'done' | 'fav';
const stateOf = (c?: CardRow): St => !c ? 'new' : isMastered(c) ? 'done' : c.card.lapses >= 3 || (c.n >= 4 && c.ok / c.n < 0.6) ? 'hard' : 'learning';
export function filterWords(v: Word[], p: URLSearchParams, cards: Map<string, CardRow>, favs: Set<any>, books: { id?: number; words: string[] }[]) {
  const t = p.get('t'), l = p.get('lv'), s = p.get('st') as St, q = p.get('q')?.trim().toLowerCase(), b = p.get('book'), W = b ? new Set(books.find(x => x.id === +b)?.words) : null;
  return v.filter(w => (!t || w.t === t) && (!l || w.lv === +l) && (!W || W.has(w.w)) && (!p.get('deep') || w.d) && (!s || s === 'all' || (s === 'fav' ? favs.has('w:' + w.w) : s === stateOf(cards.get(w.w)))) && (!q || w.w.toLowerCase().includes(q) || w.f.includes(q) || gloss(w).includes(q)));
}
export function VocabPage() {
  useTitle('단어장'); const [p, setP] = useSearchParams(), [v, err] = useLoad(getVocab), cards = useCards(), favs = useFavs(), books = useLiveQuery(() => db.books.toArray()) ?? [], [n, setN] = useState(60), nav = useNavigate(), s = useSettings();
  const list = useMemo(() => v && cards ? filterWords(v, p, cards, favs, books) : [], [v, p, cards, favs.size, books]); if (!v || !cards) return <Loading err={err} />;
  const wide = window.innerWidth > 1080, set = (k: string, x: string) => { const q = new URLSearchParams(p); x ? q.set(k, x) : q.delete(k); setP(q, { replace: true }); setN(60); }; const base = new URLSearchParams(p), mastered = v.filter(w => isMastered(cards.get(w.w))).length;
  return <Page title="단어장" sub={<>전체 {v.length.toLocaleString()}개, 외우기 시작한 단어 {cards.size.toLocaleString()}개, 오래 기억하는 단어 {mastered.toLocaleString()}개</>} wide right={<Link className="btn ghost" to="/print?doc=vocab">PDF로 내보내기</Link>}>
    <div className="vcols"><section><label className="search"><Icon n="search" s={18} /><input type="search" placeholder="영어 또는 뜻 검색" value={p.get('q') ?? ''} onChange={e => set('q', e.target.value)} /></label><details className="filters card" open={wide}><summary>난이도, 주제, 상태 고르기</summary>
      <h3>난이도</h3><div className="chips">{LEVELS.map((l, i) => <button key={i} className="chip" aria-pressed={(p.get('lv') ?? '') === (i ? String(i) : '')} onClick={() => set('lv', i ? String(i) : '')}>{l || '전체'}</button>)}</div>
      <h3>학습 상태</h3><div className="chips">{([['', '전체'], ['new', '새 단어'], ['learning', '외우는 중'], ['hard', '자주 틀림'], ['done', '암기 완료'], ['fav', '즐겨찾기']] as const).map(([k, l]) => <button key={k} className="chip" aria-pressed={(p.get('st') ?? '') === k} onClick={() => set('st', k)}>{l}</button>)}</div>
      <h3>주제</h3><select value={p.get('t') ?? ''} onChange={e => set('t', e.target.value)} aria-label="주제"><option value="">모든 주제</option>{Object.entries(TOPICS).map(([k, l]) => <option key={k} value={k}>{l} ({v.filter(w => w.t === k).length})</option>)}</select>
      <button className="chip" aria-pressed={!!p.get('deep')} onClick={() => set('deep', p.get('deep') ? '' : '1')}>심화 해설 있는 단어만</button>
      <h3>나만의 단어장</h3>{books.length ? <div className="chips">{books.map(b => <span key={b.id} className="row"><button className="chip" aria-pressed={p.get('book') === String(b.id)} onClick={() => set('book', p.get('book') === String(b.id) ? '' : String(b.id))}>{b.name} {b.words.length}</button>{p.get('book') === String(b.id) && <button className="link" onClick={() => { if (confirm(`${b.name} 단어장을 지울까요? 단어의 학습 기록은 남습니다.`)) { db.books.delete(b.id!); set('book', ''); } }}>삭제</button>}</span>)}</div> : <p className="muted sm">단어 화면이나 지문에서 ‘단어장에 담기’를 누르면 만들어집니다.</p>}
    </details></section><section>
      <p className="sifthint">아는 단어가 자꾸 나오면 <Link className="link" to="/vocab/sift">아는 단어부터 거르세요</Link></p><div className="modes">{MODES.map(([m, l, d]) => <button key={m} onClick={() => { base.set('mode', m); nav('/vocab/study?' + base); }} disabled={!list.length}><b>{l}</b><small>{d}</small></button>)}</div>
      <p className="muted sm">{list.length.toLocaleString()}개 선택됨. 학습 방식을 누르면 이 목록에서 {s.daily}개씩 나옵니다.</p>
      <ul className="wlist">{list.slice(0, n).map(w => { const c = cards.get(w.w); return <li key={w.w}><button className="ib" aria-label={`${w.w} 발음`} onClick={() => sayWord(w.w, s.accent)}><Icon n="sound" s={18} /></button><Link to={`/vocab/w/${encodeURIComponent(w.w)}`}><b className="en">{w.w}</b><span>{w.m.map(m => m[1].split(';')[0]).join(' / ')}</span></Link><i className={'st ' + stateOf(c)} title={c ? `정답률 ${pct(c.ok / c.n)} · ${c.n}회` : '새 단어'} /><Fav k={'w:' + w.w} /></li>; })}</ul>
      {!list.length && <Empty>조건에 맞는 단어가 없습니다. 필터를 줄여 보세요.</Empty>}{list.length > n && <button className="btn ghost full" onClick={() => setN(n + 120)}>더 보기</button>}
    </section></div></Page>;
}
export function WordDetail({ w, compact }: { w: Word; compact?: boolean }) {
  const s = useSettings(); const [vp, setVp] = useState(-1); const f0 = findForm(w, w.ex[0][0]);
  return <div className="word">
    <ul className="means">{w.m.map((m, i) => <li key={i}><span className="pos">{POS[m[0]]}</span>{m[1]}</li>)}</ul>
    {w.d?.pat && <><h3>쓰임</h3><ul className="pat">{w.d.pat.map((c, i) => <li key={i}><b className="en">{c[0]}</b> {c[1]}</li>)}</ul></>}
    {!!w.co.length && <><h3>연어</h3><ul className="pat">{w.co.map((c, i) => <li key={i}><b className="en">{c[0]}</b> {c[1]}</li>)}</ul></>}
    <h3>예문</h3>{w.ex.map((e, i) => <div className="exl" key={i}><button className="ib" aria-label="예문 듣기" onClick={() => speak(e[0], s.accent, s.rate)}><Icon n="sound" s={18} /></button><div><p><Mark t={e[0]} f={i ? findForm(w, e[0]) : f0} /></p><p className="ko">{e[1]}</p>{e[2] && <small className="muted">{e[2]}</small>}</div></div>)}
    {!compact && <>{w.d?.note && <><h3>의미 차이</h3><p>{w.d.note}</p></>}
      {w.d?.mix && <><h3>혼동하기 쉬운 단어</h3><ul className="pat">{w.d.mix.map((c, i) => <li key={i}><b className="en">{c[0]}</b> {c[1]}</li>)}</ul></>}
      <dl className="rel">{w.d?.pp && <div><dt>바꿔 쓰기</dt><dd className="en">{w.d.pp.join(', ')}</dd></div>}{w.syn && <div><dt>유의어</dt><dd>{w.syn.map(x => <Link key={x} className="en" to={`/vocab/w/${encodeURIComponent(x)}`}>{x}</Link>)}</dd></div>}{w.ant && <div><dt>반의어</dt><dd className="en">{w.ant.join(', ')}</dd></div>}{w.fam && <div><dt>파생어</dt><dd>{w.fam.map(x => <span key={x[0]}><Link className="en" to={`/vocab/w/${encodeURIComponent(x[0])}`}>{x[0]}</Link> <small className="muted">{POS[x[1]]}</small></span>)}</dd></div>}{!!w.f.length && <div><dt>활용형</dt><dd className="en">{w.f.join(', ')}</dd></div>}</dl>
      {w.d?.quiz && <div className="variant"><h3>실전 빈칸</h3><p className="stem"><En t={w.d.quiz.q} on={vp >= 0 ? w.d.quiz.c[w.d.quiz.a] : undefined} /></p><Choices q={w.d.quiz} pick={vp} reveal={vp >= 0} onPick={setVp} />{vp >= 0 && <><p>{w.d.quiz.why}</p><ul className="wrongs">{w.d.quiz.c.map((c, i) => i !== w.d!.quiz!.a && <li key={i}><b className="en">{c}</b><br />{w.d!.quiz!.x?.[i]}</li>)}</ul></>}</div>}
    </>}
  </div>;
}
export function WordPage() {
  const { w = '' } = useParams(), [v, err] = useLoad(getVocab), s = useSettings(), card = useLiveQuery(() => db.cards.get('w:' + w).then(x => x ?? null), [w]); const e = v?.find(x => x.w === w); useTitle(w); useStudyTime('words');
  if (!v) return <Loading err={err} />; if (!e) return <Page title={w}><Empty to="/vocab" label="단어장으로">이 단어는 아직 단어장에 없습니다.</Empty></Page>;
  return <main className="page wordpage"><header className="whead"><div><h1 className="en">{e.w}</h1><p className="ipa">/{e.ipa}/</p></div><div className="row"><button className="ib lg" aria-label="발음 듣기" onClick={() => sayWord(e.w, s.accent)}><Icon n="sound" s={26} /></button><Fav k={'w:' + e.w} /><AddToBook w={e.w} /></div></header>
    <p className="row wrap"><span className="tag">{LEVELS[e.lv]}</span><Link className="tag" to={`/vocab?t=${e.t}`}>{TOPICS[e.t]}</Link>{card ? <span className="muted sm">{card.n}번 학습 · 정답률 {pct(card.ok / card.n)} · {card.due > Date.now() ? `${until(card.due)} 뒤 복습` : '복습할 때가 됐습니다'}</span> : <span className="muted sm">아직 학습하지 않은 단어</span>}</p>
    <WordDetail w={e} /><Speak w={e} /><Note k={'w:' + e.w} /><p className="muted sm">표제어 {e.src} · 발음 CMUdict · 유의어 Open English WordNet · 뜻과 예문은 자체 제작{e.rv ? ', 재검토 완료' : ', 자동 검사 통과'} <Report k={'w:' + e.w} /></p></main>;
}
function Speak({ w }: { w: Word }) { const [on, setOn] = useState(false), [u, setU] = useState(''), [err, setErr] = useState(''), st = useRef<any>(null); useEffect(() => { setU(''); }, [w.w]); return <div className="row wrap"><button className="btn sm ghost" onClick={async () => { if (on) { setU(await st.current()); setOn(false); } else try { setU(''); st.current = await recorder(); setOn(true); } catch { setErr('마이크 권한이 필요합니다.'); } }}><Icon n="mic" s={16} /> {on ? '녹음 끝내기' : '따라 읽고 비교하기'}</button>{u && <audio controls src={u} />}{err && <span className="err sm">{err}</span>}</div>; }

function Card({ w, row, onGrade, i, n }: { w: Word; row?: CardRow; onGrade: (g: keyof typeof GRADE) => void; i: number; n: number }) {
  const [open, setOpen] = useState(false); const s = useSettings(); useEffect(() => { setOpen(false); sayWord(w.w, s.accent); }, [w.w]); // eslint-disable-line
  useKeys((k, e) => { if (k === ' ' || k === 'Enter') { e.preventDefault(); open ? onGrade('good') : setOpen(true); } else if (open && '1234'.includes(k)) onGrade((['again', 'hard', 'good', 'easy'] as const)[+k - 1]); else if (k === 'r') sayWord(w.w, s.accent); });
  const now = new Date(), pv = (g: keyof typeof GRADE) => until(+new Date(schedule(row?.card, GRADE[g], now, s.retention).due), +now); const sx = useRef(0), [dx, setDx] = useState(0);
  return <div className="cardrun"><div className={'fcard' + (open ? ' open' : '')} style={{ transform: dx ? `translateX(${dx}px) rotate(${dx / 40}deg)` : undefined }} onClick={() => !open && setOpen(true)}
    onTouchStart={e => { sx.current = e.touches[0].clientX; }} onTouchMove={e => open && setDx(Math.abs(e.touches[0].clientX - sx.current) > 24 ? e.touches[0].clientX - sx.current : 0)} onTouchEnd={() => { if (open && dx > 90) onGrade('good'); else if (open && dx < -90) onGrade('again'); setDx(0); }}>
    <div className="ftop"><span className="tag">{LEVELS[w.lv]}</span><span className="tag">{TOPICS[w.t]}</span><span className="sp" /><Fav k={'w:' + w.w} /><button className="ib" aria-label="발음 듣기" onClick={e => { e.stopPropagation(); sayWord(w.w, s.accent); }}><Icon n="sound" /></button></div>
    <h2 className="en">{w.w}</h2>{s.showIpa && <p className="ipa">/{w.ipa}/</p>}{open ? <WordDetail w={w} compact={!w.d} /> : <p className="taphint">뜻을 떠올린 뒤 카드를 누르세요</p>}</div>
    <div className="grades">{open ? ([['again', '모름'], ['hard', '애매함'], ['good', '기억남'], ['easy', '쉬움']] as const).map(([g, l], k) => <button key={g} className={'g-' + g} onClick={() => onGrade(g)}><b>{l}</b><small>{pv(g)} 뒤</small><kbd>{k + 1}</kbd></button>) : <button className="g-open" onClick={() => setOpen(true)}><b>뜻 보기</b></button>}</div><p className="muted sm num" style={{ textAlign: 'center' }}>{i + 1} / {n}</p></div>;
}
function Quiz({ q, onDone }: { q: VQ; onDone: (ok: boolean) => void }) {
  const s = useSettings(); const [p, setP] = useState(-1), [t, setT] = useState(''), [r, setR] = useState<boolean | null>(null); const again = () => sayWord(q.w.w, s.accent);
  useEffect(() => { setP(-1); setT(''); setR(null); if (q.mode === 'listen' || q.mode === 'spell') again(); }, [q]); // eslint-disable-line
  const fin = (ok: boolean) => { if (r !== null) return; setR(ok); chime(ok, s.sound); if (q.mode !== 'listen' && q.mode !== 'spell') again(); };
  useKeys((k, e) => { if (r !== null && (k === 'Enter' || k === ' ')) { e.preventDefault(); onDone(r); } else if (r === null && q.opts.length && '1234'.includes(k) && +k <= q.opts.length) { setP(+k - 1); fin(+k - 1 === q.a); } });
  return <div className="quiz card"><p className="muted sm">{MODES.find(m => m[0] === q.mode)![1]}</p>
    {q.mode === 'listen' ? <button className="bigplay" onClick={again} aria-label="다시 듣기"><Icon n="sound" s={40} /></button> : <p className={'prompt ' + (/[가-힣]/.test(q.prompt) ? '' : 'en')}>{q.prompt}</p>}{q.sub && <p className="muted">{q.sub}</p>}
    {q.mode === 'spell' ? <form onSubmit={e => { e.preventDefault(); r === null ? t.trim() && fin(t.trim().toLowerCase() === q.answer.toLowerCase()) : onDone(r); }}><input autoFocus className="en spell" value={t} onChange={e => setT(e.target.value)} disabled={r !== null} autoCapitalize="none" autoComplete="off" autoCorrect="off" spellCheck={false} aria-label="철자 입력" /><div className="row"><button type="button" className="ib" aria-label="발음 듣기" onClick={again}><Icon n="sound" /></button>{r === null && <button className="btn">확인</button>}</div></form>
      : <Choices q={{ q: '', c: q.opts, a: q.a, why: '' }} pick={p} reveal={r !== null} onPick={i => { setP(i); fin(i === q.a); }} />}
    {r !== null && <div className={'explain ' + (r ? 'ok' : 'no')}><p className="verdict">{r ? '맞았습니다' : <>정답은 <b className="en">{q.answer}</b></>}</p><p><b className="en">{q.w.w}</b> <span className="ipa">/{q.w.ipa}/</span> {gloss(q.w)}</p><p className="en">{q.w.ex[0][0]}</p><p className="ko">{q.w.ex[0][1]}</p><button className="btn" autoFocus onClick={() => onDone(r)}>다음</button></div>}</div>;
}
/** 단어 학습 진행: 틀리거나 모르는 단어는 같은 회차 끝에 다시 나온다. */
export function WordRun({ words, all, mode: m0, title, back }: { words: Word[]; all: Word[]; mode: Mode; title: string; back: string }) {
  useStudyTime('words'); const s = useSettings(), nav = useNavigate(), cards = useCards(), [mode, setMode] = useState(m0); const [q, setQ] = useState(words), [i, setI] = useState(0), [res, setRes] = useState<Record<string, boolean>>({}); const w = q[i]; const vq = useMemo(() => w && mode !== 'card' && mode !== 'speak' ? makeQ(mode, w, all) : null, [w, i, mode]); // eslint-disable-line
  if (!words.length) return <Empty to={back} label="돌아가기">지금 학습할 단어가 없습니다.</Empty>;
  const step = (ok: boolean, g: keyof typeof GRADE) => { if (res[w.w] === undefined || mode === 'card') gradeCard('w:' + w.w, GRADE[g], s.retention); if (res[w.w] === undefined) setRes({ ...res, [w.w]: ok }); if (!ok && q.length < words.length * 3) setQ([...q, w]); setI(i + 1); };
  const ok = Object.values(res).filter(Boolean).length;
  if (!w) return <div className="done card"><h2>{words.length}개 중 {ok}개를 한 번에 기억했습니다</h2><p className="muted">어려웠던 단어일수록 복습이 빨리 돌아옵니다.</p>{ok < words.length && <ul className="wlist">{words.filter(x => !res[x.w]).map(x => <li key={x.w}><Link to={`/vocab/w/${encodeURIComponent(x.w)}`}><b className="en">{x.w}</b><span>{gloss(x)}</span></Link></li>)}</ul>}<div className="row"><button className="btn" onClick={() => nav(back)}>{back === '/' ? '오늘 할 일로' : '마치기'}</button><button className="btn ghost" onClick={() => { setQ(shuffle(words)); setI(0); setRes({}); if (mode === 'card') setMode('en2ko'); }}>{mode === 'card' ? '뜻 맞히기로 확인' : '한 번 더'}</button></div></div>;
  return <><div className="runbar"><button className="ib" aria-label="그만하기" onClick={() => nav(back)}><Icon n="close" /></button><div className="track"><i style={{ width: pct(i / q.length) }} /></div><span className="muted sm">{mode === m0 ? title : '뜻 맞히기'}</span></div>
    {mode === 'card' ? <Card w={w} row={cards?.get(w.w)} i={i} n={q.length} onGrade={g => step(g !== 'again', g)} /> : mode === 'speak' ? <div className="card quiz"><h2 className="en">{w.w}</h2><p className="ipa">/{w.ipa}/</p><p>{gloss(w)}</p><div className="row wrap">{([['en-US', '미국'], ['en-GB', '영국'], ['en-AU', '호주'], ['en-CA', '캐나다']] as const).map(([a, l]) => <button key={a} className="chip" onClick={() => sayWord(w.w, a)}><Icon n="sound" s={16} /> {l}</button>)}</div><p className="en">{w.ex[0][0]}</p><button className="link" onClick={() => speak(w.ex[0][0], s.accent, s.rate)}>예문 듣기</button><Speak w={w} /><button className="btn" onClick={() => setI(i + 1)}>다음</button></div> : <Quiz q={vq!} onDone={ok => step(ok, ok ? 'good' : 'again')} />}</>;
}
export function VocabStudy() {
  const [p] = useSearchParams(), [v, err] = useLoad(getVocab), s = useSettings(); const [words, setWords] = useState<Word[]>(); useTitle('단어 학습');
  useEffect(() => { if (!v) return; (async () => {
    const cards = new Map((await db.cards.where('id').startsWith('w:').toArray()).map(c => [c.id.slice(2), c])), favs = new Set(await db.favs.toCollection().primaryKeys()), books = await db.books.toArray(); let l = filterWords(v, p, cards, favs, books); const n = +(p.get('n') || s.daily);
    if (p.get('new')) { const lv = s.goal >= 800 ? [3, 2, 4, 1] : s.goal >= 650 ? [2, 3, 1, 4] : [1, 2, 3, 4], seen = await newToday(); l = l.filter(w => !cards.has(w.w)).map(w => [rankNew(w, lv), w] as const).sort((a, b) => a[0] - b[0]).map(x => x[1]); l = shuffle(l.slice(0, Math.max(5, n - seen))); }
    else { const now = Date.now(), pr = (w: Word) => { const c = cards.get(w.w); return !c ? 1 : c.due <= now ? 0 : 2; }; l = shuffle(l).sort((a, b) => pr(a) - pr(b)).slice(0, n); }
    setWords(l);
  })(); }, [v]); // eslint-disable-line
  if (!v || !words) return <Loading err={err} />; const m = MODES.find(x => x[0] === p.get('mode'))?.[0] ?? 'card';
  return <main className="page run"><WordRun words={words} all={v} mode={m} title={MODES.find(x => x[0] === m)![1]} back={p.get('new') ? '/' : '/vocab'} /></main>;
}
export const newToday = () => { const t = startOfDay(); return db.cards.where('last').aboveOrEqual(t).filter(c => c.id.startsWith('w:') && !c.known && (c.first ?? 0) >= t).count(); };
/** 아는 단어 거르기: 스무 개를 훑으며 모르는 것을 누르고, 안다고 한 단어는 뜻을 보여 주고 한 번 더 확인한다. */
export function SiftPage() {
  useTitle('아는 단어 거르기'); useStudyTime('words'); const [v, err] = useLoad(getVocab), cards = useCards(), s = useSettings(), [lv, setLv] = useState(1), [page, setPage] = useState<Word[]>([]), [no, setNo] = useState(new Set<string>()), [chk, setChk] = useState<string[]>(), [skip, setSkip] = useState(new Set<string>()), [n, setN] = useState(0);
  const pool = useMemo(() => v && cards ? v.filter(w => w.lv === lv && !w.lo && !cards.has(w.w) && !skip.has(w.w)) : [], [v, cards, lv, skip]); useEffect(() => { if (!page.length && pool.length) setPage(pool.slice(0, 20)); }, [pool, page.length]); if (!v || !cards) return <Loading err={err} />;
  const tog = (w: string) => { const x = new Set(no); x.has(w) ? x.delete(w) : x.add(w); setNo(x); }, claimed = page.filter(w => !no.has(w.w)), top = () => window.scrollTo(0, 0);
  const next = async () => { const ok = page.filter(w => !no.has(w.w)); await markKnown(ok.map(w => 'w:' + w.w)); setSkip(new Set([...skip, ...page.filter(w => no.has(w.w)).map(w => w.w)])); setN(n + ok.length); setPage([]); setNo(new Set()); setChk(undefined); top(); };
  return <Page title="아는 단어 거르기" sub={chk ? '뜻이 생각과 달랐던 단어를 누르세요.' : '뜻이 바로 떠오르지 않는 단어를 누르세요.'}>{!chk && <Seg label="난이도" v={lv} set={x => { setLv(x); setPage([]); setNo(new Set()); }} opts={[1, 2, 3, 4].map(i => [i, LEVELS[i]] as const)} />}
    {page.length ? <>{chk ? <ul className="sift chk">{page.filter(w => chk.includes(w.w)).map(w => <li key={w.w}><button aria-pressed={no.has(w.w)} onClick={() => tog(w.w)}><b>{w.w}</b><span>{gloss(w)}</span></button></li>)}</ul> : <ul className="sift">{page.map(w => <li key={w.w}><button aria-pressed={no.has(w.w)} onClick={() => tog(w.w)}><b>{w.w}</b></button></li>)}</ul>}
      <div className="runnav"><span className="muted sm num">모름 {no.size}, 앎 {page.length - no.size}</span>{chk ? <button className="btn" onClick={next}>다음 20개</button> : <button className="btn" onClick={() => { if (!claimed.length) return next(); setChk(claimed.map(w => w.w)); top(); }}>{claimed.length ? '뜻 확인하기' : '다음 20개'}</button>}</div></> : <Empty to="/vocab" label="단어장으로">이 난이도에서는 더 거를 단어가 없습니다.</Empty>}
    <p className="muted sm">{n > 0 && `방금까지 ${n}개를 걸렀습니다. `}아는 단어는 새 단어로 나오지 않고 한 달쯤 뒤에 한 번만 다시 묻습니다. 모른다고 한 단어는 하루 {s.daily}개씩 새 단어로 나옵니다. 이 난이도에 {pool.length.toLocaleString()}개 남았습니다.</p></Page>;
}
export function ReviewPage() {
  useTitle('단어 복습'); const [v, err] = useLoad(getVocab), cards = useCards(), [run, setRun] = useState<{ w: Word[]; m: Mode }>(), s = useSettings(), [sp] = useSearchParams(), auto = useRef(false); const [m, setM] = useState<Mode>('card'); if (!v || !cards) return <Loading err={err} />;
  const now = Date.now(), L = [...cards.values()], due = L.filter(c => c.due <= now).sort((a, b) => a.due - b.due), hard = L.filter(c => stateOf(c) === 'hard'), by = new Map(v.map(w => [w.w, w])), pick = (l: CardRow[]) => l.map(c => by.get(c.id.slice(2))!).filter(Boolean);
  if (sp.get('go') && !auto.current && due.length) { auto.current = true; queueMicrotask(() => setRun({ w: pick(due).slice(0, 60), m: 'card' })); return <Loading />; }
  if (run) return <main className="page run"><WordRun words={run.w} all={v} mode={run.m} title="복습" back="/" /></main>;
  const days = Array.from({ length: 14 }, (_, i) => { const a = startOfDay() + i * 86400000; return L.filter(c => (i ? c.due >= a : true) && c.due < a + 86400000).length; }), mx = Math.max(1, ...days);
  return <Page title="단어 복습" sub="잘 외운 단어일수록 늦게 다시 나옵니다."><div className="grid2"><section className="card hero2"><p className="huge num">{due.length}</p><p>지금 복습할 단어</p><Seg label="복습 방식" v={m} set={setM} opts={[['card', '카드'], ['blank', '빈칸'], ['spell', '철자'], ['mix', '섞어서']]} /><button className="btn" disabled={!due.length} onClick={() => setRun({ w: pick(due).slice(0, 60), m })}>{due.length ? `${Math.min(60, due.length)}개 복습 시작` : '오늘 복습을 마쳤습니다'}</button></section>
    <section className="card"><h2>앞으로 2주</h2><div className="cols" role="img" aria-label={`앞으로 14일 복습 예정: ${days.join(', ')}개`}>{days.map((d, i) => <span key={i}><b className="num">{d || ''}</b><i style={{ height: `${d / mx * 100}%` }} /><small>{i ? `+${i}` : '오늘'}</small></span>)}</div></section></div>
    <section className="card"><h2>자주 틀리는 단어 {hard.length}개</h2>{hard.length ? <><ul className="wlist">{pick(hard).slice(0, 12).map(w => <li key={w.w}><Link to={`/vocab/w/${encodeURIComponent(w.w)}`}><b className="en">{w.w}</b><span>{gloss(w)}</span></Link><span className="muted sm num">{pct(cards.get(w.w)!.ok / cards.get(w.w)!.n)}</span></li>)}</ul><button className="btn" onClick={() => setRun({ w: shuffle(pick(hard)).slice(0, 40), m: 'mix' })}>집중 복습</button></> : <p className="muted">세 번 넘게 잊은 단어가 생기면 여기에 나옵니다.</p>}</section>
    <p className="muted sm">목표 기억률 {pct(s.retention)} (설정에서 바꿀 수 있습니다)</p></Page>;
}
export { Bar };
