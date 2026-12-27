"""Kokoro-82M(Apache-2.0)로 발음·LC 음성을 미리 만든다. 이미 있는 파일은 건너뛴다.
사용: python pipeline/tts.py words [분할번호 분할수] | lc [분할번호 분할수]"""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import ROOT, load_wordlists
import numpy as np, onnxruntime as ort, imageio_ffmpeg
from kokoro_onnx import Kokoro
T = os.environ.get("TOEIC_TTS", "D:/toeic-build/tts"); FF = imageio_ffmpeg.get_ffmpeg_exe()
VOICE = {"w1": "af_heart", "w2": "bf_emma", "w3": "af_bella", "w4": "bf_isabella", "m1": "am_michael", "m2": "bm_george", "m3": "am_fenrir", "m4": "bm_fable"}
def slug(w): return re.sub(r"^(con|prn|aux|nul|com\d|lpt\d)$", r"\1_", re.sub(r"[^a-z0-9]+", "_", w.lower()))  # Windows 예약어는 파일 이름으로 못 쓴다
def engine(threads=4):
    o = ort.SessionOptions(); o.intra_op_num_threads = threads; o.inter_op_num_threads = 1
    return Kokoro.from_session(ort.InferenceSession(f"{T}/kokoro-v1.0.onnx", o, providers=["CPUExecutionProvider"]), f"{T}/voices-v1.0.bin")
def say(k, text, voice, speed=1.0):
    v = VOICE.get(voice, voice); a, sr = k.create(text, voice=v, speed=speed, lang="en-gb" if v[0] == "b" else "en-us")
    loud = np.where(np.abs(a) > 0.01)[0]
    if len(loud): a = a[max(0, loud[0] - int(.03 * sr)):loud[-1] + int(.08 * sr)]
    return a / max(1e-6, np.abs(a).max()) * .85, sr
def mp3(a, sr, path, kbps=32):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run([FF, "-v", "error", "-y", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", f"{kbps}k", path + ".tmp.mp3"], input=a.astype("<f4").tobytes(), check=True)
    os.replace(path + ".tmp.mp3", path)
def words(part, of):
    k = engine(); L = [w for i, w in enumerate(load_wordlists()) if i % of == part]; out = f"{ROOT}/public/audio/w/"
    for n, w in enumerate(L):
        p = out + slug(w) + ".mp3"
        if not os.path.exists(p): mp3(*say(k, w.capitalize() + ".", "w1", .92), p, 24)
        if n % 200 == 0: print(part, n, len(L), flush=True)
def lc(part, of):
    """public/audio/lc/<id>.mp3 와 문장 시작·끝 시각(public/data/lc_time/<id>.json)"""
    k = engine(); items = [x for i, x in enumerate(json.load(open(f"{ROOT}/public/data/lc.json", encoding="utf-8"))) if i % of == part]
    for x in items:
        p = f"{ROOT}/public/audio/lc/{x['id']}.mp3"; tp = f"{ROOT}/data/lc_time/{x['id']}.json"
        key = json.dumps(x["say"], ensure_ascii=False)
        if os.path.exists(p) and os.path.exists(tp) and json.load(open(tp, encoding="utf-8")).get("key") == key: continue
        buf, t, times, sr = [], 0.0, [], 24000
        for voice, text, gap in x["say"]:
            a, sr = say(k, text, voice, .97); buf += [a, np.zeros(int(gap * sr))]
            times.append([round(t, 2), round(t + len(a) / sr, 2)]); t += len(a) / sr + gap
        mp3(np.concatenate(buf), sr, p, 40); os.makedirs(os.path.dirname(tp), exist_ok=True)
        json.dump({"key": key, "t": times}, open(tp, "w", encoding="utf-8"), ensure_ascii=False); print(x["id"], round(t, 1), flush=True)
if __name__ == "__main__":
    a = sys.argv; globals()[a[1]](int(a[2]) if len(a) > 2 else 0, int(a[3]) if len(a) > 3 else 1)
