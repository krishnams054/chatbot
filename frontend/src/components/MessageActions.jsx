import { useState } from 'react';
import { Check, Copy, Info, RefreshCw, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import { useChatContext } from '../context/ChatContext.jsx';
import SpeakButton from './SpeakButton.jsx';

export default function MessageActions({
  messageId,
  content,
  feedback,
  isLastAssistant,
  isStreaming,
  onRegenerate,
  onFeedback,
}) {
  const [copied, setCopied] = useState(false);
  const { enableVoice, t } = useSettings();
  const { speechSynthesis } = useChatContext();

  if (isStreaming || !content) return null;

  const isActiveMessage = speechSynthesis?.speakingMessageId === messageId;
  const notice = isActiveMessage
    ? speechSynthesis?.missingVoiceNotice || speechSynthesis?.error
    : '';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = content;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center gap-1 text-[#5A6B61] dark:text-[#A9C5A0]">
        {enableVoice && (
          <SpeakButton
            messageId={messageId}
            content={content}
            speechSynthesis={speechSynthesis}
          />
        )}

        <button
          type="button"
          onClick={handleCopy}
          aria-label={t.copy}
          title={t.copy}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors hover:bg-[#173F32]/10 hover:text-[#173F32] focus-visible:outline-2 focus-visible:outline-[#173F32] dark:hover:bg-[#A9C5A0]/15 dark:hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#245B43] dark:text-[#A9C5A0]" aria-hidden="true" />
              <span>{t.copied}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.copy}</span>
            </>
          )}
        </button>

        {isLastAssistant && (
          <button
            type="button"
            onClick={onRegenerate}
            aria-label={t.regenerate}
            title={t.regenerate}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors hover:bg-[#173F32]/10 hover:text-[#173F32] focus-visible:outline-2 focus-visible:outline-[#173F32] dark:hover:bg-[#A9C5A0]/15 dark:hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.regenerate}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onFeedback('up')}
          aria-label={t.helpful}
          title={t.helpful}
          aria-pressed={feedback === 'up'}
          className={`rounded-lg p-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#173F32] ${
            feedback === 'up'
              ? 'bg-[#173F32]/15 text-[#173F32] dark:bg-[#A9C5A0]/25 dark:text-white'
              : 'hover:bg-[#173F32]/10 hover:text-[#173F32] dark:hover:bg-[#A9C5A0]/15 dark:hover:text-white'
          }`}
        >
          <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onFeedback('down')}
          aria-label={t.notHelpful}
          title={t.notHelpful}
          aria-pressed={feedback === 'down'}
          className={`rounded-lg p-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#173F32] ${
            feedback === 'down'
              ? 'bg-[#173F32]/15 text-[#173F32] dark:bg-[#A9C5A0]/25 dark:text-white'
              : 'hover:bg-[#173F32]/10 hover:text-[#173F32] dark:hover:bg-[#A9C5A0]/15 dark:hover:text-white'
          }`}
        >
          <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {notice && (
        <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-[#A9C5A0]/20 px-2.5 py-1 text-[11px] text-[#26352D] dark:bg-[#1C3F33] dark:text-[#A9C5A0]">
          <Info className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </p>
      )}
    </div>
  );
}
