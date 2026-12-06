import { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import Logo from './Logo.jsx';
import { useSettings } from '../context/SettingsContext.jsx';

export default function AboutModal({ isOpen, onClose }) {
  const { t } = useSettings();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const am = t.aboutModal;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="fg-about-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[#173F32]/15 bg-[#F8F7F0] p-5 shadow-2xl dark:border-[#A9C5A0]/20 dark:bg-[#122921]"
      >
        <div className="flex items-center justify-between border-b border-[#173F32]/10 pb-3 dark:border-[#A9C5A0]/15">
          <h2
            id="fg-about-title"
            className="text-base font-bold text-[#173F32] dark:text-[#EAF1EC]"
          >
            {am.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={am.close}
            className="rounded-lg p-1 text-[#5A6B61] hover:bg-[#173F32]/10 hover:text-[#173F32] dark:text-[#A9C5A0] dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <Logo size="md" />
            <span className="rounded-full bg-[#A9C5A0]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#173F32] dark:bg-[#1C3F33] dark:text-[#A9C5A0]">
              {am.version}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-[#26352D] dark:text-[#D5E3D9]">
            {am.description}
          </p>

          <div className="flex items-center justify-between pt-2">
            <a
              href="https://farmgrid-wine.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#245B43] hover:underline dark:text-[#A9C5A0]"
            >
              <span>{am.visitSite}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-[#173F32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#245B43] dark:bg-[#A9C5A0] dark:text-[#173F32]"
            >
              {am.close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

