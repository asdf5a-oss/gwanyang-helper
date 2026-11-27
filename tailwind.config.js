/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#F2F6FC',
          100: '#E2EBF8',
          200: '#C4D7F0',
          300: '#93B6E2',
          400: '#5A8FCD',
          500: '#2F6CB0',
          600: '#1E5290',
          700: '#163F72',
          800: '#102F58',
          900: '#0B2140',
        },
        sky: {
          50: '#F0F9FF',
          100: '#E0F2FE',
          200: '#BAE6FD',
          300: '#8AD5FB',
          400: '#4FBEF6',
          500: '#22A6EC',
          600: '#0D87CB',
          700: '#0B6BA3',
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
        card: '0 1px 2px rgba(16,47,88,0.06), 0 6px 18px -8px rgba(16,47,88,0.18)',
        tab: '0 -6px 24px -12px rgba(16,47,88,0.28)',
      },
      maxWidth: {
        app: '760px',
      },
    },
  },
  plugins: [],
}
