export type OrderStatus = '입금대기' | '예약확정' | '제작완료' | '픽업완료';
export const STATUSES: OrderStatus[] = ['입금대기', '예약확정', '제작완료', '픽업완료'];

export type PhotoRef = { id: string; memo: string; width: number; height: number; bytes: number };

export type Order = {
  id: string;            // CM-20261125-01
  createdAt: number;
  status: OrderStatus;
  categoryId: string;
  categoryName: string;
  sizeName: string;
  flavor: string | null;
  chocoSheet: boolean;
  designs: string[];
  designNote: string;
  lettering: string;
  letterPos: '케이크 위' | '케이크 판';
  extras: string[];
  photos: PhotoRef[];
  pickupDate: string;    // YYYY-MM-DD
  pickupTime: string;    // HH:MM
  name: string;
  phone: string;
  request: string;
  total: number;
  summaryText: string;
  occasion?: string;
  colors?: string[];
  shopPicks?: string[];
  substitute?: string;
  source: '앱' | '카톡';
  adminMemo?: string;
};

export type DayState = 'open' | 'closed';
