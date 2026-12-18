# HANDOFF

마지막 갱신: 2026-12-17 (Claude)

이 문서는 Claude와 ChatGPT Codex가 번갈아 이 앱을 고칠 때 이어받는 문서예요. 작업 전에 읽고, 작업 후에 "진행 상황"과 바뀐 결정을 고쳐 주세요. 작업 규칙은 `AGENTS.md`/`CLAUDE.md`에 있어요.

## 1. 앱 목표와 요구사항

선생님 한 사람이 혼자 쓰는 개인 기록 앱 "나날"(함께 자라는 기록)이에요. 2026-12-15에 "하루 기록"에서 이름을 바꿨어요. PC(크롬, 바탕화면 Lively)와 휴대폰에서 같은 기록을 봐요.

- 하루 기록: 할 일(체크해서 끝내기), 일정(날짜·시간·여러 날·알람), 운동, 음식, 소비, 메모. 여러 날 일정(시작일~끝일)은 달력에서 점 대신 선으로 이어져요. 시간은 24시간제로 직접 입력(19:00, 1900, 7 모두 가능).
- 알람: 할 일·일정에 시간을 넣으면 알람(정시~하루 전)을 고를 수 있어요. 앱이 열려 있으면 알림을 띄우고, "휴대폰 달력에 넣기"(.ics, 알람 포함)나 "구글 캘린더에 넣기"로 휴대폰 달력에 넣으면 앱을 닫아도 울리고 휴대폰 달력 위젯에도 보여요.
- 색: 종류별 기본 색이 있고, 설정 → 색에서 바꿀 수 있어요(`prefs.colors`).
- 운동: 최근 종목을 누르면 지난 무게·횟수가 채워져요(입력을 줄이는 게 가장 중요한 요구). 지난번 웨이트 한 날의 종목은 연한 색으로 칠해져서 찾기 쉬워요(사용자는 월수금 스쿼시, 일화목토 웨이트라서 스쿼시·유산소 날은 기준에서 빼요. `isWeightEx()`가 유산소 종류와 스쿼시·러닝 같은 이름을 걸러요). 세트 번호를 누르면 세트를 마친 시각이 기록되고 바로 저장돼요(세트 사이 간격 계산용). 설정에서 기간을 골라 운동 기록을 AI 분석용 글로 내보낼 수 있어요. 열량 기록은 사용자가 빼 달라고 해서 없앴어요.
- 사진, 위치(장소 이름 또는 폰 위치), 달력, 검색, 월간 통계.
- 학교 탭: 출결·특이사항·학교 일정. 켜고 끌 수 있고, 켜 두면 하루 화면과 달력에도 보여요.
- 시간표: 교시별 시간과 월~금 수업. 위쪽 "시간표" 버튼으로 옆 창에서 보고, 지금/다음 교시가 표시돼요.
- 프로젝트 사이드바: 프로젝트별 끝나는 날과 세부 기한, D-day.
- 매달 할 일: 매달 며칠(말일 가능), 며칠 전부터 D-day 알림.
- 바탕화면 달력: Lively Wallpaper에 웹 페이지로 띄우는 달력. 날짜별 색, 꾸미기. 로그인 없이 비공개 열쇠 주소로 열려요.
- 화면 글은 모두 쉬운 한국어.

## 2. 기술 스택

- 프론트: 빌드 없는 HTML 한 파일(`index.html`, 바닐라 JS + CSS). `supabase-js@2`를 CDN에서 불러와요.
- 백엔드: Supabase(Postgres, Auth, Storage). 프로젝트 ref `ruqkesxkirhtwzoyzbbf`.
- 호스팅: GitHub Pages(main 브랜치 루트를 그대로 배포).
- PWA: `manifest.webmanifest`, `sw.js`(앱 화면만 캐시, 기록은 항상 서버에서).
- 테스트: Node 22 + jsdom, Supabase는 가짜(mock)로 바꿔서 화면 동작을 확인해요.

