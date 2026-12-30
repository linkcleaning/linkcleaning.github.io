// web/ (공개 웹판과 같은 파일) + 앱 전용 기능(src/native.js) → dist/
import { cpSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { build } from 'esbuild';
rmSync('dist', { recursive: true, force: true }); cpSync('web', 'dist', { recursive: true });
await build({ entryPoints: ['src/native.js'], bundle: true, minify: true, format: 'iife', target: ['es2020'], outfile: 'dist/native.js' });
let h = readFileSync('dist/index.html', 'utf8'); if (!h.includes('<style>')) throw new Error('index.html 모양이 바뀜');
h = h.replace('<style>', '<script src="native.js"></script>\n<style>');
writeFileSync('dist/index.html', h);
// 앱 안에서는 폴더 주소(./)가 열리지 않아서 파일 이름으로 바꿈
for (const [f, to] of [['dist/privacy.html', 'index.html'], ['dist/ja/privacy.html', '../index.html'], ['dist/terms.html', 'index.html']]){ const t = readFileSync(f, 'utf8'); if (!/class="b" href="[^"]*"/.test(t)) throw new Error(f); writeFileSync(f, t.replace(/class="b" href="[^"]*"/, `class="b" href="${to}"`)) }
rmSync('dist/ja/index.html', { force: true }); console.log('dist 준비 완료');
