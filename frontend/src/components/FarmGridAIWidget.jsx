import { useState } from 'react';
import { Maximize2, Minimize2, X } from 'lucide-react';
import FarmGridAIChat from './FarmGridAIChat.jsx';
import Logo from './Logo.jsx';

export default function FarmGridAIWidget({
  apiBaseUrl,
  storagePrefix = 'farmgridai',
  enableVoice = true,
}) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div
          className={`flex flex-col overflow-hidden rounded-2xl border border-[#173F32]/20 bg-[#F8F7F0] shadow-2xl transition-all duration-200 ${
            expanded
              ? 'h-[min(88vh,780px)] w-[min(95vw,920px)]'
              : 'h-[min(80vh,620px)] w-[min(94vw,430px)]'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#173F32]/12 bg-[#173F32] px-3.5 py-2.5 text-white">
            <div className="flex items-center gap-2">
              <Logo size="sm" showWordmark={false} />
              <span className="text-sm font-semibold">FarmGrid AI</span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                aria-label={expanded ? 'Restore widget size' : 'Expand widget'}
                className="rounded-lg p-1.5 text-[#E8F0E5] hover:bg-white/10"
              >
                {expanded ? (
                  <Minimize2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close FarmGrid AI"
                className="rounded-lg p-1.5 text-[#E8F0E5] hover:bg-white/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1">
            <FarmGridAIChat
              apiBaseUrl={apiBaseUrl}
              storagePrefix={storagePrefix}
              enableVoice={enableVoice}
              embedded={true}
              compact={!expanded}
              className="!h-full !rounded-none !border-0 !shadow-none"
            />
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close FarmGrid AI' : 'Open FarmGrid AI'}
        className="flex items-center gap-2.5 rounded-full bg-[#173F32] px-4 py-3 text-sm font-semibold text-white shadow-lg ring-1 ring-[#A9C5A0]/40 transition-transform hover:scale-105 hover:bg-[#245B43] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173F32]"
      >
        <Logo size="sm" showWordmark={false} />
        <span>FarmGrid AI</span>
      </button>
    </div>
  );
}

