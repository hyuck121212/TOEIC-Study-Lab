# 자료 출처와 이용 조건

확인일: 2026-12-27~28. 원본 파일은 저장소에 넣지 않고, 가공 스크립트(`pipeline/`)와 결과(`public/data/`)만 둡니다.

## 1. 내려받아 가공한 자료

| 자료 | 쓴 곳 | 라이선스 | 확인한 방법 |
|---|---|---|---|
| NGSL 1.2 (Browne, Culligan, Phillips) | 표제어, 굴절형, 난이도 1~2 | CC BY-SA 4.0 | 사이트 첫 화면은 "Creative Commons, 상업적 이용 포함 무료"라고만 적고 버전을 밝히지 않음. 같은 저자의 TSL·BSL 페이지 조건(CC BY-SA 4.0)을 따름 |
| TSL 1.2, BSL 1.2 (Browne, Culligan) | 표제어, 난이도 3~4 | CC BY-SA 4.0 | 각 목록 페이지에서 확인 |
| CMU Pronouncing Dictionary | 발음기호 변환 | CMU 자체 허가문(BSD 방식, 저작권 고지 유지) | LICENSE 원문 확인, 전문은 [licenses/CMUDICT.txt](public/licenses/CMUDICT.txt) |
| Open English WordNet 2024 | 유의어, 반의어, 파생어 | CC BY 4.0 (Princeton WordNet 기반) | 공식 사이트와 LICENSE.md 확인 |
| Tatoeba 영어-한국어 문장 쌍 | 추가 예문 1,284개. 이 중 259개는 번역이나 영어 문장을 고쳤음([tatoeba_fix.json](content/tatoeba_fix.json)) | CC BY 2.0 FR | 내려받기 페이지 확인. 예문마다 문장 번호와 기여자를 표시하고, 고친 것은 고쳤다고 적음 |
| Wiktionary (kaikki.org, Wiktextract) | 한국어 뜻 교차 확인, CMUdict에 없는 단어 8개의 발음기호 | CC BY-SA (Wiktionary 본문 조건) | kaikki.org에는 데이터 라이선스 문구가 없어 원저작물인 Wiktionary 조건을 따름 |
| Wikimedia Commons 사진 30장 | LC Part 1 | CC0 1.0 | 사진마다 라이선스 필드 확인. 목록은 [photo_credits.json](content/photo_credits.json) |
| Kokoro-82M 음성 모델 | 단어·LC 음성 합성 | Apache-2.0 | 모델 카드 확인. 모델 파일은 배포하지 않음 |
| Pretendard, Literata 글꼴 | 화면, PDF | SIL OFL 1.1 | 전문은 [licenses/OFL.txt](public/licenses/OFL.txt) |

NGSL 계열과 Wiktionary 정보를 가공했으므로 단어 데이터(`public/data/vocab.json`, `content/vocab*`)는 **CC BY-SA 4.0**으로 배포합니다.

## 2. 직접 만든 자료

단어 뜻과 첫 예문, 연어, 심화 해설, 문법 63단원, Part 5·6·7, LC 대본과 문항, 패러프레이즈는 이 프로젝트에서 새로 썼습니다. **생성형 AI(Claude)가 원고를 쓰고 검수했으며, 사람 토익 강사나 원어민의 감수는 받지 않았습니다.** 실제 기출문제나 시중 교재를 옮기지 않았습니다. 단어 뜻은 Wiktionary와 대조했습니다(일치 3,165, 표현이 달라 다시 본 것 574, 대조 자료 없음 1,472).

## 3. 시험 형식 조사

- ETS TOEIC Listening & Reading Examinee Handbook(2025), 일본 IIBC 시험 형식 안내: LC 100문항 약 45분(6/25/39/30), RC 100문항 75분(30/16/54). 형식을 확인하는 데만 썼고 문항은 쓰지 않았습니다. ETS 공개 샘플 시험지는 지문 길이와 낱말 범위를 재는 데만 썼습니다.
- 한국TOEIC위원회의 2026년 하반기 정기시험 문항 공개(2026-12-21, 유튜브, 언론 보도로 확인): 공개 사실만 확인했습니다. 영상은 보지 않았고, 앱에 그 내용을 담지 않았습니다.
- toeic.co.kr은 자동 접근에서 빈 화면만 받아 직접 확인하지 못했습니다.
- 유형별 출제 비율은 공식 통계가 없습니다. 앱의 난이도와 유형 배분은 학습용 기준이며 실제 출제 빈도라고 주장하지 않습니다.

## 4. 쓰지 않기로 한 자료

- 공개 기출, 시중 교재, 강의 자료, 출처를 알 수 없는 문제 모음: 재배포 권한이 없음
- Openverse 검색 결과: 요청 제한으로 쓰지 못해 Wikimedia Commons로 대체

TOEIC은 ETS의 등록상표입니다. 이 프로젝트는 ETS 또는 한국TOEIC위원회의 승인이나 후원을 받지 않았습니다.
