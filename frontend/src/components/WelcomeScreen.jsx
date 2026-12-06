import Logo from './Logo.jsx';
import ChatInput from './ChatInput.jsx';
import SuggestionCards from './SuggestionCards.jsx';
import { useSettings } from '../context/SettingsContext.jsx';

export default function WelcomeScreen({ onSend, onStop, isStreaming }) {
  const { t } = useSettings();

  return (
    <div className="fg-animate-in mx-auto flex min-h-full w-full max-w-3xl flex-col items-center justify-center px-4 py-8 sm:px-6">
      <div className="mb-5">
        <Logo size="lg" showWordmark={false} />
      </div>

      <h1 className="text-center text-2xl font-bold tracking-tight text-[#173F32] dark:text-[#EAF1EC] sm:text-3xl">
        {t.welcomeTitle}
      </h1>

      <p className="mt-2.5 max-w-lg text-center text-sm leading-relaxed text-[#5A6B61] dark:text-[#A9C5A0] sm:text-base">
        {t.welcomeSubtitle}
      </p>

      <div className="mt-7 w-full flex justify-center">
        <ChatInput
          onSend={onSend}
          onStop={onStop}
          isStreaming={isStreaming}
          centered={true}
        />
      </div>

      <div className="mt-6 w-full flex justify-center">
        <SuggestionCards
          onSelect={(prompt) => onSend(prompt, [])}
          disabled={isStreaming}
        />
      </div>

      <p className="mt-6 text-center text-[11px] text-[#5A6B61] dark:text-[#A9C5A0]/75">
        {t.footerDisclaimer}
      </p>
    </div>
  );
}

