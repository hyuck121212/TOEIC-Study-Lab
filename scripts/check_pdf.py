"""생성된 PDF 점검: 쪽 밖으로 나간 글자, 깨진 글리프, 빈 쪽을 찾고 표본 쪽을 이미지로 뽑는다."""
import sys, glob, fitz
for f in sorted(glob.glob(sys.argv[1] + "/*.pdf")):
    d = fitz.open(f); out = bad = 0; empty = []; fonts = set(); ko = en = 0
    for n, p in enumerate(d):
        R = p.rect; t = p.get_text()
        if len(t.strip()) < 90: empty.append(n + 1)
        ko += sum("가" <= c <= "힣" for c in t); en += sum(c.isascii() and c.isalpha() for c in t); bad += t.count("\ufffd") + t.count("\x00")
        for b in p.get_text("words"):
            if b[0] < 0 or b[1] < 0 or b[2] > R.width - 20 or b[3] > R.height: out += 1
        fonts |= {x[3].split("+")[-1] for x in p.get_fonts()}
    print(f"{f.replace(chr(92),'/').split('/')[-1]:44} {len(d):4}쪽 한글{ko} 영문{en} 깨짐{bad} 넘침{out} 빈쪽{empty[:6]} {fonts}")
    for k in {0, 1, len(d) // 2, len(d) - 1}:
        if k < len(d): d[k].get_pixmap(dpi=60).save(f"{sys.argv[1]}/{f.replace(chr(92),'/').split('/')[-1][:-4]}_{k+1}.png")
