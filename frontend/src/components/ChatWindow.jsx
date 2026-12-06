import { AlertCircle, ArrowDown, RotateCcw, X } from 'lucide-react';
import MessageBubble from './MessageBubble.jsx';
import TypingIndicator from './TypingIndicator.jsx';
import WelcomeScreen from './WelcomeScreen.jsx';
import { useAutoScroll } from '../hooks/useAutoScroll.js';
import { useSettings } from '../context/SettingsContext.jsx';

export default function ChatWindow({
  conversationId,
  messages,
  isStreaming,
  waitingForFirstToken,
  error,
  canRetry,
  onSend,
  onStop,
  onRegenerate,
  onEditAndResend,
  onRetry,
  onDismissError,
  onFeedback,
}) {
  const { t } = useSettings();
  const lastContent = messages[messages.length - 1]?.content || '';

  const {
    containerRef,
    bottomRef,
    showScrollButton,
    handleScroll,
    scrollToBottom,
  } = useAutoScroll([
    conversationId,
    messages.length,
    lastContent.length,
    waitingForFirstToken,
    error,
  ]);

  const visibleMessages = messages.filter(
    (m) => m.role === 'user' || (m.content && m.content.length > 0)
  );

  const lastAssistantId = [...visibleMessages]
    .reverse()
    .find((m) => m.role === 'assistant')?.id;

  if (messages.length === 0) {
    return (
      <div className="farmgrid-scroll flex-1 overflow-y-auto">
        <WelcomeScreen
          onSend={onSend}
          onStop={onStop}
          isStreaming={isStreaming}
        />
      </div>
    );
  }

  return (
    <div className="relative flex-1 overflow-hidden">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="farmgrid-scroll h-full overflow-y-auto px-4 py-6 sm:px-6 sm:py-8"
      >
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          {visibleMessages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isLastAssistant={msg.id === lastAssistantId}
              isStreaming={isStreaming}
              onRegenerate={onRegenerate}
              onEditAndResend={onEditAndResend}
              onFeedback={(messageId, fb) =>
                onFeedback(conversationId, messageId, fb)
              }
            />
          ))}

          {waitingForFirstToken && <TypingIndicator />}

          {error && (
            <div
              role="alert"
              className="fg-animate-in flex items-start justify-between gap-3 rounded-2xl border border-amber-600/25 bg-amber-50 px-4 py-3 text-sm text-amber-950 shadow-sm dark:border-amber-400/25 dark:bg-amber-950/35 dark:text-amber-100"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-medium leading-snug">{error}</p>
                  {canRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#173F32] px-3 py-1 text-xs font-medium text-white hover:bg-[#245B43] dark:bg-[#A9C5A0] dark:text-[#173F32]"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>{t.retry}</span>
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onDismissError}
                aria-label="Dismiss error"
                className="rounded-lg p-1 opacity-70 hover:bg-black/5 hover:opacity-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          <div ref={bottomRef} className="h-2" aria-hidden="true" />
        </div>
      </div>

      {showScrollButton && (
        <button
          type="button"
          onClick={() => scrollToBottom('smooth')}
          aria-label={t.scrollToBottom}
          title={t.scrollToBottom}
          className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[#173F32]/15 bg-white px-3.5 py-1.5 text-xs font-medium text-[#173F32] shadow-md transition-transform hover:scale-105 dark:border-[#A9C5A0]/25 dark:bg-[#153127] dark:text-[#EAF1EC]"
        >
          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.scrollToBottom}</span>
        </button>
      )}
    </div>
  );
}

