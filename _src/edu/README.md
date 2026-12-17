# 현장교본 (edu/)
- 내용(세제·순서·자재·점검표)은 `edu/index.html` 맨 위 데이터 배열만 고친다. 이 파일이 원본이다.
- 화면 클래스를 새로 쓸 때만 이 폴더의 `tw.css`·`tailwind.config.js`(Tailwind 3)로 CSS를 다시 만들어 index.html의 `<style>`을 바꾼다.
- 고칠 때마다 `APP.version`과 `sw.js` 캐시 이름(`linkclean-edu-vN`)을 함께 올린다.
