"""콘텐츠 자동 검사. 사용: python pipeline/validate.py [파일...]  (생략하면 content/ 전체)"""
import glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import ROOT, load_forms
HAN = re.compile(r"[가-힣]"); LETTER = re.compile(r"\([A-D]\)|[①②③④]|(첫|두|세|네) ?번째 (선택지|보기)")
HYPE = re.compile(r"빈출|자주 (출제|나오는 문제)|단골|기출")
P5T = set("pos noun pron adjadv agree tense voice gerinf part prep conj rel comp vocab colloc context mixed".split())
TOP = set("office hr meeting contract marketing sales finance bank manufacturing logistics travel hotel transport reservation food facility tech education notice email service advanced function general".split())
GID = {l.split("|")[0] for l in open(os.path.join(ROOT, "content/grammar_units.txt"), encoding="utf-8") if l.startswith("g")}
errs = []; seen = {}
def E(i, m): errs.append(f"{i}: {m}")
def ko(i, v, n):
    if not isinstance(v, str) or not HAN.search(v): E(i, f"{n} 한국어 없음")
    elif LETTER.search(v): E(i, f"{n} 위치 표현 사용: {v[:50]}")
    elif HYPE.search(v): E(i, f"{n} 출제 빈도 주장: {v[:50]}")
def en(i, v, n):
    if not isinstance(v, str) or not v.strip(): E(i, f"{n} 비어 있음")
    elif HAN.search(v): E(i, f"{n} 영어란에 한글")
def choices(i, c, k=4):
    if not isinstance(c, list) or len(c) != k: return E(i, f"선택지 {k}개 아님")
    for x in c: en(i, x, "선택지")
    if len({str(x).strip().lower() for x in c}) != k: E(i, "선택지 중복")
def norm(s): return re.sub(r"[^a-z ]", "", s.lower()).split()
def roles(i, st):
    if not re.search(r"\[[SVOCMJ] ", st or ""): return E(i, "st 표기 없음")
    if re.search(r"\[(?![SVOCMJ] )", st): E(i, "st 역할 기호 오류: " + st[:60])
def strip_st(st): return re.sub(r"\[[SVOCMJ] |\]", " ", st)
def p5(q, v=True, gram=False):
    i = q.get("id", "?")
    if i in seen: E(i, "id 중복")
    seen[i] = 1
    if not gram and q.get("t") not in P5T: E(i, "t 오류")
    if q.get("lv") not in (1, 2, 3, 4): E(i, "lv 오류")
    if q.get("g") and q["g"] not in GID: E(i, "g 오류")
    if q.get("q", "").count("____") != 1 or "_____" in q["q"]: E(i, "빈칸 수 오류")
    en(i, q.get("q"), "q"); choices(i, q.get("c"))
    for f in ("ko", "pt", "aim", "why", "tip"): ko(i, q.get(f), f)
    if len(q.get("x", [])) != 3: E(i, "x 3개 아님")
    for x in q.get("x", []): ko(i, x, "x")
    roles(i, q.get("st"))
    if q.get("c") and norm(strip_st(q.get("st", ""))) != norm(q["q"].replace("____", " " + q["c"][0] + " ")): E(i, "st가 정답 문장과 다름")
    if v:
        x = q.get("v") or {}
        if x.get("q", "").count("____") != 1: E(i, "변형 빈칸 오류")
        choices(i + "/v", x.get("c")); ko(i, x.get("why"), "v.why"); ko(i, x.get("ko"), "v.ko")
        if len(x.get("x") or []) != 3: E(i, "변형 오답 이유 3개 아님")
        for r in x.get("x") or []: ko(i, r, "v.x")
    if not q.get("w"): E(i, "w 없음")
def passage_qs(i, s, qs, docs=None):
    for n, q in enumerate(qs):
        j = f"{i}#{n+1}"; en(j, q.get("q"), "q"); ko(j, q.get("qko"), "qko"); choices(j, q.get("c"))
        ko(j, q.get("why"), "why")
        if len(q.get("x", [])) != 3: E(j, "x 3개 아님")
        for x in q.get("x", []):
            if q.get("t") == "insert": x = LETTER.sub("", x)
            ko(j, x, "x")
        if q.get("t") == "insert":
            if q.get("a") not in (0, 1, 2, 3): E(j, "insert a 없음")
            t = " ".join(x[0] for d in docs for x in d.get("s", []))
            if any(f"[{k}]" not in t for k in (1, 2, 3, 4)): E(j, "[1]~[4] 표시 부족")
        elif len(q.get("cko", [])) != 4: E(j, "cko 4개 아님")
        if not q.get("ev"): E(j, "ev 없음")
        for d, k in q.get("ev", []):
            try:
                D = docs[d]
                if isinstance(k, str): D["table"]["rows"][int(k[1:])]
                elif D["s"][k][0] == "¶": E(j, "ev가 ¶를 가리킴")
            except Exception: E(j, f"ev 범위 오류 {d},{k}")
        if q.get("t") == "cross" and len({d for d, _ in q.get("ev", [])}) < 2: E(j, "cross ev 문서 2개 미만")
        if q.get("t") in ("vocab", "intent"):
            m = re.search(r"[\"“](.+?)[\"”]", q.get("q", "")); t = " ".join(x[-2] if len(x) == 3 and docs[0].get("lc") else x[0] for d in docs for x in d.get("s", []))
            if not m: E(j, "따옴표 인용 없음")
            elif m.group(1).rstrip(".,?!").lower() not in t.lower(): E(j, f"인용이 지문에 없음: {m.group(1)}")
