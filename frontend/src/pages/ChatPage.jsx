import { useState } from 'react';
import {
  AlertTriangle,
  AudioLines,
  Menu,
  PanelLeftOpen,
  Plus,
  Settings,
} from 'lucide-react';
import Sidebar from '../components/Sidebar.jsx';
import ChatWindow from '../components/ChatWindow.jsx';
import ChatInput from '../components/ChatInput.jsx';
import SettingsModal from '../components/SettingsModal.jsx';
import AboutModal from '../components/AboutModal.jsx';
import VoiceModeOverlay from '../components/VoiceModeOverlay.jsx';
import { useChatContext } from '../context/ChatContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';

export default function ChatPage({ compact = false }) {
  const { enableVoice, isDark, health, t } = useSettings();
  const {
    filteredConversations,
    activeConversation,
    messages,
    searchQuery,
    setSearchQuery,
    isStreaming,
    waitingForFirstToken,
    error,
    canRetry,
    sendMessage,
    stopGenerating,
    regenerateLast,
    editAndResend,
    retryLast,
    dismissError,
    handleNewChat,
    handleSelectConversation,
    renameConversation,
    handleDeleteConversation,
    handleClearAll,
    setMessageFeedback,
    voiceMode,
  } = useChatContext();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(compact);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  const showNotConfiguredBanner =
    health.checked && health.reachable && !health.aiConfigured;

  const statusDot = !health.checked
    ? 'bg-[#A9C5A0]'
    : !health.reachable
      ? 'bg-red-500'
      : health.aiConfigured
        ? 'bg-[#245B43] dark:bg-[#A9C5A0]'
        : 'bg-amber-500';

  const statusText = !health.checked
    ? ''
    : !health.reachable
      ? t.statusUnreachable
      : health.aiConfigured
        ? health.model
        : t.statusNotConfigured;

  return (
    <div
      className={`farmgrid-ai-root ${
        isDark ? 'dark' : ''
      } flex h-full w-full overflow-hidden bg-[#F8F7F0] text-[#26352D] dark:bg-[#0F231C] dark:text-[#EAF1EC]`}
    >
      <Sidebar
        mobileOpen={mobileSidebarOpen}
        desktopCollapsed={desktopCollapsed}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onToggleDesktopCollapse={() => setDesktopCollapsed(true)}
        conversations={filteredConversations}
        activeConversationId={activeConversation?.id}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onNewChat={handleNewChat}
        onSelectConversation={handleSelectConversation}
        onRenameConversation={renameConversation}
        onDeleteConversation={handleDeleteConversation}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenAbout={() => setAboutOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#173F32]/10 bg-[#F8F7F0]/90 px-3 backdrop-blur-sm dark:border-[#A9C5A0]/15 dark:bg-[#0F231C]/90 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open sidebar"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#173F32] hover:bg-[#173F32]/10 dark:text-[#EAF1EC] dark:hover:bg-[#A9C5A0]/15 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            {desktopCollapsed && (
              <button
                type="button"
                onClick={() => setDesktopCollapsed(false)}
                aria-label="Expand sidebar"
                title="Expand sidebar"
                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#173F32] hover:bg-[#173F32]/10 dark:text-[#EAF1EC] dark:hover:bg-[#A9C5A0]/15 lg:inline-flex"
              >
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            <h2 className="truncate text-sm font-semibold text-[#173F32] dark:text-[#EAF1EC] sm:text-[15px]">
              {messages.length > 0 ? activeConversation?.title : t.brandName}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {enableVoice && voiceMode?.isSupported && (
              <button
                type="button"
                onClick={voiceMode.openVoiceMode}
                aria-label={t.voiceModeOpen}
                title={t.voiceModeOpen}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#173F32]/12 bg-white px-2.5 py-1 text-[11px] font-medium text-[#245B43] transition-colors hover:border-[#245B43]/40 dark:border-[#A9C5A0]/20 dark:bg-[#153127] dark:text-[#A9C5A0]"
              >
                <AudioLines className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">{t.voiceModeOpen}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={t.settings}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#173F32]/12 bg-white px-2.5 py-1 text-[11px] font-medium text-[#26352D] transition-colors hover:border-[#245B43]/40 dark:border-[#A9C5A0]/20 dark:bg-[#153127] dark:text-[#EAF1EC]"
            >
              <span className={`h-2 w-2 rounded-full ${statusDot}`} aria-hidden="true" />
              <span className="hidden sm:inline">{statusText || t.settings}</span>
              <Settings className="h-3.5 w-3.5 opacity-70 sm:hidden" aria-hidden="true" />
            </button>

            {(desktopCollapsed || messages.length > 0) && (
              <button
                type="button"
                onClick={handleNewChat}
                aria-label={t.newChat}
                title={t.newChat}
                className="inline-flex items-center gap-1 rounded-xl bg-[#173F32] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#245B43] dark:bg-[#245B43] dark:hover:bg-[#2F7356]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{t.newChat}</span>
              </button>
            )}
          </div>
        </header>

        {/* Graceful API Not Configured Banner */}
        {showNotConfiguredBanner && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 border-b border-amber-500/25 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-950 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden="true" />
            <span>{t.apiNotConfiguredBanner}</span>
          </div>
        )}

        <ChatWindow
          conversationId={activeConversation?.id}
          messages={messages}
          isStreaming={isStreaming}
          waitingForFirstToken={waitingForFirstToken}
          error={error}
          canRetry={canRetry}
          onSend={sendMessage}
          onStop={stopGenerating}
          onRegenerate={regenerateLast}
          onEditAndResend={editAndResend}
          onRetry={retryLast}
          onDismissError={dismissError}
          onFeedback={setMessageFeedback}
        />

        {messages.length > 0 && (
          <div className="shrink-0 border-t border-[#173F32]/10 bg-[#F8F7F0]/95 px-3 py-3 dark:border-[#A9C5A0]/15 dark:bg-[#0F231C]/95 sm:px-6 sm:py-4">
            <ChatInput
              onSend={sendMessage}
              onStop={stopGenerating}
              isStreaming={isStreaming}
            />
          </div>
        )}
      </div>

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onClearAllHistory={handleClearAll}
      />

      <AboutModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />

      {enableVoice && <VoiceModeOverlay voiceMode={voiceMode} />}
    </div>
  );
}

