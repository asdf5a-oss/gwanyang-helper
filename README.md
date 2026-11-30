# 🏫 관양중학교 스마트 학교생활 도우미

> 수행평가 · 학생회 · 급식·투표 · 분실물 · 건의함을 한 곳에서 확인하는 모바일 우선 학교생활 웹앱

모바일에서는 앱처럼(하단 탭 + 홈 화면 추가), PC에서는 사이드바 내비게이션으로 동작합니다.
Supabase를 연결하지 않아도 **관양중학교 예시 데이터로 바로 실행**됩니다.

| 수행평가 (홈) | 분실물 |
| --- | --- |
| ![수행평가 화면](docs/preview-assessments.png) | ![분실물 화면](docs/preview-lost-found.png) |
| **수행평가 + 우리 반 시간표·D-Day** | **급식·투표 (NEIS 자동 연동)** |
| ![시간표·D-Day](docs/preview-timetable.png) | ![급식·투표 화면](docs/preview-meals.png) |
| **급식 투표 완료 (기기당 1표)** | **모바일 수행평가 화면** |
| ![급식 투표 완료](docs/preview-meals-voted.png) | ![모바일](docs/preview-timetable-mobile.png) |

---

## ✨ 주요 기능

### ⓪ 4단계 역할 로그인 (NEW)
- 첫 접속 또는 사이드바·상단 프로필 버튼에서 **역할 로그인 모달**이 열립니다 (둘러보기 가능)
  | 역할 | 입장 방법 | 할 수 있는 일 |
  | --- | --- | --- |
  | 🎒 학생 | 이름 + 학년·반(실제 반 수) | 내 학년·반 전용 시간표와 우리 학년 수행평가만 |
  | 📣 학생회 | 학생회 PIN `2026` 또는 관리자가 임원으로 지정한 학생 이름 | 학생 화면 유지 + 공지·건의함·분실물 답변·상태 처리 |
  | 👩‍🏫 선생님 | 선생님 PIN `1234` | 전 학년 수행평가 등록·수정·삭제, 게시판 관리 |
  | 🛡️ 관리자 | 관리자 PIN `9999` | 선생님 권한 + **학생회 임원 지정/해제** 모달 |
- **학생 전용 화면** — 로그인하면 수행평가 탭의 `전체 / 1학년 / 2학년 / 3학년` 버튼이 사라지고 `2학년 3반 전용` 배지·우리 반 주간 시간표·우리 학년 수행평가만 보입니다(과목 필터도 내 학년 교과목만). 프로필 카드의 `학년·반 수정`으로 언제든 변경
- **학생회 임원 자동 부여** — 관리자 모달에서 토글 한 번으로 지정/해제, 지정된 이름으로 로그인하면 학생회 권한이 자동으로 켜짐
- 로그인 상태·학년·반은 `localStorage`(`gwanyang-helper:role:v2`, `student:v2`, `council-members:v1`)에 저장

### ① 수행평가 (기본 홈)
- 1·2·3학년 필터 + **선택한 학년의 실제 편성 교과목 필터** + 검색
- 카드: 학년·과목 배지, 제목, 평가 내용/기준, 평가 기간, **D-day 자동 계산 배지**, 참고자료(링크/파일)
- **선생님·관리자 모드(PIN)**: 수행평가 등록·수정·삭제, 링크 추가, 파일 업로드(Supabase Storage)
- **학생 모드**: 내 학년·반 시간표 고정, 우리 학년 수행평가만 보기(학년 선택 버튼 숨김)

#### 📝 2026 2학기 기말고사(2차 정기시험) 일정 · 시간표 · 시험 범위 (NEW)
- 관양중 홈페이지 가정통신문 **724번**(2026학년도 1,2학년 2학기 2차 정기시험 안내, 2026.11.25)과 **717번**(3학년, 2026.10.29)의 표를 **원문 그대로** `src/lib/finals.ts`에 보관
- 수행평가 탭 상단 카드 하나에 **D-Day 배지 · 3일 시험 시간표(교시 × 날짜) · 과목별 시험 범위 · 요일별 시험 과목 · 가정통신문 원문 링크**
- **학생 모드**: 내 학년(1/2/3학년)의 일정·시간표·범위만 표시(학년 전환 버튼 숨김), 3학년은 `시행 완료`로 표시
- **선생님·관리자·게스트**: `1학년 / 2학년 / 3학년` 전환하며 전 학년 확인
- `📅 폰 캘린더에 시험 일정 추가(.ics)` — 시험일마다 08:00~12:00 일정 1개 + 전날 20:00·당일 07:30 알람
- 1교시는 원문대로 `자기주도학습`(시험 아님, 흐린 칸)으로 구분

