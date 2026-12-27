import { Capacitor } from '@capacitor/core';
import { slug } from './content';
const native = () => Capacitor.isNativePlatform();
let cur: HTMLAudioElement | null = null;
export const ACCENTS = [['en-US', '미국'], ['en-GB', '영국'], ['en-AU', '호주'], ['en-CA', '캐나다']] as const;
export function stop() { cur?.pause(); cur = null; try { speechSynthesis?.cancel(); } catch { /* 미지원 */ } if (native()) import('@capacitor-community/text-to-speech').then(m => m.TextToSpeech.stop()).catch(() => {}); }
export function voices(): SpeechSynthesisVoice[] { try { return speechSynthesis.getVoices().filter(v => /^en[-_]/i.test(v.lang)); } catch { return []; } }
export const hasAccent = (a: string) => native() || voices().some(v => v.lang.replace('_', '-').toLowerCase() === a.toLowerCase());
/** 기기 내장 음성으로 문장을 읽는다. 해당 억양 음성이 없으면 있는 영어 음성으로 읽는다. */
export async function speak(text: string, accent = 'en-US', rate = 0.95): Promise<void> {
  stop();
  if (native()) { const { TextToSpeech } = await import('@capacitor-community/text-to-speech'); return TextToSpeech.speak({ text, lang: accent, rate, pitch: 1, volume: 1, category: 'playback' }).catch(() => TextToSpeech.speak({ text, lang: 'en-US', rate })).catch(() => {}); }
  if (!('speechSynthesis' in window)) return;
  return new Promise(res => {
    const u = new SpeechSynthesisUtterance(text), vs = voices(), m = vs.filter(v => v.lang.replace('_', '-').toLowerCase() === accent.toLowerCase());
    u.voice = m.find(v => /natural|google|online/i.test(v.name)) ?? m[0] ?? vs[0] ?? null; u.lang = u.voice?.lang ?? accent; u.rate = rate; u.onend = u.onerror = () => res(); speechSynthesis.speak(u);
  });
}
/** 단어 발음: 미국식은 미리 만든 음성 파일, 다른 억양은 기기 음성 */
export async function sayWord(w: string, accent = 'en-US', rate = 1) {
  stop(); if (accent !== 'en-US') return speak(w, accent, rate);
  const a = new Audio(`audio/w/${slug(w)}.mp3`); a.playbackRate = rate; cur = a;
  try { await a.play(); await new Promise<void>(r => { a.onended = a.onpause = a.onerror = () => r(); }); } catch { if (cur === a) await speak(w, accent, rate); }
}
let ctx: AudioContext | null = null;
/** 짧고 부드러운 효과음. 정답은 두 음 상행, 오답은 낮은 한 음 */
export function chime(ok: boolean, on = true) {
  if (!on) return;
  try {
    ctx ??= new AudioContext(); const t0 = ctx.currentTime;
    for (const [f, d] of (ok ? [[659.3, 0], [880, 0.09]] : [[233.1, 0]]) as [number, number][]) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t0 + d); g.gain.linearRampToValueAtTime(ok ? 0.09 : 0.07, t0 + d + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d + (ok ? 0.38 : 0.28)); o.connect(g).connect(ctx.destination); o.start(t0 + d); o.stop(t0 + d + 0.45);
    }
  } catch { /* 소리 없이 계속 */ }
}
export async function recorder() {
  const s = await navigator.mediaDevices.getUserMedia({ audio: true }), r = new MediaRecorder(s), ch: Blob[] = [];
  r.ondataavailable = e => ch.push(e.data); r.start();
  return () => new Promise<string>(res => { r.onstop = () => { s.getTracks().forEach(t => t.stop()); res(URL.createObjectURL(new Blob(ch, { type: r.mimeType }))); }; r.stop(); });
}
