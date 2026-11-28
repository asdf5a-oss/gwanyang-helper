# 🏫 관양중학교 스마트 학교생활 도우미

> 수행평가 · 학생회 · 급식·투표 · 분실물 · 건의함을 한 곳에서 확인하는 모바일 우선 학교생활 웹앱

모바일에서는 앱처럼(하단 탭 + 홈 화면 추가), PC에서는 사이드바 내비게이션으로 동작합니다.
Supabase를 연결하지 않아도 **관양중학교 예시 데이터로 바로 실행**됩니다.

| 수행평가 (홈) | 분실물 |
| --- | --- |
| ![수행평가 화면](docs/preview-assessments.png) | ![분실물 화면](docs/preview-lost-found.png) |
| **급식·투표 (NEIS 자동 연동)** | **급식 투표 완료 (기기당 1표)** |
| ![급식·투표 화면](docs/preview-meals.png) | ![급식 투표 완료](docs/preview-meals-voted.png) |

---

## ✨ 주요 기능

### ① 수행평가 (기본 홈)
- 1·2·3학년 필터 + 과목 필터(국어·영어·수학·사회·과학·역사·도덕·기술가정·정보·체육·음악·미술·한문) + 검색
- 카드: 학년·과목 배지, 제목, 평가 내용/기준, 평가 기간, **D-day 자동 계산 배지**, 참고자료(링크/파일)
- **선생님 모드(PIN)**: 수행평가 등록·수정·삭제, 링크 추가, 파일 업로드(Supabase Storage)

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

### ⑤ 건의함
- 익명 또는 학년·닉네임으로 작성, **비밀글** 선택(작성자·학생회·선생님만 열람)
- 카테고리: 급식 / 시설 / 학교생활 / 기타
- 학생회·선생님 인증 시 답변 등록 및 `검토중 → 반영완료` 상태 변경

### 공통
- PWA: `manifest.json`, 아이콘, `apple-touch-icon`, 서비스워커(오프라인 앱 셸)
- 관양중학교 공식 교표(방패·은행잎) 로고와 **포레스트 그린 + 은행잎 골드** 대표색 테마, Pretendard 웹폰트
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
| `NEIS_API_KEY` | (선택) NEIS 인증키 — 서버(`api/meals.ts`)에서만 사용, 없어도 동작 | 없음 |

> **데모 기본 비밀번호** — 선생님 `1234`, 학생회 `2026`
> 앱 우측 상단 **선생님 모드** 버튼에서 입력합니다. 실제 운영 전 반드시 바꿔 주세요.
> `.env`를 수정하면 개발 서버를 다시 시작해야 반영됩니다.

### 데모 데이터
- 처음 실행하면 관양중학교 예시 수행평가 10건, 학생회 소식 4건, 분실물 4건, 건의 3건, 이번 주 급식 만족도 투표, 희망 메뉴 6건이 자동 생성됩니다.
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
   - `npm ci` → `node scripts/fetch-meals.mjs` (NEIS 급식 → `public/meals.json`)
   - `GITHUB_PAGES=true npm run build` (하위 경로 `/gwanyang-helper/` 기준으로 JS·CSS·manifest·sw.js 생성)
   - `actions/deploy-pages` 로 `dist` 배포
3. 정적 호스팅에는 `/api/meals` 서버가 없으므로, 앱은 `/api/meals` 호출이 실패하면 미리 받아 둔
   `./meals.json` 을 읽어 **“NEIS 자동 연동”** 으로 표시합니다. (`scripts/fetch-meals.mjs` 는 지난 7일~앞으로 14일 식단을 저장)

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
│  └─ fetch-meals.mjs        # NEIS 급식 → public/meals.json (GitHub Actions 매일 06:00 KST)
├─ .github/workflows/
│  └─ deploy.yml             # GitHub Pages 자동 배포
├─ api/
│  ├─ meals.ts               # Vercel Serverless Function — NEIS 급식 프록시(GET /api/meals)
│  └─ _neis.ts               # NEIS 호출·정규화 공통 모듈 (개발/프리뷰 프록시와 공유)
├─ public/
│  ├─ manifest.json          # PWA 매니페스트
│  ├─ sw.js                  # 서비스워커(앱 셸 캐시)
│  └─ icons/                 # 192·512·maskable·apple-touch 아이콘
├─ src/
│  ├─ App.tsx                # 해시 라우팅 + 5개 탭
│  ├─ components/
│  │  ├─ Layout.tsx          # 하단 탭(5개) / 데스크톱 사이드바 / 관리자 인증
│  │  ├─ ui.tsx              # 배지·버튼·모달·폼 요소
│  │  ├─ Toast.tsx
│  │  └─ icons.tsx
│  ├─ lib/
│  │  ├─ db.ts               # Supabase ↔ localStorage 데이터 계층
│  │  ├─ supabase.ts         # 클라이언트(.env 없으면 null)
│  │  ├─ files.ts            # 파일 업로드·압축·미리보기
│  │  ├─ auth.tsx            # 선생님/학생회 PIN 인증
│  │  ├─ meals.ts            # NEIS 급식 호출·파싱·주간 계산·오프라인 저장분
│  │  ├─ seed.ts             # 관양중학교 예시 데이터
│  │  ├─ types.ts
│  │  └─ utils.ts            # D-day, 날짜 포맷
│  └─ pages/
│     ├─ Assessments.tsx     # ① 수행평가
│     ├─ Council.tsx         # ② 학생회
│     ├─ Meals.tsx           # ③ 급식·투표
│     ├─ LostFound.tsx       # ④ 분실물
│     └─ Suggestions.tsx     # ⑤ 건의함
├─ supabase/schema.sql       # 테이블 + RLS + Storage 버킷
└─ .env.example
```

---

## 🧪 검증 결과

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
