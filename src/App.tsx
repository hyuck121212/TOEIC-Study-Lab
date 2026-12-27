import { Component, useEffect, useState, type ReactNode } from 'react';
import { HashRouter, Link, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { SettingsProvider, useSettings } from './lib/hooks';
import { scheduleReminder } from './lib/notify';
import { stop } from './lib/speech';
import { WordProvider } from './components/text';
import { Timer } from './components/timer';
import { Icon } from './components/ui';
import { Home } from './pages/home';
import { ReviewPage, VocabPage, VocabStudy, WordPage } from './pages/vocab';
import { GrammarPage, UnitPage } from './pages/grammar';
import { LcPage, LcRun, P5Page, P5Run, SetPage, SetRun, WrongPage } from './pages/practice';
import { ExamPage, ExamRunPage, ResultPage } from './pages/exam';
import { PPPage } from './pages/paraphrase';
import { PlanPage, PrintPage, SearchPage, SettingsPage, StatsPage } from './pages/tools';
const NAV: [string, string, string][][] = [[['/', 'home', '오늘의 학습'], ['/plan', 'plan', '학습 계획']], [['/vocab', 'book', '단어장'], ['/review', 'review', '단어 복습'], ['/grammar', 'grammar', '문법'], ['/paraphrase', 'swap', '패러프레이징']], [['/p5', 'p5', 'Part 5'], ['/p6', 'p6', 'Part 6'], ['/p7', 'p7', 'Part 7'], ['/lc', 'lc', 'LC']], [['/exam', 'exam', '실전 모의고사'], ['/wrong', 'wrong', '오답노트'], ['/stats', 'stats', '학습 분석']], [['/print', 'print', 'PDF 학습자료'], ['/settings', 'gear', '설정']]];
const TABS: [string, string, string][] = [['/', 'home', '오늘'], ['/review', 'review', '복습'], ['/vocab', 'book', '단어'], ['/p5', 'p5', '문제']];
export const Mark = ({ s = 30 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#1F5B4B" />{[14, 24, 34, 44].map((y, i) => <rect key={y} x="8" y={y} width="7" height="5" rx="1" fill="#fff" opacity=".55" />)}{[[24, 20], [38, 20], [52, 20], [24, 34], [38, 34], [52, 34], [24, 48], [38, 48], [52, 48]].map(([x, y], i) => [1, 3, 8].includes(i) ? <ellipse key={i} cx={x} cy={y} rx="5.4" ry="6.6" fill="#FFE164" /> : <ellipse key={i} cx={x} cy={y} rx="4.7" ry="5.9" fill="none" stroke="#fff" strokeWidth="1.8" opacity=".8" />)}</svg>;
/** 한 화면에서 오류가 나도 앱 전체가 멈추지 않게 한다. 다른 메뉴로 옮기면 다시 그린다. */
class Guard extends Component<{ children: ReactNode; at: string }, { e?: Error }> {
  state: { e?: Error } = {}; static getDerivedStateFromError(e: Error) { return { e }; }
  componentDidUpdate(p: { at: string }) { if (p.at !== this.props.at && this.state.e) this.setState({ e: undefined }); }
  render() { return this.state.e ? <main className="page"><h1>이 화면을 열지 못했습니다</h1><p>학습 기록은 그대로 있습니다. 새로 고침하거나 다른 메뉴로 이동해 주세요.</p><p className="muted sm">{this.state.e.message}</p><div className="row"><button className="btn" onClick={() => location.reload()}>새로 고침</button></div></main> : this.props.children; }
}
const SetRoute = () => { const { id = '' } = useParams(); return <SetRun id={id} />; };
function Shell() {
  const loc = useLocation(), [more, setMore] = useState(false), s = useSettings(), focus = /\/(run|study|set)\b|^\/exam\/run/.test(loc.pathname);
  useEffect(() => { window.scrollTo(0, 0); setMore(false); stop(); }, [loc.pathname]); useEffect(() => { if (s.remind && 'Notification' in window && Notification.permission === 'granted') scheduleReminder(s.remind); }, []); // eslint-disable-line
  useEffect(() => { let h: any; import('@capacitor/core').then(async ({ Capacitor }) => { if (Capacitor.isNativePlatform()) { const { App } = await import('@capacitor/app'); h = await App.addListener('backButton', ({ canGoBack }) => canGoBack ? window.history.back() : App.exitApp()); } }); return () => h?.remove(); }, []);
  const L = ({ x }: { x: [string, string, string] }) => <NavLink to={x[0]} end={x[0] === '/'}><Icon n={x[1]} /><span>{x[2]}</span></NavLink>;
  return <div className={'app' + (focus ? ' focus' : '')}><a className="skip" href="#main" onClick={e => { e.preventDefault(); document.querySelector<HTMLElement>('main')?.focus(); }}>본문으로 건너뛰기</a>
    <nav className="rail" aria-label="주 메뉴"><Link to="/" className="brand"><Mark /><b>TOEIC<br />Study Lab</b></Link><Link to="/search" className="railsearch"><Icon n="search" s={18} /> 검색</Link>{NAV.map((g, i) => <div key={i}>{g.map(x => <L key={x[0]} x={x} />)}</div>)}</nav>
    <Guard at={loc.pathname + loc.search}><Routes><Route path="/" element={<Home />} /><Route path="/vocab" element={<VocabPage />} /><Route path="/vocab/study" element={<VocabStudy />} /><Route path="/vocab/w/:w" element={<WordPage />} /><Route path="/review" element={<ReviewPage />} /><Route path="/grammar" element={<GrammarPage />} /><Route path="/grammar/:id" element={<UnitPage />} /><Route path="/p5" element={<P5Page />} /><Route path="/p5/run" element={<P5Run />} /><Route path="/p6" element={<SetPage key="6" part={6} />} /><Route path="/p7" element={<SetPage key="7" part={7} />} /><Route path="/set/:id" element={<SetRoute />} /><Route path="/lc" element={<LcPage />} /><Route path="/lc/run" element={<LcRun />} /><Route path="/exam" element={<ExamPage />} /><Route path="/exam/run/:id" element={<ExamRunPage />} /><Route path="/exam/result/:id" element={<ResultPage />} /><Route path="/paraphrase" element={<PPPage />} /><Route path="/wrong" element={<WrongPage />} /><Route path="/stats" element={<StatsPage />} /><Route path="/plan" element={<PlanPage />} /><Route path="/settings" element={<SettingsPage />} /><Route path="/print" element={<PrintPage />} /><Route path="/search" element={<SearchPage />} /><Route path="*" element={<main className="page"><h1>없는 페이지입니다</h1><Link className="btn" to="/">오늘의 학습으로</Link></main>} /></Routes></Guard>
    {loc.pathname !== '/' && !loc.pathname.startsWith('/exam/run') && <Timer pill />}<nav className="tabs" aria-label="하단 메뉴">{TABS.map(x => <L key={x[0]} x={x} />)}<button aria-expanded={more} onClick={() => setMore(!more)}><Icon n="more" /><span>전체</span></button></nav>
    {more && <div className="sheetmenu" onClick={() => setMore(false)}><div onClick={e => e.stopPropagation()}>{[['/search', 'search', '검색'] as [string, string, string], ...NAV.flat()].map(x => <Link key={x[0]} to={x[0]} onClick={() => setMore(false)}><Icon n={x[1]} s={22} />{x[2]}</Link>)}</div></div>}</div>;
}
export const App = () => <SettingsProvider><HashRouter><WordProvider><Shell /></WordProvider></HashRouter></SettingsProvider>;
