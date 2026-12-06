import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun, Trash2, X } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import { useChatContext } from '../context/ChatContext.jsx';
import { UI_LANGUAGES } from '../utils/i18n.js';
import VoiceSettingsPanel from './VoiceSettingsPanel.jsx';

export default function SettingsModal({ isOpen, onClose, onClearAllHistory }) {
  const {
    enableVoice,
    language,
    setLanguage,
    theme,
    setTheme,
    health,
    refreshHealth,
    t,
  } = useSettings();
  const { speechSynthesis } = useChatContext();

  const [activeTab, setActiveTab] = useState('general');
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setConfirmClear(false);
      return;
    }
    refreshHealth();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose, refreshHealth]);

  if (!isOpen) return null;

  const sm = t.settingsModal;
  const vs = t.voiceSettings;

  const statusText = !health.reachable
    ? t.statusUnreachable
    : health.aiConfigured
      ? t.statusConnected
      : t.statusNotConfigured;

  const statusBadgeClass = !health.reachable
    ? 'bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300'
    : health.aiConfigured
      ? 'bg-[#A9C5A0]/35 text-[#173F32] dark:bg-[#245B43] dark:text-[#EAF1EC]'
      : 'bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-300';

  const themeOptions = [
    { id: 'light', label: sm.themes.light, Icon: Sun },
    { id: 'dark', label: sm.themes.dark, Icon: Moon },
    { id: 'system', label: sm.themes.system, Icon: Monitor },
  ];

  const langOptions = UI_LANGUAGES;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="fg-settings-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#173F32]/15 bg-[#F8F7F0] shadow-2xl dark:border-[#A9C5A0]/20 dark:bg-[#122921]"
      >
        <div className="flex items-center justify-between border-b border-[#173F32]/10 px-5 py-3.5 dark:border-[#A9C5A0]/15">
          <h2
            id="fg-settings-title"
            className="text-base font-bold text-[#173F32] dark:text-[#EAF1EC]"
          >
            {sm.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.aboutModal.close}
            className="rounded-lg p-1 text-[#5A6B61] hover:bg-[#173F32]/10 hover:text-[#173F32] dark:text-[#A9C5A0] dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {enableVoice && (
          <div
            role="tablist"
            className="flex gap-1 border-b border-[#173F32]/10 px-5 pt-2.5 dark:border-[#A9C5A0]/15"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'general'}
              onClick={() => setActiveTab('general')}
              className={`border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'general'
                  ? 'border-[#173F32] text-[#173F32] dark:border-[#A9C5A0] dark:text-[#EAF1EC]'
                  : 'border-transparent text-[#5A6B61] hover:text-[#173F32] dark:text-[#A9C5A0]/70'
              }`}
            >
              {vs.tabGeneral}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'voice'}
              onClick={() => setActiveTab('voice')}
              className={`border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'voice'
                  ? 'border-[#173F32] text-[#173F32] dark:border-[#A9C5A0] dark:text-[#EAF1EC]'
                  : 'border-transparent text-[#5A6B61] hover:text-[#173F32] dark:text-[#A9C5A0]/70'
              }`}
            >
              {vs.tabVoice}
            </button>
          </div>
        )}

        <div className="farmgrid-scroll flex-1 overflow-y-auto p-5">
          {activeTab === 'voice' && enableVoice ? (
            <VoiceSettingsPanel speechSynthesis={speechSynthesis} />
          ) : (
            <div className="space-y-5">
              {/* AI Model & Connection Info */}
              <section className="rounded-xl border border-[#173F32]/12 bg-white p-3.5 dark:border-[#A9C5A0]/15 dark:bg-[#153127]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5A6B61] dark:text-[#A9C5A0]">
                  {sm.aiModelInfo}
                </h3>
                <div className="mt-2.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#5A6B61] dark:text-[#A9C5A0]/80">{sm.connectionStatus}</span>
                    <span className={`rounded-full px-2.5 py-0.5 font-semibold ${statusBadgeClass}`}>
                      {statusText}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#5A6B61] dark:text-[#A9C5A0]/80">{sm.provider}</span>
                    <span className="font-medium capitalize text-[#26352D] dark:text-[#EAF1EC]">
                      {health.provider}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#5A6B61] dark:text-[#A9C5A0]/80">{sm.model}</span>
                    <span className="font-mono font-medium text-[#26352D] dark:text-[#EAF1EC]">
                      {health.model}
                    </span>
                  </div>
                </div>
              </section>

              {/* UI Language */}
              <section>
                <label
                  htmlFor="fg-language-select"
                  className="block text-xs font-semibold text-[#173F32] dark:text-[#EAF1EC]"
                >
                  {sm.languageLabel}
                </label>
                <select
                  id="fg-language-select"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-2 text-sm text-[#26352D] focus:border-[#245B43] focus:outline-none dark:border-[#A9C5A0]/20 dark:bg-[#153127] dark:text-[#EAF1EC]"
                >
                  {langOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#5A6B61] dark:text-[#A9C5A0]/80">
                  {sm.languageHelp}
                </p>
              </section>

              {/* Theme */}
              <section>
                <span className="block text-xs font-semibold text-[#173F32] dark:text-[#EAF1EC]">
                  {sm.themeLabel}
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {themeOptions.map(({ id, label, Icon }) => {
                    const active = theme === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setTheme(id)}
                        aria-pressed={active}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                          active
                            ? 'border-[#173F32] bg-[#173F32] text-white dark:border-[#A9C5A0] dark:bg-[#A9C5A0] dark:text-[#173F32]'
                            : 'border-[#173F32]/15 bg-white text-[#26352D] hover:bg-[#E8F0E5]/50 dark:border-[#A9C5A0]/20 dark:bg-[#153127] dark:text-[#EAF1EC]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Clear History */}
              <section className="border-t border-[#173F32]/10 pt-4 dark:border-[#A9C5A0]/15">
                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-white px-3 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 dark:bg-[#153127] dark:text-red-300 dark:hover:bg-red-950/35"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{sm.clearAll}</span>
                  </button>
                ) : (
                  <div className="rounded-xl border border-red-500/30 bg-white p-3 text-center dark:bg-[#153127]">
                    <p className="text-xs font-medium text-[#26352D] dark:text-[#EAF1EC]">
                      {sm.clearConfirm}
                    </p>
                    <div className="mt-2.5 flex justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClearAllHistory();
                          setConfirmClear(false);
                          onClose();
                        }}
                        className="rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        {t.confirm}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="rounded-lg px-3 py-1 text-xs font-medium text-[#5A6B61] hover:bg-black/5 dark:text-[#A9C5A0]"
                      >
                        {t.cancel}
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
