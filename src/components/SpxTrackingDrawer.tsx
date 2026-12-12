import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  MapPin,
  Package,
  RefreshCw,
  Truck,
  X,
} from 'lucide-react';
import { fetchSpxTracking } from '../services/api';
import type { OrderRow, SpxTrackingResult } from '../types';
import { formatUnixTimestampVi, getStatusBadgeStyle } from '../utils/status';

interface SpxTrackingDrawerProps {
  order: OrderRow | null;
  onClose: () => void;
  onCopySuccess: (label: string, value: string) => void;
}

export function SpxTrackingDrawer({ order, onClose, onCopySuccess }: SpxTrackingDrawerProps) {
  const [tracking, setTracking] = useState<SpxTrackingResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadTracking = useCallback(async (trackingNo: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchSpxTracking(trackingNo);
      setTracking(result);
    } catch (err) {
      setTracking(null);
      setError(
        err instanceof Error ? err.message : 'Không thể tra cứu hành trình SPX lúc này.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!order?.trackingNo) {
      setTracking(null);
      setError(null);
      return;
    }
    loadTracking(order.trackingNo);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [order, loadTracking, onClose]);

  if (!order) return null;

  const statusBadge = getStatusBadgeStyle(order.status);
  const latestRecord = tracking?.records?.[0];

  const handleCopyTracking = async () => {
    if (!order.trackingNo) return;
    try {
      await navigator.clipboard.writeText(order.trackingNo);
      setCopied(true);
      onCopySuccess('Mã vận đơn', order.trackingNo);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard fallback errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="spx-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="w-full max-w-lg bg-white h-full border-l border-slate-200 shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#EE4D2D] shrink-0" aria-hidden="true" />
              <h2 id="spx-drawer-title" className="text-base font-semibold text-slate-900">
                Hành trình vận đơn SPX
              </h2>
            </div>
            <div className="mt-1.5 flex items-center gap-2 flex-wrap">
              <span className="font-mono text-sm font-semibold text-slate-900 select-all">
                {order.trackingNo}
              </span>
              <button
                type="button"
                onClick={handleCopyTracking}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    <span>Đã chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Sao chép</span>
                  </>
                )}
              </button>
              <a
                href={`https://spx.vn/track?${encodeURIComponent(order.trackingNo)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#EE4D2D] hover:underline"
              >
                <span>Mở SPX.vn</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => loadTracking(order.trackingNo)}
              disabled={isLoading}
              title="Làm mới hành trình SPX"
              aria-label="Làm mới hành trình SPX"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng ngăn tra cứu"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Order Context Summary */}
        <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 text-xs space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-800 truncate">
              {order.itemName || 'Đơn hàng chưa có tên sản phẩm'}
            </span>
            {order.status && (
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium shrink-0 ${statusBadge.className}`}
              >
                {statusBadge.label}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-500">
            <span>
              Dòng <strong className="font-mono text-slate-700">#{order.row}</strong>
            </span>
            {order.accId && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Acc <strong className="font-mono text-slate-700">{order.accId}</strong>
                </span>
              </>
            )}
            {order.orderId && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Đơn <strong className="font-mono text-slate-700">{order.orderId}</strong>
                </span>
              </>
            )}
          </div>
        </div>

        {/* Tracking Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {isLoading ? (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                <div className="h-4 w-36 bg-slate-100 rounded animate-pulse" />
                <div className="h-5 w-3/4 bg-slate-100 rounded animate-pulse" />
                <div className="h-3.5 w-1/2 bg-slate-100 rounded animate-pulse" />
              </div>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex gap-3.5">
                  <div className="h-3 w-3 mt-1.5 rounded-full bg-slate-200 shrink-0 animate-pulse" />
                  <div className="flex-1 space-y-2 pb-4 border-b border-slate-100">
                    <div className="h-3.5 w-28 bg-slate-100 rounded animate-pulse" />
                    <div className="h-4 w-5/6 bg-slate-100 rounded animate-pulse" />
                    <div className="h-3 w-2/3 bg-slate-100 rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50/60 p-6 text-center">
              <AlertCircle className="h-7 w-7 text-red-500 mx-auto" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-semibold text-red-800">
                Không lấy được dữ liệu từ SPX
              </p>
              <p className="mt-1 text-xs text-red-700/90">{error}</p>
              <div className="mt-4 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => loadTracking(order.trackingNo)}
                  className="h-9 px-3.5 rounded-lg bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Thử lại
                </button>
                <a
                  href={`https://spx.vn/track?${encodeURIComponent(order.trackingNo)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <span>Tra trực tiếp trên SPX.vn</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ) : tracking && tracking.records.length > 0 ? (
            <div className="space-y-6">
              {/* Latest Milestone Summary */}
              {latestRecord && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">
                      Cập nhật mới nhất
                      {latestRecord.milestone_name ? ` · ${latestRecord.milestone_name}` : ''}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatUnixTimestampVi(latestRecord.actual_time)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900">
                    {latestRecord.description || latestRecord.buyer_description || latestRecord.tracking_name}
                  </p>
                  {latestRecord.current_location?.location_name && (
                    <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
                      <MapPin className="h-3.5 w-3.5 mt-0.5 text-slate-400 shrink-0" />
                      <span>
                        <strong className="font-medium text-slate-800">
                          {latestRecord.current_location.location_name}
                        </strong>
                        {latestRecord.current_location.full_address
                          ? ` — ${latestRecord.current_location.full_address}`
                          : ''}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Full Timeline */}
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-4">
                  Chi tiết hành trình ({tracking.records.length} chặng)
                </h3>
                <ol className="relative space-y-0">
                  {tracking.records.map((rec, idx) => {
                    const isFirst = idx === 0;
                    const isLast = idx === tracking.records.length - 1;
                    const desc =
                      rec.description?.trim() ||
                      rec.buyer_description?.trim() ||
                      rec.tracking_name;

                    return (
                      <li key={`${rec.tracking_code}-${rec.actual_time}-${idx}`} className="relative pl-6 pb-5">
                        {!isLast && (
                          <span
                            aria-hidden="true"
                            className="absolute left-[5px] top-3 bottom-0 w-px bg-slate-200"
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className={`absolute left-0 top-1.5 h-[11px] w-[11px] rounded-full border-2 ${
                            isFirst
                              ? 'border-[#EE4D2D] bg-[#EE4D2D]'
                              : 'border-slate-300 bg-white'
                          }`}
                        />

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-mono text-slate-500 tabular-nums">
                            {formatUnixTimestampVi(rec.actual_time)}
                          </span>
                          {rec.tracking_code && (
                            <span className="font-mono text-[11px] text-slate-400">
                              {rec.tracking_code}
                            </span>
                          )}
                        </div>

                        <p
                          className={`mt-1 text-[13px] leading-snug ${
                            isFirst ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'
                          }`}
                        >
                          {desc}
                        </p>

                        {rec.current_location?.location_name && (
                          <p className="mt-1 text-xs text-slate-500">
                            Tại: <span className="text-slate-700">{rec.current_location.location_name}</span>
                          </p>
                        )}
                        {rec.next_location?.location_name && (
                          <p className="mt-0.5 text-xs text-slate-500">
                            Chuyển tiếp: <span className="text-slate-700">{rec.next_location.location_name}</span>
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center">
              <Package className="h-8 w-8 text-slate-300 mx-auto" />
              <p className="mt-2.5 text-sm font-medium text-slate-700">
                Chưa có bản ghi hành trình nào cho mã này.
              </p>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
