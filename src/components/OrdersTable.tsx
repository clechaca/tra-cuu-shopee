import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Copy,
  Cookie,
  PackageSearch,
  Plus,
  RefreshCw,
  Truck,
} from 'lucide-react';
import type { DeviceInfo, OrderRow } from '../types';
import { getStatusBadgeStyle } from '../utils/status';

export type SortField = 'row' | 'orderDate';
export type SortDirection = 'asc' | 'desc';

interface OrdersTableProps {
  rows: OrderRow[];
  deviceMap: Map<string, DeviceInfo>;
  isLoading: boolean;
  error: string | null;
  hasActiveFilters: boolean;
  sortField: SortField;
  sortDirection: SortDirection;
  onToggleSort: (field: SortField) => void;
  onResetFilters: () => void;
  onRetry: () => void;
  onOpenAddModal: () => void;
  onTrackSpx: (row: OrderRow) => void;
  onCheckRow: (row: OrderRow) => void;
  checkingRowId: number | null;
  onCopySuccess: (label: string, value: string) => void;
}

export function OrdersTable({
  rows,
  deviceMap,
  isLoading,
  error,
  hasActiveFilters,
  sortField,
  sortDirection,
  onToggleSort,
  onResetFilters,
  onRetry,
  onOpenAddModal,
  onTrackSpx,
  onCheckRow,
  checkingRowId,
  onCopySuccess,
}: OrdersTableProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (key: string, label: string, text: string) => {
    if (!text || text === '-') return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onCopySuccess(label, text);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1600);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedKey(key);
      onCopySuccess(label, text);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1600);
    }
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-slate-800" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-slate-800" aria-hidden="true" />
    );
  };

  if (error) {
    return (
      <div className="bg-white border border-red-200 rounded-xl p-10 text-center">
        <p className="text-sm font-semibold text-red-700">Không thể tải dữ liệu từ Google Apps Script</p>
        <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 h-9 px-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Thử lại
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <th className="py-3 pl-4 pr-3 whitespace-nowrap w-16">
                <button
                  type="button"
                  onClick={() => onToggleSort('row')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  <span>Dòng</span>
                  {renderSortIcon('row')}
                </button>
              </th>
              <th className="py-3 px-3 whitespace-nowrap">ID Account</th>
              <th className="py-3 px-3 whitespace-nowrap">SĐT Reg</th>
              <th className="py-3 px-3 whitespace-nowrap">Máy Reg</th>
              <th className="py-3 px-3 whitespace-nowrap min-w-[200px]">Tên đơn</th>
              <th className="py-3 px-3 whitespace-nowrap">ID Đơn</th>
              <th className="py-3 px-3 whitespace-nowrap min-w-[230px]">Mã vận đơn</th>
              <th className="py-3 px-3 whitespace-nowrap">Trạng thái</th>
              <th className="py-3 px-3 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => onToggleSort('orderDate')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  <span>Ngày đặt</span>
                  {renderSortIcon('orderDate')}
                </button>
              </th>
              <th className="py-3 px-3 whitespace-nowrap">Ngày nhận</th>
              <th className="py-3 px-3 whitespace-nowrap">Tag</th>
              <th className="py-3 pl-3 pr-4 text-right whitespace-nowrap sticky right-0 bg-slate-50 shadow-[-6px_0_10px_-6px_rgba(15,23,42,0.06)]">
                Thao tác
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 text-[13px] text-slate-700">
            {isLoading ? (
              Array.from({ length: 8 }).map((_, idx) => (
                <tr key={idx} className="h-[46px]">
                  <td className="py-2.5 pl-4 pr-3">
                    <div className="h-4 w-8 rounded bg-slate-100 animate-pulse" />
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="h-4 w-24 rounded bg-slate-100 animate-pulse" />
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="h-4 w-24 rounded bg-slate-100 animate-pulse" />
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="h-4 w-16 rounded bg-slate-100 animate-pulse" />
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="h-4 w-44 rounded bg-slate-100 animate-pulse" />
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="h-4 w-28 rounded bg-slate-100 animate-pulse" />
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="h-4 w-40 rounded bg-slate-100 animate-pulse" />
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="h-5 w-20 rounded bg-slate-100 animate-pulse" />
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="h-4 w-20 rounded bg-slate-100 animate-pulse" />
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="h-4 w-20 rounded bg-slate-100 animate-pulse" />
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="h-4 w-20 rounded bg-slate-100 animate-pulse" />
                  </td>
                  <td className="py-2.5 pl-3 pr-4 text-right">
                    <div className="h-7 w-24 ml-auto rounded bg-slate-100 animate-pulse" />
                  </td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={12} className="py-16 px-4 text-center">
                  <div className="mx-auto max-w-sm">
                    <PackageSearch className="h-8 w-8 mx-auto text-slate-300" aria-hidden="true" />
                    <p className="mt-3 text-sm font-semibold text-slate-800">
                      {hasActiveFilters
                        ? 'Không tìm thấy đơn hàng phù hợp bộ lọc'
                        : 'Chưa có đơn hàng hoặc tài khoản nào'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {hasActiveFilters
                        ? 'Thử thay đổi từ khóa tìm kiếm, trạng thái hoặc bộ lọc Máy Reg / Tag.'
                        : 'Thêm đơn hàng hoặc tài khoản Shopee đầu tiên để bắt đầu theo dõi.'}
                    </p>
                    <div className="mt-4 flex items-center justify-center gap-2">
                      {hasActiveFilters ? (
                        <button
                          type="button"
                          onClick={onResetFilters}
                          className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Xóa bộ lọc
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={onOpenAddModal}
                          className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-[#EE4D2D] text-xs font-semibold text-white hover:bg-[#d73d1e]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Thêm đơn / Acc mới
                        </button>
                      )}
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const statusBadge = getStatusBadgeStyle(row.status);
                const deviceInfo =
                  row.deviceCode && row.deviceCode !== '-'
                    ? deviceMap.get(row.deviceCode)
                    : undefined;
                const isChecking = checkingRowId === row.row;

                return (
                  <tr
                    key={`${row.row}-${row.accId}`}
                    className="group hover:bg-slate-50/90 transition-colors"
                  >
                    {/* Dòng */}
                    <td className="py-2.5 pl-4 pr-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <span>{row.row}</span>
                        {row.hasCookie && (
                          <span
                            title="Tài khoản đã lưu Cookie sẵn sàng cho Extension"
                            className="text-amber-600"
                          >
                            <Cookie className="h-3.5 w-3.5" aria-label="Có Cookie" />
                          </span>
                        )}
                      </div>
                    </td>

                    {/* ID Account */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {row.accId ? (
                        <button
                          type="button"
                          onClick={() => handleCopy(`acc-${row.row}`, 'ID Account', row.accId)}
                          title="Bấm để sao chép ID Account"
                          className="group/copy inline-flex items-center gap-1.5 font-mono text-xs font-medium text-slate-900 hover:text-[#EE4D2D] transition-colors"
                        >
                          <span>{row.accId}</span>
                          {copiedKey === `acc-${row.row}` ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3 text-slate-300 opacity-0 group-hover/copy:opacity-100 transition-opacity" />
                          )}
                        </button>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>

                    {/* SĐT Reg */}
                    <td className="py-2.5 px-3 font-mono text-xs tabular-nums whitespace-nowrap text-slate-700">
                      {row.phoneReg && row.phoneReg !== '-' ? (
                        <button
                          type="button"
                          onClick={() => handleCopy(`phone-${row.row}`, 'SĐT Reg', row.phoneReg)}
                          title="Bấm để sao chép SĐT Reg"
                          className="group/copy inline-flex items-center gap-1 hover:text-slate-950"
                        >
                          <span>{row.phoneReg}</span>
                          {copiedKey === `phone-${row.row}` && (
                            <Check className="h-3 w-3 text-emerald-600" />
                          )}
                        </button>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>

                    {/* Máy Reg */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {row.deviceCode && row.deviceCode !== '-' ? (
                        <span
                          title={
                            deviceInfo
                              ? `${deviceInfo.model || ''} · ${deviceInfo.owner || ''}${
                                  deviceInfo.note ? ` (${deviceInfo.note})` : ''
                                }`
                              : row.deviceCode
                          }
                          className="font-mono text-xs font-medium text-slate-800"
                        >
                          {row.deviceCode}
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>

                    {/* Tên đơn */}
                    <td className="py-2.5 px-3 max-w-[260px]">
                      {row.itemName ? (
                        <p className="text-[13px] font-medium text-slate-800 line-clamp-2" title={row.itemName}>
                          {row.itemName}
                        </p>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>

                    {/* ID Đơn */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {row.orderId ? (
                        <button
                          type="button"
                          onClick={() => handleCopy(`order-${row.row}`, 'ID Đơn', row.orderId)}
                          title="Bấm để sao chép ID Đơn"
                          className="group/copy inline-flex items-center gap-1.5 font-mono text-xs text-slate-700 hover:text-slate-950"
                        >
                          <span>{row.orderId}</span>
                          {copiedKey === `order-${row.row}` ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3 text-slate-300 opacity-0 group-hover/copy:opacity-100 transition-opacity" />
                          )}
                        </button>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>

                    {/* Mã vận đơn (Copy 1-click + Tra cứu SPX) */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {row.trackingNo ? (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono text-xs font-medium text-slate-900 select-all">
                            {row.trackingNo}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(`track-${row.row}`, 'Mã vận đơn', row.trackingNo)
                            }
                            title="Sao chép mã vận đơn"
                            aria-label={`Sao chép mã vận đơn ${row.trackingNo}`}
                            className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-500 hover:text-slate-900 hover:border-slate-300 transition-colors"
                          >
                            {copiedKey === `track-${row.row}` ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onTrackSpx(row)}
                            className="h-7 px-2 inline-flex items-center gap-1 rounded-md border border-orange-200 bg-orange-50/80 text-[11px] font-semibold text-[#d73d1e] hover:bg-orange-100 transition-colors whitespace-nowrap shrink-0"
                          >
                            <Truck className="h-3 w-3" aria-hidden="true" />
                            <span>Tra cứu SPX</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>

                    {/* Trạng thái */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {row.status ? (
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium whitespace-nowrap ${statusBadge.className}`}
                        >
                          {statusBadge.label}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-300">—</span>
                      )}
                    </td>

                    {/* Ngày đặt */}
                    <td className="py-2.5 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {row.orderDate || <span className="text-slate-300">—</span>}
                    </td>

                    {/* Ngày nhận */}
                    <td className="py-2.5 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {row.receivedDate || <span className="text-slate-300">—</span>}
                    </td>

                    {/* Tag */}
                    <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                      {row.tag || <span className="text-slate-300">—</span>}
                    </td>

                    {/* Thao tác: Check 1 dòng */}
                    <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap sticky right-0 bg-white group-hover:bg-slate-50/90 shadow-[-6px_0_10px_-6px_rgba(15,23,42,0.06)] transition-colors">
                      <button
                        type="button"
                        onClick={() => onCheckRow(row)}
                        disabled={isChecking}
                        className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin text-emerald-600' : 'text-slate-500'}`}
                          aria-hidden="true"
                        />
                        <span>{isChecking ? 'Đang gửi...' : 'Check 1 dòng'}</span>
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
  );
}