## 3. 폴더 구조

```
index.html              앱 전체 (화면, 스타일, 로직)
sw.js                   서비스 워커
manifest.webmanifest    PWA 설정
icon-192.png, icon-512.png    앱 아이콘(둥근 모서리)
icon-maskable-512.png        안드로이드 마스크용(여백 있음)
apple-touch-icon.png, icon.svg   아이폰 홈 화면, 브라우저 탭·머리글 아이콘
tools/make_icons.py          아이콘을 그리는 스크립트(Pillow). 모양·색을 바꾸면 다시 실행
.nojekyll               GitHub Pages가 파일을 그대로 내보내게 함
db/                     DB 변경 SQL (번호 순서대로 실행)
  001_setup.sql         days, prefs 테이블, photos 저장소, RLS
  002_wall_keys.sql     바탕화면 열쇠 테이블과 wall_read / wall_put 함수
  003_feed_push.sql     달력 구독 열쇠, 휴대폰 알림(푸시) 표들, 1분마다 알람 보내는 pg_cron
supabase/functions/nanal/index.ts  서버 함수(달력 구독 .ics, 푸시 알람). 파일 하나라 대시보드 편집기에 그대로 붙여 넣어 올려요
supabase/config.toml    CLI로 올릴 때 nanal 함수의 JWT 확인을 끄는 설정
tests/                  jsdom 테스트 (test*.js), run.js가 모두 실행
.github/workflows/test.yml  PR과 main에서 npm test 자동 실행
package.json            테스트 도구(jsdom)만 있음
README.md               사용자용 설명
HANDOFF.md              이 문서
AGENTS.md, CLAUDE.md    AI 작업 규칙 (같은 내용)
.env.example            환경변수 이름 목록
```

`index.html` 안에서 찾을 곳(함수 이름으로 검색하세요):
- 연결·로그인: `DEF_CFG`, `start()`, `mutatePrefs(fn)`(서버 값을 다시 읽어 fn을 적용한 뒤 저장)
- 하루 화면: `renderDay()`, 기록 종류 `KINDS`, 운동 종목 칩 `renderExChips()`·`exPrevDay()`, 세트 입력 `setsHtml()`·`liveSaveFit()`(세트를 마칠 때 바로 저장), 여러 날 일정 `saveSeries` / `delSeries`
- 달력·통계·검색: `renderCal()`, `renderStats()`, `renderSearch()`
- 시간표: `TTD`(기본 교시 시간), `ttOf()`, `ttDay()`, `ttGrid()`(월~금 표), `ttHtml()`(하루 화면), `ttSide()`(옆 창), 편집기 `openTT()` / `renderTT()`
- 프로젝트·매달 할 일: `renderPj()`, `pjClick()`, `moClick()`
- 학교 탭: `renderSchool()`, `renderSchSheet()`
- 기록 내보내기(마크다운): `mdText(from,to,o,bw,kinds)`(글 만들기, kinds는 fit·food·spend·td), `fitExport()`(설정 화면), `mdDownload()`(.md 파일), 종류 목록 `XPK`
- 바탕화면 모드: `WALL`, `WKEY`, `renderWall()`
- 알람: `scheduleAlarms()`·`fireAlarm()`(앱이 열려 있을 때), 휴대폰 알림 `pushOn()`·`pushOff()`(앱을 닫아도), 달력 구독 주소 `feedUrl()`·`feedShow()`, 서버 함수 주소 `FN()`
- 위치: `locate(manual)` (권한이 이미 허용됐을 때만 자동, 바탕화면에서는 안 함)
- 되돌리기: `lastDel`, `undo()`

## 4. DB 스키마 (Supabase)

전체 SQL은 `db/` 폴더에 있어요. 모든 테이블에 RLS가 켜져 있고, 로그인한 본인 행만 읽고 써요.