def sents(i, s):
    for x in s:
        if x[0] == "¶": continue
        en(i, x[0], "문장")
        if re.search(r"[A-Za-z]", x[0]) and not HAN.search(x[1]) : E(i, f"해석 없음: {x[0][:40]}")
def uid(i):
    if i in seen: E(i, "id 중복")
    seen[i] = 1
def f_grammar(a):
    for u in a:
        i = u["id"]; uid(i)
        if i not in GID: E(i, "단원 id 오류")
        for f in ("easy", "def"): ko(i, u.get(f), f)
        for f, n in (("formula", 1), ("st", 2), ("basic", 2), ("real", 2), ("cmp", 1), ("miss", 2), ("asked", 2), ("steps", 3), ("cards", 3), ("sum", 3)):
            if len(u.get(f, [])) < n: E(i, f"{f} {n}개 미만")
        for s in u.get("st", []): roles(i, s["st"]); ko(i, s["ko"], "st.ko")
        L = u.get("look", {})
        if L.get("dir") not in ("before", "after", "both"): E(i, "look.dir")
        for k in L.get("key", ["?"]):
            if k not in L.get("q", ""): E(i, f"look.key 없음: {k}")
        if L.get("q", "").count("____") != 1: E(i, "look.q 빈칸")
        if len(u.get("qs", [])) != 4: E(i, "qs 4개 아님")
        for q in u.get("qs", []): p5(q, v=False, gram=True)
def f_p5(a):
    for q in a: p5(q)
def f_p6(a):
    for p in a:
        i = p["id"]; uid(i); sents(i, p["s"]); t = " ".join(x[0] for x in p["s"])
        if [t.count(f"[[{k}]]") for k in (1, 2, 3, 4)] != [1] * 4: E(i, "빈칸 4개 아님")
        if len(p["qs"]) != 4 or sum(q["t"] == "sentence" for q in p["qs"]) != 1: E(i, "문항 구성 오류")
        ko(i, p.get("flow"), "flow")
        for n, q in enumerate(p["qs"]):
            j = f"{i}#{n+1}"; choices(j, q["c"]); ko(j, q["why"], "why"); ko(j, q.get("tip"), "tip")
            if q["t"] not in ("grammar", "vocab", "linker", "sentence"): E(j, "t")
            if len(q["x"]) != 3: E(j, "x")
            for x in q["x"]: ko(j, x, "x")
            if q["t"] == "sentence" and not any(x[0].strip() == f"[[{n+1}]]" for x in p["s"]): E(j, "문장 삽입 빈칸이 독립 항목이 아님")
            if not q.get("ev") or any(k >= len(p["s"]) or p["s"][k][0] == "¶" for k in q["ev"]): E(j, "ev 오류")
        w = len(t.split())
        if not 75 <= w <= 190: E(i, f"단어 수 {w}")
def f_p7(a):
    for p in a:
        i = p["id"]; uid(i)
        n = {"single": 1, "double": 2, "triple": 3}[p["set"]]
        if len(p["docs"]) != n: E(i, "문서 수")
        if n > 1 and len(p["qs"]) != 5: E(i, "복수 지문 5문항 아님")
        if n == 1 and not 2 <= len(p["qs"]) <= 4: E(i, "단일 지문 2~4문항 아님")
        if n > 1 and not any(q["t"] == "cross" for q in p["qs"]): E(i, "cross 없음")
        for d in p["docs"]:
            sents(i, d.get("s", []))
            if "table" in d and any(len(r) != len(d["table"]["cols"]) for r in d["table"]["rows"]): E(i, "표 열 수")
        passage_qs(i, None, p["qs"], p["docs"])
