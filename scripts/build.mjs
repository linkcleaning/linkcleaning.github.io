// 앱 안에 넣을 최소 파일(인터넷 없을 때 보이는 화면)만 dist로 복사해요.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });
cpSync('www', 'dist', { recursive: true });
console.log('dist 준비 완료');