- `public.days` — 날짜별 기록
  - `user_id uuid` (기본값 auth.uid()), `date date`, `month text`('YYYY-MM'), `entries jsonb`(그날 기록 배열), `updated_at`
  - 기본 키 (user_id, date). entries 항목은 `id`, `t`(종류: todo 할 일, ev 일정, fit, food, spend, sch 등), `alarm`(할 일·일정의 알람, 시작 몇 분 전, 없으면 키 없음), 시간, 내용 등을 가져요. 여러 날 일정은 날마다 복사본을 두고 `grp`, `from`, `to`로 묶어요. 운동(t: fit)은 `name`, `kind`(w 무게, b 맨몸, c 유산소), `sets:[{w, r, t}]`(t는 세트를 마친 시각, ms), 유산소는 `min`, `km`.
- `public.prefs` — 사용자 설정 한 행
  - `user_id uuid` 기본 키, `data jsonb`, `updated_at`
  - data 주요 키: `ex`(운동 목록: 종목 이름 → `{kind, n, at, d, last}`, `d`는 마지막으로 한 운동 날짜, `at`은 저장 시각), `foods`, `places`, `memos`, `bw`, `dayc`(날짜별 색), `wall`(바탕화면 꾸미기), `colors`(종류별 색 `{todo, ev, fit, food, spend, sch: '#rrggbb'}`, 없으면 기본색), `tt`(시간표: `{p:[[시작,끝],...], c:{'요일-교시':'과목'}, off}`; 요일 1=월…5=금), `projects`, `monthly`, `schOff`, `classes`, `students`
- `public.wall_keys` — 바탕화면 주소 열쇠 (user_id, key 32자 이상)
- 함수 `wall_read(k, m)`, `wall_put(k, dayc, wall)` — security definer. 열쇠가 맞을 때만 그달 기록을 읽거나 색·꾸미기만 바꿔요. anon도 실행 가능.
- `public.feed_keys` — 달력 구독 주소 열쇠 (user_id, key 32자 이상). 본인 행만.
- `public.push_subs` — 알림 받을 기기 (endpoint 기본 키, user_id). 본인 행만.
- `public.push_sent`(같은 알람 한 번만), `public.push_queue`(기기가 가져갈 알림 내용), `public.push_config`(푸시용 열쇠 한 쌍, 함수가 처음 불릴 때 만들어 넣음) — 정책 없음, 서버 함수만 씀.
- pg_cron 작업 `nanal-alarms` — 1분마다 `nanal?tick=1`을 불러요(pg_net).
- Storage 버킷 `photos` — 비공개, 10MB, 자기 폴더(user_id/)만.

## 5. 실행·배포

- 로컬에서 보기: 저장소 폴더에서 `python3 -m http.server 8000` 후 `http://localhost:8000/` (빌드 없음). 실제 Supabase에 붙으니 조심하세요.
- 테스트: `npm install` (처음 한 번) → `npm test`. 22개가 모두 "통과"여야 해요.
- 배포: main에 반영되면 GitHub Pages가 자동으로 배포해요(Actions의 "pages build and deployment", 보통 1분 안팎). 주소: https://allsky8845-hub.github.io/lifelog/
- 배포 확인: `gh api "repos/allsky8845-hub/lifelog/actions/runs?per_page=1"`에서 최신 커밋이 success인지 봐요. 휴대폰·PC는 새로고침이 필요할 수 있어요(서비스 워커).
- 서버 함수 `nanal`: Supabase 대시보드 → Edge Functions → Deploy a new function → Via Editor, 이름 `nanal`, `supabase/functions/nanal/index.ts` 내용을 통째로 붙여 넣고 Deploy. 함수 설정에서 "Enforce JWT verification"(Verify JWT)을 꺼요(구글 캘린더와 푸시 서버가 로그인 없이 부르기 때문). CLI가 있으면 `supabase functions deploy nanal`(config.toml이 JWT 확인을 꺼 줘요). Claude의 Supabase 연결에는 함수를 올릴 권한이 없어요.
- DB 변경: `db/`에 새 SQL을 올린 뒤, 사용자가 Supabase → SQL Editor에서 그 파일을 실행해요. 실행했는지 이 문서에 적어요.

