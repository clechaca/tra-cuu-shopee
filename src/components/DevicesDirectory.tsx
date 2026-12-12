import { useMemo, useState } from 'react';
import { ArrowUpRight, Check, ClipboardList, Copy, Search, Smartphone, X } from 'lucide-react';
import type { DeviceInfo, OrderRow, StatusLog } from '../types';

interface DevicesDirectoryProps {
  devices: DeviceInfo[];
  statusLogs: StatusLog[];
  rows: OrderRow[];
  isLoading: boolean;
  onFilterByDevice: (deviceCode: string) => void;
  onCopySuccess: (label: string, value: string) => void;
}

export function DevicesDirectory({
  devices,
  statusLogs,
  rows,
  isLoading,
  onFilterByDevice,
  onCopySuccess,
}: DevicesDirectoryProps) {
  const [query, setQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const orderCountByDevice = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of rows) {
      if (row.deviceCode && row.deviceCode !== '-') {
        map.set(row.deviceCode, (map.get(row.deviceCode) || 0) + 1);
      }
    }
    return map;
  }, [rows]);

  const deviceCodeSet = useMemo(() => {
    const set = new Set<string>();
    for (const d of devices) {
      if (d.deviceCode) set.add(d.deviceCode);
    }
    return set;
  }, [devices]);

  const filteredDevices = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return devices;
    return devices.filter(
      (d) =>
        d.deviceCode.toLowerCase().includes(q) ||
        d.phone.toLowerCase().includes(q) ||
        d.model.toLowerCase().includes(q) ||
        d.owner.toLowerCase().includes(q) ||
        d.note.toLowerCase().includes(q)
    );
  }, [devices, query]);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return statusLogs;
    return statusLogs.filter(
      (log) =>
        log.ngay.toLowerCase().includes(q) ||
        log.maySdt.toLowerCase().includes(q) ||
        log.trangThai.toLowerCase().includes(q)
    );
  }, [statusLogs, query]);

  const handleCopy = async (key: string, label: string, value: string) => {
    if (!value || value === '-') return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      onCopySuccess(label, value);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section aria-label="Danh sách Máy, SĐT Reg và Lịch sử trạng thái" className="space-y-5">
      {/* Header & Unified Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold text-slate-900">
            Danh sách Máy & SĐT Reg gốc
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Tra cứu thiết bị, số điện thoại gốc (
            <span className="font-mono font-semibold text-slate-700 tabular-nums">
              {devices.length}
            </span>{' '}
            máy) và lịch sử trạng thái (
            <span className="font-mono font-semibold text-slate-700 tabular-nums">
              {statusLogs.length}
            </span>{' '}
            bản ghi).
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm mã máy, SĐT, người dùng, trạng thái..."
            aria-label="Tìm kiếm thiết bị và lịch sử trạng thái"
            className="w-full h-10 pl-9 pr-9 rounded-lg border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Xóa tìm kiếm"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Devices Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 pl-4 pr-3 whitespace-nowrap">Mã Máy</th>
                <th className="py-3 px-3 whitespace-nowrap">SĐT Reg gốc</th>
                <th className="py-3 px-3 whitespace-nowrap">Dòng máy</th>
                <th className="py-3 px-3 whitespace-nowrap">Người dùng</th>
                <th className="py-3 px-3 whitespace-nowrap">Mô tả / Ghi chú</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Số đơn</th>
                <th className="py-3 pl-3 pr-4 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px] text-slate-700">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx} className="h-[46px]">
                    {Array.from({ length: 7 }).map((__, colIdx) => (
                      <td key={colIdx} className="py-3 px-4">
                        <div className="h-4 w-24 rounded bg-slate-100 animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : filteredDevices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <Smartphone className="h-7 w-7 mx-auto text-slate-300" aria-hidden="true" />
                    <p className="mt-2.5 text-sm font-medium text-slate-700">
                      Không tìm thấy thiết bị phù hợp
                    </p>
                  </td>
                </tr>
              ) : (
                filteredDevices.map((device, idx) => {
                  const orderCount = orderCountByDevice.get(device.deviceCode) || 0;
                  const phoneKey = `dev-phone-${idx}`;
                  const codeKey = `dev-code-${idx}`;

                  return (
                    <tr
                      key={`${device.deviceCode}-${idx}`}
                      className="hover:bg-slate-50/90 transition-colors"
                    >
                      <td className="py-3 pl-4 pr-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleCopy(codeKey, 'Mã Máy', device.deviceCode)}
                          title="Bấm để sao chép Mã Máy"
                          className="group inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-900 hover:text-[#EE4D2D]"
                        >
                          <span>{device.deviceCode || '—'}</span>
                          {copiedKey === codeKey ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                          )}
                        </button>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        {device.phone && device.phone !== '-' ? (
                          <button
                            type="button"
                            onClick={() => handleCopy(phoneKey, 'SĐT Reg gốc', device.phone)}
                            title="Bấm để sao chép SĐT gốc"
                            className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-800 hover:text-slate-950"
                          >
                            <span className="tabular-nums">{device.phone}</span>
                            {copiedKey === phoneKey ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5 text-slate-400 hover:text-slate-700" />
                            )}
                          </button>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-slate-700">
                        {device.model || <span className="text-slate-300">—</span>}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap font-medium text-slate-800">
                        {device.owner || <span className="text-slate-300">—</span>}
                      </td>

                      <td className="py-3 px-3 text-slate-600 max-w-[300px]">
                        {device.note || <span className="text-slate-300">—</span>}
                      </td>

                      <td className="py-3 px-3 text-right font-mono text-xs font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                        {orderCount}
                      </td>

                      <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onFilterByDevice(device.deviceCode)}
                          className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap"
                        >
                          <span>Xem đơn</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Status Logs History Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Lịch sử trạng thái thiết bị</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Nhật ký lỗi mã, trạng thái máy và SĐT Reg được ghi nhận gần đây.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {filteredLogs.length} bản ghi
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 pl-4 pr-3 whitespace-nowrap w-36">Ngày</th>
                <th className="py-2.5 px-3 whitespace-nowrap w-48">Máy / SĐT</th>
                <th className="py-2.5 pl-3 pr-4 whitespace-nowrap">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px] text-slate-700">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, idx) => (
                  <tr key={idx} className="h-[42px]">
                    <td className="py-2.5 pl-4 pr-3">
                      <div className="h-4 w-24 rounded bg-slate-100 animate-pulse" />
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="h-4 w-28 rounded bg-slate-100 animate-pulse" />
                    </td>
                    <td className="py-2.5 pl-3 pr-4">
                      <div className="h-4 w-64 rounded bg-slate-100 animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-10 text-center">
                    <ClipboardList className="h-6 w-6 mx-auto text-slate-300" aria-hidden="true" />
                    <p className="mt-2 text-xs font-medium text-slate-500">
                      {query.trim()
                        ? 'Không có bản ghi lịch sử trạng thái nào khớp từ khóa.'
                        : 'Chưa có dữ liệu lịch sử trạng thái.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log, idx) => {
                  const isKnownDevice = deviceCodeSet.has(log.maySdt);
                  return (
                    <tr
                      key={`${log.ngay}-${log.maySdt}-${idx}`}
                      className="hover:bg-slate-50/90 transition-colors"
                    >
                      <td className="py-2.5 pl-4 pr-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {log.ngay || '—'}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {isKnownDevice ? (
                          <button
                            type="button"
                            onClick={() => onFilterByDevice(log.maySdt)}
                            title="Bấm để xem các đơn của máy này"
                            className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-slate-900 hover:text-[#EE4D2D]"
                          >
                            <span>{log.maySdt}</span>
                            <ArrowUpRight className="h-3 w-3 text-slate-400" />
                          </button>
                        ) : (
                          <span className="font-mono text-xs font-medium text-slate-800">
                            {log.maySdt || '—'}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pl-3 pr-4 text-[13px] text-slate-800">
                        {log.trangThai || <span className="text-slate-300">—</span>}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
