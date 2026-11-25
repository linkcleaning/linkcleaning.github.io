// ───────────────────────────────────────────────
// 발자국 모양 (걸어온 길 · 내 땅 표시에 찍히는 도장)
// 24×24 기준 SVG 조각. 발끝이 위(북쪽)를 향하게 그림.
// ───────────────────────────────────────────────

export function pawSvg(style: string, color: string, size = 24): string {
  const c = color;
  const dark = 'rgba(0,0,0,0.12)';
  let g = '';
  switch (style) {
    case 'bear':
      g = `<ellipse cx="12" cy="15.5" rx="6.2" ry="5.2" fill="${c}"/>
        <circle cx="5.2" cy="9.4" r="2.2" fill="${c}"/><circle cx="8.4" cy="5.8" r="2.3" fill="${c}"/>
        <circle cx="12" cy="4.6" r="2.4" fill="${c}"/><circle cx="15.6" cy="5.8" r="2.3" fill="${c}"/><circle cx="18.8" cy="9.4" r="2.2" fill="${c}"/>
        <ellipse cx="12" cy="16.5" rx="3.2" ry="2.2" fill="${dark}"/>`;
      break;
    case 'dog':
      g = `<path d="M12 11.5c3.6 0 6.4 3.4 6.4 6.2 0 2.2-1.8 3.3-3.4 3.3-1.2 0-2-.6-3-.6s-1.8.6-3 .6c-1.6 0-3.4-1.1-3.4-3.3 0-2.8 2.8-6.2 6.4-6.2z" fill="${c}"/>
        <ellipse cx="5" cy="10" rx="1.9" ry="2.6" fill="${c}" transform="rotate(-20 5 10)"/>
        <ellipse cx="9.2" cy="5.8" rx="2" ry="2.8" fill="${c}" transform="rotate(-8 9.2 5.8)"/>
        <ellipse cx="14.8" cy="5.8" rx="2" ry="2.8" fill="${c}" transform="rotate(8 14.8 5.8)"/>
        <ellipse cx="19" cy="10" rx="1.9" ry="2.6" fill="${c}" transform="rotate(20 19 10)"/>`;
      break;
    case 'cat':
      g = `<path d="M12 12.5c3 0 5.4 2.6 5.4 5 0 1.9-1.5 2.8-2.9 2.8-1 0-1.6-.5-2.5-.5s-1.5.5-2.5.5c-1.4 0-2.9-.9-2.9-2.8 0-2.4 2.4-5 5.4-5z" fill="${c}"/>
        <circle cx="6" cy="10.6" r="1.8" fill="${c}"/><circle cx="9.6" cy="7" r="1.9" fill="${c}"/>
        <circle cx="14.4" cy="7" r="1.9" fill="${c}"/><circle cx="18" cy="10.6" r="1.8" fill="${c}"/>
        <ellipse cx="12" cy="16.6" rx="2" ry="1.4" fill="#FFFFFF" opacity="0.45"/>`;
      break;
    case 'rabbit':
      g = `<ellipse cx="12" cy="15" rx="4" ry="6.5" fill="${c}"/>
        <ellipse cx="8.6" cy="6.4" rx="1.6" ry="2.4" fill="${c}"/><ellipse cx="12" cy="4.8" rx="1.7" ry="2.5" fill="${c}"/><ellipse cx="15.4" cy="6.4" rx="1.6" ry="2.4" fill="${c}"/>`;
      break;
    case 'duck':
      g = `<path d="M12 21 L3.5 7.5 Q6 9.5 7.6 8 L12 3.5 L16.4 8 Q18 9.5 20.5 7.5 Z" fill="${c}"/>
        <path d="M12 20 L12 6 M12 18 L6.5 9.5 M12 18 L17.5 9.5" stroke="${dark}" stroke-width="1.1" fill="none"/>`;
      break;
    case 'dino':
      g = `<path d="M12 21c-3 0-4.8-2.2-4.6-4.6L5 7.5l3.6 4.2L12 3l3.4 8.7L19 7.5l-2.4 8.9c.2 2.4-1.6 4.6-4.6 4.6z" fill="${c}"/>
        <circle cx="12" cy="16" r="1.6" fill="${dark}"/>`;
      break;
    case 'heart':
      g = `<path d="M12 20.5s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.8a4.3 4.3 0 0 1 7.5 2.7c0 5.4-7.5 10-7.5 10z" fill="${c}"/>
        <ellipse cx="8.6" cy="10" rx="1.4" ry="0.9" fill="#FFFFFF" opacity="0.6"/>`;
      break;
    case 'star':
      g = `<path d="M12 3l2.6 5.6 6.1.7-4.5 4.1 1.2 6L12 16.4 6.6 19.4l1.2-6L3.3 9.3l6.1-.7z" fill="${c}" stroke="#FFFFFF" stroke-width="0.8" stroke-linejoin="round"/>`;
      break;
    case 'snow':
      g = `<g stroke="${c}" stroke-width="1.8" stroke-linecap="round" fill="none">
        <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>
        <path d="M9.8 4.6L12 6.6l2.2-2M9.8 19.4L12 17.4l2.2 2"/></g>`;
      break;
    case 'clover':
      g = `<g fill="${c}"><circle cx="12" cy="7.5" r="3.4"/><circle cx="7.5" cy="12" r="3.4"/><circle cx="16.5" cy="12" r="3.4"/><circle cx="12" cy="16.5" r="3.4"/></g>
        <path d="M13 17.5 Q15 20 17.5 21" stroke="${c}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
      break;
    default: // human
      g = `<ellipse cx="9" cy="15" rx="3.6" ry="5" fill="${c}"/><circle cx="6" cy="8.4" r="1.4" fill="${c}"/><circle cx="8.6" cy="7.2" r="1.4" fill="${c}"/>
        <circle cx="11.2" cy="7.6" r="1.3" fill="${c}"/><ellipse cx="16.5" cy="10" rx="3" ry="4.2" fill="${c}"/><circle cx="14.6" cy="4.4" r="1.1" fill="${c}"/>
        <circle cx="16.8" cy="3.6" r="1.1" fill="${c}"/><circle cx="19" cy="4.4" r="1" fill="${c}"/>`;
  }
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">${g}</svg>`;
}
