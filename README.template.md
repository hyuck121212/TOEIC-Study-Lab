<img src="docs/images/hero.png" alt="TOEIC Study Lab 웹과 모바일 화면">

# TOEIC Study Lab

토익 단어, 문법, RC, LC, 모의고사를 한곳에서 공부하는 무료 학습 앱입니다. 웹, PWA, Android가 같은 코드와 같은 학습 자료를 씁니다. 로그인과 서버가 없고, 학습 기록은 기기 안에만 남습니다. 게임이 아니라 시험일까지 매일 쓰는 학습 도구입니다.

- 웹: https://hyuck121212.github.io/TOEIC-Study-Lab/
- Android APK: [Releases](https://github.com/hyuck121212/TOEIC-Study-Lab/releases)
- iPhone: Safari에서 웹을 열고 공유 → 홈 화면에 추가

> ETS와 관계없는 독립 프로젝트입니다. TOEIC은 ETS의 등록상표입니다. 실제 기출문제는 들어 있지 않으며, 모의고사 결과는 공식 점수가 아니라 참고용 예상 성취도입니다.

시연 영상(소리 없음): [웹 90초](docs/media/demo-web.mp4), [모바일 화면 90초](docs/media/demo-mobile.mp4). 실제 앱을 자동으로 조작해 녹화했고, 화면의 학습 기록은 시연용으로 만든 것입니다. 모바일 영상은 휴대전화 크기로 연 웹 화면입니다.

<p><img src="docs/images/web_home.png" width="66%" alt="오늘의 학습 화면"> <img src="docs/images/mobile_card.png" width="24%" alt="모바일 단어 카드"></p>

## 하는 일

| 영역 | 내용 |
|---|---|
| 오늘의 학습 | 시험일, 목표 점수, 하루 공부 시간에 맞춰 매일 할 일을 정합니다. 밀리면 남은 날에 다시 나눕니다. |
| 단어 | 플래시카드, 뜻·영어·철자·빈칸·듣기·품사·유의어·숙어 퀴즈, 따라 읽기, 아는 단어 거르기, 나만의 단어장, 간격 반복 복습 |
| 문법 | 63단원. 공식, 빈칸 앞뒤에서 볼 곳, 색으로 나눈 문장 구조, 틀리기 쉬운 예, 단원 문제 |
| Part 5·6·7 | 유형·난이도별 풀이, 선택지별 해설, 근거 문장 표시, 문장별 해석, 단어를 누르면 뜻 |
| LC | Part 1~4 음성, 문장별 재생, 구간 반복, 속도, 받아쓰기, 섀도잉 녹음 |
| 모의고사 | 200문항 4회, LC·RC·파트별 시험, 랜덤·약점 시험, 답안지, 자동 채점, 문제별 시간 |
| 오답노트 | 틀린 문제와 찍어서 맞힌 문제를 1·3·7일 뒤 다시 냅니다. 같은 개념의 새 문제도 이어 줍니다. |
| 분석 | 파트·유형별 정답률, 풀이 속도, 약한 유형, 자주 잊는 단어, 공부 시간 |
| PDF | 단어장, 문법 정리본, 암기표, 파트별 문제집, 모의고사, 오답노트, 직전 요약집 |
| 편의 | 오프라인, 백업·복원, 검색, 노트, 집중 타이머, 알림, 어두운 화면, 글자 크기 |

## 학습 자료 수량

{{BUILT}} 빌드 기준입니다. 숫자는 `pipeline/build_db.py`가 세어 `public/data/meta.json`에 적은 값입니다.

{{COUNTS}}

예문, 패러프레이즈, Part 5·6·7, 모의고사는 장기 목표에 아직 못 미칩니다. 확인하지 못한 문항으로 숫자를 채우지 않았습니다.

### 누가 만들고 어떻게 검수했나

단어 뜻, 문제, 지문, 해설은 **생성형 AI(Claude)가 새로 쓰고 AI가 검수했습니다. 사람 강사나 원어민의 감수는 아직 받지 않았습니다.** 검수 순서는 이렇습니다.

1. 자동 검사(`pipeline/validate.py`): 형식, 중복, 해설 누락, 근거 문장 위치, 문장 구조 표기
2. 블라인드 풀이(`pipeline/blind.py`): 문항을 쓰지 않은 다른 AI가 정답과 해설 없이 풀고, 복수 정답과 근거 부족을 적습니다. 정답과 다르거나 문제가 지적되면 고치거나 뺍니다.
3. 검수자 점검: 일부 묶음에는 일부러 만든 결함 문항을 섞고, 어느 것인지 알리지 않은 채 검수자가 찾아내는지 확인했습니다. 문제와 패러프레이즈에 섞은 51개 중 49개를 지적했습니다. 지적하지 않은 2개는 나중에 다시 읽어 보니 답이 하나뿐인 정상 문항이었습니다. 문법, Part 5 1차 원문항, 처음 공개한 Part 6·7과 LC에는 섞지 않았으므로 이 묶음에서 검수자가 얼마나 잘 찾는지는 모릅니다.
4. 단어 뜻은 5,211개를 모두 읽었습니다. 나중에 읽은 4,149개에는 일부러 틀린 60개를 섞었고 검수자가 전부 찾았습니다.
5. 해석과 해설: 모든 문제, 지문, 예문의 해석과 오답 이유를 다시 읽었습니다. 일부러 섞은 오류 112개 중 109개를 찾았으므로 작은 오류가 남아 있을 수 있습니다.

자세한 결과와 한계는 [docs/VERIFICATION.md](docs/VERIFICATION.md)에 있습니다. 앱의 ‘오류 신고’로 잘못된 내용을 알려 주시면 고치겠습니다.

## 단어 복습과 추천 방식

- 복습 간격은 SM-2 대신 **FSRS**(ts-fsrs)를 씁니다. SM-2는 모든 단어에 비슷한 배율을 쓰지만, FSRS는 단어마다 기억 안정성과 난이도를 따로 추정하고 목표 기억률(85·90·95%)을 직접 정할 수 있습니다.
- 추천은 서버나 유료 AI 없이 기기에서 계산합니다. 최근 풀이에 가중치를 두고(반감기 14일), 풀이 수가 적으면 평균 쪽으로 당겨 유형별 숙련도를 구한 뒤 약한 유형을 더 냅니다. 찍어서 맞힌 문제는 절반만 인정합니다.

## 화면

| | |
|---|---|
| ![Part 7 근거 문장 표시](docs/images/web_part7.png) | ![문법 단원](docs/images/web_grammar.png) |
| ![모의고사 답안지](docs/images/web_exam.png) | ![학습 분석](docs/images/web_stats.png) |

<p><img src="docs/images/mobile_home.png" width="30%" alt="모바일 오늘의 학습"> <img src="docs/images/mobile_lc.png" width="30%" alt="모바일 LC 스크립트"> <img src="docs/images/mobile_wrong.png" width="30%" alt="모바일 오답노트"></p>

## 구조

```
content/    사람이 읽고 고치는 원고(JSON, 텍스트)와 검수 기록
pipeline/   수집 자료 가공, 검사, 블라인드 풀이, 음성 합성, DB 빌드 (Python)
public/     빌드된 학습 DB(data/), 음성, 사진, 글꼴
src/        React 앱: lib(DB·복습·추천·계획·PDF), components, pages
android/    Capacitor Android 프로젝트
tests/ e2e/ 단위 시험(Vitest), 브라우저 시험(Playwright)
```

React 19, TypeScript, Vite, Dexie(IndexedDB), ts-fsrs, pdfmake, Workbox(PWA), Capacitor. Flutter와 React Native도 견줬지만, 긴 지문과 표를 읽는 화면을 웹과 앱에서 똑같이 유지하고 설치 없이 배포하려고 웹 기술과 Capacitor를 골랐습니다.

## 실행

Node 24 이상이 필요합니다.

```bash
npm ci
npm run dev        # http://localhost:5173
npm test           # 단위 시험
npm run build && npx playwright install chromium && npm run e2e
```

학습 자료를 고쳤다면 `python pipeline/validate.py`로 검사합니다. DB를 다시 만들려면(`python pipeline/build_db.py`) SOURCES.md의 원본을 받아 `TOEIC_RAW` 폴더에 두어야 합니다. Android는 JDK 21과 Android SDK 36이 있으면 `npm run android:sync` 다음 `cd android && ./gradlew assembleDebug`로 빌드합니다.

## 확인한 것

2026-12-28, Windows 11에서 확인했습니다.

- 단위 시험 21개 통과(복습 간격, 계획 재조정, 추천, 채점, 받아쓰기 채점 등)
- 브라우저 시험 11종을 PC와 휴대전화 크기에서 각각 실행해 22개 통과. 새로 고친 뒤 기록 유지, 오답 저장, 200문항 시험의 시간 종료, 음성 재생, 백업과 복원, 오프라인 실행, PDF 저장을 확인합니다.
- 폭 360px에서 문법 단원과 Part 6·7 지문 172개 화면을 열어 가로로 넘친 화면 0개
- PDF를 실제로 만들어 쪽 밖으로 나간 글자, 빠진 글리프, 빈 쪽이 없음을 확인. 전체 단어장은 338쪽이며 만드는 데 38초 걸렸습니다.
- Android 배포용 APK(44MB) 빌드와 서명 확인

## 알려진 한계

- **Android 앱은 빌드와 서명까지만 확인했습니다.** 실제 기기나 에뮬레이터에 설치해 실행해 보지 않았습니다.
- iOS 앱은 macOS와 Xcode가 필요해 만들지 못했습니다. iPhone에서는 웹으로 쓰면 되지만 iPhone과 macOS 실기기 시험도 하지 않았습니다. 브라우저 시험은 Chromium에서만 했습니다.
- 음성은 합성 음성이고 사람이 들어 보지 않았습니다. 음성 인식으로 LC 24개를 뽑아 대본과 견줬을 때 평균 일치율은 96.8%였습니다. 녹음된 음성은 미국·영국 억양뿐이며, 호주·캐나다 억양은 기기에 그 음성이 설치된 경우에만 들을 수 있습니다.
- 문제를 쓴 쪽과 푼 쪽이 모두 AI라서 같은 착각을 놓쳤을 수 있습니다. 난이도도 실제 응시자 정답률로 맞춘 값이 아닙니다.
- 웹의 오프라인 학습은 한 번 접속한 뒤에 됩니다. 음성은 한 번 들은 것만 저장되므로, 모두 쓰려면 설정에서 전체 음성을 미리 받아야 합니다. Android 앱에는 음성이 모두 들어 있습니다.
- 웹 알림은 앱을 열어 둔 동안에만 울립니다. Android 앱은 닫혀 있어도 알림을 예약합니다.

다음 작업은 [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md)에 적어 두었습니다.

## 개인정보

계정, 광고, 분석 도구가 없습니다. 학습 기록, 노트, 녹음은 기기 밖으로 보내지 않습니다. 녹음은 저장하지 않고 바로 재생만 합니다. 오류 신고는 기기에 저장되며, ‘GitHub로 전달하기’를 누를 때만 GitHub 화면이 열립니다. 브라우저 데이터를 지우면 기록도 사라지니 설정에서 백업해 두세요.

## 라이선스

- 소스 코드: [MIT](LICENSE)
- 단어 데이터: CC BY-SA 4.0 (NGSL·TSL·BSL을 가공)
- 그 밖의 자체 제작 문법, 문제, 지문, 음성: CC BY-SA 4.0
- 사진, 예문, 글꼴 등 외부 자료: [SOURCES.md](SOURCES.md)

개발에는 Claude Code를 썼습니다. 코드와 학습 콘텐츠 작성, 검수에 AI가 참여했습니다. 작업 과정은 [WORK_LOG.md](WORK_LOG.md)에 있습니다.