#### 📅 학사일정 · 가정통신문 자동 연동 (NEW)
- **NEIS 학사일정**(`SchoolSchedule`, 경기도교육청 `J10`·관양중 `7569055`)을 매일 받아 `public/schedule.json` 으로 저장
  - 오늘 -7일 ~ +120일 범위. `토요휴업일` 같은 매주 반복 항목은 버리고 **방학·개학식·종업식·졸업식·재량휴업일·공휴일·행사**만 남김
  - NEIS 5건 제한 때문에 응답이 잘리면 기간을 반으로 나눠 다시 조회, 같은 이름이 이어지는 날(겨울방학 등)은 시작~끝 범위 하나로 묶음
  - 중간·기말고사(정기시험)는 NEIS에 없어 이 자료에 나오지 않음(아래 가정통신문으로 보완)
- **관양중 홈페이지 가정통신문** 목록 1~2페이지를 읽어 제목에 `정기시험·지필·중간고사·기말고사·수행평가·평가계획` 이 들어간 글만 추려
  글 번호·제목·등록일·원문 링크(`selectNttInfo.do`)를 함께 저장
- 두 자료 중 하나라도 접속 실패/타임아웃이면 **기존 `schedule.json` 값을 그대로 유지**(배포도 막지 않음)
- 수행평가 탭의 기말고사 카드 아래 **「다가오는 학교 일정」 카드**: 학사일정 D-Day 목록 + 시험·평가 가정통신문 원문 링크(학년에 맞는 것만)
- `public/sw.js` 는 `schedule.json` 을 캐시 없이 네트워크에서 읽음(항상 최신)

#### 🔔 학년·반별 NEIS 시간표 연동 · 수행평가 D-Day 알림 (NEW)
- **내 학년·반 설정** — 1·2·3학년과 1반~해당 학년 실제 반 수(NEIS `classInfo`)를 고르면 `localStorage`에 저장되어 다음에 열어도 그대로
- **주간 시간표** — `public/timetable.json`(매일 06:00 KST 자동 갱신)에서 이번 주·다음 주 시간표를 교시별 표로 표시, 오늘 수업 요약
  - 창의적 체험활동(자율·동아리·진로활동)은 흐리게 구분
- **수행평가 ↔ 시간표 매칭** — 수행평가 과목과 마감일(실시일)이 우리 반 시간표 과목과 같으면
  - 시간표 칸에 `오늘 수행!` / `수행 D-1` 배지
  - 카드에 `우리 반 시간표: 4교시 음악`처럼 **요일·교시 자동 안내** (주말·수업 없는 날은 별도 안내)
- **앱 알림** — 🔔 패널에서 권한 상태 확인, `알림 켜기`(허용 시 테스트 알림 1회), 시점 체크(`D-3`·`D-1`·`당일`), 같은 날 중복 발송 방지, 앱 실행·포그라운드 복귀 시 자동 점검(`showNotification` → `new Notification` 폴백)
- **폰 캘린더 알림(.ics)** — 카드의 `📅 폰 캘린더 알림 추가`로 기본 캘린더에 등록(전날 20:00 + 당일 07:30 알람). 정적 웹앱이 꺼져 있을 때를 대비한 확실한 방법
- **앱으로 설치하기** — 사이드바·모바일에 `📱 앱으로 설치하기` 버튼, iOS Safari(공유 → 홈 화면에 추가)·Android Chrome(메뉴 → 앱 설치) 2단계 안내 모달

### ② 학생회
- 학생회 활동·행사·공지를 `예정 / 진행 중 / 완료` 상태 배지로 제공
- 다가오는 일정을 D-day 카드로 상단에 표시
- 학생회·선생님 인증 시 글 작성·수정·삭제, 상태 변경

### ③ 급식·투표 (NEW)
- **경기도교육청 NEIS 오픈 API 자동 연동** — 관양중학교(`J10` / `7569055`) 중식 식단을 요일별로 표시
  - 오늘(또는 가장 가까운 평일) 자동 선택, 이번 주 월~금 날짜 탭, 이전/다음 주 이동
  - 메뉴별 **알레르기 유발 식품 번호(1~19)** 정리와 안내, 칼로리(`CAL_INFO`), 영양 정보
  - `api/meals.ts` Vercel Serverless Function 프록시로 CORS 없이 호출, 개발·프리뷰는 `vite.config.ts` 미들웨어가 같은 경로 처리
  - 네트워크가 막히거나 주말·방학·미게시일 때는 **최근 NEIS 실제 식단(2026-11-23~27, 30) 저장분**으로 깔끔히 대체
