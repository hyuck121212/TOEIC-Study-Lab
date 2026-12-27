import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { addTime, db, DEFAULTS, loadSettings, type Settings } from './db';
export function useLoad<T>(f: () => Promise<T>, deps: unknown[] = []) {
  const [v, set] = useState<T>(); const [err, setErr] = useState('');
  useEffect(() => { let on = true; f().then(x => on && set(x), e => on && setErr(String(e.message ?? e))); return () => { on = false; }; }, deps); // eslint-disable-line
  return [v, err] as const;
}
const C = createContext<Settings>(DEFAULTS);
export function SettingsProvider({ children }: { children: ReactNode }) {
  const s = useLiveQuery(loadSettings);
  useEffect(() => {
    if (!s) return; const r = document.documentElement; if (s.theme) r.dataset.theme = s.theme; else delete r.dataset.theme; r.style.fontSize = s.size + 'px';
    try { s.theme ? localStorage.setItem('tsl-theme', s.theme) : localStorage.removeItem('tsl-theme'); localStorage.setItem('tsl-size', String(s.size)); } catch { /* 저장 불가 */ }
  }, [s]);
  return s ? <C.Provider value={s}>{children}</C.Provider> : null;
}
export const useSettings = () => useContext(C);
/** 화면이 보이고 최근 2분 안에 조작이 있었던 시간만 공부 시간으로 센다. */
export function useStudyTime(area: string) {
  useEffect(() => {
    let last = Date.now(), act = Date.now(); const touch = () => { act = Date.now(); };
    const flush = () => { const n = Date.now(), d = Math.min(30, Math.round((n - last) / 1000)); last = n; if (d > 0 && !document.hidden && n - act < 120000) addTime(area, d); };
    const i = setInterval(flush, 15000); const ev = ['pointerdown', 'keydown', 'scroll', 'touchstart']; ev.forEach(e => window.addEventListener(e, touch, { passive: true }));
    return () => { flush(); clearInterval(i); ev.forEach(e => window.removeEventListener(e, touch)); };
  }, [area]);
}
export function useKeys(f: (k: string, e: KeyboardEvent) => void) {
  const r = useRef(f); r.current = f;
  useEffect(() => { const h = (e: KeyboardEvent) => { const t = e.target as HTMLElement; if (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || e.metaKey || e.ctrlKey || e.altKey) return; r.current(e.key, e); }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, []);
}
export const useFavs = () => { const l = useLiveQuery(() => db.favs.toCollection().primaryKeys()); return new Set(l ?? []); };
export const useTitle = (t: string) => useEffect(() => { document.title = t ? `${t} · TOEIC Study Lab` : 'TOEIC Study Lab'; }, [t]);
