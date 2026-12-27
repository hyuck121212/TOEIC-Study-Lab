"""합성 음성을 음성 인식(faster-whisper)으로 받아써 대본과 견준다. 사람이 듣는 검수를 대신하지는 못하고, 빠진 문장이나 크게 잘못 읽은 곳을 찾는다.
사용: python pipeline/asr_check.py lc [개수] | words [개수]"""
import json, os, random, re, subprocess, sys, difflib
import imageio_ffmpeg, numpy as np
from faster_whisper import WhisperModel
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); m = WhisperModel(os.environ.get("ASR", "base.en"), device="cpu", compute_type="int8", cpu_threads=4, download_root=os.environ.get("ASR_CACHE"))
N = lambda s: re.findall(r"[a-z0-9']+", s.lower().replace("-", " ").replace("’", "'"))
mode, n = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 40; rnd = random.Random(5); rows = []
pcm = lambda p: np.frombuffer(subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-i", p, "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout, dtype="<f4")
hear = lambda p, **k: " ".join(s.text for s in m.transcribe(pcm(p), language="en", beam_size=2, condition_on_previous_text=False, **k)[0])
if mode == "lc":
    L = json.load(open(f"{R}/public/data/lc.json", encoding="utf-8")); L = [x for x in L if os.path.exists(f"{R}/public/audio/lc/{x['id']}.mp3")]
    for x in rnd.sample(L, min(n, len(L))):
        a, b = N(" ".join(s[1] for s in x["say"])), N(hear(f"{R}/public/audio/lc/{x['id']}.mp3")); rows.append((difflib.SequenceMatcher(None, a, b, autojunk=False).ratio(), x["id"], len(a), len(b)))
    rows.sort(); print("평균 일치율", round(sum(r[0] for r in rows) / len(rows), 3), "파일", len(rows)); print("낮은 순", rows[:8])
else:
    V = [w["w"] for w in json.load(open(f"{R}/public/data/vocab.json", encoding="utf-8")) if len(w["w"]) > 4]; ok = 0; bad = []
    for w in rnd.sample(V, n):
        t = "".join(N(hear(f"{R}/public/audio/w/{re.sub('^con$', 'con_', re.sub('[^a-z0-9]+', '_', w.lower()))}.mp3"))); g = difflib.SequenceMatcher(None, w.lower(), t).ratio(); ok += g > .8; g <= .8 and bad.append((w, t))
    print(f"단어 {n}개 중 비슷하게 인식 {ok}개"); print(bad)