- **급식 만족도 투표** — `최고예요 👍 / 괜찮아요 😊 / 아쉬워요 😅` 3단계, 실시간 득표 수·퍼센트 바
  - 기기(브라우저·PWA)마다 **급식 날짜별 딱 1표**, 투표 후 변경 불가 (`voter_id` UUID + DB UNIQUE)
- **희망 급식 메뉴 신청 · 투표 취합** — 메뉴명 + 한줄 이유 + 닉네임/익명으로 등록
  - 다른 학생이 `👍 원해요`로 투표, **득표순 자동 정렬 + 1·2·3위 메달**
  - 기기마다 메뉴별 **딱 1표**, 투표한 메뉴는 `투표함`으로 비활성화 (중복·취소 불가)
  - 학생회·선생님 모드에서 상태(`검토중 / 영양사님 전달 / 식단 반영`) 변경·삭제

### ④ 분실물
- 탭 필터: `전체 / 찾아요 / 습득했어요 / 해결완료`
- 물건명, 장소(찾아요: "어디서 잃어버렸어요" · 습득했어요: "어디에 뒀습니다"), 설명, 사진
- 작성자·연락 방법, 보관 장소(교무실/학생회실) 안내, **해결 완료** 버튼
- 학생회·선생님·관리자는 **답변(안내)** 작성과 `해결완료(찾음)` 상태 처리

### ⑤ 건의함
- 익명 또는 학년·닉네임으로 작성, **비밀글** 선택(작성자·학생회·선생님만 열람)
- 카테고리: 급식 / 시설 / 학교생활 / 기타
- 학생회·선생님 인증 시 답변 등록 및 `검토중 → 반영완료` 상태 변경

### 공통
- PWA: `manifest.json`, 아이콘, `apple-touch-icon`, 서비스워커(오프라인 앱 셸)
- 관양중학교 공식 교표(방패·은행잎) 로고와 **포레스트 그린 + 은행잎 골드** 대표색 테마, Pretendard 웹폰트
- 탭별 히어로 테마(`PageHero`의 `theme`): 카드 틀·교표·은행잎·유리 카드는 그대로 두고 배경색·오버레이·포인트 컬러·메인 일러스트만 탭마다 분리
  - 오늘·급식 = 포레스트 그린/골드 · 수행평가 = 딥 인디고/스카이 · 학생회 = 테라코타/피치 · 분실물 = 딥 틸/아쿠아 · 건의함 = 딥 플럼/라벤더
  - 모바일 하단 탭·데스크톱 사이드바의 활성 표시도 같은 계열의 옅은 색으로 호응
- Supabase 미연결 시 `localStorage` 데모 모드로 자동 동작

---

## 🚀 로컬 실행

Node 18 이상이 필요합니다.

```bash
cd projects/gwanyang-helper
npm install
npm run dev        # http://localhost:5173
```

빌드 및 미리보기:

```bash
npm run build
npm run preview    # http://localhost:4173
```

---

## 🔑 환경변수

`.env.example`을 복사해 `.env`로 만들고 값을 채웁니다. (전부 선택 사항)

```bash
cp .env.example .env
```

| 변수 | 설명 | 기본값 |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Supabase 프로젝트 URL | 없음 → 데모(localStorage) 모드 |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon public key | 없음 → 데모 모드 |
| `VITE_TEACHER_PIN` | 선생님 모드 비밀번호 | `1234` |
| `VITE_COUNCIL_PIN` | 학생회 모드 비밀번호 | `2026` |
| `VITE_ADMIN_PIN` | 관리자 모드 비밀번호 | `9999` |
| `NEIS_API_KEY` | (선택) NEIS 인증키 — 서버(`api/meals.ts`)에서만 사용, 없어도 동작 | 없음 |

> **데모 기본 비밀번호** — 선생님 `1234`, 학생회 `2026`, 관리자 `9999`
> 앱 사이드바·상단의 **역할 로그인** 버튼(또는 첫 접속 모달)에서 입력합니다. 실제 운영 전 반드시 바꿔 주세요.
> `.env`를 수정하면 개발 서버를 다시 시작해야 반영됩니다.

