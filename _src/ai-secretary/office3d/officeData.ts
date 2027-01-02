/* 🏢 AI 오피스 구성표 (1/2 대표님 제공본 → 배경 그림에 맞춰 자리 좌표만 다시 잡음) */
export type OfficeZoneId = 'hq' | 'companies' | 'gateway' | 'support';
export type CharStatus = 'idle' | 'working' | 'done';
export interface Pos { x: number; y: number } // 무대 안 % (발 위치)
export interface OfficeMember {
  id: string; name: string; role: string; zone: OfficeZoneId; img: string;
  seat: Pos; kind?: 'person' | 'pet' | 'staff' | 'roam' | 'guard';
}
export interface OfficeZone { id: OfficeZoneId; title: string; sub: string; bg: string; fallbackColor: string; rooms: { label: string; x: number; y: number }[] }
export interface ZoneMap { scale: number; nodes: Record<string, Pos>; edges: [string, string][]; commons: string[] }
export interface ApprovalItem { id: string; zone: OfficeZoneId; tag: string; title: string; detail: string; priority: number; decided?: 'ok' | 'hold' | 'revise'; fresh?: boolean }

export const OFFICE_ZONES: OfficeZone[] = [
  { id: 'hq', title: '대표실 · 미래전략실 · 총무부', sub: '비서실장 한정호 · 총무부장 강지원 · 수행비서 서도윤', bg: 'bg-hq.jpg', fallbackColor: '#FFF3E4',
    rooms: [{ label: '대표실', x: 24, y: 6 }, { label: '미래전략실 · 총무부', x: 72, y: 6 }] },
  { id: 'companies', title: '① 회사별 본부', sub: '링크클린 · 이케이클린 · 살림기록소', bg: 'bg-companies.jpg', fallbackColor: '#FDF6EC',
    rooms: [{ label: '링크클린', x: 16, y: 6 }, { label: '이케이클린', x: 48, y: 6 }, { label: '살림기록소', x: 82, y: 6 }] },
  { id: 'gateway', title: '② 공용 관문', sub: '디자인실 · 키워드·제목실 · 검수실', bg: 'bg-gateway.jpg', fallbackColor: '#F4F7F2',
    rooms: [{ label: '디자인실', x: 17, y: 6 }, { label: '키워드·제목실', x: 49, y: 6 }, { label: '검수실', x: 81, y: 6 }] },
  { id: 'support', title: '③ 공용 지원 본부', sub: '운영본부 · 일감본부', bg: 'bg-support.jpg', fallbackColor: '#F2F6FC',
    rooms: [{ label: '운영본부', x: 26, y: 6 }, { label: '일감본부', x: 74, y: 6 }] },
];

