import { useEffect, useState } from 'react';
import {
  Check,
  Info,
  MessageSquare,
  MoreHorizontal,
  PanelLeftClose,
  Pencil,
  Plus,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import Logo from './Logo.jsx';
import SearchBar from './SearchBar.jsx';
import { groupConversationsByDate } from '../utils/dateGroups.js';
import { useSettings } from '../context/SettingsContext.jsx';

export default function Sidebar({
  mobileOpen,
  desktopCollapsed,
  onCloseMobile,
  onToggleDesktopCollapse,
  conversations,
  activeConversationId,
  searchQuery,
  onSearchChange,
  onNewChat,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
  onOpenSettings,
  onOpenAbout,
}) {
  const { t } = useSettings();
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [renamingId, setRenamingId] = useState(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  useEffect(() => {
    if (!menuOpenId) return;
    const closeMenu = () => setMenuOpenId(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, [menuOpenId]);

  const groups = groupConversationsByDate(conversations, t.groups);

  const startRename = (conv) => {
    setMenuOpenId(null);
    setConfirmDeleteId(null);
    setRenamingId(conv.id);
    setRenameDraft(conv.title || '');
  };

  const commitRename = (id) => {
    if (renameDraft.trim()) {
      onRenameConversation(id, renameDraft);
    }
    setRenamingId(null);
  };

  const sidebarContent = (
    <div className="flex h-full w-[284px] flex-col border-r border-[#173F32]/12 bg-[#F8F7F0] dark:border-[#A9C5A0]/15 dark:bg-[#0D1E18]">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-3.5">
        <Logo size="md" />

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleDesktopCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="hidden rounded-lg p-1.5 text-[#5A6B61] transition-colors hover:bg-[#173F32]/10 hover:text-[#173F32] dark:text-[#A9C5A0] dark:hover:bg-[#A9C5A0]/15 dark:hover:text-white lg:inline-flex"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-[#5A6B61] hover:bg-[#173F32]/10 hover:text-[#173F32] dark:text-[#A9C5A0] dark:hover:bg-[#A9C5A0]/15 lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* New Chat & Search */}
      <div className="space-y-2.5 px-3.5 pb-3">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#173F32] px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#245B43] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173F32] dark:bg-[#245B43] dark:hover:bg-[#2F7356]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t.newChat}</span>
        </button>

        <SearchBar value={searchQuery} onChange={onSearchChange} />
      </div>

      {/* Grouped Conversations */}
      <nav
        aria-label="Conversation history"
        className="farmgrid-scroll flex-1 space-y-4 overflow-y-auto px-3 py-1"
      >
        {groups.length === 0 ? (
          <p className="px-2 py-4 text-center text-xs text-[#5A6B61] dark:text-[#A9C5A0]/70">
            {searchQuery.trim() ? t.noSearchMatches : t.noConversations}
          </p>
        ) : (
          groups.map((group) => (
            <div key={group.key}>
              <h3 className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-[#5A6B61] dark:text-[#A9C5A0]/70">
                {group.label}
              </h3>

              <ul className="space-y-0.5">
                {group.items.map((conv) => {
                  const isActive = conv.id === activeConversationId;
                  const isRenaming = renamingId === conv.id;
                  const isConfirmingDelete = confirmDeleteId === conv.id;

                  return (
                    <li key={conv.id} className="relative">
                      {isRenaming ? (
                        <div className="flex items-center gap-1 rounded-xl bg-white px-2 py-1.5 ring-1 ring-[#245B43] dark:bg-[#153127] dark:ring-[#A9C5A0]">
                          <input
                            type="text"
                            autoFocus
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitRename(conv.id);
                              if (e.key === 'Escape') setRenamingId(null);
                            }}
                            aria-label="Rename conversation"
                            className="min-w-0 flex-1 bg-transparent text-xs font-medium text-[#26352D] focus:outline-none dark:text-[#EAF1EC]"
                          />
                          <button
                            type="button"
                            onClick={() => commitRename(conv.id)}
                            aria-label="Save name"
                            className="rounded p-1 text-[#245B43] hover:bg-[#A9C5A0]/25 dark:text-[#A9C5A0]"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRenamingId(null)}
                            aria-label={t.cancel}
                            className="rounded p-1 text-[#5A6B61] hover:bg-black/5 dark:text-[#A9C5A0]"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ) : isConfirmingDelete ? (
                        <div className="rounded-xl border border-red-500/30 bg-white px-2.5 py-2 dark:bg-[#153127]">
                          <p className="text-[11px] font-medium text-[#26352D] dark:text-[#EAF1EC]">
                            {t.confirmDelete}
                          </p>
                          <div className="mt-1.5 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteConversation(conv.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-md bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-red-700"
                            >
                              {t.confirm}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md px-2 py-0.5 text-[11px] font-medium text-[#5A6B61] hover:bg-black/5 dark:text-[#A9C5A0]"
                            >
                              {t.cancel}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="group flex items-center">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectConversation(conv.id);
                              onCloseMobile();
                            }}
                            className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 pr-8 text-left text-xs font-medium transition-colors ${
                              isActive
                                ? 'bg-[#A9C5A0]/30 text-[#173F32] dark:bg-[#1C3F33] dark:text-white'
                                : 'text-[#26352D] hover:bg-white/75 dark:text-[#D5E3D9] dark:hover:bg-[#153127]'
                            }`}
                          >
                            <MessageSquare
                              className="h-3.5 w-3.5 shrink-0 opacity-70"
                              aria-hidden="true"
                            />
                            <span className="truncate">{conv.title}</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setMenuOpenId((prev) =>
                                prev === conv.id ? null : conv.id
                              );
                            }}
                            aria-label={`Options for ${conv.title}`}
                            className="absolute right-1.5 rounded-lg p-1 text-[#5A6B61] opacity-0 transition-opacity hover:bg-[#173F32]/10 hover:text-[#173F32] focus-visible:opacity-100 group-hover:opacity-100 dark:text-[#A9C5A0] dark:hover:bg-[#A9C5A0]/15 dark:hover:text-white"
                          >
                            <MoreHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>

                          {menuOpenId === conv.id && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-1 top-8 z-20 w-36 rounded-xl border border-[#173F32]/15 bg-white p-1 shadow-lg dark:border-[#A9C5A0]/20 dark:bg-[#153127]"
                            >
                              <button
                                type="button"
                                onClick={() => startRename(conv)}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-[#26352D] hover:bg-[#F8F7F0] dark:text-[#EAF1EC] dark:hover:bg-[#1C3F33]"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t.rename}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setMenuOpenId(null);
                                  setConfirmDeleteId(conv.id);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t.delete}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </nav>

      {/* Footer Utilities */}
      <div className="space-y-1 border-t border-[#173F32]/10 p-3 dark:border-[#A9C5A0]/15">
        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#26352D] transition-colors hover:bg-white dark:text-[#EAF1EC] dark:hover:bg-[#153127]"
        >
          <Settings className="h-4 w-4 text-[#245B43] dark:text-[#A9C5A0]" aria-hidden="true" />
          <span>{t.settings}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenAbout();
            onCloseMobile();
          }}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#26352D] transition-colors hover:bg-white dark:text-[#EAF1EC] dark:hover:bg-[#153127]"
        >
          <Info className="h-4 w-4 text-[#245B43] dark:text-[#A9C5A0]" aria-hidden="true" />
          <span>{t.about}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/35 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Mobile drawer */}
      <aside
        aria-label="Sidebar navigation"
        className={`fixed inset-y-0 left-0 z-40 transition-transform duration-200 ease-out lg:hidden ${
          mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Desktop collapsible sidebar */}
      {!desktopCollapsed && (
        <aside aria-label="Sidebar navigation" className="hidden h-full shrink-0 lg:block">
          {sidebarContent}
        </aside>
      )}
    </>
  );
}

