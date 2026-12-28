"""content/ 원고 + 외부 데이터 -> public/data/*.json. 보기 섞기, 발음기호, 유의어·파생어, 예문 보강, 모의고사 편성, 수량 집계."""
import bz2, csv, glob, hashlib, json, os, random, re, sys, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import ROOT, RAW, load_wordlists, load_forms
OUT = f"{ROOT}/public/data"; os.makedirs(OUT, exist_ok=True)
def rd(p): return json.load(open(p, encoding="utf-8"))
def load(kind): return [x for p in sorted(glob.glob(f"{ROOT}/content/{kind}/*.json")) for x in rd(p)]
def dump(n, o): json.dump(o, open(f"{OUT}/{n}.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
def seed(s): return random.Random(int(hashlib.md5(s.encode()).hexdigest()[:8], 16))
# 독립 재검토 결과: {문항 id: {"st":"ok|fixed|hold","note":""}}
REV = {}
for p in sorted(glob.glob(f"{ROOT}/content/reviews/*.json")): REV.update(rd(p))
def shuf(q, qid, k=4):
    """정답 우선(c[0]) 원고를 섞어 a(정답 위치)와 선택지별 해설 x를 맞춘다."""
    q = dict(q); q["id"] = qid; r = REV.get(qid); q["rv"] = r["st"] if r else "auto"
    if q.get("t") == "insert":
        a = q["a"]; x = list(q["x"]); x.insert(a, ""); q["x"] = x; return q
    order = list(range(k)); seed(qid).shuffle(order)
    xs = [""] + list(q["x"]); q["c"] = [q["c"][i] for i in order]
    if q.get("cko"): q["cko"] = [q["cko"][i] for i in order]
    q["x"] = [xs[i] for i in order]; q["a"] = order.index(0)
    # 숫자·시각만 있는 보기는 실제 시험처럼 오름차순으로 둔다
    nums = [re.sub(r"[^\d.]", "", c) for c in q["c"]]
    if all(re.fullmatch(r"\$?[\d,.]+%?", c.strip()) for c in q["c"]):
        o = sorted(range(k), key=lambda i: float(nums[i].strip(".") or 0)); a = q["a"]
        for f in ("c", "x", "cko"):
            if q.get(f): q[f] = [q[f][i] for i in o]
        q["a"] = o.index(a)
    return q
# 접두사·약어 조각처럼 단어장 표제어로 부적절한 항목은 제외
EXCLUDE = set('multi inter pre anti neo quasi semi non sub ex capita tuple pant et al etc vs per se re co ha eh oh um uh'.split())
def held(qid): return REV.get(qid, {}).get("st") == "hold"
def sets(items, key="qs"):
    out = []
    for p in items:
        p = dict(p); ids = [f"{p['id']}#{n+1}" for n in range(len(p[key]))]
        if any(held(i) for i in ids): continue
        p[key] = [shuf(q, i) for q, i in zip(p[key], ids)]; out.append(p)
    return out
# ---------- 발음 ----------
ARPA = dict(AA="ɑ", AE="æ", AH="ʌ", AO="ɔ", AW="aʊ", AY="aɪ", B="b", CH="tʃ", D="d", DH="ð", EH="e", ER="ɜr", EY="eɪ", F="f", G="ɡ", HH="h", IH="ɪ", IY="i", JH="dʒ", K="k", L="l", M="m", N="n", NG="ŋ", OW="oʊ", OY="ɔɪ", P="p", R="r", S="s", SH="ʃ", T="t", TH="θ", UH="ʊ", UW="u", V="v", W="w", Y="j", Z="z", ZH="ʒ")
VOW = {k for k in ARPA if k[0] in "AEIOU"}
ONSET = {tuple(x.split()) for x in "P L,P R,B L,B R,T R,D R,K L,K R,G L,G R,F L,F R,TH R,SH R,S P,S T,S K,S M,S N,S L,S W,T W,K W,D W,G W,HH W,S P L,S P R,S T R,S K R,S K W,P Y,B Y,K Y,F Y,V Y,M Y,HH Y,N Y,G Y,S P Y,S K Y".split(",")}
def to_ipa(ph):
    s = [(re.sub(r"\d", "", p), p[-1] if p[-1].isdigit() else "") for p in ph.split()]
    vs = [i for i, (b, _) in enumerate(s) if b in VOW]; marks = {}
    for n, v in enumerate(vs):
        if s[v][1] in "12" and s[v][1] and len(vs) > 1:
            st = v; lo = vs[n-1] + 1 if n else 0
            while st > lo:
                c = tuple(b for b, _ in s[st-1:v])
                if len(c) == 1 and c[0] != "NG" or c in ONSET or n == 0: st -= 1
                else: break
            marks[st] = "ˈ" if s[v][1] == "1" else "ˌ"
    out = ""
    for i, (b, d) in enumerate(s):
        out += marks.get(i, ""); out += "ə" if b == "AH" and d == "0" else "ər" if b == "ER" and d == "0" else ARPA[b]
    return out
def cmu():
    d = {}
    for l in open(f"{RAW}/cmudict/cmudict.dict", encoding="utf-8"):
        w, ph = l.split("#")[0].strip().split(" ", 1); d.setdefault(re.sub(r"\(\d\)", "", w), ph)
    return d
# ---------- WordNet ----------
class WN:
    P = dict(noun="n", verb="v", adj="adj", adv="adv")
    def __init__(s):
        s.idx = {}; s.dat = {}
        with zipfile.ZipFile(f"{RAW}/oewn/oewn.zip") as z:
            for f, p in s.P.items():
                base = next(n for n in z.namelist() if n.endswith("data." + f)).rsplit("/", 1)[0]
                for l in z.read(f"{base}/index.{f}").decode("utf-8").splitlines():
                    if l.startswith(" ") or len(l.split()) < 6: continue
                    a = l.split(); np_ = int(a[3]); s.idx[(a[0].replace("_", " ").lower(), p)] = a[6 + np_:]
                for l in z.read(f"{base}/data.{f}").decode("utf-8").splitlines():
                    if l.startswith(" ") or len(l.split()) < 6: continue
                    a = l.split("|")[0].split(); n = int(a[3], 16)
                    ws = [re.sub(r"\(\w+\)$", "", a[4 + 2*i]).replace("_", " ") for i in range(n)]
                    k = 4 + 2*n; m = int(a[k]); pt = [tuple(a[k+1+4*i:k+5+4*i]) for i in range(m)]
                    s.dat[(p, a[0])] = (ws, pt)
    CP = dict(n="n", v="v", a="adj", s="adj", r="adv")
    def look(s, w, pos, known, zipf):
        syn, ant, fam = {}, {}, {}
        for p in pos:
            for rank, off in enumerate(s.idx.get((w.lower(), p), [])[:12]):
                ws, pt = s.dat[(p, off)]
                low = [x.lower() for x in ws]
                if w.lower() not in low: continue
                me = low.index(w.lower()) + 1
                if rank < 2:
                    for x in ws:
                        if x.lower() != w.lower() and x in known: syn.setdefault(x, rank)
                for sym, o, pp, st in pt:
                    a, b = int(st[:2], 16), int(st[2:], 16); q = s.CP[pp]
                    if a not in (0, me) or (q, o) not in s.dat: continue
                    t = s.dat[(q, o)][0]
                    if sym == "!" and b and rank < 4: ant.setdefault(t[b-1], 1)
                    if sym in ("+", "\\") and b:
                        x = t[b-1]
                        if x.lower() != w.lower() and x[:3].lower() == w[:3].lower() and " " not in x: fam.setdefault(x, q)
        return list(syn)[:5], [x for x in ant if x in known or len(x) < 12][:3], [[x, q] for x, q in fam.items() if x in known or zipf.get(x.lower())][:6]
POSN = {"n": "noun", "v": "verb", "adj": "adj", "adv": "adv", "prep": "prep", "conj": "conj", "pron": "pron", "det": "det", "num": "num", "int": "intj"}
BAD = re.compile(r"\b(kill\w*|dead|die[ds]?|sex\w*|god|jesus|war|gun|drunk|damn|hell|murder\w*|suicid\w*|naked|bastard|stupid|idiot|fat|ugly|hate|blood|terroris\w*|nazi|jew\w*|muslim\w*|islam\w*|christian\w*|drug\w*|rape\w*|bomb\w*|corpse|Trump|Putin|Hitler)\b", re.I)
def tatoeba():
    c = f"{RAW}/tatoeba/pairs_cache.json"  # 원본 해석에 시간이 걸려 한 번만 계산한다(원본을 새로 받으면 지울 것)
    if os.path.exists(c): return rd(c)
    def rows(n):
        with bz2.open(f"{RAW}/tatoeba/{n}.tsv.bz2", "rt", encoding="utf-8") as f:
            for l in f: yield l.rstrip("\n").split("\t")
    ko = {r[0]: r for r in rows("kor")}; lk = {}
    for a, b in rows("links"): lk.setdefault(b, a)
    out = []
    for r in rows("eng"):
        if r[0] in lk and lk[r[0]] in ko:
            k = ko[lk[r[0]]]; n = len(r[2].split())
            if 5 <= n <= 14 and not BAD.search(r[2]) and re.search(r"[다요까죠세네어아야지][.?!]$", k[2]) and r[2][-1:] in ".?!": out.append((r[2], k[2], r[0], r[3], k[3]))
    json.dump(out, open(c, "w", encoding="utf-8"), ensure_ascii=False); return out
def build_vocab():
    lists = load_wordlists(); forms = load_forms(); cd = cmu(); wn = WN(); known = set(lists); rows = {}
    zipf = {f.lower(): 1 for fs in forms.values() for f in fs}
    for p in sorted(glob.glob(f"{ROOT}/content/vocab/*.txt")):
        for l in open(p, encoding="utf-8"):
            f = l.rstrip("\n").split("|")
            if len(f) == 6 and f[0] in lists: rows.setdefault(f[0], f)
    wk = {}
    for l in open(f"{RAW}/wiktionary/en_filtered.jsonl", encoding="utf-8"):
        d = json.loads(l); wk.setdefault(d["word"], []).append(d)
    deep = {x["w"]: x for x in load("vocab_deep")}
    tat = {}
    for t in tatoeba():
        for tok in set(re.findall(r"[a-z']+", t[0].lower())): tat.setdefault(tok, []).append(t)
    tfix = json.load(open(f"{ROOT}/content/tatoeba_fix.json", encoding="utf-8"))
    rev = {}
    for w, fs in forms.items():
        for x in fs: rev.setdefault(x.lower(), w)
    low = set(open(f"{ROOT}/content/vocab_low.txt", encoding="utf-8").read().split())  # 업무 지문과 거리가 먼 단어: 사전에는 두되 새 단어로는 맨 끝에 낸다
    out = []; used = set(); st = dict(ko_match=0, ko_nomatch=0, ko_noref=0, tatoeba=0)
    for w, li in lists.items():
        if w not in rows or w in EXCLUDE: continue
        _, m, topic, co, ex, exko = rows[w]
        ms = [[a.strip(), b.strip()] for a, b in re.findall(r"(n|v|adj|adv|prep|conj|pron|det|num|int|aux)\.\s*([^;]+(?:;(?!\s*(?:n|v|adj|adv|prep|conj|pron|det|num|int|aux)\.)[^;]+)*)", m)]
        pos = [a for a, _ in ms]; syn, ant, fam = wn.look(w, pos, known, zipf)
        ipa = to_ipa(cd[w.lower()]) if w.lower() in cd else next((re.sub(r"[/\[\]]", "", i) for d in wk.get(w, []) for t, i in d["ipa"] if i.startswith("/")), "")
        ref = [k for d in wk.get(w, []) for _, k in d["ko"]]; mine = m
        if not ref: chk = 0; st["ko_noref"] += 1
        else:
            hit = any((s := re.sub(r"(하다|되다|시키다|이다|적인|의|한|하게|히|다)$", "", re.sub(r"\(.*?\)", "", k).strip())) and (len(s) > 1 and s in mine or len(s) == 1 and s in mine) for k in ref)
            chk = 1 if hit else 2; st["ko_match" if hit else "ko_nomatch"] += 1
        exs = [[ex, exko]]
        fs = list(dict.fromkeys(f for f in forms.get(w, []) if f.lower() != w.lower()))
        for t in sorted(tat.get(w.lower(), []), key=lambda t: abs(len(t[0].split()) - 9))[:6]:
            if t[2] not in used and li.get("NGSL", 9999) > 300:
                used.add(t[2]); k = str(t[2]); fx = tfix.get(k, t)  # 통독해서 고친 문장은 바꿔 넣고, 학습에 맞지 않는 문장(null)은 뺀다
                if fx: exs.append([fx[0], fx[1], f"Tatoeba #{t[2]} ({t[3]}, {t[4]})" + (", 문장이나 번역을 고침" if k in tfix else "")]); st["tatoeba"] += 1
                break
        lv = (1 if li["NGSL"] <= 1000 else 2) if "NGSL" in li else 3 if "TSL" in li else 4
        e = dict(w=w, m=ms, t=topic, lv=lv, ipa=ipa, f=fs, co=[c.split("=") for c in co.split(";") if c.count("=") == 1], ex=exs, src="·".join(li), chk=chk)
        for k, v in (("syn", syn), ("ant", ant), ("fam", fam)):
            if v: e[k] = v
        if w in deep:
            d = dict(deep[w]); d.pop("w"); e["ex"] = [e["ex"][0]] + d.pop("ex", []) + e["ex"][1:]
            if held("vq-" + w): d.pop("quiz", None)
            if d.get("quiz"): d["quiz"] = shuf(d["quiz"], "vq-" + w)
            e["d"] = d
        if w in low: e["lo"] = 1
        if REV.get("v/" + w): e["rv"] = REV["v/" + w]["st"]
        out.append(e)
    # 기본 목록은 시험에 쓰이는 단어부터: 심화 해설이 있는 단어 → 업무 주제 단어 → 일반 단어 → 거리가 먼 단어
    out.sort(key=lambda e: (e.get("lo", 0), "d" not in e, {3: 0, 2: 1, 4: 2, 1: 3}[e["lv"]] + 2 * (e["t"] == "general")))
    dump("vocab", out); return out, st
def main():
    vocab, st = build_vocab()
    g = load("grammar"); order = {l.split("|")[0]: l.strip().split("|") for l in open(f"{ROOT}/content/grammar_units.txt", encoding="utf-8") if l.startswith("g")}
    for u in g:
        u["cat"], u["title"] = order[u["id"]][1:]; u["qs"] = [shuf(q, q["id"]) for q in u["qs"] if not held(q["id"])]
    g.sort(key=lambda u: u["id"]); dump("grammar", g)
    p5 = []
    for q in load("p5"):
        if held(q["id"]): continue
        q = shuf(q, q["id"]); v = q.get("v")
        if v and held(q["id"] + "/v"): q.pop("v"); v = None
        if v: o = list(range(4)); seed(q["id"] + "v").shuffle(o); q["v"] = dict(q=v["q"], c=[v["c"][i] for i in o], a=o.index(0), why=v["why"], **({"ko": v["ko"], "x": [([""] + v["x"])[i] for i in o]} if v.get("ko") else {}))
        p5.append(q)
    p6 = sets(load("p6")); p7 = sets(load("p7")); lc = []
    for x in load("lc"):
        if x["id"].startswith(("p1", "p2")):
            if held(x["id"]): continue
            lc.append(shuf(x, x["id"], len(x["c"])) | {"part": int(x["id"][1])})
        else: lc += [s | {"part": int(x["id"][1])} for s in sets([x])]
    NUM = "One Two Three Four Five Six".split()
    for x in lc:  # 음성 대본: [목소리, 문장, 뒤 공백(초)]
        if x["part"] == 1: x["say"] = [["m1" if int(x["id"][-1]) % 2 else "w2", f"{'ABCD'[i]}. {c}", 0.7] for i, c in enumerate(x["c"])]
        elif x["part"] == 2:
            n = int(x["id"][-3:]); a, b = [("w1", "m2"), ("m1", "w2"), ("w3", "m4"), ("m3", "w4")][n % 4]
            x["say"] = [[a, x["q"], 0.8]] + [[b, f"{'ABC'[i]}. {c}", 0.6] for i, c in enumerate(x["c"])]
        else: x["say"] = [[x["sp"][s[0]], s[1], 0.35] for s in x["s"]]
    pp = load("paraphrase"); dump("paraphrase", pp)
    # ---------- 모의고사 ----------
    exams = []; rnd = random.Random(20261227); pool = {}
    for q in p5: pool.setdefault(q["t"], []).append(q)
    for v in pool.values(): rnd.shuffle(v)
    MIX = dict(pos=3, noun=1, pron=2, adjadv=2, agree=1, tense=2, voice=1, gerinf=1, part=2, prep=3, conj=2, rel=1, comp=1, vocab=5, colloc=1, context=1, mixed=1)
    # 회차 구성은 한 번 정하면 바꾸지 않는다(지난 시험 결과가 문항 id로 남는다). 1~3회는 p6-40까지, 4회는 그 뒤에서 뽑는다.
    p6o = sorted(p6, key=lambda s: (s["lv"], s["id"])); p6a = [s for s in p6o if s["id"] <= "p6-40"]; p6b = [s for s in p6o if s["id"] > "p6-40"]
    for n in (1, 2, 3, 4):
        L = lambda pre, k: [x["id"] for x in lc if x["id"].startswith(pre)][(n-1)*k:n*k]
        e = dict(id=n, p1=L("p1", 6), p2=L("p2", 25), p3=L("p3", 13), p4=L("p4", 10)); pick = []
        for t, k in MIX.items(): pick += [pool[t].pop() for _ in range(k) if pool.get(t)]
        pick.sort(key=lambda q: (q["lv"], q["id"])); e["p5"] = [q["id"] for q in pick]
        p6l = p6a if n < 4 else p6b; e["p6"] = [s["id"] for s in p6l[(n-1) % 3::len(p6l)//4][:4]]; e["p7"] = [s["id"] for s in p7 if s["id"].startswith(f"p7-e{n}-")]
        exams.append(e)
    dump("exams", exams)
    for q in p5: q["ex"] = next((e["id"] for e in exams if q["id"] in e["p5"]), 0)
    for s in p6: s["ex"] = next((e["id"] for e in exams if s["id"] in e["p6"]), 0)
    for s in p7: s["ex"] = next((e["id"] for e in exams if s["id"] in e["p7"]), 0)
    for x in lc: x["ex"] = next((e["id"] for e in exams if x["id"] in e[f"p{x['part']}"]), 0)
    dump("lc", lc); dump("p5", p5); dump("p6", p6); dump("p7", p7)
    tp = {}
    for x in lc:
        f = f"{ROOT}/data/lc_time/{x['id']}.json"
        if os.path.exists(f): tp[x["id"]] = rd(f)["t"]
    dump("lc_time", tp)
    allq = [q for u in g for q in u["qs"]] + p5 + [q for s in p6 + p7 for q in s["qs"]] + [q for x in lc for q in (x.get("qs") or [x])]
    rv = {}
    for q in allq: rv[q["rv"]] = rv.get(q["rv"], 0) + 1
    meta = dict(built=__import__("datetime").date.today().isoformat(), words=len(vocab), words_low=sum("lo" in v for v in vocab), words_deep=sum("d" in v for v in vocab), words_by_level=[sum(v["lv"] == i for v in vocab) for i in (1, 2, 3, 4)], ko_crosscheck=st,
        words_reviewed=sum(v.get("rv") in ("ok", "fixed") for v in vocab), collocations=sum(len(v["co"]) + len(v.get("d", {}).get("pat", [])) for v in vocab), examples=sum(len(v["ex"]) for v in vocab), examples_tatoeba=st["tatoeba"], paraphrases=len(pp),
        grammar_units=len(g), grammar_questions=sum(len(u["qs"]) for u in g), p5=len(p5), p5_variants=sum("v" in q for q in p5), p6_sets=len(p6), p6_questions=sum(len(s["qs"]) for s in p6), p7_sets=len(p7), p7_questions=sum(len(s["qs"]) for s in p7),
        lc={f"p{k}": sum(len(x.get("qs") or [1]) for x in lc if x["part"] == k) for k in (1, 2, 3, 4)}, exams=len(exams), exam_sizes=[{k: sum(len(next(s for s in S if s["id"] == i).get("qs") or [1]) for i in e[k]) for k, S in (("p1", lc), ("p2", lc), ("p3", lc), ("p4", lc), ("p5", p5), ("p6", p6), ("p7", p7))} for e in exams], review=rv,
        answer_positions={k: [sum(q["a"] == i for q in Q) for i in range(4)] for k, Q in (("p5", p5), ("p6", [q for s in p6 for q in s["qs"]]), ("p7", [q for s in p7 for q in s["qs"]]))})
    dump("meta", meta); print(json.dumps(meta, ensure_ascii=False, indent=1))
if __name__ == "__main__": main()
