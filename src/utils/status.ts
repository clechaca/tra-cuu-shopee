import type { OrderRow, StatusFilterKey } from '../types';

export const MODAL_TAGS = [
  'Đơn đầu tiên',
  'Siêu hội',
  'Học đường',
  'Thợ săn',
  'Sinh viên',
  'Mã 2',
] as const;

export const STANDARD_TAGS = [
  'Đơn đầu tiên',
  'Siêu hội',
  'Học đường',
  'Thợ săn',
  'Sinh viên',
  'Mã 2',
  'Khác',
] as const;

export type NormalizedStatus = 'pending' | 'shipping' | 'received' | 'cancelled' | 'other';

export function classifyStatus(rawStatus: string): NormalizedStatus {
  const s = (rawStatus || '').trim().toLowerCase();
  if (!s) return 'other';

  if (
    s.includes('hủy') ||
    s.includes('huỷ') ||
    s.includes('hoàn trả') ||
    s.includes('trả hàng') ||
    s.includes('cancel')
  ) {
    return 'cancelled';
  }

  if (
    s.includes('đã nhận') ||
    s.includes('hoàn thành') ||
    s.includes('giao thành công') ||
    s.includes('đã giao') ||
    s.includes('delivered')
  ) {
    return 'received';
  }

  if (
    s.includes('đang giao') ||
    s.includes('vận chuyển') ||
    s.includes('shipping') ||
    s.includes('in transit')
  ) {
    return 'shipping';
  }

  if (
    s.includes('chờ') ||
    s.includes('chuẩn bị') ||
    s.includes('xác nhận') ||
    s.includes('lấy hàng') ||
    s.includes('pending')
  ) {
    return 'pending';
  }

  return 'other';
}

export function getStatusBadgeStyle(status: string): {
  label: string;
  className: string;
  category: NormalizedStatus;
} {
  const trimmed = (status || '').trim();
  const category = classifyStatus(trimmed);

  switch (category) {
    case 'cancelled':
      return {
        label: trimmed || 'Đã hủy',
        className: 'bg-red-50 text-red-700 border border-red-200/90',
        category,
      };
    case 'shipping':
      return {
        label: trimmed || 'Đang giao',
        className: 'bg-emerald-50 text-emerald-700 border border-emerald-200/90',
        category,
      };
    case 'received':
      return {
        label: trimmed || 'Đã nhận',
        className: 'bg-blue-50 text-blue-700 border border-blue-200/90',
        category,
      };
    case 'pending':
      return {
        label: trimmed || 'Chờ giao hàng',
        className: 'bg-amber-50 text-amber-800 border border-amber-200/90',
        category,
      };
    default:
      return {
        label: trimmed || 'Chưa cập nhật',
        className: trimmed
          ? 'bg-slate-100 text-slate-700 border border-slate-200'
          : 'text-slate-400',
        category,
      };
  }
}

export function computeKpiCounts(rows: OrderRow[]): Record<StatusFilterKey, number> {
  const counts: Record<StatusFilterKey, number> = {
    all: rows.length,
    pending: 0,
    shipping: 0,
    received: 0,
    cancelled: 0,
  };

  for (const row of rows) {
    const cat = classifyStatus(row.status);
    if (cat === 'pending') counts.pending += 1;
    else if (cat === 'shipping') counts.shipping += 1;
    else if (cat === 'received') counts.received += 1;
    else if (cat === 'cancelled') counts.cancelled += 1;
  }

  return counts;
}

export function formatUnixTimestampVi(unixSeconds: number): string {
  if (!unixSeconds || Number.isNaN(unixSeconds)) return '—';
  const ms = unixSeconds > 1e12 ? unixSeconds : unixSeconds * 1000;
  const date = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = pad(date.getDate());
  const month = pad(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

export function parseDateToSortable(dateStr: string): number {
  const trimmed = (dateStr || '').trim();
  if (!trimmed) return 0;
  // Handle DD/MM/YYYY format commonly used in Google Sheets VN
  const parts = trimmed.split('/');
  if (parts.length === 3) {
    const d = Number(parts[0]);
    const m = Number(parts[1]);
    const y = Number(parts[2]);
    if (!Number.isNaN(d) && !Number.isNaN(m) && !Number.isNaN(y)) {
      return new Date(y, m - 1, d).getTime();
    }
  }
  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? 0 : parsed;
}
