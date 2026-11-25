/* ─────────────────────────────────────────────
   데이터 저장 창구 (storageService)
   지금은 이 휴대폰 안(localStorage + IndexedDB)에만 저장해요.
   나중에 Supabase / Firebase로 바꿀 때는 아래 StorageService 모양 그대로
   새 구현을 만들어 맨 아래 `export const storage = ...` 한 줄만 바꾸면 돼요.
   ───────────────────────────────────────────── */
import type { DayState, Order, OrderStatus } from '../types';
import { imageStore } from './imageStore';
import { SHOP } from '../config';

export type ShopSettings = {
  pin: string;
  weeklyHolidays: number[];
};

export interface StorageService {
  listOrders(): Promise<Order[]>;
  getOrder(id: string): Promise<Order | undefined>;
  saveOrder(order: Order): Promise<void>;
  updateOrder(id: string, patch: Partial<Order>): Promise<void>;
  deleteOrder(id: string): Promise<void>;
  nextOrderId(date?: Date): Promise<string>;

  putPhoto(id: string, blob: Blob): Promise<void>;
  getPhoto(id: string): Promise<Blob | undefined>;
  deletePhoto(id: string): Promise<void>;

  getDayStates(): Promise<Record<string, DayState>>;
  setDayState(date: string, state: DayState): Promise<void>;

  getSettings(): Promise<ShopSettings>;
  saveSettings(s: Partial<ShopSettings>): Promise<void>;
}

const K = { orders: 'creamus.orders.v1', days: 'creamus.days.v1', settings: 'creamus.settings.v1', seq: 'creamus.seq.v1' };

function read<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}
function write(key: string, v: unknown) {
  localStorage.setItem(key, JSON.stringify(v));
}
const pad = (n: number) => String(n).padStart(2, '0');

class LocalStorageService implements StorageService {
  async listOrders() { return read<Order[]>(K.orders, []); }
  async getOrder(id: string) { return (await this.listOrders()).find((o) => o.id === id); }
  async saveOrder(order: Order) {
    const list = (await this.listOrders()).filter((o) => o.id !== order.id);
    list.push(order);
    write(K.orders, list);
  }
  async updateOrder(id: string, patch: Partial<Order>) {
    write(K.orders, (await this.listOrders()).map((o) => (o.id === id ? { ...o, ...patch } : o)));
  }
  async deleteOrder(id: string) {
    const o = await this.getOrder(id);
    if (o) await Promise.all(o.photos.map((p) => imageStore.remove(p.id).catch(() => undefined)));
    write(K.orders, (await this.listOrders()).filter((x) => x.id !== id));
  }
  async nextOrderId(date = new Date()) {
    const ymd = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
    const seq = read<Record<string, number>>(K.seq, {});
    const used = (await this.listOrders()).filter((o) => o.id.includes(ymd)).length;
    const n = Math.max(seq[ymd] || 0, used) + 1;
    seq[ymd] = n;
    write(K.seq, seq);
    return `CM-${ymd}-${pad(n)}`;
  }

  putPhoto(id: string, blob: Blob) { return imageStore.put(id, blob).then(() => undefined); }
  getPhoto(id: string) { return imageStore.get(id); }
  deletePhoto(id: string) { return imageStore.remove(id).then(() => undefined); }

  async getDayStates() { return read<Record<string, DayState>>(K.days, {}); }
  async setDayState(date: string, state: DayState) {
    const d = await this.getDayStates();
    if (state === 'open') delete d[date]; else d[date] = state;
    write(K.days, d);
  }

  async getSettings(): Promise<ShopSettings> {
    return { pin: SHOP.defaultPin, weeklyHolidays: SHOP.weeklyHolidays, ...read<Partial<ShopSettings>>(K.settings, {}) };
  }
  async saveSettings(s: Partial<ShopSettings>) {
    write(K.settings, { ...read<Partial<ShopSettings>>(K.settings, {}), ...s });
  }
}

export const storage: StorageService = new LocalStorageService();

export function statusNext(s: OrderStatus): OrderStatus | null {
  const order: OrderStatus[] = ['입금대기', '예약확정', '제작완료', '픽업완료'];
  const i = order.indexOf(s);
  return i >= 0 && i < order.length - 1 ? order[i + 1] : null;
}
