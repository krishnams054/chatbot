import { useEffect } from 'react';
import { Loader2, Mic, Square, Volume2, X } from 'lucide-react';
import Logo from './Logo.jsx';
import { useSettings } from '../context/SettingsContext.jsx';

export default function VoiceModeOverlay({ voiceMode }) {
  const { t } = useSettings();

  useEffect(() => {
    if (!voiceMode.isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        voiceMode.closeVoiceMode();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [voiceMode]);

  if (!voiceMode.isOpen) return null;

  const phaseLabel = t.voiceStates[voiceMode.phase] || t.voiceStates.idle;

  const orbClasses =
    voiceMode.phase === 'listening'
      ? 'bg-[#245B43] ring-8 ring-[#A9C5A0]/40 motion-safe:animate-pulse'
      : voiceMode.phase === 'thinking'
        ? 'bg-[#173F32] ring-8 ring-[#A9C5A0]/25'
        : voiceMode.phase === 'speaking'
          ? 'bg-[#245B43] ring-[12px] ring-[#A9C5A0]/50 motion-safe:scale-105'
          : 'bg-[#173F32] ring-4 ring-[#A9C5A0]/30';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.voiceModeTitle}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#F8F7F0] p-6 text-[#26352D] dark:bg-[#0F231C] dark:text-[#EAF1EC]"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <Logo size="md" />

        <button
          type="button"
          onClick={voiceMode.closeVoiceMode}
          aria-label={t.voiceClose}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#173F32]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#173F32] shadow-sm hover:bg-[#E8F0E5] dark:border-[#A9C5A0]/25 dark:bg-[#153127] dark:text-[#EAF1EC]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          <span>{t.voiceClose}</span>
        </button>
      </div>

      {/* Center Interactive Orb */}
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <button
          type="button"
          onClick={voiceMode.handleOrbTap}
          aria-label={phaseLabel}
          className={`flex h-36 w-36 items-center justify-center rounded-full text-white shadow-2xl transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#173F32] sm:h-44 sm:w-44 ${orbClasses}`}
        >
          {voiceMode.phase === 'thinking' ? (
            <Loader2 className="h-12 w-12 animate-spin text-[#A9C5A0]" aria-hidden="true" />
          ) : voiceMode.phase === 'speaking' ? (
            <Volume2 className="h-12 w-12 text-[#A9C5A0]" aria-hidden="true" />
          ) : (
            <Mic className="h-12 w-12 text-[#A9C5A0]" aria-hidden="true" />
          )}
        </button>

        <p
          aria-live="polite"
          className="mt-7 text-xl font-bold tracking-tight text-[#173F32] dark:text-[#EAF1EC]"
        >
          {phaseLabel}
        </p>

        <p className="mt-2 text-xs text-[#5A6B61] dark:text-[#A9C5A0]">
          {voiceMode.phase === 'speaking'
            ? t.voiceBargeInHint
            : voiceMode.phase === 'listening'
              ? t.voiceOrbHint
              : ''}
        </p>

        {voiceMode.liveTranscript && (
          <div className="mt-6 max-h-36 w-full overflow-y-auto rounded-2xl border border-[#173F32]/12 bg-white px-4 py-3 text-sm text-[#26352D] shadow-sm dark:border-[#A9C5A0]/20 dark:bg-[#153127] dark:text-[#EAF1EC]">
            {voiceMode.liveTranscript}
          </div>
        )}

        {voiceMode.error && (
          <p role="alert" className="mt-4 text-xs font-medium text-red-700 dark:text-red-300">
            {voiceMode.error}
          </p>
        )}
      </div>

      {/* Bottom Stop Control */}
      <div className="flex justify-center pb-2">
        <button
          type="button"
          onClick={voiceMode.closeVoiceMode}
          className="inline-flex items-center gap-2 rounded-full bg-[#173F32] px-6 py-3 text-sm font-semibold text-white shadow-lg hover:bg-[#245B43] dark:bg-[#A9C5A0] dark:text-[#173F32]"
        >
          <Square className="h-4 w-4 fill-current" aria-hidden="true" />
          <span>{t.voiceClose}</span>
        </button>
      </div>
    </div>
  );
}

