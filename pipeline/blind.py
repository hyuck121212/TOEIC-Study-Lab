"""독립 재검토(블라인드 풀이).
make  : public/data의 문항을 정답·해설 없이 텍스트로 뽑는다 -> <BLIND>/<묶음>.txt
check : 검토자가 쓴 <BLIND>/<묶음>.ans (한 줄에 'id|B|의견')를 정답과 대조해 불일치·의견을 출력
accept: check 결과를 content/reviews/에 기록 (불일치는 hold)"""
import json, os, re, sys, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import ROOT
B = os.environ.get("TOEIC_BLIND", "D:/toeic-build/blind"); os.makedirs(B, exist_ok=True)
rd = lambda n: json.load(open(f"{ROOT}/public/data/{n}.json", encoding="utf-8"))
def ch(q): return "  ".join(f"({'ABCD'[i]}) {c}" for i, c in enumerate(q["c"]))
def docs(s):
    o = []
    for d in s.get("docs") or [dict(kind=s["kind"], head=s.get("head"), s=s["s"])]:
        o.append(f"--- {d['kind']}"); o += [f"{a}: {b}" for a, b in d.get("head") or []]
        o.append(" ".join("\n" if x[0] == "¶" else (f"\n{x[2]}: " if len(x) > 2 else "") + x[0] for x in d.get("s", [])))
        if d.get("table"): o += [" | ".join(r) for r in [d["table"]["cols"]] + d["table"]["rows"]]
    return o
def groups():
    g = {"grammar": [q for u in rd("grammar") for q in u["qs"]]}
    p5 = rd("p5"); half = len(p5) // 3 + 1
    for i in range(3): g[f"p5_{i+1}"] = p5[i*half:(i+1)*half]
    out = {k: [[f"[{q['id']}] {q['q']}", ch(q)] for q in v] for k, v in g.items()}
    out["p5_variants"] = [[f"[{q['id']}/v] {q['v']['q']}", ch(q["v"])] for q in p5 if q.get("v")]
    out["vocab_quiz"] = [[f"[vq-{w['w']}] {w['d']['quiz']['q']}", ch(w["d"]["quiz"])] for w in rd("vocab") if w.get("d", {}).get("quiz")]
    qs = lambda s: [x for q in s["qs"] for x in (f"[{q['id']}] {q.get('q') or 'blank ' + q['id'][-1]}", ch(q))]
    out["p6"] = [docs(s) + qs(s) for s in rd("p6")]
    for s in rd("p7"): out.setdefault("p7_" + ("practice" if "-p-" in s["id"] else s["id"][3:5]), []).append(docs(s) + qs(s))
    for x in rd("lc"):
        if x["part"] == 2: out.setdefault("lc_p2", []).append([f"[{x['id']}] {x['q']}", ch(x)])
        elif x["part"] > 2:
            t = [f"{a}: {b}" for a, b, _ in x["s"]]
            if x.get("graphic"): t += ["GRAPHIC " + x["graphic"]["title"]] + [" | ".join(r) for r in [x["graphic"]["cols"]] + x["graphic"]["rows"]]
            out.setdefault(f"lc_p{x['part']}", []).append(t + qs(x))
    return out
def key():
    k = {}
    for u in rd("grammar"): k.update({q["id"]: q["a"] for q in u["qs"]})
    for q in rd("p5"):
        k[q["id"]] = q["a"]
        if q.get("v"): k[q["id"] + "/v"] = q["v"]["a"]
    for w in rd("vocab"):
        if w.get("d", {}).get("quiz"): k["vq-" + w["w"]] = w["d"]["quiz"]["a"]
    for s in rd("p6") + rd("p7"): k.update({q["id"]: q["a"] for q in s["qs"]})
    for x in rd("lc"): k.update({q["id"]: q["a"] for q in (x.get("qs") or [x])})
    return k
def answers():
    for p in sorted(glob.glob(B + "/*.ans")):
        for l in open(p, encoding="utf-8"):
            f = l.strip().lstrip("[").replace("]", "").split("|", 2)
            if len(f) >= 2: yield os.path.basename(p)[:-4], f[0].strip(), f[1].strip().strip("()").upper()[:1], (f[2].strip() if len(f) > 2 else "")
def main():
    m = sys.argv[1]
    if m == "make":
        for n, items in groups().items():
            open(f"{B}/{n}.txt", "w", encoding="utf-8").write("\n\n".join("\n".join(i) for i in items)); print(n, len(items))
        json.dump(key(), open(f"{ROOT}/content/reviews_key_snapshot.tmp", "w")) if False else None
    else:
        k = key(); n = ok = 0; got = {}
        for g, i, a, note in answers():
            if i not in k: print("? 모르는 id", g, i); continue
            n += 1; good = "ABCD".find(a) == k[i]; ok += good; got[i] = (good, note)
            if m == "check" and (not good or note): print(f"{'OK ' if good else 'BAD'} {i} 풀이={a} 정답={'ABCD'[k[i]]} {note}")
        print(f"풀이 {n}/{len(k)}, 일치 {ok}")
        if m == "accept":
            old = {}
            p = f"{ROOT}/content/reviews/blind.json"
            if os.path.exists(p): old = json.load(open(p, encoding="utf-8"))
            for i, (good, note) in got.items():
                if old.get(i, {}).get("st") != "fixed": old[i] = {"st": "ok" if good else "hold", "note": note}
            json.dump(old, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)
if __name__ == "__main__": main()
