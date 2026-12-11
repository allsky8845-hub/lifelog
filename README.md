# 하루 기록

할 일, 운동, 음식, 소비를 한곳에 남기는 개인 기록 앱이에요. PC와 폰에서 같은 기록을 봐요.

- 운동: 최근 종목을 누르면 지난 무게와 횟수가 채워지고, 소모 열량을 어림해 보여 줘요.
- 기록할 때 폰의 지금 위치가 붙고, 하루 동안 다닌 곳을 지도로 보여 줘요.
- 사진, 달력, 검색, 월간 통계가 있어요.

## 처음 설정

1. Supabase 프로젝트의 SQL Editor에서 `setup.sql` 내용을 붙여 넣고 Run을 눌러요.
2. Authentication → URL Configuration에서 Site URL을 이 앱 주소로 바꿔요.
3. 앱의 설정 화면에 Project URL과 anon public 키를 넣고, 이메일로 로그인해요.
4. 처음 로그인한 뒤 Authentication → Sign In / Providers에서 새 사용자 가입을 꺼 두면 나만 쓸 수 있어요.

기록은 Supabase에 저장되고, 행 수준 보안(RLS)으로 내 계정만 읽고 쓸 수 있어요. 비밀 키(service_role)는 앱에 넣지 않아요.

## 바탕화면 달력

설정 → 바탕화면 달력 → "바탕화면 주소 복사"로 받은 주소(`?wall=1#cfg=...`)를 Lively Wallpaper에 웹 페이지 배경으로 넣으면 달력이 바탕화면에 떠 있어요. 날짜를 누르면 할 일을 적고 그날 색을 고를 수 있고, 위쪽 "꾸미기"에서 배경색, 칸 색, 글자색, 투명도, 글자 크기, 여백, 배경 사진을 바꿔요.
Lively 안에서 글자를 입력하려면 Lively 설정 → Wallpaper → Interaction → Wallpaper Input에서 Keyboard를 켜야 해요.
