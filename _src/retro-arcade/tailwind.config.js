export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    screens: {
      // 가로로 눕힌 폰(높이 낮음)에서는 PC용 sm 스타일이 적용되지 않게 함
      sm: { raw: "(min-width: 640px) and (min-height: 561px)" },
      md: { raw: "(min-width: 768px) and (min-height: 561px)" },
      lg: { raw: "(min-width: 1024px) and (min-height: 561px)" },
      ls: { raw: "(orientation: landscape) and (max-height: 560px)" },
    },
    extend: {},
  },
  plugins: [],
};
