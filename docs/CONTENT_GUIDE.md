# 콘텐츠 작성 규격 (작성자·검수자 공용)

대상: 토익 900점 이상을 목표로 하는 한국인 학습자. 해설은 한국어 "~습니다/~합니다"체로 짧고 정확하게.

## 절대 규칙
1. 모든 문장·지문·문제는 새로 쓴다. 실제 토익 기출, ETS 샘플, 시판 교재의 문장을 옮기거나 살짝 바꾸지 않는다. 회사·인물 이름은 가상으로 짓고 국적·성별을 섞는다.
2. **정답은 반드시 하나.** 다른 선택지를 하나씩 빈칸에 넣어 보고, 문법과 의미가 모두 통할 여지가 조금이라도 있으면 문장이나 선택지를 고친다. (흔한 사고: 시제를 정하는 단서가 없음 / 두 전치사가 모두 가능 / 가산·불가산 겸용 명사 / 동의어 두 개 / that·which 겸용)
3. **정답을 항상 선택지 배열의 첫 번째(c[0])에 쓴다.** 앱을 빌드할 때 자동으로 섞는다. 그러므로 해설에 "(A)", "①", "첫 번째 선택지" 같은 위치 표현을 쓰지 않고 단어 자체로 언급한다.
4. 해설은 틀린 이유를 구체적으로 쓴다("문맥상 어색"만 쓰지 말 것). "토익에 자주 나온다", "최근 빈출" 같은 근거 없는 출제 빈도 주장은 금지.
5. 영어는 미국식 철자. 자연스러운 비즈니스 영어. 지문 속 날짜·요일·금액·계산은 서로 맞아야 한다.
6. 파일은 UTF-8 JSON 배열(어휘만 줄 단위 텍스트). 쓴 뒤 `python pipeline/validate.py <파일>` 을 돌려 오류를 0으로 만든다.
7. 정답만 유난히 길거나 구체적이지 않게 한다. 오답도 지문·상황에 나온 소재로 그럴듯하게 만든다.

## 구조 표기 (st)
문장 전체를 빠짐없이 역할 괄호로 나눈다: `[M At the meeting,][S the director][V announced][O a new policy][M on Friday].`
역할: S 주어, V 동사, O 목적어, C 보어, M 수식어(전치사구·부사·관계절·분사구), J 접속사·관계사. 빈칸은 정답을 채운 문장으로 쓴다. 종속절 안쪽도 S/V/O로 나눌 수 있다.

## 문법 단원 content/grammar/*.json
```json
{"id":"g21","level":2,"rel":["g06","g22"],
 "easy":"초보자용 쉬운 설명 3~5문장","def":"핵심 정의 1~2문장",
 "formula":["단수 주어 + 단수 동사(-s)","..."],
 "st":[{"st":"[S The list][M of new products][V is][C long].","ko":"...","note":"구조 설명"}],
 "basic":[["영어","해석"],["",""]],"real":[["실전형 영어","해석"],["",""]],
 "cmp":[["개념 A","개념 B","차이"]],
 "miss":[["틀린 문장","맞는 문장","이유"]],
 "asked":["대표 출제 방식"],"steps":["빠른 풀이 순서 1","2","3"],
 "look":{"q":"The list of new products ____ long.","dir":"before","key":["The list"],"why":"어디를 먼저 볼지 설명"},
 "cards":[["앞면 질문","뒷면 답"]],"sum":["직전 요약"],
 "qs":[Q기본, Q중급, Q고난도, Q변형]}
```
분량: st 2개, basic 2~3, real 2, cmp 1~2, miss 2~3, asked 2~3, steps 3~4, cards 3~4, sum 3~4. `look.dir`는 before/after/both, `look.key`는 look.q 안에 그대로 있는 어구.
qs의 Q는 Part 5 형식에서 v(변형)를 뺀 것. level은 1,2,4,3 순.

