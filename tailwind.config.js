/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // 관양중학교 교표의 진녹색(포레스트 그린) — 주 색상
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
        // 연한 민트그린 틴트 — 배지·카드 배경
        mint: {
          50: '#F0FDF4',
          100: '#ECFDF5',
          200: '#D1FAE5',
          300: '#A7F3D0',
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
