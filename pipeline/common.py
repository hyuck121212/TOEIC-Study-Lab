import csv, os, re, json, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.environ.get("TOEIC_RAW") or ("D:/toeic-build/raw" if os.path.isdir("D:/toeic-build/raw") else os.path.join(ROOT, "data", "raw"))
sys.stdout.reconfigure(encoding="utf-8")
def _rows(name):
    with open(os.path.join(RAW, "ngsl", name), encoding="utf-8-sig", errors="replace") as f:
        for r in csv.reader(f):
            if r and r[0].strip() and not r[0].startswith("#"): yield [c.strip() for c in r]
FIXCASE = {"TRUE": "true", "FALSE": "false"}  # 원본 CSV에서 엑셀이 대문자로 바꾼 항목
def _stats(name):
    it = _rows(name); next(it); return [(FIXCASE.get(r[0], r[0]), i + 1) for i, r in enumerate(it)]
def load_wordlists():
    """표제어 -> {list: rank}. 세 목록을 소문자 기준으로 합쳐 중복을 제거한다."""
    out = {}
    for lst, fn in (("NGSL", "NGSL_12_stats.csv"), ("TSL", "TSL_12_stats.csv"), ("BSL", "BSL_120_stats.csv")):
        for w, rank in _stats(fn):
            if re.fullmatch(r"[A-Za-z][A-Za-z'\- ]*", w): out.setdefault(w, {}).setdefault(lst, rank)
    return out
def load_forms():
    f = {}
    for fn in ("NGSL_12_lemmatized_for_teaching.csv", "TSL_12_lemmatized_for_teaching.csv", "BSL_120_lemmatized_for_teaching.csv", "SUP_lemmatized.csv"):
        for r in _rows(fn):
            r[0] = FIXCASE.get(r[0], r[0]); f.setdefault(r[0], [])[:] = list(dict.fromkeys(f.get(r[0], []) + [x for x in r[1:] if x]))
    return f
