/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { AddOrderModal } from './components/AddOrderModal';
import { DevicesDirectory } from './components/DevicesDirectory';
import { FilterToolbar } from './components/FilterToolbar';
import { KpiBar } from './components/KpiBar';
import { OrdersTable, type SortDirection, type SortField } from './components/OrdersTable';
import { SpxTrackingDrawer } from './components/SpxTrackingDrawer';
import { ToastContainer } from './components/ToastContainer';
import { addFromCookie, fetchDashboard, triggerSync } from './services/api';
import type {
  AddFromCookieFormData,
  DeviceInfo,
  OrderRow,
  StatusFilterKey,
  StatusLog,
  ToastMessage,
} from './types';
import { classifyStatus, computeKpiCounts, parseDateToSortable } from './utils/status';

type ActiveTab = 'orders' | 'devices';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('orders');
  const [rows, setRows] = useState<OrderRow[]>([]);
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [statusLogs, setStatusLogs] = useState<StatusLog[]>([]);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters & sorting
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [deviceFilter, setDeviceFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [sortField, setSortField] = useState<SortField>('row');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  // Modals, Drawers & Sync state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [spxOrder, setSpxOrder] = useState<OrderRow | null>(null);
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [checkingRowId, setCheckingRowId] = useState<number | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3800);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadDashboard = useCallback(
    async (silent = false) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsInitialLoading(true);
      }
      setError(null);

      try {
        const data = await fetchDashboard();
        setRows(data.rows);
        setDevices(data.devices);
        setStatusLogs(data.statusLogs);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Không thể kết nối tới Google Apps Script Web App.';
        setError(message);
        if (silent) {
          pushToast('error', 'Làm mới thất bại', message);
        }
      } finally {
        setIsInitialLoading(false);
        setIsRefreshing(false);
      }
    },
    [pushToast]
  );

  useEffect(() => {
    loadDashboard(false);
  }, [loadDashboard]);

  const handleRefresh = useCallback(async () => {
    await loadDashboard(true);
    pushToast('info', 'Đã làm mới dữ liệu', 'Danh sách đơn hàng và thiết bị đã được cập nhật.');
  }, [loadDashboard, pushToast]);

  const handleSyncAll = useCallback(async () => {
    setIsSyncingAll(true);
    try {
      const res = await triggerSync();
      await loadDashboard(true);
      pushToast(
        'success',
        `Đã kiểm tra xong (${res.updated ?? 0}/${res.checked ?? 0} đơn)`,
        res.errors && res.errors.length > 0
          ? res.errors[0]
          : res.message || 'Dữ liệu bảng và Google Sheet đã được cập nhật.'
      );
    } catch (err) {
      pushToast(
        'error',
        'Không thể kiểm tra đơn hàng',
        err instanceof Error ? err.message : 'Vui lòng kiểm tra kết nối.'
      );
    } finally {
      setIsSyncingAll(false);
    }
  }, [loadDashboard, pushToast]);

  const handleCheckRow = useCallback(
    async (row: OrderRow) => {
      setCheckingRowId(row.row);
      try {
        const res = await triggerSync(row.row);
        await loadDashboard(true);
        if (res.errors && res.errors.length > 0) {
          pushToast('error', `Dòng #${row.row} chưa cập nhật được`, res.errors[0]);
        } else {
          pushToast(
            'success',
            `Đã cập nhật dòng #${row.row}`,
            res.message || `Đã đồng bộ trạng thái đơn ${row.orderId || ''}.`
          );
        }
      } catch (err) {
        pushToast(
          'error',
          `Lỗi khi check dòng #${row.row}`,
          err instanceof Error ? err.message : 'Vui lòng thử lại.'
        );
      } finally {
        setCheckingRowId(null);
      }
    },
    [loadDashboard, pushToast]
  );

  const handleAddFromCookie = useCallback(
    async (form: AddFromCookieFormData) => {
      const response = await addFromCookie(form);
      if (response.success !== true) {
        const detail =
          (typeof response.error === 'string' && response.error) ||
          (typeof response.message === 'string' && response.message) ||
          'Không thể trích xuất thông tin từ Cookie. Vui lòng kiểm tra lại Cookie.';
        throw new Error(detail);
      }

      const description =
        typeof response.message === 'string' && response.message.trim()
          ? response.message
          : typeof response.added === 'number'
          ? `Đã trích xuất và thêm ${response.added} dòng dữ liệu mới vào Google Sheet.`
          : 'Thông tin từ Cookie Shopee đã được trích xuất và lưu vào Google Sheet.';

      pushToast('success', 'Đã thêm thành công', description);
      await loadDashboard(true);
    },
    [loadDashboard, pushToast]
  );

  const handleCopySuccess = useCallback(
    (label: string, value: string) => {
      pushToast('info', `Đã sao chép ${label}`, value);
    },
    [pushToast]
  );

  const handleToggleSort = useCallback((field: SortField) => {
    setSortField((prevField) => {
      if (prevField === field) {
        setSortDirection((prevDir) => (prevDir === 'asc' ? 'desc' : 'asc'));
        return prevField;
      }
      setSortDirection('desc');
      return field;
    });
  }, []);

  const handleResetFilters = useCallback(() => {
    setStatusFilter('all');
    setSearchQuery('');
    setDeviceFilter('');
    setTagFilter('');
  }, []);

  const handleFilterByDeviceFromTab = useCallback((deviceCode: string) => {
    setDeviceFilter(deviceCode);
    setStatusFilter('all');
    setTagFilter('');
    setSearchQuery('');
    setActiveTab('orders');
  }, []);

  // Computed lookups & KPI counts
  const kpiCounts = useMemo(() => computeKpiCounts(rows), [rows]);

  const deviceMap = useMemo(() => {
    const map = new Map<string, DeviceInfo>();
    for (const d of devices) {
      if (d.deviceCode) map.set(d.deviceCode, d);
    }
    return map;
  }, [devices]);

  const availableDevices = useMemo(() => {
    const set = new Set<string>();
    for (const d of devices) {
      if (d.deviceCode && d.deviceCode !== '-') set.add(d.deviceCode);
    }
    for (const r of rows) {
      if (r.deviceCode && r.deviceCode !== '-') set.add(r.deviceCode);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [devices, rows]);

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) {
      if (r.tag) set.add(r.tag);
    }
    return Array.from(set);
  }, [rows]);

  const hasActiveFilters = Boolean(
    statusFilter !== 'all' || searchQuery.trim() || deviceFilter || tagFilter
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = rows.filter((row) => {
      if (statusFilter !== 'all') {
        if (classifyStatus(row.status) !== statusFilter) return false;
      }
      if (deviceFilter && row.deviceCode !== deviceFilter) {
        return false;
      }
      if (tagFilter && row.tag !== tagFilter) {
        return false;
      }
      if (q) {
        const haystack = [
          row.accId,
          row.orderId,
          row.trackingNo,
          row.phoneReg,
          row.itemName,
          String(row.row),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...matched].sort((a, b) => {
      let diff = 0;
      if (sortField === 'row') {
        diff = a.row - b.row;
      } else {
        diff = parseDateToSortable(a.orderDate) - parseDateToSortable(b.orderDate);
        if (diff === 0) diff = a.row - b.row;
      }
      return sortDirection === 'asc' ? diff : -diff;
    });
  }, [rows, statusFilter, deviceFilter, tagFilter, searchQuery, sortField, sortDirection]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Navigation Bar (Strict 3-zone contract) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none"
          >
            <img
              src="/icon.png?v=3"
              alt="ShopeeOps"
              referrerPolicy="no-referrer"
              className="h-10 w-10 object-contain shrink-0"
            />
            <span>ShopeeOps</span>
          </button>

          {/* Zone 2: Primary Navigation Tabs */}
          <nav aria-label="Điều hướng chính" className="flex items-center gap-6 h-full">
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`relative h-full inline-flex items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'orders'
                  ? 'text-slate-900'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <span>Đơn hàng</span>
              {activeTab === 'orders' && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#EE4D2D]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('devices')}
              className={`relative h-full inline-flex items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'devices'
                  ? 'text-slate-900'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <span>Máy & SĐT Reg</span>
              {activeTab === 'devices' && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#EE4D2D]" />
              )}
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-[#EE4D2D] text-xs sm:text-sm font-semibold text-white hover:bg-[#d73d1e] active:bg-[#bf3318] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#EE4D2D]"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Thêm đơn / Acc mới</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-4">
        {activeTab === 'orders' ? (
          <>
            <KpiBar
              counts={kpiCounts}
              activeStatus={statusFilter}
              onSelectStatus={setStatusFilter}
              isLoading={isInitialLoading}
            />

            <FilterToolbar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              deviceFilter={deviceFilter}
              onDeviceFilterChange={setDeviceFilter}
              tagFilter={tagFilter}
              onTagFilterChange={setTagFilter}
              availableDevices={availableDevices}
              deviceMap={deviceMap}
              availableTags={availableTags}
              totalCount={rows.length}
              filteredCount={filteredRows.length}
              hasActiveFilters={hasActiveFilters}
              onResetFilters={handleResetFilters}
              onRefresh={handleRefresh}
              isRefreshing={isRefreshing || isInitialLoading}
              onSyncAll={handleSyncAll}
              isSyncingAll={isSyncingAll}
              autoReloadCountdown={null}
            />

            <OrdersTable
              rows={filteredRows}
              deviceMap={deviceMap}
              isLoading={isInitialLoading}
              error={error}
              hasActiveFilters={hasActiveFilters}
              sortField={sortField}
              sortDirection={sortDirection}
              onToggleSort={handleToggleSort}
              onResetFilters={handleResetFilters}
              onRetry={() => loadDashboard(false)}
              onOpenAddModal={() => setIsAddModalOpen(true)}
              onTrackSpx={(row) => setSpxOrder(row)}
              onCheckRow={handleCheckRow}
              checkingRowId={checkingRowId}
              onCopySuccess={handleCopySuccess}
            />
          </>
        ) : (
          <DevicesDirectory
            devices={devices}
            statusLogs={statusLogs}
            rows={rows}
            isLoading={isInitialLoading}
            onFilterByDevice={handleFilterByDeviceFromTab}
            onCopySuccess={handleCopySuccess}
          />
        )}
      </main>

      {/* Modals, Drawers & Notifications */}
      <AddOrderModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        devices={devices}
        onSubmit={handleAddFromCookie}
      />

      <SpxTrackingDrawer
        order={spxOrder}
        onClose={() => setSpxOrder(null)}
        onCopySuccess={handleCopySuccess}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