### 데모 데이터
- 처음 실행하면 관양중학교 예시 수행평가 10건, 학생회 소식 3건(관양제 12/23 · 관양제 부스 · 크리스마스 행사 준비), 분실물 4건, 건의 3건, 이번 주 급식 만족도 투표, 희망 메뉴 6건이 자동 생성됩니다.
- 예시 수행평가는 **오늘 기준 D-DAY·D-1·D-3·D-5**가 보이도록 날짜가 잡혀 있고, 학년별 시간표에 실제로 있는 과목끼리 매칭됩니다.
- 학생회 일정이 12월 관양제·크리스마스 중심으로 바뀌면서 저장 키가 `council:v2` 로 올라갔습니다(기존 기기의 예전 학생회 소식 대신 새 일정이 바로 보입니다).
- 시간표·알림 기능이 추가되며 저장 키가 `assessments:v2`, `my-class:v1`, `notify-settings:v1`로 바뀌었습니다(예전 데모 수행평가는 새 예시로 다시 생성).
- 관리자 모드 → **데모 데이터 초기화** 로 예시 상태로 되돌릴 수 있습니다.
- 데이터는 브라우저 `localStorage`에 저장되므로 기기·브라우저마다 별도입니다.

---

## 🗄 Supabase 연결 (선택)

1. [supabase.com](https://supabase.com) 에서 새 프로젝트를 만듭니다.
2. **SQL Editor → New query** 에 `supabase/schema.sql` 전체를 붙여넣고 **Run**.
   - `assessments`, `council_posts`, `lost_found`, `suggestions`, `meal_votes`, `meal_requests`, `meal_request_votes` 테이블
   - RLS 정책(읽기 공개, 쓰기 허용 — 데모 정책)
   - `meal_votes`는 `(meal_date, voter_id)` UNIQUE, `meal_request_votes`는 `(request_id, voter_id)` UNIQUE 로 **DB에서도 기기당 1표** 보장
   - Storage 비공개 아님(public) 버킷 `attachments` 와 정책
3. **Project Settings → API** 에서 URL과 `anon public` 키를 복사해 `.env`에 넣습니다.

```env
VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

4. `npm run dev`(또는 재배포) 후 사이드바의 배지가 **Supabase 연결**로 바뀌면 정상입니다.
   - 첨부파일·분실물 사진은 `attachments` 버킷에 업로드되고 공개 URL로 표시됩니다.
   - 이후에는 예시 데이터가 자동 생성되지 않습니다.

> ⚠️ **보안 안내**: 이 앱의 관리자 구분(선생님·학생회)은 브라우저에서 PIN을 비교하는 **데모용 방식**입니다.
> `schema.sql`의 쓰기 정책도 편의를 위해 열려 있습니다. 실제 학교 운영에서는 Supabase Auth(교사·학생회 계정)와
> 역할 기반 RLS로 좁히고, PIN은 서버(Edge Function)에서 검증하도록 바꾸는 것을 권장합니다.

---

## ▲ Vercel 배포

1. 이 폴더를 Git 저장소(GitHub 등)에 올립니다.
2. [vercel.com/new](https://vercel.com/new) 에서 저장소를 Import.
3. 설정:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. **Environment Variables** 에 `.env` 값을 그대로 추가 (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_TEACHER_PIN`, `VITE_COUNCIL_PIN`).
5. Deploy → HTTPS 주소에서 바로 사용할 수 있습니다. (PWA·서비스워커는 HTTPS에서 동작)

> 급식 NEIS 프록시(`api/meals.ts`)는 별도 설정 없이 Serverless Function 으로 함께 배포됩니다.
> 인증키가 있다면 `NEIS_API_KEY` 환경변수에 넣어 주세요. (없어도 관양중 급식은 정상 조회)

> 카카오톡·문자로 링크를 공유하면 학생들이 홈 화면에 추가해 앱처럼 쓸 수 있습니다.
> iOS Safari: 공유 → **홈 화면에 추가**, Android Chrome: 메뉴 → **앱 설치**.

---

## 🐙 GitHub Pages 배포 (자동 급식 갱신)

**https://asdf5a-oss.github.io/gwanyang-helper/** — 저장소가 Public 이고 Pages 소스가 **GitHub Actions** 로 설정되어 있으면,
`main` 에 푸시할 때마다, 그리고 **매일 평일 아침 06:00 KST** 에 자동으로 다시 배포됩니다.

1. 저장소 → **Settings → Pages → Build and deployment → Source: GitHub Actions**
2. `.github/workflows/deploy.yml` 이 아래 순서로 실행됩니다.
   - `npm ci` → `node scripts/fetch-meals.mjs` (NEIS 급식 → `public/meals.json`, 시간표 → `public/timetable.json`,
     학사일정·가정통신문 → `public/schedule.json`)
   - `GITHUB_PAGES=true npm run build` (하위 경로 `/gwanyang-helper/` 기준으로 JS·CSS·manifest·sw.js 생성)
   - `actions/deploy-pages` 로 `dist` 배포
