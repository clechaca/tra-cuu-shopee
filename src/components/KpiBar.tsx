import type { StatusFilterKey } from '../types';

interface KpiBarProps {
  counts: Record<StatusFilterKey, number>;
  activeStatus: StatusFilterKey;
  onSelectStatus: (status: StatusFilterKey) => void;
  isLoading: boolean;
}

interface KpiItemConfig {
  key: StatusFilterKey;
  label: string;
  accentText: string;
  activeBg: string;
  activeBorder: string;
  activeRing: string;
  barColor: string;
}

const KPI_ITEMS: KpiItemConfig[] = [
  {
    key: 'all',
    label: 'Tổng số đơn',
    accentText: 'text-slate-900',
    activeBg: 'bg-slate-900 text-white',
    activeBorder: 'border-slate-900',
    activeRing: 'ring-slate-900/10',
    barColor: 'bg-slate-900',
  },
  {
    key: 'pending',
    label: 'Chờ giao hàng',
    accentText: 'text-amber-700',
    activeBg: 'bg-amber-50/90',
    activeBorder: 'border-amber-400',
    activeRing: 'ring-amber-400/20',
    barColor: 'bg-amber-500',
  },
  {
    key: 'shipping',
    label: 'Đang giao',
    accentText: 'text-emerald-700',
    activeBg: 'bg-emerald-50/90',
    activeBorder: 'border-emerald-400',
    activeRing: 'ring-emerald-400/20',
    barColor: 'bg-emerald-500',
  },
  {
    key: 'received',
    label: 'Đã nhận',
    accentText: 'text-blue-700',
    activeBg: 'bg-blue-50/90',
    activeBorder: 'border-blue-400',
    activeRing: 'ring-blue-400/20',
    barColor: 'bg-blue-600',
  },
  {
    key: 'cancelled',
    label: 'Đã hủy',
    accentText: 'text-red-700',
    activeBg: 'bg-red-50/90',
    activeBorder: 'border-red-400',
    activeRing: 'ring-red-400/20',
    barColor: 'bg-red-500',
  },
];

export function KpiBar({ counts, activeStatus, onSelectStatus, isLoading }: KpiBarProps) {
  const total = counts.all;

  return (
    <section aria-label="Thống kê trạng thái đơn hàng" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {KPI_ITEMS.map((item) => {
        const isActive = activeStatus === item.key;
        const count = counts[item.key];
        const percent = total > 0 ? Math.round((count / total) * 100) : 0;
        const isDarkActive = isActive && item.key === 'all';

        const handleClick = () => {
          if (item.key === 'all') {
            onSelectStatus('all');
          } else {
            onSelectStatus(isActive ? 'all' : item.key);
          }
        };

        return (
          <button
            key={item.key}
            type="button"
            onClick={handleClick}
            aria-pressed={isActive}
            className={`group relative text-left rounded-xl px-4 py-3.5 border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-slate-900 ${
              isActive
                ? `${item.activeBg} ${item.activeBorder} ring-2 ${item.activeRing}`
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-xs font-medium whitespace-nowrap truncate ${
                  isDarkActive ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {item.label}
              </span>
              {!isLoading && item.key !== 'all' && total > 0 && (
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isDarkActive ? 'text-slate-400' : 'text-slate-400'
                  }`}
                >
                  {percent}%
                </span>
              )}
            </div>

            <div className="mt-2 flex items-baseline justify-between gap-2">
              {isLoading ? (
                <div className="h-7 w-14 rounded bg-slate-200/80 animate-pulse" />
              ) : (
                <span
                  className={`font-mono text-2xl font-semibold tracking-tight tabular-nums ${
                    isDarkActive ? 'text-white' : item.accentText
                  }`}
                >
                  {count.toLocaleString('vi-VN')}
                </span>
              )}
              <span
                className={`text-[11px] font-medium transition-opacity ${
                  isActive
                    ? isDarkActive
                      ? 'text-slate-300 opacity-100'
                      : `${item.accentText} opacity-100`
                    : 'text-slate-400 opacity-0 group-hover:opacity-100'
                }`}
              >
                {isActive ? 'Đang lọc' : 'Lọc nhanh'}
              </span>
            </div>

            <div className="mt-2.5 h-1 w-full rounded-full overflow-hidden bg-slate-100/80">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isDarkActive ? 'bg-white/80' : item.barColor
                }`}
                style={{
                  width: isLoading ? '0%' : item.key === 'all' ? '100%' : `${Math.min(100, percent)}%`,
                }}
              />
            </div>
          </button>
        );
      })}
    </section>
  );
}