## 6. 환경변수와 비밀값

이름 목록은 `.env.example`에 있어요. 값은 어디에도 적지 않아요.

- `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`: 브라우저에 공개되는 값이라 `index.html`의 `DEF_CFG`에 들어 있어요. GitHub Pages는 빌드 없이 파일을 그대로 내보내서 배포 때 환경변수를 넣을 수 없고, 넣더라도 결국 브라우저에 보이는 값이에요. 보안은 키가 아니라 RLS와 로그인으로 지켜요. 앱 설정 화면에서 다른 값으로 바꿀 수 있어요(브라우저 localStorage `lifelog.cfg`).
- 비밀값(secret/service_role 키, DB 비밀번호): 앱에 넣지 않아요. 지금 저장소와 GitHub 설정에 들어 있는 비밀값은 없어요. 앞으로 서버 쪽 기능이 필요하면 Supabase 대시보드 → Edge Functions → Secrets에 넣고, 여기에는 "어디에 무슨 이름으로 넣었는지"만 적어요.
- 서버 함수 `nanal`은 Supabase가 자동으로 넣어 주는 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` 환경변수만 써요. 따로 넣은 비밀값은 없어요. 푸시용 열쇠 한 쌍은 함수가 스스로 만들어 `push_config` 표에 두고, 공개 쪽만 앱에 줘요.
- 사용자 비밀번호와 바탕화면 열쇠는 Supabase(Auth, wall_keys)에만 있어요.

브라우저 localStorage 키: `lifelog.cfg`(연결 정보), `lifelog.loc`(위치 사용), `lifelog.pjopen`(사이드바 열림), `lifelog.pjtab`(사이드바 탭), `lifelog.fired`(이미 울린 알람), `lifelog.xpk`(내보내기에서 고른 기록 종류), `lifelog.push`(이 기기의 푸시 주소, 켜져 있으면 앱 안 알림은 화면 안내만). 서비스 워커 캐시 `nanal-cfg`의 `./nanal-fn`에 서버 함수 주소를 둬요(푸시가 오면 여기로 내용을 가져가요).

## 7. 진행 상황

### 완료
- 하루 기록, 운동 빠른 입력, 사진, 위치, 달력, 검색, 통계
- 학교 탭(켜고 끄기), 학교 기록을 하루 화면·달력에도 표시
- 바탕화면 달력(Lively), 날짜별 색과 꾸미기, 비공개 열쇠 주소(`db/002_wall_keys.sql` 실행 완료, 2026-12-12)
- 연결 설정 화면 없이 열기(DEF_CFG), 위치 권한 창이 저절로 뜨지 않게
- 여러 날 일정, 24시간 직접 입력
- 프로젝트 사이드바, 매달 할 일(D-day)
- 옆 창 시간표(교시별 시간, 지금/다음 교시), 사용자 시간표 입력 완료
- GitHub를 유일한 원본으로 정리: 테스트·SQL을 저장소로 옮김, HANDOFF/AGENTS/CLAUDE, PR 테스트 자동 실행 (2026-12-14)

- 하루 화면 시간표도 사용자가 보낸 사진처럼 월~금 전체 표(교시별 시간 포함)로 표시 (2026-12-14)
- 운동 입력: 지난번 웨이트 한 날의 종목을 연한 색으로 표시, 스쿼시·유산소 날은 제외 (2026-12-15)
- 세트 마친 시각 자동 기록(세트 번호 버튼), 기간을 골라 운동 기록을 글로 내보내기 (2026-12-15)
- 앱 이름을 "나날"로, 아이콘을 새싹 그림으로 바꿈 (2026-12-15)
- 할 일/일정 나누기, 알람(앱 알림 + 휴대폰 달력 파일), 종류별 색 설정, 여러 날 일정을 달력에서 선으로, 홈 화면 바로가기(달력·일정 추가·할 일 추가) (2026-12-17)

- 갤럭시(S22 울트라)용: 설정 → "휴대폰 달력 위젯" 구독 주소(구글 캘린더에 URL로 추가 → 구글/삼성 캘린더 위젯), "휴대폰 알림"(앱을 닫아도 알람이 오는 웹 푸시). 서버 함수 `nanal`과 `db/003_feed_push.sql` (2026-12-17, 코드 반영)
- 기록 내보내기를 마크다운으로: 기간과 종류(운동·음식·소비·할 일·일정)를 골라 만들고, 복사하거나 .md 파일로 받기. 운동은 날짜별 종목마다 세트 표(무게·횟수·마친 시각·간격) (2026-12-18)

### 진행 중
- 사용자 할 일: `db/003_feed_push.sql` 실행, 서버 함수 `nanal` 올리기(JWT 확인 끔), 휴대폰에서 알림 켜기, 구글 캘린더에 구독 주소 넣기. 했는지 확인되면 여기를 고쳐 주세요.

### 다음 할 일
- 사용자가 Lively에 새 바탕화면 주소(열쇠 주소)를 넣었는지 확인
- 사용자 피드백 반영

## 8. 알려진 문제

- 사이트 데이터를 지우는 브라우저에서는 다시 로그인해야 해요. 앱 전용 비밀번호를 만들어 브라우저에 저장하는 방법을 안내했어요.
- Lively 안에서는 클릭·한글이 두 번 들어갈 수 있어요. 0.35초 안의 중복 입력은 한 번으로 처리하고, "붙여넣기"와 "크롬에서 적기"를 두었어요.
- 앱 안 알람은 앱이 열려 있을 때만 울려요. 앱을 닫아도 울리려면 그 기기에서 "휴대폰 알림"을 켜야 해요. 푸시 알람은 pg_cron이 1분마다 확인해서 최대 1분쯤 늦을 수 있어요.
- 구글 캘린더는 구독한 달력을 몇 시간마다 새로 가져가요. 방금 적은 일정은 위젯에 늦게 보일 수 있어요. 구독 달력의 알람은 구글이 쓰지 않아서, 알람은 나날 푸시로 받아요.
- 브라우저가 폰 위치를 계속 따라다닐 수는 없어요. 기록할 때 위치를 붙이는 방식이에요.
- 테스트는 화면이 오류 없이 도는지 확인하는 수준이고, 출력 글을 사람이 읽어 확인하는 부분이 있어요.

## 9. 주요 결정과 이유

- **빌드 없는 한 파일 앱**: 혼자 쓰는 앱이고, 어디서든 바로 고치고 바로 배포하려고.
- **Supabase + RLS**: PC와 폰이 같은 기록을 보려면 서버가 필요하고, 공개 키만 쓰면서 본인 기록만 보이게 하려고.
- **GitHub Pages**: 무료, main에 올리면 자동 배포. 그래서 저장소는 공개예요. 저장소에는 개인 기록과 비밀값을 절대 넣지 않아요(예: 예전 운동 기록 파일은 DB로 옮기고 저장소에는 올리지 않음).
- **공개 키는 코드에 둠**: 공개용 키라 숨길 수 없고, 새 기기마다 연결 화면이 뜨는 불편이 더 컸어요(2026-12-13 사용자 요청).
- **바탕화면은 열쇠 주소**: Lively가 켤 때마다 로그인이 풀려서. 열쇠로는 읽기와 색·꾸미기만 바뀌고, 열쇠는 앱에서 새로 만들면 예전 것이 바로 막혀요.
- **위치는 버튼을 누를 때만 묻기**: Lively 안에서 권한 창이 닫히지 않는 문제가 있었어요.
- **시간은 24시간 직접 입력**: 오전/오후 선택이 불편하다는 사용자 요청.
- **여러 날 일정은 날마다 복사본**: 날짜별 행 구조를 그대로 쓰면서 달력·하루 화면·검색이 따로 손댈 필요 없게. 고치기·지우기는 묶음 전체에 적용.
- **DB 변경은 `db/`의 번호 붙은 SQL**: 두 AI가 같은 순서로 이력을 볼 수 있게. 실행은 사용자가 Supabase에서.
- **세트 시각은 세트 번호를 누를 때 기록하고 바로 저장**: 무게·횟수는 지난번 값으로 미리 채워지니 값이 바뀌는 순간으로는 세트를 마친 때를 알 수 없어요. 운동 중에 앱을 닫아도 남도록 누를 때마다 저장해요. 간격은 앞 세트를 마친 시각부터라서 쉬는 시간과 세트를 하는 시간이 함께 들어가요. DB 구조는 그대로(entries jsonb 안의 sets에 t 추가)라 SQL 변경은 없어요.
- **이름 "나날"과 새싹 아이콘**: 사용자가 "함께 성장하는 느낌, 기록으로 나를 돌아봄"을 원했어요. 나날은 하루하루가 쌓인다는 뜻이고 "나"가 들어 있어요. "듀엣"도 후보였지만 Claude Duet 앱과 헷갈리지 않게 피했어요. 아이콘은 해 앞에서 자라는 새싹, 색이 다른 두 잎은 "함께"를 뜻해요. 다른 회사 로고는 따라 하지 않은 새 그림이에요. 앱 주소(lifelog)와 바탕화면 주소는 그대로라 Lively 설정은 바꿀 필요 없어요.
- **할 일과 일정을 나눔**: 사용자가 "할 일", "일정"으로 나눠 달라고 했어요. 일정(t: ev)은 체크 없이 시간·여러 날·알람 중심, 할 일은 체크해서 끝내기. 예전 여러 날 할 일은 그대로 두고(고칠 때 끝나는 날 칸이 보임), 새 여러 날은 일정으로 만들어요. DB 구조는 그대로라 SQL 변경은 없어요.
- **여러 날 일정은 선**: 날마다 복사본(grp)을 그대로 쓰고, 달력에서 같은 grp를 이어 그려요. 겹치는 일정은 다른 줄에 놓아요(`monthSpans()`).
- **알람은 앱 알림 + 휴대폰 달력**: 웹앱만으로는 앱을 닫았을 때 정해진 시각에 알림을 보낼 수 없어서(서버 푸시 필요), 확실히 울려야 하는 건 휴대폰 달력에 넣게 했어요.
- **휴대폰 위젯은 구글 캘린더 구독으로**: 웹앱은 홈 화면 위젯을 만들 수 없어서, 서버 함수가 만드는 달력 주소(.ics)를 구글 캘린더가 구독하게 하고, 갤럭시의 구글·삼성 캘린더 위젯으로 봐요.
- **푸시는 내용 없이 보내고 기기가 가져가기**: 푸시 내용 암호화(aes128gcm)를 직접 짜지 않으려고, 서버는 빈 푸시만 보내고 서비스 워커가 `nanal` 함수에 POST로 기기 주소를 보내 내용을 받아요. 푸시 열쇠는 함수 안에서 만들어서 사람이나 AI가 비밀 열쇠를 다룰 일이 없어요.
- **내보내기는 마크다운**: 사용자가 ChatGPT에 붙여 넣어 분석하려고 마크다운을 원했어요. 날짜(##) → 종류(###) → 운동 종목(####) 순서로 나누고, 세트는 표로 적어 AI가 숫자를 정확히 읽게 했어요.