def f_lc(a):
    for p in a:
        i = p["id"]; uid(i)
        if i.startswith("p1"):
            choices(i, p["c"], 4); ko(i, p["why"], "why"); ko(i, p["alt"], "alt")
            if len(p["x"]) != 3 or len(p["cko"]) != 4: E(i, "x/cko 수")
            for k in p["cko"] + p["x"]: ko(i, k, "cko/x")
            if not p.get("credit") or not os.path.exists(os.path.join(ROOT, "public", p["img"])): E(i, "사진 또는 출처 없음")
        elif i.startswith("p2"):
            en(i, p["q"], "q"); choices(i, p["c"], 3); ko(i, p["qko"], "qko"); ko(i, p["why"], "why")
            if len(p["x"]) != 2 or len(p["cko"]) != 3: E(i, "x/cko 수")
        else:
            for s in p["s"]:
                if s[0] not in p["sp"]: E(i, f"화자 {s[0]}")
                en(i, s[1], "문장"); ko(i, s[2], "해석")
            if len(p["qs"]) != 3: E(i, "3문항 아님")
            d = {"s": [[s[1], s[2]] for s in p["s"]]}
            if p.get("graphic"):
                if not any(q["t"] == "graphic" for q in p["qs"]): E(i, "graphic 문항 없음")
                if any(len(r) != len(p["graphic"]["cols"]) for r in p["graphic"]["rows"]): E(i, "표 열 수")
            passage_qs(i, None, p["qs"], [d])
def f_paraphrase(a):
    for p in a:
        i = p["id"]; uid(i)
        k = p["a"].lower() + "|" + p["b"].lower()
        if k in seen: E(i, "쌍 중복 " + k)
        seen[k] = 1
        for f in ("ko", "note", "eko"): ko(i, p.get(f), f)
        for f in ("a", "b", "ea", "eb"): en(i, p.get(f), f)
def f_vocab(path):
    forms = load_forms(); src = path.replace(os.sep, "/").replace("content/vocab/", "content/vocab_src/"); done = []
    for n, l in enumerate(open(path, encoding="utf-8"), 1):
        l = l.rstrip("\n")
        if not l.strip(): continue
        p = l.split("|")
        if len(p) != 6: E(f"{os.path.basename(path)}:{n}", f"필드 {len(p)}개"); continue
        w, m, t, c, x, k = p; i = w; done.append(w)
        if "v/" + w in seen: E(i, "표제어 중복")
        seen["v/" + w] = 1
        if not re.match(r"(n|v|adj|adv|prep|conj|pron|det|num|int|aux)\.", m) or not HAN.search(m): E(i, "뜻 형식")
        if t not in TOP: E(i, "topic " + t)
        ko(i, k, "해석"); en(i, x, "예문")
        for cc in filter(None, c.split(";")):
            if cc.count("=") != 1 or not HAN.search(cc.split("=")[1]): E(i, "연어 형식 " + cc)
        fs = {w.lower()} | {f.lower() for f in forms.get(w, [])}; low = x.lower()
        if not any(re.search(r"(?<![a-z])" + re.escape(f) + r"(?![a-z])", low) for f in fs): E(i, f"예문에 표제어 없음: {x[:50]}")
        if not 5 <= len(x.split()) <= 22: E(i, "예문 길이")
    if os.path.exists(src):
        want = [l.split("\t")[0].strip() for l in open(src, encoding="utf-8") if l.strip()]
        miss = [w for w in want if w not in done]
        if miss: E(os.path.basename(path), f"누락 {len(miss)}개: {', '.join(miss[:15])}")
def f_vocab_deep(a):
    from common import load_wordlists
    L = load_wordlists()
    for p in a:
        i = p["w"]
        if i not in L: E(i, "표제어 목록에 없음")
        if "d/" + i in seen: E(i, "중복")
        seen["d/" + i] = 1
        if len(p.get("pat", [])) < 1 or len(p.get("ex", [])) != 2 or not p.get("mix"): E(i, "pat/ex/mix 수")
        for a_, b_ in p.get("pat", []) + p.get("ex", []) + p.get("mix", []): ko(i, b_, "해석")
        ko(i, p.get("note"), "note"); q = p["quiz"]; choices(i, q["c"]); ko(i, q["why"], "why")
        if q["q"].count("____") != 1 or len(q["x"]) != 3: E(i, "quiz 형식")
        for x in q["x"]: ko(i, x, "x")
H = dict(vocab_deep=f_vocab_deep, grammar=f_grammar, p5=f_p5, p6=f_p6, p7=f_p7, lc=f_lc, paraphrase=f_paraphrase)
def main():
    files = sys.argv[1:] or sorted(glob.glob(os.path.join(ROOT, "content/*/*.json")) + glob.glob(os.path.join(ROOT, "content/vocab/*.txt")))
    n = 0
    for p in files:
        kind = os.path.basename(os.path.dirname(os.path.abspath(p)))
        if kind == "vocab": f_vocab(os.path.abspath(p)); n += 1; continue
        if kind not in H: continue
        try: a = json.load(open(p, encoding="utf-8"))
        except Exception as e: E(p, f"JSON 오류 {e}"); continue
        n += len(a)
        try: H[kind](a)
        except Exception as e: E(p, f"구조 오류 {type(e).__name__} {e}")
    for e in errs[:80]: print("X", e)
    print(f"검사 {n}건, 오류 {len(errs)}건"); sys.exit(bool(errs))
if __name__ == "__main__": main()
