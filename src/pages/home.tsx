import { Timer } from '../components/timer';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { getGrammar } from '../lib/content';
import { dayKey, db, saveSettings, type Settings } from '../lib/db';
import { useLoad, useSettings, useTitle } from '../lib/hooks';
import { DOW, typeLabel } from '../lib/labels';
import { daysLeft, PERIODS, phaseOf, todayTasks, type Task } from '../lib/plan';
import { progress } from '../lib/progress';
import { weakSkills } from '../lib/recommend';
import { Bar, Loading, pct, Seg } from '../components/ui';
/** 하루 계획은 아침에 정한 분량으로 고정한다. 푸는 도중 남은 양이 줄어 목표가 흔들리지 않게 하기 위함. */
export function useToday() {
  const s = useSettings(), pr = useLiveQuery(() => progress(s), [s]), key = `today:${dayKey()}:${s.period}:${s.date}:${s.minutes}:${s.daily}:${s.goal}:${s.weak.join()}`; const saved = useLiveQuery(() => db.kv.get(key).then(x => x ?? null), [key]);
  useEffect(() => { if (pr && saved === null) { const t = todayTasks(s, pr.remain).map(t => ({ ...t, n: t.n + (pr.today[t.key] ?? 0) * +(t.key === 'due' || t.key === 'wrong') })); db.kv.where('k').startsWith('today:').delete().then(() => db.kv.put({ k: key, v: t })); } }, [pr, saved]); // eslint-disable-line
  return { s, pr, tasks: (saved?.v ?? []) as Task[] };
}
export function Home() {
  useTitle(''); const { s, pr, tasks } = useToday(), at = useLiveQuery(() => db.attempts.toArray()), [g] = useLoad(getGrammar); if (!s.setup) return <Setup s={s} />; if (!pr || !at) return <Loading />;
  const dn = (t: Task) => Math.min(t.n, pr.today[t.key] ?? 0), done = tasks.filter(t => dn(t) >= t.n).length, frac = tasks.length ? tasks.reduce((a, t) => a + dn(t) / t.n * t.min, 0) / tasks.reduce((a, t) => a + t.min, 0) : 0, D = daysLeft(s), weak = weakSkills(at).slice(0, 3), nx = tasks.find(t => dn(t) < t.n), d = new Date();
  const week = Array.from({ length: 7 }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() - 6 + i); return { l: DOW[x.getDay()], m: (pr.days[dayKey(x)] ?? 0) / 60 }; });
  const mins = Math.round(tasks.reduce((a, t) => a + t.min, 0)), left = Math.round(tasks.reduce((a, t) => a + t.min * (1 - dn(t) / t.n), 0));
  return <main className="page home"><header className="page-h"><div><p>{phaseOf(s)} 기간 · 목표 {s.goal}점</p><h1>{d.getMonth() + 1}월 {d.getDate()}일 {DOW[d.getDay()]}요일</h1></div><Link to="/plan" className="dday"><b className="num">{s.date ? `D-${D}` : `${D}일`}</b>{!s.date && <small>계획 남음</small>}</Link></header>
    <div className="hgrid"><section className="sheet"><p className="lede">{nx ? done || left < mins ? `${tasks.length}개 중 ${done}개를 끝냈고 ${left}분쯤 남았습니다.` : `오늘 할 일은 ${tasks.length}가지, ${mins}분쯤 걸립니다.` : '오늘 할 일을 다 했습니다. 내일 분량은 진도를 보고 다시 정합니다.'}</p>
      <ol>{tasks.map((t, i) => { const c = dn(t), ok = c >= t.n; return <li key={t.key} className={ok ? 'ok' : c ? 'part' : nx === t ? 'cur' : ''} style={{ '--f': pct(c / t.n) } as React.CSSProperties}><Link to={t.to}><span className="num no">{i + 1}</span><b>{t.title}</b><span className="num amt">{c && !ok ? `${c}/` : ''}{t.n}{t.unit}</span><small className="num">{Math.max(1, Math.round(t.min))}분</small></Link></li>; })}</ol>
      {nx && <Link className="btn" to={nx.to}>{nx.title} {frac > 0 ? '이어서 하기' : '시작'}</Link>}{!pr.known && pr.total.words - pr.remain.words < 200 && <p className="muted sm afterbtn">쉬운 단어가 섞여 나오면 <Link to="/vocab/sift">아는 단어를 먼저 걸러 내세요</Link>.</p>}</section>
      <div className="side"><section className="card"><h2>이번 주</h2><div className="week" role="img" aria-label={week.map(w => `${w.l} ${Math.round(w.m)}분`).join(', ')}>{week.map((w, i) => <span key={i} className={(w.m >= s.minutes ? 'full' : '') + (i === 6 ? ' now' : '')} style={{ '--f': pct(Math.min(1, w.m / Math.max(s.minutes, 1))) } as React.CSSProperties}>{w.l}<i /><small>{w.m >= 1 ? Math.round(w.m) + '분' : '-'}</small></span>)}</div>{pr.streak > 1 && <p>{pr.streak}일째 이어서 공부하고 있습니다.</p>}</section>
        <section className="card"><h2>자주 틀리는 유형</h2>{weak.length ? <ul className="weak">{weak.map(w => { const l = at.filter(a => a.part === w.part && a.type === w.type && a.g && !a.ok).at(-1)?.g, u = g?.find(x => x.id === l); return <li key={w.part + w.type}><div><b>{w.part ? 'Part ' + w.part : '문법'} {typeLabel(w.part, w.type)}</b><small className="muted">{w.n}문제 중 {w.ok}문제 맞힘</small></div>{u && <Link className="link" to={`/grammar/${u.id}`}>{u.title} 다시 보기</Link>}{w.part === 5 && <Link className="link" to={`/p5/run?t=${w.type}&n=10`}>10문제 더 풀기</Link>}</li>; })}</ul> : <p className="muted sm">한 유형을 3문제 넘게 풀면 여기에 나옵니다.</p>}</section><Timer /></div></div></main>;
}
export const WEAK = [['words', '단어'], ['grammar', '문법'], ['p5', 'Part 5'], ['p6', 'Part 6'], ['p7', 'Part 7'], ['lc', 'LC']] as const;
export function GoalForm({ s, onSave, label }: { s: Settings; onSave: () => void; label: string }) {
  const [f, setF] = useState(s); const num = (k: 'cur' | 'lc' | 'rc' | 'goal' | 'minutes' | 'daily', l: string, max: number, step = 5) => <label>{l}<input type="number" inputMode="numeric" min={0} max={max} step={step} value={f[k] || ''} placeholder="모름" onChange={e => { const v = Math.max(0, Math.min(max, +e.target.value)); setF({ ...f, [k]: v, ...(k === 'lc' ? { cur: v + f.rc } : k === 'rc' ? { cur: f.lc + v } : {}) }); }} /></label>;
  return <form className="goal" onSubmit={async e => { e.preventDefault(); const reset = !s.planStart || f.period !== s.period || f.date !== s.date; await saveSettings({ ...f, goal: f.goal || 900, minutes: Math.max(10, f.minutes || 60), daily: Math.max(5, f.daily || 30), planStart: reset ? dayKey() : s.planStart, setup: true }); onSave(); }}>
    <fieldset><legend>점수</legend><div className="fields">{num('goal', '목표 점수', 990)}{num('cur', '현재 점수', 990)}{num('lc', 'LC', 495)}{num('rc', 'RC', 495)}</div></fieldset>
    <fieldset><legend>기간</legend><div className="fields"><label>시험 날짜<input type="date" min={dayKey()} value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /></label>{!f.date && <label>직접 정하기 (일)<input type="number" min={3} max={365} value={f.period} onChange={e => setF({ ...f, period: Math.max(3, Math.min(365, +e.target.value || 30)) })} /></label>}</div>{!f.date && <Seg label="학습 기간" v={f.period} set={v => setF({ ...f, period: v })} opts={PERIODS.map(p => [p, p + '일'] as const)} />}</fieldset>
    <fieldset><legend>하루 분량</legend><div className="fields">{num('minutes', '공부 시간(분)', 600, 10)}{num('daily', '새 단어(개)', 300, 5)}</div></fieldset>
    <fieldset><legend>약한 부분</legend><div className="chips">{WEAK.map(([k, l]) => <button type="button" key={k} className="chip" aria-pressed={f.weak.includes(k)} onClick={() => setF({ ...f, weak: f.weak.includes(k) ? f.weak.filter(x => x !== k) : [...f.weak, k] })}>{l}</button>)}</div></fieldset><button className="btn">{label}</button></form>;
}
function Setup({ s }: { s: Settings }) { return <main className="page setup"><p className="logo-t">TOEIC Study Lab</p><h1>시험이 언제인가요?</h1><p className="muted">남은 날짜와 하루 공부 시간에 맞춰 매일 할 일을 나눕니다. 나중에 설정에서 바꿀 수 있습니다. 기록은 이 기기에만 남습니다.</p><section className="card"><GoalForm s={s} label="시작하기" onSave={() => window.scrollTo(0, 0)} /></section><button className="link" onClick={() => saveSettings({ setup: true, planStart: dayKey() })}>나중에 정하고 둘러보기</button><p className="muted sm">ETS와 관계없이 만든 학습 앱입니다. TOEIC은 ETS의 등록상표입니다.</p></main>; }
export { Bar };
