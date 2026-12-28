import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { typeLabel } from '../lib/labels';
import type { Q, Quiz } from '../lib/types';
import { En, useWord } from './text';
import { Fav, Note, Report, Structure } from './ui';
export const AB = 'ABCD';
export function Choices({ q, pick, reveal, onPick, hide }: { q: Quiz | Q; pick: number; reveal: boolean; onPick: (i: number) => void; hide?: boolean }) {
  return <ol className={'choices' + (hide ? ' letters' : '')}>{q.c.map((c, i) => { const st = reveal ? (i === q.a ? 'right' : i === pick ? 'bad' : '') : pick === i ? 'sel' : ''; return <li key={i} className={st}><button onClick={() => onPick(i)} disabled={reveal} aria-pressed={pick === i}><i className="omr">{AB[i]}</i>{!hide && <span lang="en" className="en">{c}</span>}{reveal && i === q.a && <em>정답</em>}{reveal && i === pick && i !== q.a && <em>내 답</em>}</button></li>; })}</ol>;
}
export function Variant({ v }: { v: Quiz }) { const [p, set] = useState(-1); return <div className="variant"><h4>변형 문제</h4><p className="stem"><En t={v.q} on={p >= 0 ? v.c[v.a] : undefined} /></p><Choices q={v} pick={p} reveal={p >= 0} onPick={set} />{p >= 0 && <><p>{v.why}</p>{v.ko && <p className="ko">{v.ko}</p>}{v.x && <ul className="wrongs">{v.c.map((c, i) => i !== v.a && <li key={i} className={i === p ? 'mine' : ''}><b className="en">{c}</b><br />{v.x![i]}</li>)}</ul>}</>}</div>; }
export function Words({ w }: { w?: string[] }) { const open = useWord(); return w?.length ? <ul className="words">{w.map((x, i) => { const [a, b] = x.split('='); return <li key={i}><button className="en" onClick={() => open(a.trim().split(' ')[0])}>{a}</button> {b}</li>; })}</ul> : null; }
export function Explain({ q, part, pick, onGuess, guessed }: { q: Q; part: number; pick: number; onGuess?: () => void; guessed?: boolean }) {
  const ok = pick === q.a;
  return <div className={'explain ' + (ok ? 'ok' : 'no')} aria-live="polite">
    <p className="verdict">{pick < 0 ? '답하지 않았습니다' : ok ? '정답입니다' : '오답입니다'}{ok && onGuess && <button className="chip" aria-pressed={guessed} onClick={onGuess}>{guessed ? '오답노트에 담음' : '확신 없이 맞혔어요'}</button>}</p>
    <p className="why">{q.why}</p>
    {q.pp?.length === 2 && <p className="ppx"><span className="hl en">{q.pp[0]}</span> → <b className="en">{q.pp[1]}</b> <small>패러프레이징</small></p>}
    {q.tip && <p className="tip"><b>빠른 풀이</b> {q.tip}</p>}
    {q.st && <><Structure st={q.st} />{q.ko && <p className="ko">{q.ko}</p>}</>}
    <h4>선택지 해설</h4><ul className="wrongs">{q.c.map((c, i) => i !== q.a && <li key={i} className={i === pick ? 'mine' : ''}><b className="en">{c}</b>{q.cko?.[i] && <span className="muted"> {q.cko[i]}</span>}<br />{q.x[i]}</li>)}</ul>
    {q.trap && <p className="tip"><b>함정</b> {q.trap}</p>}
    {q.aim && <p className="muted sm">출제 의도: {q.aim}</p>}
    <Words w={q.w} />
    <div className="row wrap links">{q.pt && <span className="tag">{q.pt}</span>}{q.g && <Link className="link" to={`/grammar/${q.g}`}>관련 문법 보기</Link>}{part === 5 && <Link className="link" to={`/p5/run?like=${q.id}`}>같은 개념 새 문제</Link>}<Report k={q.id} /></div>
    {q.v && <Variant v={q.v} />}<Note k={'q:' + q.id} />
    {q.rv !== 'ok' && q.rv !== 'fixed' && <p className="muted sm">아직 다시 풀어 보지 않은 문항입니다. 이상한 점이 있으면 신고해 주세요.</p>}
  </div>;
}
export function QuestionView({ q, n, part, pick, reveal, onPick, onGuess, guessed, hideText, translate }: { q: Q; n?: number; part: number; pick: number; reveal: boolean; onPick: (i: number) => void; onGuess?: () => void; guessed?: boolean; hideText?: boolean; translate?: boolean }) {
  const lab = typeLabel(part, q.t); const [ko, setKo] = useState(false); useEffect(() => setKo(false), [q.id]);
  return <section className="q" id={'q-' + q.id}><header><b className="qn num">{n ?? ''}</b><span className="tag">{lab}</span>{q.lv && <span className="lv" title={`난이도 ${q.lv}`}>{'●'.repeat(q.lv)}{'○'.repeat(4 - q.lv)}</span>}{!!q.ex && translate && <span className="muted sm">모의고사 {q.ex}회 수록</span>}<span className="sp" /><Fav k={'q:' + q.id} label="중요 문제 표시" /></header>
    {q.q && (!hideText || reveal) && part !== 1 && <p className="stem"><En t={q.q} on={reveal && part !== 7 ? q.c[q.a] : undefined} hints={q.w} />{part === 7 || part === 3 || part === 4 ? ((reveal || ko) && q.qko ? <span className="ko">{q.qko}</span> : null) : null}</p>}
    <Choices q={q} pick={pick} reveal={reveal} onPick={onPick} hide={hideText && !reveal} />
    {reveal && translate !== false && <Explain q={q} part={part} pick={pick} onGuess={onGuess} guessed={guessed} />}
  </section>;
}