const P = (x: number, y: number): Pos => ({ x, y });
/* 🚶 동선 지도: 바닥 빈 곳에 점(노드)을 찍고, 점끼리 잇는 길(edge)로만 걷는다 → 책상·소파 위로 안 지나감 */
export const ZONE_MAPS: Record<OfficeZoneId, ZoneMap> = {
  hq: { scale: 1, nodes: {
      coffee: P(14, 64), front1: P(22, 73), front2: P(34, 73), arm: P(39, 63), mid: P(42, 56), side: P(41, 47), boss: P(35, 43),
      gate: P(51, 57), guard: P(41, 81), left2: P(54, 67), acc: P(58, 74), front3: P(62, 79), jiwon: P(56, 61), deskEnd: P(77, 60),
      lounge1: P(80, 64), lounge2: P(88, 61), lounge3: P(86, 68), bean: P(78, 74), sofaSeat: P(17, 61), coffeeTbl: P(27, 73), midRoom: P(47, 60), aisleB: P(68, 79) },
    commons: ['coffee', 'sofaSeat', 'front1', 'coffeeTbl', 'front2', 'arm', 'mid', 'midRoom', 'gate', 'left2', 'front3', 'aisleB', 'bean', 'lounge1', 'lounge2', 'lounge3', 'guard'],
    edges: [['front2', 'guard'], ['coffee', 'front1'], ['front1', 'front2'], ['front2', 'arm'], ['arm', 'mid'], ['mid', 'side'], ['side', 'boss'], ['mid', 'gate'],
      ['gate', 'jiwon'], ['gate', 'left2'], ['left2', 'acc'], ['acc', 'front3'], ['front3', 'bean'], ['bean', 'lounge3'], ['lounge3', 'lounge1'],
      ['lounge1', 'lounge2'], ['lounge1', 'deskEnd'], ['lounge2', 'lounge3'], ['coffee', 'sofaSeat'], ['front1', 'coffeeTbl'], ['coffeeTbl', 'front2'], ['mid', 'midRoom'], ['midRoom', 'gate'], ['front3', 'aisleB'], ['aisleB', 'bean']] },
  companies: { scale: 0.78, nodes: {
      oDesk: P(9, 56), oBlog: P(15, 53), oHub: P(17, 57), oBoard: P(26, 60), oFront: P(26, 68), oLeft: P(16, 73),
      w1: P(30, 72), w2: P(35, 77), w3: P(40, 72),
      b1: P(42, 66), b2: P(41, 60), bDesk: P(43, 55), bSns: P(48, 51), bBottom: P(50, 77), bRight: P(58, 68), bSofa: P(61, 61), bMid: P(55, 62),
      r1: P(64, 71), r2: P(67, 76), r3: P(72, 73),
      c1: P(75, 66), c2: P(76, 61), cDesk: P(77, 57), cMag: P(82, 53), c5: P(83, 60), c6: P(91, 68) },
    commons: ['oHub', 'oBoard', 'oFront', 'oLeft', 'w1', 'w2', 'w3', 'b1', 'b2', 'bBottom', 'bRight', 'bSofa', 'bMid', 'r1', 'r2', 'r3', 'c1', 'c2', 'c5', 'c6'],
    edges: [['oDesk', 'oHub'], ['oBlog', 'oHub'], ['oHub', 'oBoard'], ['oBoard', 'oFront'], ['oFront', 'oLeft'], ['oFront', 'w1'], ['w1', 'w2'], ['w2', 'w3'], ['w3', 'b1'],
      ['b1', 'b2'], ['b2', 'bDesk'], ['bDesk', 'bSns'], ['b1', 'bBottom'], ['bBottom', 'bRight'], ['bRight', 'bSofa'], ['bSofa', 'bMid'], ['bMid', 'b2'],
      ['bRight', 'r1'], ['r1', 'r2'], ['r2', 'r3'], ['r3', 'c1'], ['c1', 'c2'], ['c2', 'cDesk'], ['cDesk', 'cMag'], ['c2', 'c5'], ['c5', 'c6']] },
  gateway: { scale: 0.9, nodes: {
      dSera: P(16, 52), dTeam: P(26, 49), d3: P(13, 57), d1: P(20, 66), d2: P(29, 70), s1: P(35, 65),
      k1: P(39, 57), kDesk: P(42, 51), k3: P(50, 60), k4: P(58, 62), k5: P(52, 71), s2: P(63, 66),
      q1: P(68, 60), q2: P(75, 58), qDesk: P(84, 61), q4: P(89, 63), q6: P(86, 71) },
    commons: ['d3', 'd1', 'd2', 's1', 'k1', 'k3', 'k4', 'k5', 's2', 'q1', 'q2', 'q4', 'q6'],
    edges: [['dSera', 'dTeam'], ['dSera', 'd3'], ['d3', 'd1'], ['d1', 'd2'], ['d2', 's1'], ['s1', 'k1'], ['k1', 'kDesk'], ['k1', 'k3'], ['k3', 'k5'], ['k3', 'k4'],
      ['k4', 's2'], ['k5', 's2'], ['s2', 'q1'], ['q1', 'q2'], ['q2', 'qDesk'], ['qDesk', 'q4'], ['q4', 'q6'], ['q6', 'q2']] },
  support: { scale: 0.92, nodes: {
      l1: P(7, 60), lDev: P(11, 56), lChoi: P(17, 62), lAi: P(28, 52), l2: P(18, 69), l3: P(27, 63), l4: P(40, 70), l5: P(29, 80), l6: P(44, 48),
      m1: P(50, 46), m2: P(57, 53), r1: P(66, 64), r8: P(70, 58), r6: P(72, 52), rAhn: P(76, 50), r9: P(79, 63), rCs: P(80, 59),
      r4: P(83, 68), r5: P(91, 64), r3: P(77, 75), r2: P(61, 71), l7: P(36, 76), r10: P(69, 80) },
    commons: ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'm1', 'm2', 'r1', 'r8', 'r6', 'r9', 'r4', 'r5', 'r3', 'r2', 'r10'],
    edges: [['l1', 'lDev'], ['l1', 'l2'], ['l2', 'lChoi'], ['l2', 'l3'], ['l3', 'lAi'], ['l3', 'l4'], ['l4', 'l5'], ['l2', 'l5'], ['l4', 'l6'], ['l6', 'm1'],
      ['m1', 'm2'], ['m2', 'r1'], ['r1', 'r8'], ['r8', 'r6'], ['r6', 'rAhn'], ['r8', 'r9'], ['r9', 'rCs'], ['r9', 'r4'], ['r4', 'r5'], ['r4', 'r3'], ['r3', 'r2'], ['r2', 'r1'], ['l4', 'l7'], ['l7', 'l5'], ['r3', 'r10'], ['r10', 'r2']] },
};

