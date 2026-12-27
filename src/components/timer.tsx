import { useEffect, useState, useSyncExternalStore } from 'react';
import { useSettings } from '../lib/hooks';
import { chime } from '../lib/speech';
import { Icon } from './ui';
/** 집중 타이머. 화면을 옮기거나 새로 고쳐도 이어지도록 끝나는 시각을 저장한다. */
interface T { end: number; left: number; min: number }
const K = 'tsl-timer', rd = (): T => { try { return JSON.parse(localStorage.getItem(K)!) ?? { end: 0, left: 0, min: 25 }; } catch { return { end: 0, left: 0, min: 25 }; } };
let st = rd(); const subs = new Set<() => void>(), set = (t: T) => { st = t; localStorage.setItem(K, JSON.stringify(t)); subs.forEach(f => f()); };
const useT = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => st);
export function Timer({ pill }: { pill?: boolean }) {
  const t = useT(), s = useSettings(), [, tick] = useState(0), [done, setDone] = useState(false);
  useEffect(() => { if (!t.end) return; const i = setInterval(() => { tick(n => n + 1); if (st.end && Date.now() >= st.end) { set({ ...st, end: 0, left: 0 }); chime(true, s.sound); setDone(true); } }, 500); return () => clearInterval(i); }, [t.end, s.sound]);
  const left = t.end ? Math.max(0, t.end - Date.now()) : t.left, mm = Math.ceil(left / 1000), txt = `${String(Math.floor(mm / 60)).padStart(2, '0')}:${String(mm % 60).padStart(2, '0')}`, go = (min: number) => { setDone(false); set({ end: Date.now() + min * 6e4, left: 0, min }); }, pause = () => set({ ...t, end: 0, left }), resume = () => set({ ...t, end: Date.now() + left });
  if (pill) return t.end ? <button className="tpill num" aria-label={`집중 타이머 ${txt} 남음, 눌러서 일시 정지`} onClick={pause}>{txt}</button> : null;
  return <section className="card"><h2>집중 타이머</h2>{t.end || t.left ? <><p className="huge num" role="timer">{txt}</p><div className="row">{t.end ? <button className="btn ghost sm" onClick={pause}>일시 정지</button> : <button className="btn sm" onClick={resume}>이어서</button>}<button className="link" onClick={() => set({ ...t, end: 0, left: 0 })}>그만하기</button></div></> : <>{done && <p className="verdict"><Icon n="check" s={18} /> {t.min}분을 채웠습니다. 잠깐 쉬어 가세요.</p>}<div className="chips">{[10, 25, 50, 75].map(m => <button key={m} className="chip" onClick={() => go(m)}>{m}분</button>)}</div></>}</section>;
}
