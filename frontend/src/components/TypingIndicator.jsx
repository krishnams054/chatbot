import Logo from './Logo.jsx';
import { useSettings } from '../context/SettingsContext.jsx';

export default function TypingIndicator() {
  const { t } = useSettings();

  return (
    <div
      className="fg-animate-in flex items-start gap-3"
      role="status"
      aria-live="polite"
      aria-label={t.thinking}
    >
      <div className="mt-0.5 shrink-0" aria-hidden="true">
        <Logo size="sm" showWordmark={false} />
      </div>
      <div className="rounded-2xl rounded-tl-sm border border-[#173F32]/12 bg-white px-4 py-3 shadow-sm dark:border-[#A9C5A0]/20 dark:bg-[#153127]">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[#5A6B61] dark:text-[#A9C5A0]">
            {t.thinking}
          </span>
          <span className="flex items-center gap-1" aria-hidden="true">
            <span className="fg-typing-dot h-1.5 w-1.5 rounded-full bg-[#245B43] dark:bg-[#A9C5A0]" />
            <span className="fg-typing-dot h-1.5 w-1.5 rounded-full bg-[#245B43] dark:bg-[#A9C5A0]" />
            <span className="fg-typing-dot h-1.5 w-1.5 rounded-full bg-[#245B43] dark:bg-[#A9C5A0]" />
          </span>
        </div>
      </div>
    </div>
  );
}

