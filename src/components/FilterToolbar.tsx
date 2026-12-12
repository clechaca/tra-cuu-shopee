import { RefreshCw, Search, X, Zap } from 'lucide-react';
import type { DeviceInfo } from '../types';
import { STANDARD_TAGS } from '../utils/status';

interface FilterToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  deviceFilter: string;
  onDeviceFilterChange: (value: string) => void;
  tagFilter: string;
  onTagFilterChange: (value: string) => void;
  availableDevices: string[];
  deviceMap: Map<string, DeviceInfo>;
  availableTags: string[];
  totalCount: number;
  filteredCount: number;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  onSyncAll: () => void;
  isSyncingAll: boolean;
  autoReloadCountdown: number | null;
}

export function FilterToolbar({
  searchQuery,
  onSearchChange,
  deviceFilter,
  onDeviceFilterChange,
  tagFilter,
  onTagFilterChange,
  availableDevices,
  deviceMap,
  availableTags,
  totalCount,
  filteredCount,
  hasActiveFilters,
  onResetFilters,
  onRefresh,
  isRefreshing,
  onSyncAll,
  isSyncingAll,
  autoReloadCountdown,
}: FilterToolbarProps) {
  const mergedTags = Array.from(
    new Set<string>([...STANDARD_TAGS, ...availableTags.filter(Boolean)])
  );

  return (
    <section
      aria-label="Bộ lọc và thanh công cụ"
      className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3"
    >
      <div className="flex flex-col xl:flex-row xl:items-center gap-3">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[240px]">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm ID Account, Mã đơn, Mã vận đơn, SĐT Reg, Tên sản phẩm..."
            aria-label="Tìm kiếm đơn hàng và tài khoản"
            className="w-full h-10 pl-9 pr-9 rounded-lg border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Filter Selects */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          <select
            value={deviceFilter}
            onChange={(e) => onDeviceFilterChange(e.target.value)}
            aria-label="Lọc theo Máy Reg"
            className="h-10 min-w-[165px] flex-1 sm:flex-initial px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5"
          >
            <option value="">Tất cả Máy Reg</option>
            {availableDevices.map((code) => {
              const info = deviceMap.get(code);
              const suffix = info?.owner ? ` — ${info.owner}` : '';
              return (
                <option key={code} value={code}>
                  {code}
                  {suffix}
                </option>
              );
            })}
          </select>

          <select
            value={tagFilter}
            onChange={(e) => onTagFilterChange(e.target.value)}
            aria-label="Lọc theo Tag"
            className="h-10 min-w-[155px] flex-1 sm:flex-initial px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5"
          >
            <option value="">Tất cả Tag</option>
            {mergedTags.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
        </div>

        {/* Primary Operational Buttons */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="h-10 px-3.5 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-60 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
          >
            <RefreshCw
              className={`h-4 w-4 text-slate-500 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Làm mới dữ liệu</span>
          </button>

          <button
            type="button"
            onClick={onSyncAll}
            disabled={isSyncingAll}
            className="h-10 px-4 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-65 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-emerald-600"
          >
            <Zap
              className={`h-4 w-4 ${isSyncingAll ? 'animate-pulse' : ''}`}
              aria-hidden="true"
            />
            <span>
              {isSyncingAll
                ? 'Đang gửi lệnh...'
                : autoReloadCountdown !== null
                ? `Đang đồng bộ (${autoReloadCountdown}s)`
                : 'Cập nhật tất cả (Extension)'}
            </span>
          </button>
        </div>
      </div>

      {/* Contextual result summary row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span>
            Hiển thị{' '}
            <strong className="font-mono font-semibold text-slate-900 tabular-nums">
              {filteredCount.toLocaleString('vi-VN')}
            </strong>{' '}
            / <span className="font-mono tabular-nums">{totalCount.toLocaleString('vi-VN')}</span>{' '}
            dòng dữ liệu
          </span>
          {hasActiveFilters && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onResetFilters}
                className="font-medium text-[#EE4D2D] hover:text-[#d73d1e] hover:underline"
              >
                Xóa bộ lọc
              </button>
            </>
          )}
        </div>

        {autoReloadCountdown !== null && (
          <div className="font-medium text-emerald-700">
            Đã phát tín hiệu cho Extension · Tự động tải lại bảng sau{' '}
            <span className="font-mono tabular-nums font-semibold">{autoReloadCountdown}s</span>
          </div>
        )}
      </div>
    </section>
  );
}
