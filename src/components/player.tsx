import { useEffect, useRef, useState } from 'react';
import { getTimes } from '../lib/content';
import { useLoad, useSettings } from '../lib/hooks';
import { recorder, speak, stop } from '../lib/speech';
import type { LcItem } from '../lib/types';
import { clock, Icon, Seg } from './ui';
import { En } from './text';

/** 받아쓰기 채점: 최장 공통 부분열로 맞은 낱말을 찾는다. */
export function dictDiff(want: string, got: string) {
  const n = (s: string) => s.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean), a = want.split(/\s+/).filter(Boolean), A = a.map(x => n(x).join('')), B = n(got);
  const L = Array.from({ length: A.length + 1 }, () => Array(B.length + 1).fill(0)); for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ok = A.map(() => false); let i = 0, j = 0; while (i < A.length && j < B.length) A[i] === B[j] ? (ok[i] = true, i++, j++) : L[i + 1][j] >= L[i][j + 1] ? i++ : j++;
  return a.map((w, k) => ({ w, ok: ok[k] || !A[k] }));
}
export function Player({ item, reveal, exam, onEnd }: { item: LcItem; reveal: boolean; exam?: boolean; onEnd?: () => void }) {
  const s = useSettings(); const [times] = useLoad(getTimes); const T = times?.[item.id] ?? [];
  const el = useRef<HTMLAudioElement>(null); const [t, setT] = useState(0), [d, setD] = useState(0), [on, setOn] = useState(false), [rate, setRate] = useState(1), [ab, setAb] = useState<[number, number] | null>(null), [a, setA] = useState<number | null>(null);
  const [script, setScript] = useState(false), [ko, setKo] = useState(false), [tool, setTool] = useState<'none' | 'dict' | 'shadow'>('none'), [k, setK] = useState(0), [typed, setTyped] = useState(''), [chk, setChk] = useState(false), [rec, setRec] = useState<string>(''), [recOn, setRecOn] = useState(false), stopRec = useRef<(() => Promise<string>) | null>(null), [err, setErr] = useState('');
  useEffect(() => { stop(); setT(0); setOn(false); setAb(null); setA(null); setScript(false); setTool('none'); setK(0); setTyped(''); setChk(false); setRec(''); setErr(''); if (exam) el.current?.play().catch(() => setErr('재생 버튼을 눌러 시작하세요.')); }, [item.id]); // eslint-disable-line
  useEffect(() => { if (el.current) el.current.playbackRate = rate; }, [rate, item.id]);
  const seek = (x: number, end?: number) => { const e = el.current; if (!e) return; setAb(end ? [x, end] : null); e.currentTime = x; e.play().catch(() => {}); };
  const tick = () => { const e = el.current!; setT(e.currentTime); if (ab && e.currentTime >= ab[1]) { if (tool === 'none' && a === null && ab[1] - ab[0] > 0 && loop.current) e.currentTime = ab[0]; else { e.pause(); setAb(null); } } };
  const loop = useRef(false); const lines = item.say.map(x => x[1]);
  const src = `audio/lc/${item.id}.mp3`; const canScript = reveal || script;
  return <section className="player">
    <audio ref={el} src={src} preload="auto" onTimeUpdate={tick} onLoadedMetadata={e => setD(e.currentTarget.duration)} onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => onEnd?.()} onError={() => setErr('음성 파일을 불러오지 못했습니다. 처음 한 번은 인터넷 연결이 필요합니다.')} />
    <div className="pl-main"><button className="pp" aria-label={on ? '일시정지' : '재생'} disabled={exam && on} onClick={() => { const e = el.current!; on ? e.pause() : e.play().catch(() => {}); }}><Icon n={on ? 'pause' : 'play'} s={24} /></button>
      {exam ? <div className="track"><i style={{ width: `${d ? t / d * 100 : 0}%` }} /></div> : <input type="range" aria-label="재생 위치" min={0} max={d || 1} step={0.1} value={t} onChange={e => { el.current!.currentTime = +e.target.value; setT(+e.target.value); }} />}<span className="num sm">{clock(t)} / {clock(d || 0)}</span></div>
    {err && <p className="err sm">{err}</p>}
    {!exam && <>
      <div className="row wrap"><Seg label="재생 속도" v={rate} set={setRate} opts={[[0.7, '0.7×'], [0.85, '0.85×'], [1, '1×'], [1.2, '1.2×']]} />
        <button className="chip" aria-pressed={!!ab && loop.current} onClick={() => { const e = el.current!; if (ab && loop.current) { loop.current = false; setAb(null); setA(null); } else if (a === null) setA(e.currentTime); else { loop.current = true; const p = a; setA(null); seek(p, Math.max(p + 0.5, e.currentTime)); } }}><Icon n="repeat" s={16} /> {ab && loop.current ? '반복 끄기' : a === null ? '구간 시작' : '구간 끝 · 반복'}</button>
        <button className="chip" aria-pressed={canScript} onClick={() => setScript(!script)}>{script ? '스크립트 숨기기' : '스크립트 보기'}</button><button className="chip" aria-pressed={ko} onClick={() => { setKo(!ko); setScript(true); }}>해석</button>
        <button className="chip" aria-pressed={tool === 'dict'} onClick={() => { setTool(tool === 'dict' ? 'none' : 'dict'); setK(0); setChk(false); setTyped(''); }}>받아쓰기</button><button className="chip" aria-pressed={tool === 'shadow'} onClick={() => { setTool(tool === 'shadow' ? 'none' : 'shadow'); setK(0); }}>쉐도잉</button></div>
      {tool !== 'none' && <div className="tool"><div className="row"><b>{k + 1} / {lines.length} 문장</b><button className="btn sm ghost" onClick={() => T[k] ? (loop.current = false, seek(T[k][0], T[k][1])) : speak(lines[k], s.accent, s.rate)}><Icon n="play" s={16} /> 문장 듣기</button><button className="link" disabled={!k} onClick={() => { setK(k - 1); setChk(false); setTyped(''); setRec(''); }}>이전</button><button className="link" disabled={k >= lines.length - 1} onClick={() => { setK(k + 1); setChk(false); setTyped(''); setRec(''); }}>다음</button></div>
        {tool === 'dict' ? <form onSubmit={e => { e.preventDefault(); setChk(true); }}><input className="en" autoComplete="off" spellCheck={false} aria-label="들은 문장 입력" placeholder="들은 대로 입력하세요" value={typed} onChange={e => { setTyped(e.target.value); setChk(false); }} /><button className="btn sm">확인</button>{chk && <p className="en dict">{dictDiff(lines[k], typed).map((x, i) => <span key={i} className={x.ok ? 'yes' : 'no'}>{x.w} </span>)}</p>}</form>
          : <div><p className="en">{lines[k]}</p><div className="row"><button className="btn sm" onClick={async () => { if (recOn) { setRec(await stopRec.current!()); setRecOn(false); } else try { stopRec.current = await recorder(); setRec(''); setRecOn(true); } catch { setErr('마이크를 사용할 수 없습니다. 브라우저의 마이크 권한을 확인해 주세요.'); } }}><Icon n="mic" s={16} /> {recOn ? '녹음 끝내기' : '따라 읽고 녹음'}</button>{rec && <audio controls src={rec} />}</div><p className="muted sm">녹음은 이 화면에서만 재생되고 저장되거나 전송되지 않습니다.</p></div>}</div>}
      {canScript && <ol className="script">{item.say.map((x, i) => { const line = item.part > 2 ? item.s![i] : null, kk = line ? line[2] : item.part === 2 ? (i ? item.cko?.[i - 1] : item.qko) : item.cko?.[i]; return <li key={i} className={T[i] && t >= T[i][0] && t < T[i][1] + 0.3 && t > 0 ? 'now' : ''}><button className="ib" aria-label="이 문장 듣기" onClick={() => { loop.current = false; T[i] ? seek(T[i][0], T[i][1]) : speak(x[1], s.accent); }}><Icon n="play" s={16} /></button><div>{line && <b className="who">{line[0]}</b>}<En t={x[1]} hints={item.w} />{ko && kk && <p className="ko">{kk}</p>}</div></li>; })}</ol>}
    </>}
  </section>;
}