/* 🚗 바닥 차선 — 내비게이션처럼 이 선만 따라 걸음 (책상·소파·벽 통과 없음) */
export const LANES: Record<OfficeZoneId, [number, number][][]> = {"hq": [[[18, 72], [27, 73.5], [35, 73]], [[54, 62], [58, 71], [64, 78.5], [67, 79]], [[80, 72], [85, 70.3], [91, 66.5]]], "companies": [[[26, 68], [30, 72], [35, 77], [40, 72], [41, 70], [48, 77], [58, 68], [64, 71], [67, 76], [72, 73], [75, 66]], [[76, 61], [83, 60.5], [91, 68]]], "gateway": [[[24, 68], [29, 70], [35, 65], [42, 68], [52, 71], [63, 66], [68, 60], [75, 58], [84, 61], [89, 63]]], "support": [[[9, 66], [16, 70.5], [22, 74]], [[66, 81], [75, 80.5], [82, 74], [84, 68]]]}
/* 차선을 걷는 사람 (나머지는 자기 자리) */
export const WALKERS: Record<string, { lane: number; at: number }> = {
  't-coffee': { lane: 0, at: 0.2 }, 'seo-doyun': { lane: 1, at: 0.6 }, 't-account': { lane: 2, at: 0.3 },
  't-blog': { lane: 0, at: 0.1 }, 't-sns': { lane: 0, at: 0.75 }, 't-magazine': { lane: 1, at: 0.5 },
  't-design': { lane: 0, at: 0.15 }, 't-keyword': { lane: 0, at: 0.7 },
  't-dev': { lane: 0, at: 0.4 }, 't-cs': { lane: 1, at: 0.2 }, 't-move': { lane: 1, at: 0.85 },
}

