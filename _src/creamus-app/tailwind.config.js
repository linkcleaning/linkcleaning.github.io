/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FAF7F2',
        ink: '#2C221E',
        mocha: '#8C6D5E',
        rose: '#C89B8C',
        blush: '#F3E6E0',
        line: '#EAE1D8',
        mute: '#8F7F76'
      },
      fontFamily: {
        serif: ['"Gowun Batang"', 'serif'],
        sans: ['Pretendard', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'sans-serif'],
        en: ['"Cormorant Garamond"', 'serif']
      },
      boxShadow: { soft: '0 1px 2px rgba(44,34,30,.04), 0 8px 24px -12px rgba(44,34,30,.12)' }
    }
  },
  plugins: []
};