3. 정적 호스팅에는 `/api/meals` 서버가 없으므로, 앱은 `/api/meals` 호출이 실패하면 미리 받아 둔
   `./meals.json` 을 읽어 **“NEIS 자동 연동”** 으로 표시합니다. (`scripts/fetch-meals.mjs` 는 지난 7일~앞으로 14일 식단을 저장)
4. 시간표는 같은 실행에서 `./timetable.json` 으로 저장됩니다. 이번 주·다음 주 월~금, 1~3학년 전체 반의 교시별 과목과
   학년별 실제 편성 교과목(`subjectsByGrade`)이 들어가고, 앱은 이 파일로 시간표·수행평가 매칭을 계산합니다.
   NEIS 가 한 번에 일부 교시만 돌려줄 때는 `PERIO` 로 남은 교시를 이어서 확인하고, 조회에 실패하면 기존 파일을 그대로 유지합니다.

로컬에서 GitHub Pages 빌드를 확인하려면:

```bash
node scripts/fetch-meals.mjs
GITHUB_PAGES=true npm run build
```

---

## 📁 폴더 구조

```
gwanyang-helper/
├─ scripts/
│  ├─ fetch-meals.mjs        # NEIS 급식 → public/meals.json, 시간표 → public/timetable.json, 학사일정 → public/schedule.json (매일 06:00 KST)
│  └─ fetch-schedule.mjs     # NEIS 학사일정 + 관양중 가정통신문(정기시험 안내) → public/schedule.json
├─ .github/workflows/
│  └─ deploy.yml             # GitHub Pages 자동 배포
├─ api/
│  ├─ meals.ts               # Vercel Serverless Function — NEIS 급식 프록시(GET /api/meals)
│  └─ _neis.ts               # NEIS 호출·정규화 공통 모듈 (개발/프리뷰 프록시와 공유)
├─ public/
│  ├─ manifest.json          # PWA 매니페스트
│  ├─ sw.js                  # 서비스워커(앱 셸 캐시 + 알림 클릭 처리)
│  ├─ meals.json             # NEIS 급식 스냅샷 (Actions 자동 갱신)
│  ├─ timetable.json         # 학년·반별 주간 시간표 + 학년별 교과목 (Actions 자동 갱신)
│  ├─ schedule.json          # NEIS 학사일정 + 가정통신문(시험 안내) (Actions 자동 갱신)
│  ├─ images/                 # 탭별 히어로 일러스트 (campus-illustration · hero-assessments/council/lostfound/suggestions)
│  └─ icons/                 # 192·512·maskable·apple-touch 아이콘
├─ src/
│  ├─ App.tsx                # 해시 라우팅 + 5개 탭
│  ├─ components/
│  │  ├─ Layout.tsx          # 하단 탭(5개) / 데스크톱 사이드바 / 프로필·로그인 버튼 / 앱 설치 안내
│  │  ├─ LoginModal.tsx      # 역할 로그인·학생 정보·내 프로필·학생회 임원 관리
│  │  ├─ ui.tsx              # 배지·버튼·모달·폼 요소 (탭 톤 tone-* 클래스 사용)
│  │  ├─ tone.tsx            # 탭 테마 톤 타입·ToneProvider (모달까지 톤 전달)
│  │  ├─ PageHero.tsx        # 탭별 히어로 팔레트·일러스트
│  │  ├─ SchedulePanel.tsx   # NEIS 학사일정·가정통신문 카드
│  │  ├─ FinalsPanel.tsx     # 기말고사 일정·시간표·범위 카드
│  │  ├─ Toast.tsx
│  │  └─ icons.tsx
│  ├─ lib/
│  │  ├─ db.ts               # Supabase ↔ localStorage 데이터 계층
│  │  ├─ supabase.ts         # 클라이언트(.env 없으면 null)
│  │  ├─ files.ts            # 파일 업로드·압축·미리보기
│  │  ├─ auth.tsx            # 4단계 역할·학생 프로필·학생회 임원·PIN 인증
│  │  ├─ meals.ts            # NEIS 급식 호출·파싱·주간 계산·오프라인 저장분
│  │  ├─ timetable.ts        # timetable.json 로드·내 학년·반·주간 교시·과목 매칭
│  │  ├─ notify.ts           # D-Day 알림(권한·설정·중복 방지)·.ics 생성
│  │  ├─ seed.ts             # 관양중학교 예시 데이터
│  │  ├─ types.ts
│  │  └─ utils.ts            # D-day, 날짜 포맷
│  └─ pages/
│     ├─ Assessments.tsx     # ① 수행평가 + 우리 반 시간표·D-Day 알림
│     ├─ Council.tsx         # ② 학생회
│     ├─ Meals.tsx           # ③ 급식·투표
│     ├─ LostFound.tsx       # ④ 분실물
│     └─ Suggestions.tsx     # ⑤ 건의함
├─ supabase/schema.sql       # 테이블 + RLS + Storage 버킷
└─ .env.example
```