## Part 5 content/p5/*.json
```json
{"id":"p5-agree-01","t":"agree","lv":2,"g":"g21",
 "q":"The list of approved vendors ____ updated every quarter.","c":["is","are","being","have"],
 "ko":"승인된 공급업체 목록은 분기마다 업데이트됩니다.","pt":"핵심 개념(짧은 구)","aim":"출제 의도 1문장",
 "st":"[S The list][M of approved vendors][V is updated][M every quarter].",
 "why":"정답인 이유","x":["오답 c[1]이 틀린 이유","c[2]","c[3]"],"tip":"빠르게 푸는 방법",
 "w":["vendor=공급업체","quarterly=분기별의"],
 "v":{"q":"변형 문제 ____ .","c":["정답","","",""],"why":"이유"}}
```
빈칸은 `____`(밑줄 4개) 정확히 하나. lv 1기초 2중급 3실전 4고난도.
유형 t: pos 품사, noun 명사, pron 대명사, adjadv 형용사와 부사, agree 수일치, tense 시제, voice 능동/수동, gerinf 동명사와 부정사, part 분사, prep 전치사, conj 접속사, rel 관계사, comp 비교, vocab 어휘, colloc 숙어·연어, context 문맥 판단, mixed 복합 문법.

## Part 6 content/p6/*.json
```json
{"id":"p6-01","kind":"email","lv":3,"title":"짧은 한국어 제목","head":[["To","..."],["Subject","..."]],
 "s":[["Dear Ms. Ortiz,","오티즈 님께,"],["¶",""],["We are pleased to [[1]] your order.","..."]],
 "qs":[{"t":"grammar","pt":"핵심 개념","g":"g33","c":["정답","","",""],"why":"","x":["","",""],"ev":[2],"tip":""}],
 "flow":"문맥 흐름 설명","w":["expedite=신속히 처리하다"]}
```
빈칸 [[1]]~[[4]] 4개, 문항 순서와 일치. t: grammar/vocab/linker(접속 표현)/sentence(문장 삽입). **세트마다 sentence가 정확히 1개**이고, 문장 삽입 빈칸은 s의 한 항목이 `"[[3]]"` 하나로만 된 형태. 해석(ko)에는 정답을 채운 내용을 쓴다. ev는 정답 근거가 되는 s 인덱스(0부터, ¶ 포함해서 셈). 최소 2문항은 주변 문장을 읽어야 풀리게 한다. 지문 90~140단어. kind: email/memo/notice/ad/letter/article/report/event/service/internal.

## Part 7 content/p7/*.json
```json
{"id":"p7-s01","set":"single","lv":3,"title":"한국어 제목",
 "docs":[{"kind":"email","head":[["To",""],["From",""],["Date",""],["Subject",""]],
   "s":[["영어 문장","해석"],["¶",""],["채팅 문장","해석","Dana Cho (10:02 A.M.)"]],
   "table":{"cols":["Item","Qty"],"rows":[["Desk lamp","4"]]}}],
 "qs":[{"t":"detail","q":"What is ...?","qko":"질문 해석","c":["정답","","",""],"cko":["","","",""],
   "why":"","x":["","",""],"ev":[[0,3]],"pp":["지문 표현","선택지 표현"]}],
 "w":["reimburse=상환하다"]}
```
s에는 한 항목에 한 문장. 표가 필요 없으면 table 생략. ev는 [문서번호, 문장번호] 또는 표의 행 [문서번호,"r0"]. pp(패러프레이징)는 해당될 때만.
t: main(주제) purpose(목적) detail infer(추론) not vocab(어휘 의미: "closest in meaning to") insert(문장 삽입) intent(발화 의도: 채팅) who(작성자·수신자) cross(복수 지문 통합: ev에 두 문서 이상).
insert 문항: q에 삽입할 문장을 넣고, 지문 문장에 `[1]` `[2]` `[3]` `[4]` 표시를 문장 끝(또는 앞)에 붙인다. c는 ["[1]","[2]","[3]","[4]"] 고정 순서, 정답 번호를 `"a":0~3`으로 쓰고, x는 오답 3개의 이유를 번호 순서대로, cko는 생략.
vocab 문항의 단어는 지문에 그대로 있어야 하며 q에 큰따옴표로 표기.
분량: single 90~220단어(고난도 기사는 280까지), double 합 250~380, triple 합 300~450. NOT 문항은 세 보기의 근거가 모두 지문에 있어야 한다.
kind: email chat notice ad web article reservation invoice schedule receipt product job report memo letter form review.

