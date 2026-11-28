import { addDays, mondayOf } from './meals'
import type {
  Assessment,
  CouncilPost,
  LostFoundItem,
  MealRating,
  MealRequest,
  MealRequestVote,
  MealVote,
  Suggestion,
} from './types'
import { toISODate, uid } from './utils'

function shift(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return toISODate(d)
}

function stamp(days: number, hour = 9): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}

/** 관양중학교 1~3학년 수행평가 예시 (데모용) */
export function seedAssessments(): Assessment[] {
  return [
    {
      id: uid(),
      grade: 1,
      subject: '국어',
      title: '시 낭송 수행평가',
      content:
        '교과서 2단원에 수록된 시 중 한 편을 골라 2분 내외로 낭송합니다. 시의 정서와 화자의 태도를 살려 읽는 것이 핵심이며, 낭송 후 시를 고른 이유를 한 문단으로 제출합니다. 평가 기준: 내용 이해 40%, 표현력 40%, 태도 20%.',
      startDate: shift(-2),
      endDate: shift(0),
      teacher: '국어과 김선생',
      attachments: [
        { name: '시 낭송 평가 기준표', url: 'https://www.gwanyang.ms.kr', kind: 'link' },
      ],
      createdAt: stamp(-7),
    },
    {
      id: uid(),
      grade: 1,
      subject: '과학',
      title: '탐구 보고서 – 우리 주변의 상태 변화',
      content:
        '실생활에서 찾을 수 있는 상태 변화(예: 아이스크림이 녹는 과정, 김 서림)를 하나 골라 관찰하고 보고서로 정리합니다. 관찰 기록, 원인 분석, 에너지 출입 설명이 들어가야 하며 모눈 종이 1장 분량입니다.',
      startDate: shift(-5),
      endDate: shift(5),
      teacher: '과학과 박선생',
      attachments: [
        { name: '탐구 보고서 양식', url: 'https://www.gwanyang.ms.kr', kind: 'link' },
      ],
      createdAt: stamp(-9),
    },
    {
      id: uid(),
      grade: 2,
      subject: '영어',
      title: 'English Speaking Test (Unit 5–6)',
      content:
        '교과서 5–6단원의 표현을 활용해 “나의 꿈 직업 소개”를 2분간 발표합니다. 발음과 유창성, 문법 정확성, 태도로 평가하며 발표 대본은 당일 제출합니다.',
      startDate: shift(0),
      endDate: shift(2),
      teacher: '영어과 이선생',
      attachments: [
        { name: '발표 주제 안내', url: 'https://www.gwanyang.ms.kr', kind: 'link' },
      ],
      createdAt: stamp(-4),
    },
    {
      id: uid(),
      grade: 2,
      subject: '수학',
      title: '수학 탐구 발표 – 생활 속 일차함수',
      content:
        '모둠별로 생활 속에서 일차함수로 표현할 수 있는 상황을 찾아 그래프로 나타내고 5분간 발표합니다. 모둠 활동지와 발표 자료를 함께 제출하며, 수학적 정당성 50%, 발표 30%, 협력 20%.',
      startDate: shift(0),
      endDate: shift(3),
      teacher: '수학과 최선생',
      attachments: [
        { name: '모둠 활동지', url: 'https://www.gwanyang.ms.kr', kind: 'link' },
      ],
      createdAt: stamp(-6),
    },
    {
      id: uid(),
      grade: 2,
      subject: '역사',
      title: '지역 역사 유적 답사 보고서',
      content:
        '안양·과천 지역의 역사 유적 한 곳을 답사하고 사진과 함께 보고서를 작성합니다. 답사 동기, 유적의 역사적 의미, 느낀 점을 A4 2장 이내로 정리합니다.',
      startDate: shift(-10),
      endDate: shift(-4),
      teacher: '역사과 정선생',
      attachments: [],
      createdAt: stamp(-16),
    },
    {
      id: uid(),
      grade: 3,
      subject: '국어',
      title: '논설문 쓰기 – 교내 휴대전화 사용 규칙',
      content:
        '주어진 쟁점에 대해 자신의 입장을 정하고, 근거를 두 가지 이상 들어 800자 논설문을 씁니다. 논리적 구조 40%, 근거의 타당성 40%, 표현 20%.',
      startDate: shift(-3),
      endDate: shift(1),
      teacher: '국어과 김선생',
      attachments: [
        { name: '논설문 개요 작성 예시', url: 'https://www.gwanyang.ms.kr', kind: 'link' },
      ],
      createdAt: stamp(-8),
    },
    {
      id: uid(),
      grade: 3,
      subject: '사회',
      title: '사회 문제 해결 프로젝트',
      content:
        '우리 학교나 지역의 사회 문제를 하나 선정해 원인·영향·해결 방안을 담은 프로젝트 결과물(PPT 6장 이내)을 만들고 발표합니다. 발표는 모둠별 7분.',
      startDate: shift(-1),
      endDate: shift(6),
      teacher: '사회과 한선생',
      attachments: [],
      createdAt: stamp(-5),
    },
    {
      id: uid(),
      grade: 3,
      subject: '과학',
      title: '과학 실험 보고서 – 전기 회로',
      content:
        '직렬·병렬 회로 실험 후 전류와 전압의 관계를 정리합니다. 실험 과정, 결과 표, 오차 원인 분석을 포함해 A4 2장으로 제출합니다.',
      startDate: shift(-4),
      endDate: shift(2),
      teacher: '과학과 박선생',
      attachments: [
        { name: '실험 보고서 예시', url: 'https://www.gwanyang.ms.kr', kind: 'link' },
      ],
      createdAt: stamp(-11),
    },
    {
      id: uid(),
      grade: 1,
      subject: '음악',
      title: '리코더 연주 실기',
      content:
        '수업 시간에 배운 곡 중 한 곡을 리코더로 연주합니다. 순간 연주가 아닌 녹음 제출도 가능하며, 음정과 박자, 자세를 평가합니다.',
      startDate: shift(1),
      endDate: shift(3),
      teacher: '음악과 오선생',
      attachments: [],
      createdAt: stamp(-3),
    },
    {
      id: uid(),
      grade: 2,
      subject: '기술·가정',
      title: '친환경 생활용품 만들기',
      content:
        '재활용 소재로 생활용품을 제작하고 제작 과정 사진과 사용 후기를 담은 보고서를 제출합니다. 창의성, 완성도, 실용성을 평가합니다.',
      startDate: shift(0),
      endDate: shift(2),
      teacher: '기술·가정과 서선생',
      attachments: [],
      createdAt: stamp(-2),
    },
  ]
}