---

## 🧪 검증 결과

### 탭별 본문 컬러까지 톤 통일 (2026-11-30)
- 히어로만 5색이고 본문은 포레스트 그린이던 문제 → 탭 테마 색을 CSS 변수(`--tone-50`~`--tone-900`, `--mint-*`)로 정의하고 Tailwind `tone` 색상과 연결
  - `index.css`의 `[data-tone='…']` 블록이 탭별 값(수행평가 네이비 `#171B45` · 학생회 테라코타 `#4A211B` · 분실물 틸 `#0C3A44` · 건의함 플럼 `#3F1F4A` · 급식 포레스트)을 갖고, `tone-700`·`text-tone-800`·`ring-tone-200` 같은 클래스가 그 값을 따라감 (투명도 수정자 `/40`도 동작)
- `Layout`이 본문 영역에 `data-tone`을 걸고, `ToneProvider`(components/tone.tsx)가 열린 탭의 톤을 전달 → body로 포털되는 모달도 `data-tone`을 직접 붙여 같은 톤 유지
- 상단 헤더·사이드바·로그인/설치 안내 모달은 앱 틀이라 포레스트 그린 고정
- 바꾼 요소: 필터 칩(전체·예정·진행 중·완료 / 찾아요·습득했어요·해결완료 / 검토중·반영완료·분류), 활성 버튼·primary/soft/ghost 버튼, 상태 배지·카테고리 배지, D-day 칩, 시험 시간표 머리글·시험 과목 칸·오늘 칸, 학년·반 선택, 검색 포커스 링, 체크박스, 빈 상태·섹션 제목, 등록/작성/답변 모달의 버튼·선택 칩, 학생회 '다가오는 일정' 카드 테두리
- 상태 의미가 있는 빨강(D-DAY·마감)·회색(완료)과 학교 상징 골드(은행잎·임박 안내)는 가독성을 위해 유지
- 기말고사 표 안내 문구 '초록 칸만' → '색이 있는 칸만' (탭 색에 따라 달라지므로)
- `public/sw.js` CACHE `v10` → `v11`
- 검증: 4개 탭 본문에서 계산된 색·테두리를 전수 스캔 → 포레스트 팔레트(`#0A2E22`·`#0F4231`·`#124E39`·`#1B7A57` 등) 잔존 0건 (급식 탭만 258건 = 의도된 기존 색)
- 스크린샷: `docs/preview-360-compare.png`(360px 5탭 · 히어로 행 + 본문 행), `docs/preview-360-<tab>.png`, 모달 확인 `browser/suggestions-modal-*.png`
- GitHub Actions 배포 run 46337697498·46337966534 → 성공

### 탭별 히어로 컬러·메인 이미지 분리 (2026-11-30)
- 4개 탭 일러스트 신규 생성(`images` CLI) → `public/images/hero-assessments.jpg`(1600×800, 125KB) · `hero-council.jpg`(1600×800, 195KB) · `hero-lostfound.jpg`(1600×800, 171KB) · `hero-suggestions.jpg`(1600×800, 156KB)
  - 공통 구도: 사물은 오른쪽, 왼쪽은 텍스트 자리로 비우고 글자 없음. 생성 후 눈으로 검수하고 1600px·JPEG q82로 용량 정리
