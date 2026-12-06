import { Volume2 } from 'lucide-react';
import {
  getEnabledVoiceLanguages,
  resolveRecognitionLang,
} from '../config/voiceLanguages.js';
import { useSettings } from '../context/SettingsContext.jsx';

export default function VoiceSettingsPanel({ speechSynthesis }) {
  const { language, health, voiceSettings, t } = useSettings();
  const vs = t.voiceSettings;
  const enabledLangs = getEnabledVoiceLanguages();
  const voices = speechSynthesis?.voices || [];

  const handleTestVoice = () => {
    const targetLang = resolveRecognitionLang(
      voiceSettings.voiceLanguage,
      language
    );
    const sampleByLang = {
      'hi-IN': 'नमस्ते! मैं FarmGrid AI हूँ, आपकी खेती में मदद के लिए तैयार हूँ।',
      'kn-IN': 'ನಮಸ್ಕಾರ! ನಾನು FarmGrid AI, ನಿಮ್ಮ ಕೃಷಿ ಸಹಾಯಕ್ಕೆ ಸಿದ್ಧನಿದ್ದೇನೆ.',
      'ta-IN': 'வணக்கம்! நான் FarmGrid AI, உங்கள் விவசாயத்திற்கு உதவத் தயாராக உள்ளேன்.',
      'te-IN': 'నమస్కారం! నేను FarmGrid AI, మీ వ్యవసాయానికి సహాయం చేయడానికి సిద్ధంగా ఉన్నాను.',
      'ml-IN': 'നമസ്കാരം! ഞാൻ FarmGrid AI ആണ്, നിങ്ങളുടെ കൃഷിക്ക് സഹായിക്കാൻ തയ്യാറാണ്.',
      'mr-IN': 'नमस्कार! मी FarmGrid AI आहे, तुमच्या शेतीसाठी मदत करण्यास तयार आहे.',
      'bn-IN': 'নমস্কার! আমি FarmGrid AI, আপনার কৃষিকাজে সাহায্য করতে প্রস্তুত।',
      'gu-IN': 'નમસ્તે! હું FarmGrid AI છું, તમારી ખેતીમાં મદદ કરવા તૈયાર છું.',
      'pa-IN': 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ FarmGrid AI ਹਾਂ, ਤੁਹਾਡੀ ਖੇਤੀ ਵਿੱਚ ਮਦਦ ਲਈ ਤਿਆਰ ਹਾਂ।',
      'en-IN': 'Hello! I am FarmGrid AI, ready to help with your farm.',
    };
    const phrase = sampleByLang[targetLang] || vs.testPhrase;
    speechSynthesis?.speak('voice-test-preview', phrase);
  };

  return (
    <div className="space-y-4">
      {/* Recognition language */}
      <section>
        <label
          htmlFor="fg-voice-lang-select"
          className="block text-xs font-semibold text-[#173F32] dark:text-[#EAF1EC]"
        >
          {vs.languageLabel}
        </label>
        <select
          id="fg-voice-lang-select"
          value={voiceSettings.voiceLanguage}
          onChange={(e) => voiceSettings.setVoiceLanguage(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-2 text-sm text-[#26352D] focus:border-[#245B43] focus:outline-none dark:border-[#A9C5A0]/20 dark:bg-[#153127] dark:text-[#EAF1EC]"
        >
          <option value="auto">{vs.languageAuto}</option>
          {enabledLangs.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.nativeLabel} ({lang.code})
            </option>
          ))}
        </select>
      </section>

      {/* Engine selector */}
      <section>
        <label
          htmlFor="fg-voice-engine-select"
          className="block text-xs font-semibold text-[#173F32] dark:text-[#EAF1EC]"
        >
          {vs.engineLabel}
        </label>
        <select
          id="fg-voice-engine-select"
          value={voiceSettings.engine}
          onChange={(e) => voiceSettings.setEngine(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-2 text-sm text-[#26352D] focus:border-[#245B43] focus:outline-none dark:border-[#A9C5A0]/20 dark:bg-[#153127] dark:text-[#EAF1EC]"
        >
          <option value="auto">{vs.engineBrowser}</option>
          <option
            value="server"
            disabled={!health.voiceFallbackEnabled || !health.aiConfigured}
          >
            {vs.engineServer}
          </option>
        </select>
      </section>

      {/* Device voice per enabled language */}
      <section className="rounded-xl border border-[#173F32]/12 bg-white p-3 dark:border-[#A9C5A0]/15 dark:bg-[#153127]">
        <span className="block text-xs font-semibold text-[#173F32] dark:text-[#EAF1EC]">
          {vs.voicePerLangLabel}
        </span>

        <div className="farmgrid-scroll mt-2.5 max-h-52 space-y-2.5 overflow-y-auto pr-1">
          {enabledLangs.map((lang) => {
            const base = lang.code.split('-')[0].toLowerCase();
            const matchingVoices = voices.filter((v) =>
              v.lang?.toLowerCase().replace('_', '-').startsWith(base)
            );

            return (
              <div key={lang.code} className="space-y-1">
                <label
                  htmlFor={`fg-voice-pick-${lang.code}`}
                  className="block text-[11px] font-medium text-[#5A6B61] dark:text-[#A9C5A0]"
                >
                  {lang.nativeLabel} ({lang.code})
                </label>

                {matchingVoices.length === 0 ? (
                  <p className="text-[11px] italic text-[#5A6B61] dark:text-[#A9C5A0]/75">
                    {vs.noVoicesForLang}
                  </p>
                ) : (
                  <select
                    id={`fg-voice-pick-${lang.code}`}
                    value={voiceSettings.voicesByLang[lang.code] || ''}
                    onChange={(e) =>
                      voiceSettings.setVoiceForLanguage(lang.code, e.target.value)
                    }
                    className="w-full rounded-lg border border-[#173F32]/15 bg-[#F8F7F0] px-2.5 py-1.5 text-xs text-[#26352D] focus:border-[#245B43] focus:outline-none dark:border-[#A9C5A0]/20 dark:bg-[#1C3F33] dark:text-[#EAF1EC]"
                  >
                    <option value="">Auto</option>
                    {matchingVoices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Rate and pitch */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <section>
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="fg-voice-rate"
              className="font-semibold text-[#173F32] dark:text-[#EAF1EC]"
            >
              {vs.rateLabel}
            </label>
            <span className="font-mono text-[#245B43] dark:text-[#A9C5A0]">
              {Number(voiceSettings.rate).toFixed(2)}x
            </span>
          </div>
          <input
            id="fg-voice-rate"
            type="range"
            min="0.75"
            max="1.5"
            step="0.05"
            value={voiceSettings.rate}
            onChange={(e) => voiceSettings.setRate(Number(e.target.value))}
            className="mt-1.5 w-full accent-[#173F32] dark:accent-[#A9C5A0]"
          />
        </section>

        <section>
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="fg-voice-pitch"
              className="font-semibold text-[#173F32] dark:text-[#EAF1EC]"
            >
              {vs.pitchLabel}
            </label>
            <span className="font-mono text-[#245B43] dark:text-[#A9C5A0]">
              {Number(voiceSettings.pitch).toFixed(2)}
            </span>
          </div>
          <input
            id="fg-voice-pitch"
            type="range"
            min="0.8"
            max="1.2"
            step="0.05"
            value={voiceSettings.pitch}
            onChange={(e) => voiceSettings.setPitch(Number(e.target.value))}
            className="mt-1.5 w-full accent-[#173F32] dark:accent-[#A9C5A0]"
          />
        </section>
      </div>

      {/* Test voice */}
      <div>
        <button
          type="button"
          onClick={handleTestVoice}
          className="inline-flex items-center gap-2 rounded-xl border border-[#173F32]/20 bg-white px-3.5 py-2 text-xs font-semibold text-[#173F32] transition-colors hover:bg-[#A9C5A0]/20 dark:border-[#A9C5A0]/25 dark:bg-[#153127] dark:text-[#EAF1EC]"
        >
          <Volume2 className="h-3.5 w-3.5 text-[#245B43] dark:text-[#A9C5A0]" aria-hidden="true" />
          <span>{vs.testVoice}</span>
        </button>
      </div>

      {/* Toggles */}
      <div className="space-y-2.5 border-t border-[#173F32]/10 pt-3 dark:border-[#A9C5A0]/15">
        <label className="flex cursor-pointer items-start justify-between gap-3">
          <div>
            <span className="block text-xs font-semibold text-[#173F32] dark:text-[#EAF1EC]">
              {vs.autoSendLabel}
            </span>
            <span className="block text-[11px] text-[#5A6B61] dark:text-[#A9C5A0]/80">
              {vs.autoSendHelp}
            </span>
          </div>
          <input
            type="checkbox"
            checked={Boolean(voiceSettings.autoSend)}
            onChange={(e) => voiceSettings.setAutoSend(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#173F32] dark:accent-[#A9C5A0]"
          />
        </label>

        <label className="flex cursor-pointer items-start justify-between gap-3">
          <div>
            <span className="block text-xs font-semibold text-[#173F32] dark:text-[#EAF1EC]">
              {vs.autoReadLabel}
            </span>
            <span className="block text-[11px] text-[#5A6B61] dark:text-[#A9C5A0]/80">
              {vs.autoReadHelp}
            </span>
          </div>
          <input
            type="checkbox"
            checked={Boolean(voiceSettings.autoRead)}
            onChange={(e) => voiceSettings.setAutoRead(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#173F32] dark:accent-[#A9C5A0]"
          />
        </label>
      </div>
    </div>
  );
}