/** 관양중학교 12월 학생회 핵심 일정 — 관양제(12/23) · 관양제 부스 · 크리스마스 행사 */
export function seedCouncilPosts(): CouncilPost[] {
  return [
    {
      id: uid(),
      title: '관양제(12/23) 준비 — 무대·진행·홍보',
      content:
        '2026년 12월 23일(수) 관양제를 준비합니다. 올해 주제는 “우리가 만드는 하루”입니다.\n\n[준비 일정]\n· 12/1(화)~12/4(금) 반별 공연·전시 참가 신청 취합 (각 반 부회장 → 기획부)\n· 12/7(월) 개회식·폐회식 순서 확정, 사회자 2명 선발\n· 12/10(목) 무대·음향 장비 사전 답사 및 설치 계획 확정\n· 12/16(수) 전체 리허설 1차 (체육관, 15:30~17:30)\n· 12/22(화) 전일 리허설·무대 세팅 (방과 후)\n\n[역할]\n· 무대·음향: 기획부\n· 진행·사회: 진행팀\n· 홍보: 홍보부 — 12/9까지 포스터 시안, 12/14까지 교내 방송·게시\n\n[확인 필요]\n· 체육관 사용 허가와 방과 후 활동 연장 승인을 12/4까지 담당 선생님께 요청',
      category: '행사',
      status: '진행 중',
      eventDate: '2026-12-23',
      author: '학생회 기획부',
      createdAt: stamp(-2, 10),
    },
    {
      id: uid(),
      title: '관양제 부스 준비 — 학급·동아리 신청과 물품·동선 점검',
      content:
        '관양제(12/23) 학급·동아리 부스 운영을 준비합니다.\n\n[신청]\n· 신청 기한: 12/16(수) 18:00까지 — 기한 뒤에는 부스 배치에서 제외\n· 신청 방법: 부스명·운영 인원·필요 공간·전기 사용 여부를 적은 신청서를 학생회실로 제출\n· 12/18(금) 부스 배치 확정 후 반별 공지\n\n[점검]\n· 물품: 테이블·의자·천막 수량 파악(12/11까지), 부족분은 행정실에 협조 요청\n· 전기: 멀티탭이 필요한 부스 목록 취합, 12/16까지 안전 점검\n· 동선: 입구 → 부스 → 무대 → 급식실 이동이 겹치지 않도록 배치도 작성(12/18)\n· 안전: 비상구 확인, 음식 부스 위생 안내문 배포\n\n[당일]\n· 08:30 부스 설치 · 09:30 운영 시작 · 16:00 철수와 뒷정리',
      category: '활동',
      status: '진행 중',
      eventDate: '2026-12-16',
      author: '학생회 총무부',
      createdAt: stamp(-1, 14),
    },
    {
      id: uid(),
      title: '크리스마스 행사 준비 — 포토존·카드 나눔',
      content:
        '12월 연말을 맞아 교내 크리스마스 행사를 준비합니다.\n\n[일정]\n· 12/14(월)~12/18(금) 포토존 장식 만들기 (학생회실, 점심시간)\n· 12/21(월) 중앙현관 포토존 설치\n· 12/24(목) 크리스마스 이벤트 — 포토존 운영, 카드 나눔, 교내 방송\n· 12/28(월) 장식 철수와 정리\n\n[할 일]\n· 트리·조명·소품 구입 목록 작성과 예산 확인 (12/4까지)\n· 반별 크리스마스 카드 나눔 신청 받기 (12/11까지)\n· 캐럴 방송 플레이리스트와 방송 대본 준비 (방송부 협조)\n· 사진 촬영 동의 안내문 배포 — 학생 얼굴이 그대로 올라가지 않도록 확인\n\n[주의]\n· 복도 통행이 막히지 않도록 설치 위치는 중앙현관 옆 빈 공간으로',
      category: '행사',
      status: '예정',
      eventDate: '2026-12-24',
      author: '학생회 문화부',
      createdAt: stamp(-1, 9),
    },
  ]
}

