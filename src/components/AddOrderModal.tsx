import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Smartphone, X } from 'lucide-react';
import type { AddRowFormData, DeviceInfo } from '../types';
import { STANDARD_TAGS } from '../utils/status';

interface AddOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  devices: DeviceInfo[];
  onSubmit: (data: AddRowFormData) => Promise<void>;
}

const INITIAL_FORM: AddRowFormData = {
  accId: '',
  phoneReg: '',
  deviceCode: '',
  rawCookie: '',
  orderId: '',
  itemName: '',
  tag: 'Đơn đầu tiên',
};

export function AddOrderModal({ isOpen, onClose, devices, onSubmit }: AddOrderModalProps) {
  const [form, setForm] = useState<AddRowFormData>(INITIAL_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeviceSuggestions, setShowDeviceSuggestions] = useState(false);
  const accInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setForm(INITIAL_FORM);
    setError(null);
    setIsSubmitting(false);
    setShowDeviceSuggestions(false);
    const timer = window.setTimeout(() => accInputRef.current?.focus(), 60);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const filteredDevices = useMemo(() => {
    const q = form.deviceCode.trim().toLowerCase();
    if (!q) return devices;
    return devices.filter(
      (d) =>
        d.deviceCode.toLowerCase().includes(q) ||
        d.owner.toLowerCase().includes(q) ||
        d.phone.toLowerCase().includes(q) ||
        d.model.toLowerCase().includes(q)
    );
  }, [devices, form.deviceCode]);

  if (!isOpen) return null;

  const handleSelectDevice = (device: DeviceInfo) => {
    setForm((prev) => ({
      ...prev,
      deviceCode: device.deviceCode,
      phoneReg:
        device.phone && device.phone !== '-' && !prev.phoneReg.trim()
          ? device.phone
          : prev.phoneReg,
    }));
    setShowDeviceSuggestions(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.accId.trim() && !form.orderId.trim()) {
      setError('Vui lòng nhập ít nhất ID Account hoặc ID Đơn (order_sn).');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit(form);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thêm dòng mới. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-order-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="add-order-modal-title" className="text-base font-semibold text-slate-900">
              Thêm đơn hàng / Tài khoản mới
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Dữ liệu sẽ được ghi trực tiếp vào Google Sheet qua Apps Script.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Đóng cửa sổ"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* ID Account */}
            <div>
              <label
                htmlFor="input-acc-id"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                ID Account <span className="text-red-500">*</span>
              </label>
              <input
                ref={accInputRef}
                id="input-acc-id"
                type="text"
                value={form.accId}
                onChange={(e) => setForm((prev) => ({ ...prev, accId: e.target.value }))}
                placeholder="VD: volg8cnsgd"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5"
              />
            </div>

            {/* Máy Reg with suggestions from devices */}
            <div className="relative">
              <label
                htmlFor="input-device-code"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Máy Reg
              </label>
              <input
                id="input-device-code"
                type="text"
                value={form.deviceCode}
                onFocus={() => setShowDeviceSuggestions(true)}
                onBlur={() => {
                  window.setTimeout(() => setShowDeviceSuggestions(false), 160);
                }}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, deviceCode: e.target.value }));
                  setShowDeviceSuggestions(true);
                }}
                placeholder="Chọn hoặc gõ mã máy (VD: MQ792)"
                autoComplete="off"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5"
              />

              {showDeviceSuggestions && filteredDevices.length > 0 && (
                <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-20 max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg py-1">
                  {filteredDevices.map((device) => (
                    <button
                      key={`${device.deviceCode}-${device.phone}`}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelectDevice(device);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Smartphone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span className="font-mono text-xs font-semibold text-slate-900">
                            {device.deviceCode}
                          </span>
                          {device.owner && (
                            <span className="text-xs text-slate-500 truncate">
                              · {device.owner}
                            </span>
                          )}
                        </div>
                        {(device.model || device.note) && (
                          <p className="mt-0.5 text-[11px] text-slate-400 truncate">
                            {[device.model, device.note].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>
                      {device.phone && device.phone !== '-' && (
                        <span className="font-mono text-[11px] text-slate-600 shrink-0">
                          {device.phone}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* SĐT Reg */}
            <div>
              <label
                htmlFor="input-phone-reg"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                SĐT Reg
              </label>
              <input
                id="input-phone-reg"
                type="text"
                value={form.phoneReg}
                onChange={(e) => setForm((prev) => ({ ...prev, phoneReg: e.target.value }))}
                placeholder="VD: 0904549892"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5"
              />
            </div>

            {/* ID Đơn (order_sn) */}
            <div>
              <label
                htmlFor="input-order-id"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                ID Đơn (order_sn)
              </label>
              <input
                id="input-order-id"
                type="text"
                value={form.orderId}
                onChange={(e) => setForm((prev) => ({ ...prev, orderId: e.target.value }))}
                placeholder="VD: 261211MA3JF445"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5"
              />
            </div>
          </div>

          {/* Optional Item Name */}
          <div>
            <label
              htmlFor="input-item-name"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Tên sản phẩm <span className="font-normal text-slate-400">(không bắt buộc)</span>
            </label>
            <input
              id="input-item-name"
              type="text"
              value={form.itemName}
              onChange={(e) => setForm((prev) => ({ ...prev, itemName: e.target.value }))}
              placeholder="VD: Trà Cozy bí đao cho mẹ"
              className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5"
            />
          </div>

          {/* Tag */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">Tag</span>
            <div className="flex flex-wrap gap-1.5">
              {STANDARD_TAGS.map((tag) => {
                const selected = form.tag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, tag }))}
                    className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                      selected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cookie nguyên bản */}
          <div>
            <label
              htmlFor="input-raw-cookie"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Cookie nguyên bản
            </label>
            <textarea
              id="input-raw-cookie"
              rows={4}
              value={form.rawCookie}
              onChange={(e) => setForm((prev) => ({ ...prev, rawCookie: e.target.value }))}
              placeholder='Dán chuỗi Cookie nguyên bản hoặc JSON Cookie xuất từ trình duyệt...'
              className="w-full p-3 rounded-lg border border-slate-200 font-mono text-xs text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5 resize-y"
            />
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-10 px-4 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 px-5 inline-flex items-center justify-center gap-2 rounded-lg bg-[#EE4D2D] text-sm font-semibold text-white hover:bg-[#d73d1e] disabled:opacity-65 transition-colors"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isSubmitting ? 'Đang lưu...' : 'Lưu vào Google Sheet'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
