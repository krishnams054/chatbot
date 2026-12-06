import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { FileText, Image as ImageIcon, Pencil } from 'lucide-react';
import Logo from './Logo.jsx';
import CodeBlock from './CodeBlock.jsx';
import MessageActions from './MessageActions.jsx';
import { useSettings } from '../context/SettingsContext.jsx';

export default function MessageBubble({
  message,
  isLastAssistant,
  isStreaming,
  onRegenerate,
  onEditAndResend,
  onFeedback,
}) {
  const { t } = useSettings();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);

  const isUser = message.role === 'user';

  const handleSaveEdit = async () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    setEditing(false);
    await onEditAndResend(message.id, trimmed);
  };

  if (isUser) {
    return (
      <div className="fg-animate-in group flex flex-col items-end">
        {editing ? (
          <div className="w-full max-w-[88%] rounded-2xl border border-[#245B43]/40 bg-white p-3 shadow-sm dark:border-[#A9C5A0]/30 dark:bg-[#153127] sm:max-w-[76%]">
            <textarea
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label="Edit message"
              className="w-full resize-none bg-transparent text-sm leading-relaxed text-[#26352D] focus:outline-none dark:text-[#EAF1EC]"
            />
            <div className="mt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDraft(message.content);
                  setEditing(false);
                }}
                className="rounded-lg px-3 py-1 text-xs font-medium text-[#5A6B61] hover:bg-[#F8F7F0] dark:text-[#A9C5A0] dark:hover:bg-[#1C3F33]"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="rounded-lg bg-[#173F32] px-3 py-1 text-xs font-medium text-white hover:bg-[#245B43] dark:bg-[#A9C5A0] dark:text-[#173F32]"
              >
                {t.saveAndSend}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#173F32] px-4 py-3 text-[15px] leading-relaxed text-white shadow-sm dark:bg-[#245B43] sm:max-w-[75%]">
              {Array.isArray(message.attachments) &&
                message.attachments.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {message.attachments.map((att) => (
                      <span
                        key={att.id || att.name}
                        className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2 py-0.5 text-[11px] font-medium text-[#E8F0E5]"
                      >
                        {att.mimeType?.startsWith('image/') ? (
                          <ImageIcon className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <FileText className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span className="max-w-[150px] truncate">{att.name}</span>
                      </span>
                    ))}
                  </div>
                )}

              <p className="whitespace-pre-wrap break-words">{message.content}</p>
            </div>

            {!isStreaming && (
              <button
                type="button"
                onClick={() => {
                  setDraft(message.content);
                  setEditing(true);
                }}
                aria-label={t.edit}
                className="mt-1 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[#5A6B61] opacity-0 transition-opacity hover:bg-[#173F32]/10 hover:text-[#173F32] focus-visible:opacity-100 group-hover:opacity-100 dark:text-[#A9C5A0] dark:hover:bg-[#A9C5A0]/15 dark:hover:text-white"
              >
                <Pencil className="h-3 w-3" aria-hidden="true" />
                <span>{t.edit}</span>
              </button>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="fg-animate-in flex items-start gap-3">
      <div className="mt-0.5 shrink-0" aria-hidden="true">
        <Logo size="sm" showWordmark={false} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="fg-markdown">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[[rehypeHighlight, { ignoreMissing: true }]]}
            components={{
              a({ href, children, ...props }) {
                return (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    {...props}
                  >
                    {children}
                  </a>
                );
              },
              pre({ children }) {
                return <>{children}</>;
              },
              code({ className, children, ...props }) {
                const isBlock =
                  Boolean(className && /language-/.test(className)) ||
                  String(children).includes('\n');

                if (isBlock) {
                  return <CodeBlock className={className}>{children}</CodeBlock>;
                }

                return (
                  <code className="fg-inline-code" {...props}>
                    {children}
                  </code>
                );
              },
            }}
          >
            {message.content}
          </ReactMarkdown>
        </div>

        <MessageActions
          messageId={message.id}
          content={message.content}
          feedback={message.feedback}
          isLastAssistant={isLastAssistant}
          isStreaming={isStreaming && isLastAssistant}
          onRegenerate={onRegenerate}
          onFeedback={(fb) => onFeedback(message.id, fb)}
        />
      </div>
    </div>
  );
}

