# 개발 현황

2026-12-28 기준. 수량은 `public/data/meta.json`, 검수 내용은 [docs/VERIFICATION.md](docs/VERIFICATION.md)를 따릅니다.

## 끝난 것

- 웹 앱: 오늘의 학습, 단어장과 복습(FSRS), 문법 63단원, Part 5·6·7, LC Part 1~4, 모의고사 4회, 아는 단어 거르기, 패러프레이징, 오답노트, 분석, 계획, 검색, 노트, 설정, 백업과 복원
- PDF 학습자료 만들기, PWA 오프라인 실행
- 단어 발음과 LC 음성(합성)
- Android 배포용 APK 빌드와 서명

## 확인하지 못한 것

| 항목 | 이유 | 다음에 할 일 |
|---|---|---|
| Android 실행(카드 터치, 음성, 저장, PDF 공유, 알림) | 연결된 기기가 없고 에뮬레이터도 설치돼 있지 않음 | 기기에 설치해 확인. 에뮬레이터를 쓰려면 Android SDK 사용권 동의와 시스템 이미지가 필요 |
| iPhone·macOS Safari | 기기 없음 | 웹 주소를 열어 음성, 홈 화면 추가, PDF 저장 확인 |
| iOS 앱 | macOS와 Xcode 필요 | Mac에서 `npx cap add ios` |
| 음성 품질 | 사람이 들어 보지 않음 | 파트별로 들어 보고 어색한 것은 `content`의 대본이나 목소리를 바꿔 다시 생성 |
| 콘텐츠의 사람 감수 | 감수자 없음 | 강사나 원어민에게 표본 감수를 받고 `content/reviews`에 기록 |

## 장기 목표까지 남은 분량

| 자료 | 지금 | 목표 |
|---|---:|---:|
| 예문 | 7,095 | 15,000 |
| 패러프레이즈 | 700 | 2,000 |
| Part 5 | 778 (변형 778 별도) | 2,000 |
| Part 6 | 70세트 | 150세트 |
| Part 7 | 104세트 | 300세트 |
| 모의고사 | 4회 | 20회 |

단어(5,211), 연어(7,109), 문법(63단원)은 개수 목표를 넘었습니다. 단어 뜻, 예문 해석, 문제 해석과 해설은 모두 한 번씩 읽어 확인했습니다. 토익과 거리가 먼 162개(`content/vocab_low.txt`)는 새 단어 순서의 맨 끝에 둡니다.

LC 문항은 대부분 모의고사에도 쓰입니다. 시험과 겹치지 않는 LC는 Part 1 6문제, Part 2 25문제, Part 3 7세트, Part 4 6세트뿐이라 다음에는 LC 연습용을 먼저 늘리는 것이 좋습니다.

## 문항을 늘리는 순서

1. [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md) 규격으로 `content/` 아래에 새 파일을 만든다. 정답은 항상 첫 번째에 쓴다(빌드할 때 섞는다).
2. `python pipeline/validate.py`로 형식과 중복을 검사한다.
3. `python pipeline/blind.py make`로 정답을 뺀 시트를 만들고, 쓴 사람이 아닌 쪽이 푼다. 결함 문항을 몇 개 섞어 둔다.
4. `python pipeline/blind.py check`로 견주고, 고친 뒤 `accept`로 기록한다. 틀린 문항은 `hold`가 되어 앱에서 빠진다.
5. LC라면 `python pipeline/tts.py lc`로 음성을 만든다.
6. `python pipeline/build_db.py`와 `python scripts/readme.py`를 실행하고 시험을 다시 돌린다.

## 빌드 환경

- 원본 자료, 캐시, 도구는 저장소 밖 폴더(`TOEIC_RAW`)에 둔다. 저장소에는 가공 결과만 있다.
- Android 서명 키는 저장소에 넣지 않는다. `TOEIC_KEYSTORE_PROPS`가 가리키는 파일에서 읽는다. 키를 잃으면 이미 설치한 앱을 업데이트할 수 없다.