- `PageHero`에 `theme` prop(`meals` | `assessments` | `council` | `lostfound` | `suggestions`) 도입 — 카드 틀·교표 워터마크·은행잎·유리 통계 카드는 공통, 배경색/그라데이션/상단 포인트 라인/eyebrow/통계 카드 틴트만 분리
- 밝은 일러스트 위 글자 가독성을 위해 하단 안전 띠(검정 45%→투명)와 설명 글자 그림자 추가
- `Layout.tsx` 모바일 하단 탭·데스크톱 사이드바 활성 표시를 탭별 옅은 색으로 매칭(전체 화이트·미니멀 톤 유지)
- 부수 수정: `.app-main`의 `max-width:100%`가 `max-w-3xl`을 덮어 데스크톱에서 본문이 화면 끝까지 늘어나던 문제 → `lg` 이상에서 `max-width:48rem`로 복원
- `public/sw.js` CACHE `v9` → `v10`
- `GITHUB_PAGES=true npm run build` → 오류 0 (css 57.6KB / js 307KB)
- GitHub Actions 배포 run 46332214852 → 성공
- 360px·1280px에서 5개 탭 확인: `document.scrollWidth == innerWidth`(360/1280) → 페이지 가로 넘침 0 (수험 시간표·학생회 카드의 가로 스크롤 영역만 내부에서 넘침)
- 스크린샷: `docs/preview-360-compare.png`(360px 5탭), `docs/preview-360-<tab>.png`, `docs/preview-hero-compare.png`(히어로 비교)
### 2026 2학기 기말고사(2차 정기시험) 일정·시간표·시험범위 (2026-11-28)
- 공지 원문 확인: 가정통신문 724번(1·2학년)·717번(3학년) PDF 2건 내려받아 표 그대로 대조
  - `downloads/관양중-2026-2학기-2차정기시험-안내-1,2학년.pdf`, `downloads/관양중-2026-2학기-2차정기시험-안내-3학년.pdf`
- `GITHUB_PAGES=true npm run build` → 오류 0
- 로컬 서버(빌드 결과)에서 헤드리스 Chromium으로 37개 항목 확인(전부 통과):
  - 2학년 학생: `2학년 전용` 배지·학년 전환 버튼 없음, `12/14(월) ~ 12/16(수) · 과목 6개`, D-16
  - 시간표: 2교시 12/14 과학 · 12/15 도덕 · 12/16 역사, 3교시 국어·수학·영어, 1교시 자기주도학습
  - 범위: 국어·도덕(P.118~128)·역사·수학(도형의 닮음)·과학·영어, 1학년 전용 범위 숨김
  - 1학년 학생: 사회·수학 포함 5과목, 도덕·역사 범위 없음, 12/15 2교시 사회
  - 3학년 학생: `시행 완료`, `11/13(금) ~ 11/17(화)`, 범위(원의 성질) 표시, 캘린더 버튼 숨김
  - 선생님 모드: `1학년/2학년/3학년` 전환 → 학년별 데이터 교체 확인
  - 게스트로 3학년을 보다가 2학년 학생으로 로그인 → 카드가 `2학년 전용`으로 바로 바뀜(전환 버튼 숨김)
  - `.ics`: 3개 VEVENT, `DTSTART;TZID=Asia/Seoul:20261214T080000`·`20261216T080000`, `TRIGGER:-PT12H`(전날 20:00)·`TRIGGER:-PT30M`
  - 1280px 데스크톱 가로 넘침 0, 콘솔 오류 0
- 스크린샷: `downloads/gwanyang-helper-finals.png`(2학년 학생), `-1grade.png`, `-3grade.png`, `-teacher.png`, `-desktop.png`

### 학년·반별 시간표 · 수행평가 D-Day 알림 (2026-11-28)
- `node scripts/fetch-meals.mjs` → `public/timetable.json` 생성: 2주(11/23~27, 11/30~12/4) × 11개 반 × 5일, 학년별 교과목 1학년 11 · 2학년 11 · 3학년 10과목
- `GITHUB_PAGES=true npm run build` → 오류 0
- 로컬 서버(빌드 결과)에서 헤드리스 Chromium으로 31개 항목 확인(전부 통과):
  - 학년·반 선택(1-1 → 2-3 전환, 새로고침 후 유지), 반 목록이 NEIS 학급 수(1학년 3반·2·3학년 4반)와 일치
  - 주간 시간표가 실제 NEIS 교과목(기술·가정·미래사회와 진로 등)으로 표시, 기본 주 = 다음 주(11.30~12.4)
  - 수행평가 배지가 **실제 수업 요일·교시에만** 표시(12/1(화) 4교시 음악 D-3, 12/3(목) 6교시 과학 D-5)
  - 카드 안내 `우리 반 시간표: 4교시 음악`, 주말 수행평가는 `주말이라 이 날은 수업이 없어요`
  - 과목 필터·등록 폼 과목이 학년별 실제 교과목(1학년: 미래사회와 진로 포함, 정보 없음 / 2학년: 정보·역사·미술 포함)
  - `.ics` 다운로드 → `BEGIN:VEVENT`, `TRIGGER:-PT11H30M`(전날 20:00), `TRIGGER:PT0M`(당일 07:30), `DTSTART;TZID=Asia/Seoul:…T073000`
  - 알림 켜기 → 테스트 알림 1회, D-3 수행평가 알림 발송(`🔔 3일 뒤 수행평가 · 음악 / 1-1반 시간표: 4교시 음악`), 같은 날 중복 없음
  - 앱 설치 모달(iOS·Android 2단계), 콘솔 오류 0