export function seedLostFound(): LostFoundItem[] {
  return [
    {
      id: uid(),
      kind: '찾아요',
      itemName: '검정색 필통 (스누피 스티커)',
      place: '3층 3-4반 앞 복도',
      description:
        '점심시간에 복도에 잠깐 두고 갔는데 사라졌어요. 안에 빨간 공학용 계산기와 이름표가 붙은 형광펜이 들어 있습니다.',
      author: '2학년 김OO',
      contact: '2-4반 반장에게 전달 부탁드려요',
      createdAt: stamp(-1, 13),
      resolved: false,
    },
    {
      id: uid(),
      kind: '습득했어요',
      itemName: '흰색 에어팟 케이스',
      place: '체육관 벤치 아래',
      description:
        '체육 시간이 끝난 뒤 벤치 아래에서 주웠습니다. 케이스에 작은 스크래치가 있고 이니셜이 각인되어 있어요.',
      author: '3학년 이OO',
      storage: '학생회실 (점심시간에 수령 가능)',
      createdAt: stamp(-2, 15),
      resolved: false,
    },
    {
      id: uid(),
      kind: '습득했어요',
      itemName: '학생증 (1학년 박OO)',
      place: '급식실 입구',
      description: '급식실 입구 바닥에 떨어져 있어서 주웠습니다.',
      author: '1학년 최OO',
      storage: '교무실',
      createdAt: stamp(-4, 12),
      resolved: true,
    },
    {
      id: uid(),
      kind: '찾아요',
      itemName: '분홍색 우산 (곰돌이 손잡이)',
      place: '현관 우산꽂이',
      description:
        '방과 후에 현관 우산꽂이에 꽂아 두었는데 다른 우산만 남아 있어요. 비 오는 날이면 자주 잃어버려서 난처하네요.',
      author: '2학년 정OO',
      contact: '댓글이나 2-2반으로 연락 주세요',
      createdAt: stamp(-5, 17),
      resolved: false,
    },
  ]
}

/** 이번 주 월~금 급식 만족도 투표 예시 (데모용) */
export function seedMealVotes(): MealVote[] {
  const monday = mondayOf(new Date())
  const plan: Array<Record<MealRating, number>> = [
    { 최고예요: 14, 괜찮아요: 6, 아쉬워요: 2 },
    { 최고예요: 21, 괜찮아요: 5, 아쉬워요: 1 },
    { 최고예요: 9, 괜찮아요: 8, 아쉬워요: 4 },
    { 최고예요: 18, 괜찮아요: 7, 아쉬워요: 3 },
    { 최고예요: 12, 괜찮아요: 9, 아쉬워요: 2 },
  ]
  const votes: MealVote[] = []
  plan.forEach((counts, dayIndex) => {
    const mealDate = toISODate(addDays(monday, dayIndex))
    ;(Object.keys(counts) as MealRating[]).forEach((rating) => {
      for (let index = 0; index < counts[rating]; index += 1) {
        votes.push({
          id: uid(),
          mealDate,
          rating,
          voterId: `seed-${mealDate}-${rating}-${index}`,
          createdAt: stamp(-2, 12),
        })
      }
    })
  })
  return votes
}

