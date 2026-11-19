"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { Search, ChevronDown, Check, X, AlertCircle, Loader2 } from "lucide-react";

export interface MultiSelectSearchOption {
  label: string;
  value: string;
  description?: string;
  badge?: string;
  badgeColor?: string;
}

export interface MultiSelectSearchProps {
  label?: string;
  required?: boolean;
  options?: (string | MultiSelectSearchOption)[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
  emptyMessage?: string;
  // Dynamic fetch handler for server-side search & pagination
  onFetchOptions?: (search: string, limit: number) => Promise<MultiSelectSearchOption[]>;
  initialLimit?: number;
}

export const MultiSelectSearch: React.FC<MultiSelectSearchProps> = ({
  label,
  required = false,
  options = [],
  value = [],
  onChange,
  placeholder = "Pilih salah satu atau lebih...",
  searchPlaceholder = "Cari opsi...",
  error,
  disabled = false,
  className = "",
  emptyMessage = "Tidak ada opsi yang sesuai",
  onFetchOptions,
  initialLimit = 50,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [asyncOptions, setAsyncOptions] = useState<MultiSelectSearchOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [displayCount, setDisplayCount] = useState(initialLimit);
  const [dropdownCoords, setDropdownCoords] = useState<{ top: number; left: number; width: number; placeAbove: boolean } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Hitung posisi dropdown relatif terhadap viewport untuk render via Portal
  const updateDropdownPosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const estimatedPopoverHeight = 320;
    const placeAbove = spaceBelow < estimatedPopoverHeight && rect.top > estimatedPopoverHeight;

    setDropdownCoords({
      top: placeAbove ? rect.top - 4 : rect.bottom + 4,
      left: rect.left,
      width: rect.width,
      placeAbove,
    });
  }, []);

  useEffect(() => {
    if (isOpen) {
      updateDropdownPosition();
      window.addEventListener("resize", updateDropdownPosition);
      window.addEventListener("scroll", updateDropdownPosition, true);
    }
    return () => {
      window.removeEventListener("resize", updateDropdownPosition);
      window.removeEventListener("scroll", updateDropdownPosition, true);
    };
  }, [isOpen, updateDropdownPosition]);

  // Normalisasi options lokal ke format MultiSelectSearchOption
  const normalizedStaticOptions: MultiSelectSearchOption[] = useMemo(() => {
    return options.map((opt) => {
      if (typeof opt === "string") {
        return { label: opt, value: opt };
      }
      return opt;
    });
  }, [options]);

  // Eksekusi pemanggilan server-side search jika onFetchOptions disediakan
  const loadAsyncData = useCallback(
    async (query: string) => {
      if (!onFetchOptions) return;
      try {
        setLoading(true);
        // Mengambil 50 data awal atau sesuai search
        const data = await onFetchOptions(query, initialLimit);
        setAsyncOptions(data);
      } catch (err) {
        console.error("MultiSelectSearch fetch error:", err);
      } finally {
        setLoading(false);
      }
    },
    [onFetchOptions, initialLimit]
  );

  // Load awal saat dropdown dibuka jika pakai async fetch
  useEffect(() => {
    if (isOpen) {
      setDisplayCount(initialLimit);
      if (onFetchOptions) {
        loadAsyncData(searchTerm);
      }
    }
  }, [isOpen, onFetchOptions, initialLimit]);

  // Debounced server-side search
  const handleSearchChange = (text: string) => {
    setSearchTerm(text);
    setDisplayCount(initialLimit);

    if (onFetchOptions) {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
      searchTimeoutRef.current = setTimeout(() => {
        loadAsyncData(text);
      }, 250);
    }
  };

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
        setIsOpen(false);
        setSearchTerm("");
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Gabungkan options (memastikan value yang terpilih tetap punya label)
  const currentOptions = useMemo(() => {
    const base = onFetchOptions ? asyncOptions : normalizedStaticOptions;
    return base;
  }, [onFetchOptions, asyncOptions, normalizedStaticOptions]);