- 스크린샷: `downloads/gwanyang-helper-timetable-dday.png`(데스크톱 전체), `downloads/gwanyang-helper-timetable-dday-mobile.png`(390px)

### NEIS 학사일정 · 가정통신문 자동 연동 (2026-11-30)
- `node scripts/fetch-schedule.mjs` → `public/schedule.json` 생성: NEIS 학사일정 70건 수신 → 5건 정리(토요휴업일 9건 제외, 겨울방학 01-09~02-28 병합),
  가정통신문 20건(1~2페이지) 중 3건이 시험·평가 안내로 추출(724·718·717, 원문 `nttSn` 1339549·1336977·1336839 — 기존 `finals.ts` 값과 일치)
- 학사일정: 성탄절(12/25)·신정(1/1)·종업식(1/8, 1·2학년)·졸업식(1/8, 3학년)·겨울방학(1/9~2/28 · 51일)
  - 중간·기말고사는 NEIS에 없는 것을 재확인(2026-11-23~2027-03-30 범위 전체)
  - 2027학년도(3월) 자료는 아직 NEIS에 없어 개학식은 미표시
- 안전장치 시험: NEIS·홈페이지 주소를 모두 없는 주소로 바꿔 실행 → exit 0, 기존 5건·3건 그대로 유지(`source: cache`, `warnings` 기록)
- `GITHUB_PAGES=true npm run build` → 오류 0, `dist/schedule.json` 포함 확인
- GitHub Actions 배포(run 46321628192 → 성공): 매일 06:00 워크플로우가 돌리는 `fetch-meals.mjs` 안에서 `[fetch-schedule] 저장 완료 → public/schedule.json (학사일정 5건 · 시험 안내 3건)` 확인
  - 실행 러너(미국 IP)에서도 NEIS·학교 홈페이지 모두 접속 성공
- 라이브(`https://asdf5a-oss.github.io/gwanyang-helper/`) 확인:
  - `schedule.json` 200 · 2,691B, `sw.js`에 `schedule.json` 캐시 우회 반영(v9)
  - 2학년 학생 화면: 성탄절 D-25 · 신정 D-32 · 종업식 D-39(1·2학년) · 겨울방학 D-40(1/9~2/28 · 51일), 시험 안내 724번(1·2학년)만 · 3학년 졸업식·717·718은 숨김
  - 3학년 기준 데이터: 졸업식(1/8) · 718 · 717 표시(학년 필터 정상)
  - 358px 폭에서 카드 가로 넘침 0, 콘솔 오류 0
- 스크린샷: `docs/preview-schedule.png`

### 급식·투표 (이전)

- `npm install` → 성공 (141 packages)
- `npm run build` → 성공 (`tsc -b && vite build`, 오류 0)
- 로컬 서버(빌드 결과 `vite preview`)에서 헤드리스 Chromium으로 실제 화면 확인:
  - 5개 탭(수행평가·학생회·급식·투표·분실물·건의함)이 360px·390px 하단 탭에 줄바꿈·가로 넘침 없이 표시
  - `급식·투표` 탭: NEIS 프록시(`/api/meals`) 5일치 실시간 응답, 11/27 실제 식단·칼로리(730.4 Kcal)·알레르기 번호 표시
  - 주말 접속 시 가장 가까운 평일 자동 선택, 오프라인 시 최근 NEIS 저장분으로 대체
  - 급식 만족도 투표 → `오늘 급식 투표 완료` 표시, 같은 기기 재투표·변경 불가(로컬 1표만 기록)
  - 희망 메뉴 신청(익명) → 목록 반영, `👍 원해요` 1회 투표 후 `투표함`으로 비활성화(중복 불가)
  - 관리자 모드에서 희망 메뉴 상태를 `영양사님 전달`로 변경
  - 데스크톱(1280px) 사이드바, 콘솔 에러 없음
- 스크린샷: `docs/preview-meals.png`, `docs/preview-meals-voted.png`, `docs/preview-meals-desktop.png`, `docs/preview-meals-360.png`

---

## 📌 참고

- 기본 정렬은 **마감이 가까운 순**이며, 지난 수행평가는 접어서 보여 줍니다.
- D-day는 기기 날짜 기준으로 계산됩니다.
- 예시 데이터의 학교 정보(행사·선생님 이름 등)는 데모용 가상 내용입니다.
