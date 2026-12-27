"""README.template.md의 빈칸을 meta.json의 실제 수량으로 채운다: python scripts/readme.py"""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); rd = lambda p: open(f"{R}/{p}", encoding="utf-8").read(); m = json.loads(rd("public/data/meta.json")); f = "{:,}".format
rows = [("단어", f(m["words"]), "5,000", f"뜻을 따로 읽어 확인한 것 {f(m['words_reviewed'])}개, 심화 해설 {m['words_deep']}개"),
 ("연어·숙어", f(m["collocations"]), "3,000", "형식 검사만 거침"),
 ("예문", f(m["examples"]), "15,000", f"이 중 Tatoeba에서 가져온 것 {f(m['examples_tatoeba'])}개"),
 ("패러프레이즈", f(m["paraphrases"]), "2,000", "전부 다른 AI가 통독"),
 ("문법", f"{m['grammar_units']}단원", "60단원", f"단원 문제 {m['grammar_questions']}개는 블라인드 풀이"),
 ("Part 5", f"{f(m['p5'])}문제", "2,000문제", f"빈칸이나 문장을 바꾼 변형 {f(m['p5_variants'])}개 별도. 전부 블라인드 풀이"),
 ("Part 6", f"{m['p6_sets']}세트 {m['p6_questions']}문항", "150세트", "전부 블라인드 풀이"),
 ("Part 7", f"{m['p7_sets']}세트 {m['p7_questions']}문항", "300세트", "전부 블라인드 풀이"),
 ("LC", f"{f(sum(m['lc'].values()))}문항", "계속 추가", "Part 1~4 " + "/".join(str(m["lc"][k]) for k in ("p1", "p2", "p3", "p4")) + ". 전부 블라인드 풀이"),
 ("모의고사", f"{m['exams']}회", "20회", "각 200문항. 문항은 위 파트별 수량에 포함")]
counts = "| 자료 | 지금 | 장기 목표 | 비고 |\n|---|---:|---:|---|\n" + "\n".join("| " + " | ".join(r) + " |" for r in rows)
s = rd("README.template.md").replace("{{BUILT}}", m["built"]).replace("{{COUNTS}}", counts); assert "{{" not in s, s[s.find("{{"):][:40]
open(f"{R}/README.md", "w", encoding="utf-8").write(s)
