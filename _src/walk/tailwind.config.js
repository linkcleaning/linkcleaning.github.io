/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FFFFFF',
        cloud: '#F5F6F8',
        mist: '#F7F7F8',
        line: '#E8EAEE',
        ink: '#1F2430',
        sub: '#8A90A0',
        mint: { DEFAULT: '#10B981', soft: '#D9F7EC', deep: '#0B8F64' },
        gold: { DEFAULT: '#F59E0B', soft: '#FEF1D6', deep: '#C27C05' },
      },
      fontFamily: {
        sans: ['"Pretendard Variable"', 'Pretendard', 'system-ui', 'sans-serif'],
        display: ['"Pretendard Variable"', 'Pretendard', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 6px 20px -8px rgba(31,36,48,0.12)',
        pop: '0 12px 30px -10px rgba(16,185,129,0.45)',
      },
    },
  },
  plugins: [],
};
