import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, record, startOfDay, DAY } from '../lib/db';
import { useKeys, useSettings, useStudyTime } from '../lib/hooks';
import { KIND, PARTN } from '../lib/labels';
import { PACE } from '../lib/recommend';
import { chime } from '../lib/speech';
import type { Block } from '../lib/types';
import { Passage, Table } from './text';
import { Player } from './player';
import { Choices, QuestionView } from './question';
import { clock, Icon, pct } from './ui';
export const evOf = (q: Block['qs'][number]) => (q.ev ?? []).map(e => Array.isArray(e) ? e.join(',') : `0,${e}`);
export function LcVisual({ b, reveal }: { b: Block; reveal: boolean }) { const l = b.lc!; return <>{l.img && <figure className="photo"><img src={l.img} alt={reveal ? l.alt ?? '' : 'Part 1 사진'} />{l.credit && <figcaption>{l.credit}</figcaption>}</figure>}{l.graphic && <div className="doc"><div className="doc-k">{l.graphic.title}</div><Table t={l.graphic} /></div>}</>; }
export function BlockView({ b, picks, reveal, onPick, onGuess, guessed, start = 1, exam, onAudioEnd, only }: { b: Block; picks: Record<string, number>; reveal: (id: string) => boolean; onPick: (id: string, i: number) => void; onGuess?: (id: string) => void; guessed?: Set<string>; start?: number; exam?: boolean; onAudioEnd?: () => void; only?: string }) {
  const [ko, setKo] = useState(false), [focus, setFocus] = useState(''); useEffect(() => { setKo(false); setFocus(''); }, [b.id]);
  const all = b.qs.every(q => reveal(q.id)), shown = b.qs.filter(q => reveal(q.id)); const ev = useMemo(() => new Set((focus ? shown.filter(q => q.id === focus) : shown.slice(-1)).flatMap(evOf)), [focus, shown.length, b.id]); // eslint-disable-line
  const qs = b.qs.map((q, i) => <div key={q.id} className={only && only !== q.id ? 'dim' : ''} onClick={() => reveal(q.id) && setFocus(q.id)}><QuestionView q={q} n={start + i} part={b.part} pick={picks[q.id] ?? -1} reveal={reveal(q.id)} onPick={i => onPick(q.id, i)} onGuess={onGuess && (() => onGuess(q.id))} guessed={guessed?.has(q.id)} hideText={b.part <= 2} translate={!exam} /></div>);
  if (!b.set && !b.lc) return <div className="solo">{qs}</div>;
  const blanks = b.part === 6 ? (n: number) => { const q = b.qs[n - 1], p = picks[q.id] ?? -1, r = reveal(q.id); return <b className={'blank' + (r ? (p === q.a ? ' ok' : ' no') : p >= 0 ? ' fill' : '')}>{r ? q.c[q.a] : p >= 0 ? q.c[p] : start + n - 1}</b>; } : undefined;
  return <div className="split"><div className="left">
    {b.set && <>{!exam && <div className="row"><h2 className="sm">{KIND[b.set.kind ?? ''] ?? { single: '단일 지문', double: '이중 지문', triple: '삼중 지문' }[b.set.set ?? 'single']}</h2><span className="sp" /><button className="chip" aria-pressed={ko} onClick={() => setKo(!ko)}>{ko ? '해석 숨기기' : '문장별 해석'}</button></div>}<Passage set={b.set} ko={ko} ev={ev} blanks={blanks} />{all && !exam && (b.set.flow || b.set.w) && <div className="card"><h3>지문 정리</h3>{b.set.flow && <p>{b.set.flow}</p>}<ul className="words">{b.set.w?.map((x, i) => <li key={i}><b className="en">{x.split('=')[0]}</b> {x.split('=')[1]}</li>)}</ul></div>}</>}
    {b.lc && <><LcVisual b={b} reveal={all} /><Player item={b.lc} reveal={all} exam={exam} onEnd={onAudioEnd} /></>}
  </div><div className="right">{qs}</div></div>;
}
/** 학습 모드: 답을 고르면 바로 채점하고 해설을 보여 준다. */
export function StudyRun({ blocks, area, mode = 'study', onFinish, only, back }: { blocks: Block[]; area: string; mode?: 'study' | 'review'; onFinish?: () => void; only?: Set<string>; back: string }) {
  useStudyTime(area); const s = useSettings(), nav = useNavigate();
  const [i, setI] = useState(0), [picks, setPicks] = useState<Record<string, number>>({}), [guess, setGuess] = useState(new Set<string>()), [end, setEnd] = useState(false); const t0 = useRef(Date.now()); const b = blocks[i];
  const start = blocks.slice(0, i).reduce((n, x) => n + x.qs.length, 1);
  const pick = (id: string, k: number) => { if (picks[id] !== undefined) return; const q = b.qs.find(q => q.id === id)!; const ms = Math.min(Date.now() - t0.current, 600000); t0.current = Date.now(); setPicks(p => ({ ...p, [id]: k })); chime(k === q.a, s.sound); record({ qid: id, part: b.part, type: q.t, g: q.g, ok: k === q.a ? 1 : 0, sure: 1, ms, mode, pick: k }); };
  const onGuess = async (id: string) => { if (guess.has(id)) return; setGuess(new Set([...guess, id])); const l = await db.attempts.where('qid').equals(id).last(); if (l?.id) await db.attempts.update(l.id, { sure: 0 }); await db.wrong.put({ qid: id, part: b.part, type: b.qs.find(q => q.id === id)!.t, n: 0, pick: picks[id], at: Date.now(), due: startOfDay() + DAY, step: 0, kind: 'guess', done: 0 }); };
  const go = (d: number) => { if (i + d >= blocks.length) { setEnd(true); onFinish?.(); window.scrollTo(0, 0); return; } setI(Math.max(0, i + d)); t0.current = Date.now(); window.scrollTo(0, 0); };
  useKeys(k => { if (end) return; const q = b.qs.find(q => picks[q.id] === undefined); const n = '1234'.indexOf(k) >= 0 ? '1234'.indexOf(k) : 'abcd'.indexOf(k.toLowerCase()); if (n >= 0 && q && n < q.c.length) pick(q.id, n); else if (k === 'Enter' || k === 'ArrowRight') { if (!q || k === 'ArrowRight') go(1); } else if (k === 'ArrowLeft') go(-1); });
  if (!b) return <div className="empty"><p>조건에 맞는 문제가 없습니다. 유형이나 난이도를 넓혀 보세요.</p><button className="btn" onClick={() => nav(back)}>돌아가기</button></div>;
  const qs = blocks.flatMap(x => x.qs), done = qs.filter(q => picks[q.id] !== undefined), ok = done.filter(q => picks[q.id] === q.a).length;
  if (end) return <div className="done card"><h2>{done.length}문제 중 {ok}문제를 맞혔습니다</h2><ul className="omrline">{qs.map((q, n) => <li key={q.id} className={picks[q.id] === undefined ? '' : picks[q.id] === q.a ? 'ok' : 'no'}><button className="omr" aria-label={`${n + 1}번 다시 보기`} onClick={() => { setI(blocks.findIndex(x => x.qs.includes(q))); setEnd(false); window.scrollTo(0, 0); }}>{n + 1}</button></li>)}</ul><p className="muted">{done.length - ok ? `틀린 ${done.length - ok}문제는 오답노트에 담았습니다. 내일부터 다시 나옵니다.` : '모두 맞혔습니다.'} 번호를 누르면 그 문제의 해설을 다시 봅니다.</p>{done.length > ok && <ol className="missed">{blocks.flatMap(x => x.qs.map(q => ({ x, q }))).map((v, n) => ({ ...v, n })).filter(({ q }) => picks[q.id] !== undefined && picks[q.id] !== q.a).map(({ x, q, n }) => <li key={q.id}><b className="num">{n + 1}</b><div><p className="en">{q.q ? q.q.includes('____') ? q.q.replace(/_{3,}/, `[${q.c[q.a]}]`) : q.q : x.lc?.t === 'photo' ? '사진 묘사' : x.set?.title}</p><p className="sm"><span className="bad en">{q.c[picks[q.id]]}</span> → <span className="good en">{q.c[q.a]}</span></p></div></li>)}</ol>}<div className="row wrap"><button className="btn" onClick={() => nav(back)}>{back === '/' ? '오늘 할 일로' : '목록으로'}</button>{done.length > ok && <button className="btn ghost" onClick={() => { setPicks({}); setI(0); setEnd(false); t0.current = Date.now(); }}>처음부터 다시</button>}</div></div>;
  return <><div className="runbar"><button className="ib" aria-label="그만하기" onClick={() => nav(back)}><Icon n="close" /></button><div className="track"><i style={{ width: pct(done.length / qs.length) }} /></div><span className="num sm">{done.length}/{qs.length}</span></div>
    <BlockView key={b.id} b={b} picks={picks} reveal={id => picks[id] !== undefined} onPick={pick} onGuess={onGuess} guessed={guess} start={start} only={only && b.qs.length > 1 ? b.qs.find(q => only.has(q.id))?.id : undefined} />
    <div className="runnav"><button className="btn ghost" disabled={!i} onClick={() => go(-1)}>이전</button><span className="muted sm kb">1~4 선택 · Enter 다음</span><button className="btn" onClick={() => go(1)}>{i + 1 >= blocks.length ? '마치기' : '다음'}</button></div></>;
}
export interface Section { name: string; sec: number; blocks: Block[]; auto?: boolean }
/** 시험 모드: 구역별 제한 시간, OMR 답안지, 제출 후 일괄 채점. 도중에 꺼져도 이어서 볼 수 있다. */
export function ExamRun({ id, title, sections, area = 'exam', onDone }: { id: string; title: string; sections: Section[]; area?: string; onDone: (rowId: number) => void }) {
  useStudyTime(area); const KEY = 'run:' + id;
  const [st, setSt] = useState<{ sec: number; i: number; left: number; ans: Record<string, number>; ms: Record<string, number>; flag: string[]; used: number } | null>(null); const [omr, setOmr] = useState(false), [wait, setWait] = useState(0); const r = useRef(st); r.current = st; const busy = useRef(false), tick = useRef(0);
  useEffect(() => { db.kv.get(KEY).then(x => setSt(x?.v ?? { sec: 0, i: 0, left: sections[0].sec, ans: {}, ms: {}, flag: [], used: 0 })); }, [KEY]); // eslint-disable-line
  const S = st && sections[st.sec], B = S?.blocks[st!.i];
  const submit = async () => {
    if (busy.current) return; busy.current = true; const x = r.current!, score: Record<string, [number, number]> = {}; const now = Date.now();
    for (const sc of sections) for (const b of sc.blocks) for (const q of b.qs) { const p = PARTN[b.part], k = x.ans[q.id] ?? -1, ok = k === q.a; score[p] ??= [0, 0]; score[p][1]++; if (ok) score[p][0]++; if (k >= 0) await record({ qid: q.id, part: b.part, type: q.t, g: q.g, ok: ok ? 1 : 0, sure: x.flag.includes(q.id) ? 0 : 1, ms: x.ms[q.id] ?? 0, mode: 'exam', pick: k }); else await db.wrong.put({ qid: q.id, part: b.part, type: q.t, g: q.g, n: 1, pick: -1, at: now, due: startOfDay() + DAY, step: 0, kind: 'wrong', done: 0 }); }
    const rid = await db.exams.add({ exam: id, title, at: now, sec: x.used, ans: x.ans, ms: x.ms, score }); await db.kv.delete(KEY); onDone(rid as number);
  };
  const next = (x = r.current!) => { if (x.i + 1 < sections[x.sec].blocks.length) setSt({ ...x, i: x.i + 1 }); else if (x.sec + 1 < sections.length) setSt({ ...x, sec: x.sec + 1, i: 0, left: sections[x.sec + 1].sec }); else setOmr(true); setWait(0); window.scrollTo(0, 0); };
  useEffect(() => {
    if (!st) return; tick.current = Date.now(); const t = setInterval(() => { const d = Math.floor((Date.now() - tick.current) / 1000); if (d < 1) return; tick.current += d * 1000; const x = r.current!; /* 숨은 탭에서 타이머가 느려져도 실제 시계로 계산한다 */ const b = sections[x.sec].blocks[x.i]; const ms = { ...x.ms }; const open = b.qs.filter(q => x.ans[q.id] === undefined), tg = open[0] ?? b.qs.at(-1)!; ms[tg.id] = (ms[tg.id] ?? 0) + d * 1000;
      const nx = { ...x, left: x.left - d, used: x.used + d, ms }; if (nx.left <= 0) { if (x.sec + 1 < sections.length) setSt({ ...nx, sec: x.sec + 1, i: 0, left: sections[x.sec + 1].sec }); else { r.current = nx; clearInterval(t); submit(); } } else setSt(nx); if (d > 1 || nx.used % 5 === 0) db.kv.put({ k: KEY, v: nx });
      setWait(w => { if (w && w <= d) { queueMicrotask(() => next()); return 0; } return w ? w - d : 0; }); }, 500); return () => clearInterval(t);
  }, [!!st]); // eslint-disable-line
  if (!st || !S || !B) return null;
  const pick = (q: string, i: number) => { const x = { ...st, ans: { ...st.ans, [q]: i } }; setSt(x); db.kv.put({ k: KEY, v: x }); };
  const all = sections.flatMap((s, si) => s.blocks.flatMap((b, bi) => b.qs.map(q => ({ q, si, bi, n: b.qs.length, part: b.part })))), start = all.findIndex(x => x.q.id === B.qs[0].id) + 1, blank = all.filter(x => st.ans[x.q.id] === undefined).length;
  return <div className={'exam' + (omr ? ' omr-open' : '')}><div className="runbar exambar"><b>{S.name}</b><span className={'num clock' + (st.left < 300 ? ' low' : '')} role="timer">{clock(st.left)}</span><span className="sp" /><button className="chip" aria-pressed={st.flag.includes(B.qs[0].id)} onClick={() => setSt({ ...st, flag: st.flag.includes(B.qs[0].id) ? st.flag.filter(f => !B.qs.some(q => q.id === f)) : [...st.flag, ...B.qs.map(q => q.id)] })}><Icon n="flag" s={16} /> 확신 없음</button><button className="btn sm ghost" onClick={() => setOmr(!omr)}>답안지 {all.length - blank}/{all.length}</button></div>
    <BlockView key={B.id} b={B} picks={st.ans} reveal={() => false} onPick={pick} start={start} exam onAudioEnd={() => S.auto && setWait(B.part <= 2 ? 5 : 24)} />
    <div className="runnav"><button className="btn ghost" disabled={!st.i || S.auto} onClick={() => { setSt({ ...st, i: st.i - 1 }); window.scrollTo(0, 0); }}>이전</button><span className="muted sm">{wait ? `${wait}초 뒤 다음 문제` : `권장 ${B.qs.length * PACE[B.part]}초`}</span><button className="btn" onClick={() => next()}>다음</button></div>
    {omr && <aside className="omrsheet" aria-label="답안지"><header><h2>답안지</h2><button className="ib" aria-label="닫기" onClick={() => setOmr(false)}><Icon n="close" /></button></header><p className="muted sm">{blank ? `아직 ${blank}문제를 풀지 않았습니다.` : '모든 문제에 답했습니다.'} 번호를 누르면 그 문제로 이동합니다.</p>
      <ol>{all.map(({ q, si, bi, part }, n) => { const lock = sections[si].auto || si !== st.sec; return <li key={q.id} className={(st.ans[q.id] === undefined ? 'blank0' : '') + (st.flag.includes(q.id) ? ' flagged' : '') + (B.qs.includes(q) ? ' cur' : '')}><button className="num" disabled={lock} onClick={() => { setSt({ ...st, i: bi }); setOmr(false); }}>{n + 1}</button>{q.c.map((_, k) => <button key={k} className={'omr' + (st.ans[q.id] === k ? ' on' : '')} disabled={si !== st.sec} aria-label={`${n + 1}번 ${'ABCD'[k]}`} onClick={() => pick(q.id, k)}>{'ABCD'[k]}</button>)}{part === 2 && <span className="omr ghosted" />}</li>; })}</ol>
      <button className="btn" onClick={() => { if (!blank || confirm(`${blank}문제가 비어 있습니다. 그래도 제출할까요?`)) submit(); }}>시험 제출</button></aside>}
  </div>;
}
export { Choices };