  // Filter client-side jika menggunakan static options
  const filteredOptions = useMemo(() => {
    if (onFetchOptions) {
      return currentOptions;
    }
    if (!searchTerm.trim()) return currentOptions;
    const q = searchTerm.toLowerCase().trim();
    return currentOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.description && opt.description.toLowerCase().includes(q))
    );
  }, [onFetchOptions, currentOptions, searchTerm]);

  // Pagination / Limit tampilan opsi yang muncul (maks 50 dulu agar super ringan)
  const visibleOptions = useMemo(() => {
    return filteredOptions.slice(0, displayCount);
  }, [filteredOptions, displayCount]);

  const hasMore = filteredOptions.length > displayCount;

  const toggleOption = (optValue: string) => {
    if (value.includes(optValue)) {
      onChange(value.filter((v) => v !== optValue));
    } else {
      onChange([...value, optValue]);
    }
  };

  const removeValue = (e: React.MouseEvent, optValue: string) => {
    e.stopPropagation();
    onChange(value.filter((v) => v !== optValue));
  };

  const clearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange([]);
  };

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {label && (
        <label className="block text-xs font-bold text-slate-700 mb-1">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      {/* Trigger Box */}
      <div
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full min-h-[38px] px-2.5 py-1.5 text-xs rounded-lg border bg-white cursor-pointer flex items-center justify-between gap-2 transition ${
          error
            ? "border-rose-400 bg-rose-50/20 ring-1 ring-rose-400/30"
            : isOpen
            ? "border-blue-600 ring-2 ring-blue-500/10 shadow-xs"
            : "border-slate-300 hover:border-slate-400"
        } ${disabled ? "opacity-60 cursor-not-allowed bg-slate-100" : ""}`}
      >
        <div className="flex flex-wrap items-center gap-1.5 flex-1 overflow-hidden">
          {value.length === 0 ? (
            <span className="text-slate-400 font-normal px-1 py-0.5">{placeholder}</span>
          ) : (
            value.map((val) => {
              const matched = currentOptions.find((o) => o.value === val);
              const displayLabel = matched ? matched.label : val;
              return (
                <span
                  key={val}
                  className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-md text-[11px] font-bold shadow-2xs animate-in zoom-in-95"
                >
                  <span>{displayLabel}</span>
                  {!disabled && (
                    <button
                      type="button"
                      onClick={(e) => removeValue(e, val)}
                      className="text-blue-500 hover:text-blue-800 transition ml-0.5 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              );
            })
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 text-slate-400">
          {value.length > 0 && !disabled && (
            <button
              type="button"
              onClick={clearAll}
              className="p-0.5 hover:text-slate-600 transition cursor-pointer"
              title="Hapus semua pilihan"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-200 ${
              isOpen ? "rotate-180 text-blue-600" : ""
            }`}
          />
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-1.5 mt-1 text-xs text-rose-600 font-semibold">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Dropdown Popover via React Portal agar tidak terpotong oleh overflow modal */}
      {isOpen && dropdownCoords && typeof document !== "undefined" && createPortal(
        <div
          ref={popoverRef}
          style={{
            position: "fixed",
            top: dropdownCoords.placeAbove ? undefined : `${dropdownCoords.top}px`,
            bottom: dropdownCoords.placeAbove ? `${window.innerHeight - dropdownCoords.top}px` : undefined,
            left: `${dropdownCoords.left}px`,
            width: `${dropdownCoords.width}px`,
          }}
          className="bg-white border border-slate-200 rounded-xl shadow-2xl z-[999999] overflow-hidden animate-in fade-in zoom-in-95 duration-100 text-slate-800"
        >
          {/* Search Box */}
          <div className="p-2 border-b border-slate-100 bg-slate-50/80">
            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-white rounded-lg border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 font-medium"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Options List */}
          <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5 divide-y divide-slate-50">
            {loading ? (
              <div className="p-4 flex items-center justify-center gap-2 text-xs text-slate-500 font-medium">
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                <span>Mencari data...</span>
              </div>
            ) : visibleOptions.length === 0 ? (
              <div className="p-3 text-center text-xs text-slate-400 font-medium">
                {emptyMessage}
              </div>
            ) : (
              <>
                {visibleOptions.map((opt) => {
                  const isSelected = value.includes(opt.value);
                  return (
                    <div
                      key={opt.value}
                      onClick={() => toggleOption(opt.value)}
                      className={`px-3 py-2 rounded-lg cursor-pointer transition flex items-center justify-between text-xs font-semibold ${
                        isSelected
                          ? "bg-blue-50/70 text-blue-900 hover:bg-blue-100/60"
                          : "text-slate-700 hover:bg-slate-100/80"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 pr-2">
                        <div
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? "bg-blue-600 border-blue-600 text-white"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3 stroke-[2.5]" />}
                        </div>
                        <div className="truncate">
                          <span className="block truncate font-bold text-slate-800">
                            {opt.label}
                          </span>
                          {opt.description && (
                            <span className="block text-[11px] text-slate-400 truncate font-normal">
                              {opt.description}
                            </span>
                          )}
                        </div>
                      </div>

                      {opt.badge && (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${
                            opt.badgeColor || "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {opt.badge}
                        </span>
                      )}
                    </div>
                  );
                })}

                {/* Tombol Muat Lebih Banyak jika data > 50 */}
                {hasMore && (
                  <div className="pt-2 pb-1 text-center">
                    <button
                      type="button"
                      onClick={() => setDisplayCount((prev) => prev + 50)}
                      className="px-3 py-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-md transition cursor-pointer"
                    >
                      + Tampilkan 50 data berikutnya ({filteredOptions.length - displayCount} tersisa)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer info: jumlah terpilih & pagination info */}
          <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span>
                Menampilkan <strong>{Math.min(visibleOptions.length, displayCount)}</strong> dari{" "}
                <strong>{filteredOptions.length}</strong> opsi
              </span>
              <span>•</span>
              <span>
                Terpilih: <strong className="text-slate-800">{value.length}</strong>
              </span>
            </div>
            {value.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="text-rose-600 hover:underline font-bold cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