/** 희망 급식 메뉴 신청 예시 (데모용) — id 는 투표 이력과 연결하려고 고정값을 씁니다. */
const SEED_MEAL_REQUESTS: Array<MealRequest & { initialVotes: number }> = [
  {
    id: 'seed-meal-request-1',
    menu: '치즈 떡볶이',
    reason: '매콤한 떡볶이에 치즈가 듬뿍 올라간 게 진짜 먹고 싶어요.',
    nickname: '2-3 떡볶이러버',
    status: '영양사님 전달',
    createdAt: stamp(-4, 13),
    initialVotes: 23,
  },
  {
    id: 'seed-meal-request-2',
    menu: '딸기 생크림 케이크',
    reason: '생일 급식처럼 특별한 날에 디저트로 나오면 좋겠어요.',
    nickname: null,
    status: '검토중',
    createdAt: stamp(-3, 10),
    initialVotes: 18,
  },
  {
    id: 'seed-meal-request-3',
    menu: '후라이드 치킨',
    reason: '체육대회 끝나고 다 같이 먹으면 최고일 것 같아요!',
    nickname: '3-1 먹짱',
    status: '식단 반영',
    createdAt: stamp(-6, 15),
    initialVotes: 15,
  },
  {
    id: 'seed-meal-request-4',
    menu: '마라탕',
    reason: '매운맛을 좋아하는 친구들이 많아요. 맵기 조절도 되면 좋겠어요.',
    nickname: null,
    status: '검토중',
    createdAt: stamp(-2, 16),
    initialVotes: 11,
  },
  {
    id: 'seed-meal-request-5',
    menu: '타코야키',
    reason: '축제 때 먹었던 타코야키가 계속 생각나요.',
    nickname: '1-5 타코',
    status: '검토중',
    createdAt: stamp(-1, 9),
    initialVotes: 7,
  },
  {
    id: 'seed-meal-request-6',
    menu: '콘치즈',
    reason: '반찬으로 나오면 밥이랑 잘 어울릴 것 같아요.',
    nickname: null,
    status: '검토중',
    createdAt: stamp(-1, 14),
    initialVotes: 4,
  },
]

export function seedMealRequests(): MealRequest[] {
  return SEED_MEAL_REQUESTS.map((row) => ({
    id: row.id,
    menu: row.menu,
    reason: row.reason,
    nickname: row.nickname,
    status: row.status,
    createdAt: row.createdAt,
  }))
}

/** 예시 득표 수도 실제 투표 이력(기기당 1표)으로 만들어 둡니다. */
export function seedMealRequestVotes(): MealRequestVote[] {
  return SEED_MEAL_REQUESTS.flatMap((row) =>
    Array.from({ length: row.initialVotes }, (_, index) => ({
      id: uid(),
      requestId: row.id,
      voterId: `seed-${row.id}-${index}`,
      createdAt: row.createdAt,
    })),
  )
}

export function seedSuggestions(): Suggestion[] {
  return [
    {
      id: uid(),
      title: '급식실 급수대에 컵걸이를 설치해 주세요',
      content:
        '식판을 들고 급수대에서 물을 받을 때 컵을 놓을 곳이 없어서 불편합니다. 급수대 옆에 컵걸이나 작은 선반을 달아 주시면 좋겠습니다.',
      category: '급식',
      anonymous: true,
      grade: null,
      nickname: null,
      secret: false,
      status: '검토중',
      answer: null,
      answeredAt: null,
      createdAt: stamp(-2, 8),
    },
    {
      id: uid(),
      title: '도서실 3층 열람실 냉난방 시간 연장',
      content:
        '시험 기간에는 도서실에 남아 공부하는 학생이 많은데, 5시에 냉난방이 꺼져서 추워요. 시험 기간만이라도 6시까지 연장해 주실 수 있을까요?',
      category: '시설',
      anonymous: false,
      grade: 3,
      nickname: '도서실 지킴이',
      secret: false,
      status: '반영완료',
      answer:
        '도서실 담당 선생님과 협의하여 시험 기간(12월 8일~12일)에는 냉난방을 6시까지 연장 운영합니다. 의견 감사합니다!',
      answeredAt: stamp(-1, 11),
      createdAt: stamp(-6, 10),
    },
    {
      id: uid(),
      title: '등교 시간 교문 앞 교통 지도',
      content:
        '아침 등교 시간에 교문 앞 횡단보도에 차가 많이 다녀서 위험해 보입니다. 학생회나 선생님이 한 분만 서 계셔도 안전할 것 같아요.',
      category: '학교생활',
      anonymous: false,
      grade: 1,
      nickname: '1-3 김OO',
      secret: true,
      status: '검토중',
      answer: null,
      answeredAt: null,
      createdAt: stamp(-3, 7),
    },
  ]
}
