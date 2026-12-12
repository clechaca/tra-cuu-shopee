import type {
  AddFromCookieFormData,
  AddFromCookieResponse,
  DashboardResponse,
  DeviceInfo,
  OrderRow,
  SpxTrackingRecord,
  SpxTrackingResult,
  StatusLog,
} from '../types';

export const WEB_APP_URL =
  'https://script.google.com/macros/s/AKfycbwTEBwUDtyNNMm7ZFeRYVWL3ma-wVXFZsPhtd7wzL6yri0RQzBLTXQoAjd7V5gH_-8/exec';

function toCleanString(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

function isMeaningfulRow(row: OrderRow): boolean {
  return Boolean(
    row.accId ||
      row.itemName ||
      row.orderId ||
      row.trackingNo ||
      row.status ||
      (row.phoneReg && row.phoneReg !== '-') ||
      (row.deviceCode && row.deviceCode !== '-')
  );
}

export async function fetchDashboard(): Promise<DashboardResponse> {
  const response = await fetch(`${WEB_APP_URL}?action=getDashboard`, {
    method: 'GET',
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Không thể tải dữ liệu (HTTP ${response.status}).`);
  }

  const raw = await response.json();

  const rawOrders: unknown[] = Array.isArray(raw?.orders)
    ? raw.orders
    : Array.isArray(raw?.data)
    ? raw.data
    : Array.isArray(raw?.rows)
    ? raw.rows
    : [];

  const rows: OrderRow[] = rawOrders
    .map((item) => {
      const r = item as Record<string, unknown>;
      return {
        row: Number(r.row ?? 0),
        accId: toCleanString(r.idAccount ?? r.accId),
        phoneReg: toCleanString(r.sdtReg ?? r.phoneReg),
        deviceCode: toCleanString(r.mayReg ?? r.deviceCode),
        hasCookie: Boolean(r.hasCookie),
        itemName: toCleanString(r.tenDon ?? r.itemName),
        orderId: toCleanString(r.idDon ?? r.orderId),
        trackingNo: toCleanString(r.maVanDon ?? r.trackingNo),
        status: toCleanString(r.trangThai ?? r.status),
        orderDate: toCleanString(r.ngayDat ?? r.orderDate),
        receivedDate: toCleanString(r.ngayNhan ?? r.receivedDate),
        tag: toCleanString(r.tag),
      };
    })
    .filter(isMeaningfulRow);

  const rawDevices: unknown[] = Array.isArray(raw?.devices) ? raw.devices : [];
  const devices: DeviceInfo[] = rawDevices
    .map((item) => {
      const d = item as Record<string, unknown>;
      return {
        deviceCode: toCleanString(d.maMay ?? d.deviceCode),
        phone: toCleanString(d.sdt ?? d.phone),
        model: toCleanString(d.dongMay ?? d.model),
        owner: toCleanString(d.nguoiDung ?? d.owner),
        note: toCleanString(d.moTa ?? d.note),
      };
    })
    .filter((d) => Boolean(d.deviceCode || d.phone || d.owner));

  const rawStatusLogs: unknown[] = Array.isArray(raw?.statusLogs) ? raw.statusLogs : [];
  const statusLogs: StatusLog[] = rawStatusLogs
    .map((item) => {
      const log = item as Record<string, unknown>;
      return {
        ngay: toCleanString(log.ngay),
        maySdt: toCleanString(log.maySdt),
        trangThai: toCleanString(log.trangThai),
      };
    })
    .filter((l) => Boolean(l.ngay || l.maySdt || l.trangThai));

  return { rows, devices, statusLogs };
}

async function postToGas(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
  const response = await fetch(WEB_APP_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Gửi yêu cầu thất bại (HTTP ${response.status}).`);
  }

  const text = await response.text();
  if (!text) return { ok: true };

  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { ok: true, raw: text };
  }
}

export async function addFromCookie(
  form: AddFromCookieFormData
): Promise<AddFromCookieResponse> {
  const result = await postToGas({
    action: 'addFromCookie',
    cookie: form.cookie.trim(),
    tag: form.tag.trim(),
    mayReg: form.mayReg.trim(),
  });

  return result as AddFromCookieResponse;
}

export async function triggerSync(targetRow?: number): Promise<{
  success?: boolean;
  checked?: number;
  updated?: number;
  message?: string;
  errors?: string[];
}> {
  const hasRow = typeof targetRow === 'number' && targetRow > 0;
  const response = await fetch('/api/check-order', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      targetRow: hasRow ? targetRow : 'ALL',
      webAppUrl: WEB_APP_URL,
    }),
  });

  const data = await response.json();
  if (!response.ok || data.success === false) {
    throw new Error(data?.error || data?.message || 'Kiểm tra đơn thất bại.');
  }

  return data;
}

export async function fetchSpxTracking(trackingNo: string): Promise<SpxTrackingResult> {
  const cleanNo = trackingNo.trim();
  const response = await fetch(
    `/api/spx-tracking?trackingNo=${encodeURIComponent(cleanNo)}`,
    {
      method: 'GET',
      cache: 'no-store',
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error || `Tra cứu SPX thất bại (HTTP ${response.status}).`);
  }

  const info = data?.data?.sls_tracking_info;
  if (!info || !Array.isArray(info.records)) {
    throw new Error('Chưa tìm thấy thông tin hành trình SPX cho mã vận đơn này.');
  }

  const records: SpxTrackingRecord[] = [...info.records].sort(
    (a: SpxTrackingRecord, b: SpxTrackingRecord) => (b.actual_time || 0) - (a.actual_time || 0)
  );

  return {
    trackingNo: cleanNo,
    slsTn: toCleanString(info.sls_tn),
    clientOrderId: toCleanString(info.client_order_id),
    receiverName: toCleanString(info.receiver_name),
    records,
  };
}