export const OFFICE_MEMBERS: OfficeMember[] = [
  { id: 'han-jeongho', name: '한정호', role: '비서실장', zone: 'hq', img: 'char-han-jeongho.png', seat: P(41, 53) },
  { id: 'guard', name: '경비아저씨', role: '정문 경비', zone: 'hq', kind: 'guard', img: 'char-guard.png', seat: P(40, 81) },
  { id: 'kang-jiwon', name: '강지원', role: '총무부장', zone: 'hq', img: 'char-kang-jiwon.png', seat: P(56, 62) },
  { id: 'seo-doyun', name: '서도윤', role: '수행비서', zone: 'hq', img: 'char-seo-doyun.png', seat: P(38, 67) },
  { id: 't-account', name: '경리팀', role: '경리·회계', zone: 'hq', kind: 'staff', img: 't-account.png', seat: P(57, 77) },
  { id: 't-coffee', name: '막내', role: '커피 배달', zone: 'hq', kind: 'roam', img: 't-coffee.png', seat: P(10, 66) },
  { id: 'cat-white', name: '하양이', role: '마스코트', zone: 'hq', kind: 'pet', img: 'pet-cat-white.png', seat: P(24, 74) },
  { id: 'dog-retriever', name: '리트리버', role: '힐링팀', zone: 'hq', kind: 'pet', img: 'pet-dog-retriever.png', seat: P(84, 71) },

  { id: 'han-jeongmin', name: '한정민', role: '링크클린 홍보수석', zone: 'companies', img: 'char-han-jeongmin.png', seat: P(9, 58) },
  { id: 'kim-gihun', name: '김기훈', role: '이케이클린 소통수석', zone: 'companies', img: 'char-kim-gihun.png', seat: P(43, 57) },
  { id: 'bae-sua', name: '배수아', role: '살림기록소 제휴수석', zone: 'companies', img: 'char-bae-sua.png', seat: P(77, 59) },
  { id: 't-blog', name: '블로그팀', role: '블로그 원고', zone: 'companies', kind: 'staff', img: 't-blog.png', seat: P(16, 56) },
  { id: 't-sns', name: 'SNS팀', role: 'SNS·유튜브', zone: 'companies', kind: 'staff', img: 't-sns.png', seat: P(49, 53) },
  { id: 't-magazine', name: '콘텐츠팀', role: '매거진·콘텐츠', zone: 'companies', kind: 'staff', img: 't-magazine.png', seat: P(83, 55) },
  { id: 'cat-ddungi', name: '뚱이', role: '마스코트', zone: 'companies', kind: 'pet', img: 'pet-cat-ddungi.png', seat: P(27, 69) },
  { id: 'dog-corgi', name: '코기', role: '힐링팀', zone: 'companies', kind: 'pet', img: 'pet-dog-corgi.png', seat: P(59, 69) },

  { id: 'yoon-sera', name: '윤세라', role: '디자인수석', zone: 'gateway', img: 'char-yoon-sera.png', seat: P(12, 57) },
  { id: 't-design', name: '디자인팀', role: '표지·카드', zone: 'gateway', kind: 'staff', img: 't-design.png', seat: P(26, 51) },
  { id: 't-keyword', name: '키워드실', role: '키워드·제목', zone: 'gateway', kind: 'staff', img: 't-keyword.png', seat: P(42, 53) },
  { id: 't-qa', name: '검수팀', role: '오타·사실 검수', zone: 'gateway', kind: 'staff', img: 't-qa.png', seat: P(84, 63) },
  { id: 'cat-gray', name: '회색이', role: '마스코트', zone: 'gateway', kind: 'pet', img: 'pet-cat-gray.png', seat: P(83, 66) },
  { id: 'dog-bichon', name: '비숑', role: '힐링팀', zone: 'gateway', kind: 'pet', img: 'pet-dog-bichon.png', seat: P(50, 62) },

  { id: 'choi-younggil', name: '최영길', role: '운영본부 전략수석', zone: 'support', img: 'char-choi-younggil.png', seat: P(17, 63) },
  { id: 'ahn-gyutae', name: '안규태', role: '일감본부 영업수석', zone: 'support', img: 'char-ahn-gyutae.png', seat: P(73, 54) },
  { id: 't-aivis', name: 'AI노출팀', role: '검색·AI노출', zone: 'support', kind: 'staff', img: 't-aivis.png', seat: P(26, 64) },
  { id: 't-dev', name: '앱개발팀', role: '홈페이지·앱', zone: 'support', kind: 'staff', img: 't-dev.png', seat: P(8, 61) },
  { id: 't-cs', name: '고객관리팀', role: '문의·콜백', zone: 'support', kind: 'staff', img: 't-cs.png', seat: P(82, 67) },
  { id: 't-move', name: '배달맨', role: '층간 심부름', zone: 'support', kind: 'roam', img: 't-move.png', seat: P(45, 75) },
  { id: 'cat-black', name: '검정이', role: '마스코트', zone: 'support', kind: 'pet', img: 'pet-cat-black.png', seat: P(84, 65) },
  { id: 'dog-shiba', name: '시바견', role: '힐링팀', zone: 'support', kind: 'pet', img: 'pet-dog-shiba.png', seat: P(27, 79) },
];

export const INITIAL_APPROVALS: ApprovalItem[] = [
  { id: 'a1', zone: 'companies', tag: '링크클린', title: '플레이스 소식 2편 준비 끝 — 제주시점·서귀포점', detail: '사진 1장씩 포함한 소식 초안입니다. 승인하면 발행 준비로 넘어갑니다.', priority: 1 },
  { id: 'a2', zone: 'companies', tag: '살림기록소', title: '예약 글 3편 표지 교체 완료', detail: '귤·패딩·전기히터 글 대표 이미지를 바꿨습니다. 예약 발행 시각은 그대로입니다.', priority: 2 },
  { id: 'a3', zone: 'gateway', tag: '이케이클린', title: '블로그 핵심 키워드 3개·제목 후보 검수 완료', detail: '서귀포 입주·사무실·별장관리 중심으로 정리했습니다. (시연용)', priority: 3 },
];
