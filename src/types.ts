export interface OrderRow {
  row: number;
  accId: string;
  phoneReg: string;
  deviceCode: string;
  hasCookie: boolean;
  itemName: string;
  orderId: string;
  trackingNo: string;
  status: string;
  orderDate: string;
  receivedDate: string;
  tag: string;
}

export interface DeviceInfo {
  deviceCode: string;
  phone: string;
  model: string;
  owner: string;
  note: string;
}

export interface StatusLog {
  ngay: string;
  maySdt: string;
  trangThai: string;
}

export interface DashboardResponse {
  rows: OrderRow[];
  devices: DeviceInfo[];
  statusLogs: StatusLog[];
}

export interface AddFromCookieFormData {
  cookie: string;
  tag: string;
  mayReg: string;
}

export interface AddFromCookieResponse {
  success?: boolean;
  message?: string;
  error?: string;
  added?: number;
  count?: number;
  [key: string]: unknown;
}

export type StatusFilterKey = 'all' | 'pending' | 'shipping' | 'received' | 'cancelled';

export interface SpxLocation {
  location_name: string;
  location_type_name: string;
  lng: string;
  lat: string;
  full_address: string;
}

export interface SpxTrackingRecord {
  tracking_code: string;
  tracking_name: string;
  description: string;
  buyer_description: string;
  seller_description: string;
  actual_time: number;
  milestone_code: number;
  milestone_name: string;
  reason_code?: string;
  reason_desc?: string;
  current_location?: SpxLocation;
  next_location?: SpxLocation;
}

export interface SpxTrackingResult {
  trackingNo: string;
  slsTn: string;
  clientOrderId: string;
  receiverName: string;
  records: SpxTrackingRecord[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
