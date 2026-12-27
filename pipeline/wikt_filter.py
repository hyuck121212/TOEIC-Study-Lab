"""kaikki.org(Wiktextract) 원본을 내려받으며 필요한 표제어만 걸러 저장한다 (원본 3GB는 디스크에 남기지 않음)."""
import gzip, json, sys, urllib.request, os
from common import RAW, load_wordlists
URL = "https://kaikki.org/dictionary/raw-wiktextract-data.jsonl.gz"
def main():
    words = set(load_wordlists())
    out = os.path.join(RAW, "wiktionary"); os.makedirs(out, exist_ok=True)
    n = kept = 0
    req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0 (dictionary-builder)"})
    with urllib.request.urlopen(req, timeout=120) as r, gzip.open(r, "rt", encoding="utf-8") as g, \
         open(os.path.join(out, "en_filtered.jsonl"), "w", encoding="utf-8") as f:
        for line in g:
            n += 1
            if '"lang_code": "en"' not in line: continue
            d = json.loads(line)
            if d.get("lang_code") != "en" or d.get("word") not in words: continue
            ko = []
            for src in [d] + d.get("senses", []):
                for t in src.get("translations", []) or []:
                    if (t.get("lang_code") or t.get("code")) == "ko" and t.get("word"):
                        ko.append([t.get("sense", ""), t["word"]])
            rec = dict(word=d["word"], pos=d.get("pos"),
                ipa=[[s.get("tags", []), s["ipa"]] for s in d.get("sounds", []) if s.get("ipa")][:8],
                forms=[[x.get("tags", []), x["form"]] for x in d.get("forms", [])][:12],
                derived=[x["word"] for x in d.get("derived", []) if x.get("word")][:60],
                related=[x["word"] for x in d.get("related", []) if x.get("word")][:30],
                glosses=[(s.get("glosses") or [""])[-1][:160] for s in d.get("senses", [])][:8], ko=ko[:60])
            f.write(json.dumps(rec, ensure_ascii=False) + "\n"); kept += 1
            if kept % 500 == 0: f.flush(); print(n, kept, flush=True)
    print("done", n, kept)
if __name__ == "__main__": main()
