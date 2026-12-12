import type {
  AddRowFormData,
  DashboardResponse,
  DeviceInfo,
  OrderRow,
  SpxTrackingRecord,
  SpxTrackingResult,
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

  const rawRows: unknown[] = Array.isArray(raw?.rows) ? raw.rows : [];
  const rows: OrderRow[] = rawRows
    .map((item) => {
      const r = item as Record<string, unknown>;
      return {
        row: Number(r.row ?? 0),
        accId: toCleanString(r.accId),
        phoneReg: toCleanString(r.phoneReg),
        deviceCode: toCleanString(r.deviceCode),
        hasCookie: Boolean(r.hasCookie),
        itemName: toCleanString(r.itemName),
        orderId: toCleanString(r.orderId),
        trackingNo: toCleanString(r.trackingNo),
        status: toCleanString(r.status),
        orderDate: toCleanString(r.orderDate),
        receivedDate: toCleanString(r.receivedDate),
        tag: toCleanString(r.tag),
      };
    })
    .filter(isMeaningfulRow);

  const rawDevices: unknown[] = Array.isArray(raw?.devices) ? raw.devices : [];
  const devices: DeviceInfo[] = rawDevices
    .map((item) => {
      const d = item as Record<string, unknown>;
      return {
        deviceCode: toCleanString(d.deviceCode),
        phone: toCleanString(d.phone),
        model: toCleanString(d.model),
        owner: toCleanString(d.owner),
        note: toCleanString(d.note),
      };
    })
    .filter((d) => Boolean(d.deviceCode || d.phone || d.owner));

  return { rows, devices };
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

export async function addOrderRow(form: AddRowFormData): Promise<Record<string, unknown>> {
  const rowData = {
    accId: form.accId.trim(),
    phoneReg: form.phoneReg.trim(),
    deviceCode: form.deviceCode.trim(),
    cookie: form.rawCookie.trim(),
    rawCookie: form.rawCookie.trim(),
    orderId: form.orderId.trim(),
    order_sn: form.orderId.trim(),
    itemName: form.itemName.trim(),
    tag: form.tag.trim(),
  };

  return postToGas({
    webAction: 'ADD_ROW',
    rowData,
  });
}

export async function triggerSync(targetRow?: number): Promise<Record<string, unknown>> {
  const payload: Record<string, unknown> = {
    webAction: 'TRIGGER_SYNC',
  };

  if (typeof targetRow === 'number' && targetRow > 0) {
    payload.targetRow = targetRow;
  }

  const result = await postToGas(payload);

  // Notify Chrome Extension listening on the page to run immediately
  if (typeof window !== 'undefined') {
    window.postMessage(
      typeof targetRow === 'number' && targetRow > 0
        ? { type: 'SHOPEE_SYNC_TRIGGER', targetRow }
        : { type: 'SHOPEE_SYNC_TRIGGER' },
      '*'
    );
  }

  return result;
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
