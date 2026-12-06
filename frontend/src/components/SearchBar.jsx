import { Search, X } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';

export default function SearchBar({ value, onChange }) {
  const { t } = useSettings();

  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A6B61] dark:text-[#A9C5A0]"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t.searchPlaceholder}
        aria-label={t.searchPlaceholder}
        className="w-full rounded-xl border border-[#173F32]/15 bg-white py-2 pl-8 pr-8 text-xs text-[#26352D] placeholder:text-[#5A6B61]/75 focus:border-[#245B43] focus:outline-none focus:ring-2 focus:ring-[#A9C5A0]/35 dark:border-[#A9C5A0]/20 dark:bg-[#153127] dark:text-[#EAF1EC] dark:placeholder:text-[#A9C5A0]/60"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-[#5A6B61] hover:text-[#173F32] dark:text-[#A9C5A0] dark:hover:text-white"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

