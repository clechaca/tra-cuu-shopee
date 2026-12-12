import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Smartphone, X } from 'lucide-react';
import type { AddFromCookieFormData, DeviceInfo } from '../types';
import { MODAL_TAGS } from '../utils/status';

interface AddOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  devices: DeviceInfo[];
  onSubmit: (data: AddFromCookieFormData) => Promise<void>;
}

const INITIAL_FORM: AddFromCookieFormData = {
  cookie: '',
  tag: '',
  mayReg: '',
};

export function AddOrderModal({ isOpen, onClose, devices, onSubmit }: AddOrderModalProps) {
  const [form, setForm] = useState<AddFromCookieFormData>(INITIAL_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeviceSuggestions, setShowDeviceSuggestions] = useState(false);
  const cookieTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setForm(INITIAL_FORM);
    setError(null);
    setIsSubmitting(false);
    setShowDeviceSuggestions(false);
    const timer = window.setTimeout(() => cookieTextareaRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const filteredDevices = useMemo(() => {
    const q = form.mayReg.trim().toLowerCase();
    if (!q) return devices;
    return devices.filter(
      (d) =>
        d.deviceCode.toLowerCase().includes(q) ||
        d.owner.toLowerCase().includes(q) ||
        d.phone.toLowerCase().includes(q) ||
        d.model.toLowerCase().includes(q)
    );
  }, [devices, form.mayReg]);

  if (!isOpen) return null;

  const handleSelectDevice = (device: DeviceInfo) => {
    setForm((prev) => ({
      ...prev,
      mayReg: device.deviceCode,
    }));
    setShowDeviceSuggestions(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.cookie.trim()) {
      setError('Vui lòng dán Cookie Shopee trước khi lưu.');
      cookieTextareaRef.current?.focus();
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit(form);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể trích xuất thông tin từ Cookie. Vui lòng thử lại.'
      );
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
              Thêm đơn / Tài khoản từ Cookie
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Dán Cookie Shopee để hệ thống tự động trích xuất tài khoản, SĐT và đơn hàng.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Đóng cửa sổ"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {/* Large Cookie Textarea */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="input-shopee-cookie"
                className="block text-xs font-semibold text-slate-700"
              >
                Cookie Shopee <span className="text-red-500">*</span>
              </label>
              {form.cookie && !isSubmitting && (
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, cookie: '' }))}
                  className="text-[11px] font-medium text-slate-400 hover:text-slate-700"
                >
                  Xóa nội dung
                </button>
              )}
            </div>
            <textarea
              ref={cookieTextareaRef}
              id="input-shopee-cookie"
              rows={8}
              disabled={isSubmitting}
              value={form.cookie}
              onChange={(e) => setForm((prev) => ({ ...prev, cookie: e.target.value }))}
              placeholder={
                'Dán 1 chuỗi Cookie Shopee, JSON xuất từ J2TEAM Cookies, hoặc nhiều dòng cookie cùng lúc (mỗi dòng 1 cookie)...'
              }
              className="w-full p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 font-mono text-xs leading-relaxed text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5 disabled:opacity-60 resize-y"
            />
            <p className="mt-1.5 text-[11px] text-slate-500">
              Hỗ trợ chuỗi cookie nguyên bản, JSON từ J2TEAM Cookies, hoặc dán nhiều dòng cookie liên tiếp.
            </p>
          </div>

          {/* Optional Tag & Máy Reg */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Optional Tag (select or type) */}
            <div>
              <label
                htmlFor="input-tag"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Tag <span className="font-normal text-slate-400">(tùy chọn)</span>
              </label>
              <input
                id="input-tag"
                type="text"
                disabled={isSubmitting}
                value={form.tag}
                onChange={(e) => setForm((prev) => ({ ...prev, tag: e.target.value }))}
                placeholder="Chọn bên dưới hoặc tự nhập..."
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5 disabled:opacity-60"
              />
            </div>

            {/* Optional Máy Reg */}
            <div className="relative">
              <label
                htmlFor="input-may-reg"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Máy Reg <span className="font-normal text-slate-400">(tùy chọn)</span>
              </label>
              <input
                id="input-may-reg"
                type="text"
                disabled={isSubmitting}
                value={form.mayReg}
                onFocus={() => setShowDeviceSuggestions(true)}
                onBlur={() => {
                  window.setTimeout(() => setShowDeviceSuggestions(false), 160);
                }}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, mayReg: e.target.value }));
                  setShowDeviceSuggestions(true);
                }}
                placeholder="Để trống để tự nhận diện theo SĐT"
                autoComplete="off"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5 disabled:opacity-60"
              />

              {showDeviceSuggestions && filteredDevices.length > 0 && (
                <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-20 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg py-1">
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
                        <span className="font-mono text-[11px] text-slate-500 shrink-0">
                          {device.phone}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick Tag Selector Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            {MODAL_TAGS.map((tag) => {
              const selected = form.tag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() =>
                    setForm((prev) => ({ ...prev, tag: prev.tag === tag ? '' : tag }))
                  }
                  className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap disabled:opacity-50 ${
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

          {/* Processing indicator banner */}
          {isSubmitting && (
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-700">
              <Loader2 className="h-4 w-4 animate-spin text-[#EE4D2D] shrink-0" />
              <span>Đang trích xuất thông tin từ Shopee...</span>
            </div>
          )}

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-10 px-4 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 px-5 inline-flex items-center justify-center gap-2 rounded-lg bg-[#EE4D2D] text-sm font-semibold text-white hover:bg-[#d73d1e] active:bg-[#bf3318] disabled:opacity-70 transition-colors whitespace-nowrap"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
              <span>
                {isSubmitting
                  ? 'Đang trích xuất thông tin từ Shopee...'
                  : 'Lưu & Tự động điền'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
