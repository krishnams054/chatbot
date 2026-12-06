import { ArrowUpRight, Droplets, Sprout, Tractor, Wheat } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';

const CARD_ICONS = [Sprout, Droplets, Tractor, Wheat];

export default function SuggestionCards({ onSelect, disabled = false }) {
  const { t } = useSettings();

  return (
    <div className="grid w-full max-w-2xl grid-cols-1 gap-2.5 sm:grid-cols-2">
      {t.suggestions.map((prompt, index) => {
        const Icon = CARD_ICONS[index % CARD_ICONS.length];
        return (
          <button
            key={prompt}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(prompt)}
            className="group flex items-center gap-3 rounded-2xl border border-[#173F32]/12 bg-white px-4 py-3.5 text-left shadow-[0_2px_10px_rgba(23,63,50,0.04)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#245B43]/45 hover:shadow-[0_6px_18px_rgba(23,63,50,0.08)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173F32] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#A9C5A0]/20 dark:bg-[#153127] dark:hover:border-[#A9C5A0]/50"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#A9C5A0]/25 text-[#173F32] transition-colors group-hover:bg-[#173F32] group-hover:text-white dark:bg-[#1C3F33] dark:text-[#A9C5A0] dark:group-hover:bg-[#A9C5A0] dark:group-hover:text-[#173F32]">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="flex-1 text-sm font-medium leading-snug text-[#26352D] dark:text-[#EAF1EC]">
              {prompt}
            </span>
            <ArrowUpRight
              className="h-4 w-4 shrink-0 text-[#5A6B61] opacity-0 transition-opacity group-hover:opacity-100 dark:text-[#A9C5A0]"
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}

