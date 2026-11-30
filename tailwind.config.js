/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        /*
         * 탭별 테마 색 `tone` — 값은 index.css 의 data-tone 범위에서 바뀌는 CSS 변수입니다.
         * 같은 클래스(bg-tone-700)라도 탭이 바뀌면 그 탭의 톤으로 칠해지므로,
         * 본문 버튼·칩·배지·표가 히어로 색과 자동으로 맞습니다.
         */
        tone: {
          50: 'rgb(var(--tone-50) / <alpha-value>)',
          100: 'rgb(var(--tone-100) / <alpha-value>)',
          200: 'rgb(var(--tone-200) / <alpha-value>)',
          300: 'rgb(var(--tone-300) / <alpha-value>)',
          400: 'rgb(var(--tone-400) / <alpha-value>)',
          500: 'rgb(var(--tone-500) / <alpha-value>)',
          600: 'rgb(var(--tone-600) / <alpha-value>)',
          700: 'rgb(var(--tone-700) / <alpha-value>)',
          800: 'rgb(var(--tone-800) / <alpha-value>)',
          900: 'rgb(var(--tone-900) / <alpha-value>)',
        },
        // 관양중학교 교표의 진녹색(포레스트 그린) — 주 색상 (앱 틀·상단바 등 고정 크롬)
        forest: {
          50: '#F1FAF5',
          100: '#DCF3E7',
          200: '#B7E6CE',
          300: '#84D3AE',
          400: '#45B286',
          500: '#1B7A57', // Primary Forest / Emerald
          600: '#176A4C',
          700: '#124E39', // Primary Deep Green
          800: '#0F4231',
          900: '#0A2E22',
        },
        // 교목 은행나무의 골드 옐로우 — 포인트 강조
        ginkgo: {
          50: '#FFFAEB',
          100: '#FDF0C6',
          200: '#FBE08B',
          300: '#F7CC4B',
          400: '#F59E0B', // Accent Ginkgo Gold (bright)
          500: '#D4A017', // Accent Ginkgo Gold
          600: '#B0820E',
          700: '#8A6508',
        },
        // 연한 민트그린 틴트 — 배지·카드 배경 (탭별 톤에 맞춰 CSS 변수로 바뀜)
        mint: {
          50: 'rgb(var(--mint-50) / <alpha-value>)',
          100: 'rgb(var(--mint-100) / <alpha-value>)',
          200: 'rgb(var(--mint-200) / <alpha-value>)',
          300: 'rgb(var(--mint-300) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: [
          'Pretendard Variable',
          'Pretendard',
          '-apple-system',
          'BlinkMacSystemFont',
          'system-ui',
          'Roboto',
          'Apple SD Gothic Neo',
          'Noto Sans KR',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgba(18,78,57,0.06), 0 6px 18px -8px rgba(18,78,57,0.20)',
        tab: '0 -6px 24px -12px rgba(18,78,57,0.30)',
      },
      maxWidth: {
        app: '760px',
      },
    },
  },
  plugins: [],
}
