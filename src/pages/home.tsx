import { Timer } from '../components/timer';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { getGrammar } from '../lib/content';
import { dayKey, db, saveSettings, type Settings } from '../lib/db';
import { useLoad, useSettings, useTitle } from '../lib/hooks';
import { DOW, typeLabel } from '../lib/labels';
import { daysLeft, PERIODS, phaseOf, todayTasks, type Task } from '../lib/plan';
import { progress } from '../lib/progress';
import { weakSkills } from '../lib/recommend';
import { Bar, dur, Icon, Loading, pct, Seg } from '../components/ui';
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
  return <main className="page home"><header className="page-h"><div><p className="muted">{d.getMonth() + 1}월 {d.getDate()}일 {DOW[d.getDay()]}요일</p><h1>오늘의 학습</h1></div><Link to="/plan" className="dday"><b className="num">{s.date ? `D-${D}` : `${D}일`}</b><small>{s.date ? '시험까지' : '계획 남음'}</small></Link></header>
    <div className="hgrid"><section className="sheet"><div className="sheet-h"><div><b>{phaseOf(s)}</b><span className="muted sm"> 목표 {s.goal}점 · 약 {Math.round(tasks.reduce((a, t) => a + t.min, 0))}분</span></div><span className="num">{done}/{tasks.length}</span></div>
      <ol>{tasks.map((t, i) => { const c = dn(t), ok = c >= t.n; return <li key={t.key} className={ok ? 'ok' : nx === t ? 'cur' : ''}><span className="num no">{i + 1}</span><Link to={t.to}><b>{t.title}</b><small>{t.n}{t.unit} · {Math.max(1, Math.round(t.min))}분</small></Link><span className="bub" aria-label={`${c}/${t.n} 완료`}>{Array.from({ length: Math.min(5, t.n) }, (_, k) => <i key={k} className={'omr' + (c / t.n >= (k + 1) / Math.min(5, t.n) ? ' on' : '')} />)}</span></li>; })}</ol>
      {nx ? <Link className="btn full" to={nx.to}>{frac > 0 ? '이어서 하기' : '시작하기'}: {nx.title}</Link> : <p className="verdict">오늘 계획을 모두 마쳤습니다. 내일 할 일은 진도에 맞춰 다시 짭니다.</p>}</section>
      <div className="side"><section className="card"><h2>이번 주</h2><div className="week" role="img" aria-label={week.map(w => `${w.l} ${Math.round(w.m)}분`).join(', ')}>{week.map((w, i) => <span key={i}><i style={{ height: `${Math.min(1, w.m / Math.max(s.minutes, 1)) * 100}%` }} className={w.m >= s.minutes ? 'full' : ''} /><small>{w.l}</small></span>)}</div><p className="row"><span>오늘 <b className="num">{dur(pr.studied)}</b></span><span className="sp" /><span>연속 <b className="num">{pr.streak}일</b></span></p></section><Timer />
        <section className="card"><h2>먼저 고칠 부분</h2>{weak.length ? <ul className="weak">{weak.map(w => { const l = at.filter(a => a.part === w.part && a.type === w.type && a.g && !a.ok).at(-1)?.g, u = g?.find(x => x.id === l); return <li key={w.part + w.type}><div><b>{w.part ? 'Part ' + w.part : '문법'} {typeLabel(w.part, w.type)}</b><small className="muted">추정 정답률 {pct(w.p)}{w.streak >= 2 ? `, ${w.streak}번 연속 틀림` : ''}</small></div>{u && <Link className="link" to={`/grammar/${u.id}`}>{u.title} 복습</Link>}{w.part === 5 && <Link className="link" to={`/p5/run?t=${w.type}&n=10`}>새 문제 10개</Link>}</li>; })}</ul> : <p className="muted sm">유형마다 3문제 이상 풀면 약한 부분을 찾아 관련 문법과 새 문제를 추천합니다.</p>}</section></div></div>
    <section className="quick" aria-label="바로가기">{([['/vocab', 'book', '단어장', `${(pr.total.words - pr.remain.words).toLocaleString()}개 학습`], ['/grammar', 'grammar', '문법', `${pr.total.units - pr.remain.units}/${pr.total.units} 단원`], ['/p5', 'p5', 'Part 5', '유형별 문제'], ['/p7', 'p7', 'Part 7', '독해 지문'], ['/lc', 'lc', 'LC', '듣기 연습'], ['/exam', 'exam', '모의고사', '200문항']] as const).map(([to, ic, t, d]) => <Link key={to} to={to}><Icon n={ic} s={22} /><b>{t}</b><small>{d}</small></Link>)}</section></main>;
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
function Setup({ s }: { s: Settings }) { return <main className="page setup"><p className="logo-t">TOEIC Study Lab</p><h1>목표와 시험 날짜를 알려 주세요</h1><p className="muted">남은 날과 공부 시간에 맞춰 매일 할 일을 정해 드립니다. 나중에 언제든 바꿀 수 있고, 기록은 이 기기에만 저장됩니다.</p><section className="card"><GoalForm s={s} label="학습 시작하기" onSave={() => window.scrollTo(0, 0)} /></section><button className="link" onClick={() => saveSettings({ setup: true, planStart: dayKey() })}>설정 없이 둘러보기</button><p className="muted sm">ETS와 관계없는 독립 학습 서비스입니다. TOEIC은 ETS의 등록상표입니다.</p></main>; }
export { Bar };