## LC content/lc/*.json
- P2: `{"id":"p2-001","t":"who|when|where|why|how|what|yesno|tag|choice|request|statement|indirect","q":"","qko":"","c":["정답 응답","오답","오답"],"cko":["","",""],"why":"","x":["",""],"trap":"발음 유사·연상 등 함정"}`. 질문 의문사에 곧이곧대로 답하지 않는 간접 응답을 30% 이상 섞는다.
- P3: `{"id":"p3-01","kind":"office|phone|meeting|travel|shop|service|event|hr|chart|three","lv":3,"title":"","sp":{"M":"m1","W":"w1"},"s":[["M","영어","해석"]],"graphic":{"title":"","cols":[],"rows":[[]]},"qs":[P7형식 문항 3개, ev는 [[0,문장번호]]]}`. 말할 때 숫자·시간은 읽기 자연스럽게. 3인 대화는 M, W, M2 또는 W2. 항목 하나 = 한 화자의 한두 문장. 전체 80~130단어.
- P4: P3와 같고 sp는 화자 하나 `{"N":"w1"}`. kind: phone announce airport ad broadcast meeting talk tour news chart. 전체 90~130단어.
- 문항 t: main place who detail reason next intent graphic infer request. intent 문항은 q에 실제 발화를 큰따옴표로 인용. graphic 문항은 표와 대화를 함께 봐야만 풀려야 한다(표만 또는 대화만으로 풀리면 안 됨).

## 패러프레이징 content/paraphrase/*.json
`{"id":"pp-001","a":"purchase","b":"buy","ko":"구매하다","lv":1,"cat":"verb|noun|adj|adv|phrase|sentence","note":"문맥에 따른 차이·바꿔 쓸 수 없는 경우","ea":"a를 쓴 문장","eb":"같은 상황을 b로 바꿔 쓴 문장","eko":"해석","no":"바꿔 쓸 수 없는 예(있을 때만)"}`

## 어휘 content/vocab/*.txt (한 줄 = 한 단어)
`word|뜻|topic|연어1=뜻;연어2=뜻|English example.|예문 해석.`
- 뜻: 품사별로 `n.계약(서); v.계약하다, 수축하다` 형식. 토익 업무 상황에서 쓰는 뜻을 먼저. 품사 표기 n. v. adj. adv. prep. conj. pron. det. num. int. aux.
- 연어: 표제어가 든 실제로 쓰는 결합 1~2개. 자연스러운 것이 없으면 비운다.
- 예문 8~16단어, 업무·생활 상황, 표제어 또는 그 활용형이 그대로 들어가야 한다. 예문만 봐도 뜻이 드러나게.
- topic: office hr meeting contract marketing sales finance bank manufacturing logistics travel hotel transport reservation food facility tech education notice email service advanced function general
  (advanced=고난도 형용사·부사, function=전치사·접속사 등 기능어, 어디에도 안 맞으면 general)

## 심화 단어 content/vocab_deep/*.json
문법 결합·혼동어까지 다루는 핵심 단어. `w`는 content/vocab_src에 있는 표제어여야 한다.
```json
{"w":"eligible","pat":[["be eligible for + 명사","~을 받을 자격이 있다"],["be eligible to + 동사원형","~할 자격이 있다"]],
 "ex":[["추가 예문 1","해석"],["추가 예문 2","해석"]],
 "mix":[["legible","읽기 쉬운. 철자가 비슷하지만 글씨가 또렷하다는 뜻"]],
 "pp":["qualify for","be entitled to"],"note":"문맥에 따른 의미 차이 1~2문장",
 "quiz":{"q":"Part-time staff are ____ for the training subsidy after six months.","c":["eligible","legible","capable","willing"],"why":"정답 이유","x":["오답 이유","",""]}}
```
pat 2~3개, ex 정확히 2개(패턴이 드러나게), mix 1~2개, pp 1~3개. quiz는 정답 우선 배열.
