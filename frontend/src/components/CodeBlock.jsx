import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';

function extractText(node) {
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (node && typeof node === 'object' && node.props?.children) {
    return extractText(node.props.children);
  }
  return '';
}

export default function CodeBlock({ className = '', children }) {
  const [copied, setCopied] = useState(false);
  const { t } = useSettings();

  const langMatch = /language-([\w-]+)/.exec(className || '');
  const language = langMatch ? langMatch[1] : 'text';
  const rawCode = extractText(children).replace(/\n$/, '');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = rawCode;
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
    <div className="my-3 overflow-hidden rounded-xl border border-[#173F32]/15 bg-[var(--fg-code-bg)] dark:border-[#A9C5A0]/20">
      <div className="flex items-center justify-between border-b border-[#173F32]/10 bg-[var(--fg-code-header)] px-3.5 py-1.5 dark:border-[#A9C5A0]/15">
        <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#245B43] dark:text-[#A9C5A0]">
          {language}
        </span>

        <button
          type="button"
          onClick={handleCopy}
          aria-label={`${t.copy} ${language} code`}
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-[#26352D] transition-colors hover:bg-[#173F32]/10 dark:text-[#EAF1EC] dark:hover:bg-[#A9C5A0]/15"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[#245B43] dark:text-[#A9C5A0]" aria-hidden="true" />
              <span>{t.copied}</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" aria-hidden="true" />
              <span>{t.copy}</span>
            </>
          )}
        </button>
      </div>

      <pre className="fg-code-pre farmgrid-scroll overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed">
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}

